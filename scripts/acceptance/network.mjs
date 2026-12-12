import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openccData, brotliData, verifyData, readBinary } from '../../src/platform/data-sources.js';
import { setTimeout as delay } from 'node:timers/promises';
import { metadata } from './build.mjs';
import { accessIssue, guestBook, mirrorOf, mirrorUrl, publicAddress, retryDelayMs, siteRequestBudgetMs, guestHost, withGuestSite } from './mirrors.mjs';

function sourceUrl(root, path, constant) {
  const text = readFileSync(join(root, path), 'utf8');
  const match = new RegExp(`^const ${constant} = '(https://[^']+)';$`, 'm').exec(text);
  if (!match) throw new Error(`Missing HTTPS ${constant} in ${path}`);
  return match[1];
}

function sitePage(body, url, path) {
  return url.protocol === 'https:' && mirrorOf(url.hostname) && url.pathname === path &&
    /<title>[^<]*ESJ\s*Zone[^<]*<\/title>/i.test(body) &&
    /class=["'][^"']*\boffcanvas-wrapper\b/.test(body) &&
    /class=["'][^"']*\bnavbar\b/.test(body);
}

async function limitedText(response) {
  const maxBytes = 2 * 1024 * 1024;
  const reader = response.body?.getReader();
  if (!reader) return '';
  const parts = [];
  let bytes = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return Buffer.concat(parts, bytes).toString('utf8');
      bytes += value.length;
      if (bytes > maxBytes) throw new Error('Response exceeded the 2 MiB probe limit');
      parts.push(value);
    }
  } finally {
    if (bytes > maxBytes) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function probeAttempt(url, validate) {
  const details = { httpStatus: null, finalUrl: null, expectedContent: false };
  const blocked = (code, reason) => ({ ...details, code, reason });
  const isSite = new URL(url).hostname === guestHost;
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      redirect: isSite ? 'manual' : typeof validate === 'function' ? 'follow' : 'error',
      signal: AbortSignal.timeout(isSite ? siteRequestBudgetMs : 15_000),
    });
    details.httpStatus = response.status;
    const final = new URL(response.url);
    details.finalUrl = publicAddress(final);
    const issue = accessIssue(response.status, final, { challenge: response.headers.get('cf-mitigated') === 'challenge' });
    if (issue) {
      await response.body?.cancel().catch(() => {});
      return blocked(issue.code, issue.reason);
    }
    if (typeof validate !== 'function') {
      await verifyData(validate, await readBinary(response, url, validate.size));
      return { ...details, expectedContent: true, pageType: validate.format };
    }
    const body = await limitedText(response);
    const title = /<title[^>]*>([^<]*)/i.exec(body)?.[1];
    const documentIssue = accessIssue(response.status, final, { title });
    if (documentIssue) return blocked(documentIssue.code, documentIssue.reason);
    const result = validate(body, final, response.headers);
    if (result !== true && !result?.pageType) {
      return blocked(result?.code ?? 'unexpected-content', result?.reason ?? 'Response did not match the expected public content');
    }
    return { ...details, expectedContent: true, pageType: result.pageType };
  } catch (error) {
    const code = error.cause?.code ?? error.code;
    const timedOut = error.name === 'TimeoutError' ||
      ['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'].includes(code);
    return blocked(timedOut ? 'timeout' : 'request-error',
      timedOut ? 'Request timed out' : error.message + (code ? ' (' + code + ')' : ''));
  }
}

async function probe(url, validate) {
  const attempts = [];
  for (let number = 1; number <= 2; number++) {
    const start = performance.now();
    const result = await probeAttempt(url, validate);
    attempts.push({ number, durationMs: Math.round(performance.now() - start), ...result });
    if (result.code !== 'timeout') break;
    if (number === 1) await delay(retryDelayMs);
  }
  const { httpStatus, finalUrl, expectedContent, code, reason, pageType } = attempts.at(-1);
  return {
    status: expectedContent ? 'PASS' : 'BLOCKED',
    reason,
    details: { url, httpStatus, finalUrl, expectedContent, code, reason, pageType, attempts },
  };
}

