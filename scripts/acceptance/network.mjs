import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { metadata } from './build.mjs';

const mirrors = ['esjzone.one', 'www.esjzone.one', 'esjzone.cc', 'www.esjzone.cc'];
const bookPath = '/detail/1788983302.html';
const chapterPath = '/forum/1788983302/580517.html';

function sourceUrl(root, path, constant) {
  const text = readFileSync(join(root, path), 'utf8');
  const match = new RegExp(`^const ${constant} = '(https://[^']+)';$`, 'm').exec(text);
  if (!match) throw new Error(`Missing HTTPS ${constant} in ${path}`);
  return match[1];
}

function sitePage(body, url, path) {
  return mirrors.includes(url.hostname) && url.pathname === path &&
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
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      signal: AbortSignal.timeout(15_000),
    });
    details.httpStatus = response.status;
    details.finalUrl = response.url;
    if (!response.ok || response.headers.get('cf-mitigated') === 'challenge') {
      await response.body?.cancel().catch(() => {});
      if (response.headers.get('cf-mitigated') === 'challenge') {
        return blocked('challenge', 'Cloudflare marked the response as a challenge');
      }
      if ([408, 504].includes(response.status)) return blocked('timeout', 'HTTP request or gateway timeout');
      return blocked('http', 'Unexpected HTTP status');
    }
    const body = await limitedText(response);
    const final = new URL(response.url);
    const challenge = /<title>[^<]*(?:just a moment|access denied|attention required|request blocked|captcha)/i;
    if (challenge.test(body)) return blocked('challenge', 'Challenge or access restriction page returned');
    if (mirrors.includes(final.hostname) && /^\/my\/login(?:\/|$)/.test(final.pathname)) {
      return blocked('login-required', 'Redirected to the ESJ Zone login page');
    }
    const result = validate(body, final, response.headers);
    if (result !== true) {
      return blocked(result?.code ?? 'unexpected-content', result?.reason ?? 'Response did not match the expected public content');
    }
    return { ...details, expectedContent: true };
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
  }
  const { httpStatus, finalUrl, expectedContent, code, reason } = attempts.at(-1);
  return {
    status: expectedContent ? 'PASS' : 'BLOCKED',
    reason,
    details: { url, httpStatus, finalUrl, expectedContent, code, attempts },
  };
}

function homepage(body, url) {
  if (!sitePage(body, url, '/')) return false;
  if (/<title>\s*(?:論壇|论坛)\s*-\s*ESJ\s*Zone\s*<\/title>/i.test(body)) {
    return { code: 'forum-instead-of-home', reason: 'The root URL served the ESJ Zone forum index instead of the homepage' };
  }
  return /href=["'][^"']*\/detail\/\d+\.html/.test(body) ||
    { reason: 'ESJ Zone page lacks the homepage book-detail links' };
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
  if (!sitePage(body, url, chapterPath) || !/<title>[^<]*雨狐小姐的日常[^<]*<\/title>/.test(body)) return false;
  const content = chapterBody(body).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  if (/\bid\s*=\s*(?:["']oops["']|oops(?=[\s>]))/.test(content)) {
    return { code: 'chapter-unavailable', reason: 'ESJ Zone returned an unavailable or restricted chapter placeholder' };
  }
  const prose = content.replace(/<[^>]*>|&(?:#\w+|\w+);/g, '').match(/[\p{L}\p{N}]/gu);
  return (prose?.length ?? 0) >= 100 || { reason: 'The expected chapter body is missing or lacks substantive text' };
}

export async function checkNetwork(root, check) {
  const detail = (body, url) => sitePage(body, url, bookPath) &&
    /id=["']chapterList["']/.test(body) && /雨狐小姐的日常/.test(body) && /\/forum\/1788983302\/\d+\.html/.test(body);
  const cdn = (body, url, headers) => {
    if (url.hostname !== 'cdn.jsdelivr.net' || !/javascript/.test(headers.get('content-type') ?? '') ||
        !body.includes('OpenCC=') || !body.includes('ConverterFactory')) return false;
    try { new Script(body); return true; } catch { return false; }
  };
  const release = (body, url) => {
    if (url.hostname !== 'update.sleazyfork.org') return false;
    try {
      const fields = metadata(body);
      return fields.version?.length === 1 && /^\d+\.\d+\.\d+$/.test(fields.version[0]) &&
        fields.namespace?.[0] === 'https://github.com/Mr-233333/ESJ-Helper';
    } catch { return false; }
  };

  const endpoints = [
    ['N01', 'ESJ Zone .one homepage', () => 'https://esjzone.one/', homepage, false],
    ['N02', 'ESJ Zone .cc homepage', () => 'https://esjzone.cc/', homepage, false],
    ['N03', 'Public guest book detail', () => `https://esjzone.one${bookPath}`, detail],
    ['N04', 'OpenCC CDN', () => sourceUrl(root, 'src/conversion/opencc.js', 'OPENCC_URL'), cdn],
    ['N05', 'Sleazy Fork update metadata', () => sourceUrl(root, 'src/updates.js', 'RELEASE_META_URL'), release],
    ['N06', 'Public guest chapter text', () => 'https://esjzone.one' + chapterPath, chapter],
  ];
  await Promise.all(endpoints.map(([id, name, url, validate, required]) => check(id, name, () => probe(url(), validate), required)));
}