export function homepage(body, url) {
  if (!sitePage(body, url, '/')) return false;
  if (/<title>\s*(?:論壇|论坛)\s*-\s*ESJ\s*Zone\s*<\/title>/i.test(body)) {
    const categories = /<table\b[^>]*class=["'][^"']*\bforum-board\b/.test(body) &&
      /class=["'][^"']*\bforum-desc\b/.test(body) && /href=["'][^"']*\/forum\//.test(body);
    return categories ? { pageType: 'guest-forum' } : { reason: 'The forum home lacks its category table or links' };
  }
  return /href=["'][^"']*\/detail\/\d+\.html/.test(body)
    ? { pageType: 'book-home' } : { reason: 'ESJ Zone page lacks the homepage book-detail links' };
}

function chapterBody(body) {
  const opening = /<div\b[^>]*\bclass=["'][^"']*\bforum-content\b[^"']*["'][^>]*>/i.exec(body);
  if (!opening) return '';
  const start = opening.index + opening[0].length;
  const divs = /<\/?div\b[^>]*>/gi;
  divs.lastIndex = start;
  let depth = 1;
  for (let tag = divs.exec(body); tag; tag = divs.exec(body)) {
    depth += tag[0][1] === '/' ? -1 : 1;
    if (depth === 0) return body.slice(start, tag.index);
  }
  return '';
}

function chapter(body, url) {
  const title = /<title[^>]*>([^<]*)/i.exec(body)?.[1] ?? '';
  if (!sitePage(body, url, guestBook.chapter) || !title.includes(guestBook.title) || !guestBook.chapterTitle.test(title)) return false;
  const content = chapterBody(body).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  if (/\bid\s*=\s*(?:["']oops["']|oops(?=[\s>]))/.test(content)) {
    return { code: 'chapter-unavailable', reason: 'ESJ Zone returned an unavailable or restricted chapter placeholder' };
  }
  const prose = content.replace(/<[^>]*>|&(?:#\w+|\w+);/g, '').match(/[\p{L}\p{N}]/gu);
  return (prose?.length ?? 0) >= 100 || { reason: 'The expected chapter body is missing or lacks substantive text' };
}

export async function checkNetwork(root, check, { site = true, services = true } = {}) {
  const detail = (body, url) => sitePage(body, url, guestBook.detail) &&
    /id=["']chapterList["']/.test(body) && body.includes(guestBook.title) && body.includes(guestBook.chapter);
  const release = (body, url) => {
    if (url.hostname !== 'update.sleazyfork.org') return false;
    try {
      const fields = metadata(body);
      return fields.version?.length === 1 && /^\d+\.\d+\.\d+$/.test(fields.version[0]) &&
        fields.namespace?.[0] === 'https://github.com/Mr-233333/ESJ-Helper';
    } catch { return false; }
  };

  const endpoints = [
    ...(site ? [['N01', 'ESJ Zone guest or book homepage', () => mirrorUrl(guestHost, '/'), homepage, false]] : []),
    ...(services ? [['N05', 'Sleazy Fork update metadata', () => sourceUrl(root, 'src/updates.js', 'RELEASE_META_URL'), release]] : []),
  ];
  const samples = site && withGuestSite(async mirror => {
    const [book, episode] = await Promise.all([
      probe(mirrorUrl(mirror, guestBook.detail), detail),
      probe(mirrorUrl(mirror, guestBook.chapter), chapter),
    ]);
    return { detail: book.details, chapter: episode.details };
  });

  await Promise.all([
    ...(services ? [check('N04', 'Pinned OpenCC Wheel and Brotli dictionary', async () => {
      const resources = await Promise.all([openccData, brotliData].map(spec => probe(spec.sources[0], spec)));
      const failed = resources.find(resource => resource.status !== 'PASS');
      return { ...failed, status: failed ? 'BLOCKED' : 'PASS', details: {
        ...resources[0].details, resources: resources.map(resource => resource.details)
      } };
    })] : []),
    ...endpoints.map(([id, name, url, validate, required]) => check(id, name, () => probe(url(), validate), required)),
    ...(site ? [...[['N03', 'Public guest book detail', 'detail'], ['N06', 'Public guest chapter text', 'chapter']]
      .map(([id, name, key]) => check(id, name, async () => {
        const { selectedMirror, attempts } = await samples;
        const last = attempts.at(-1)[key];
        return {
          status: selectedMirror || last.expectedContent ? 'PASS' : 'BLOCKED',
          reason: last.expectedContent ? undefined : last.reason,
          details: {
            selectedMirror,
            attempts: attempts.flatMap(attempt => attempt[key].attempts.map(result => ({
              url: attempt[key].url, mirror: attempt.mirror, ...result,
            }))),
          },
        };
      })),
    check('N07', 'Public guest samples are available together on one mirror', async () => {
      const { selectedMirror, attempts } = await samples;
      return {
        status: selectedMirror ? 'PASS' : 'BLOCKED',
        reason: selectedMirror ? undefined : 'The configured host did not serve both fixed public pages',
        details: { selectedMirror, mirrorAttempts: attempts.map(({ mirror, reason, durationMs }) => ({ mirror, reason, durationMs })) },
      };
    })] : []),
  ]);
}
