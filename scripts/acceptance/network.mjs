import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { metadata } from './build.mjs';

const mirrors = ['esjzone.one', 'www.esjzone.one', 'esjzone.cc', 'www.esjzone.cc'];
const bookPath = '/detail/1788983302.html';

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

async function probe(url, validate) {
  const details = { url, httpStatus: null, finalUrl: null, expectedContent: false };
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      signal: AbortSignal.timeout(15_000),
    });
    details.httpStatus = response.status;
    details.finalUrl = response.url;
    if (!response.ok || response.headers.get('cf-mitigated') === 'challenge') {
      await response.body?.cancel();
      return {
        status: 'BLOCKED', details,
        reason: response.ok ? 'Challenge page returned by the service' : `HTTP ${response.status}`,
      };
    }
    const body = await limitedText(response);
    const challenge = /<title>[^<]*(?:just a moment|access denied|attention required|request blocked|captcha)/i;
    if (challenge.test(body)) return { status: 'BLOCKED', details, reason: 'Challenge or access restriction page returned' };
    details.expectedContent = Boolean(validate(body, new URL(response.url), response.headers));
    if (!details.expectedContent) return { status: 'BLOCKED', details, reason: 'Response did not match the expected public content' };
    return { status: 'PASS', details };
  } catch (error) {
    return { status: 'BLOCKED', details, reason: error.cause?.code || error.message };
  }
}

export async function checkNetwork(root, check) {
  const home = (body, url) => sitePage(body, url, '/') && /href=["'][^"']*\/detail\/\d+\.html/.test(body);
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
    ['N01', 'ESJ Zone .one homepage', () => 'https://esjzone.one/', home],
    ['N02', 'ESJ Zone .cc homepage', () => 'https://esjzone.cc/', home],
    ['N03', 'Public guest book detail', () => `https://esjzone.one${bookPath}`, detail],
    ['N04', 'OpenCC CDN', () => sourceUrl(root, 'src/conversion/opencc.js', 'OPENCC_URL'), cdn],
    ['N05', 'Sleazy Fork update metadata', () => sourceUrl(root, 'src/updates.js', 'RELEASE_META_URL'), release],
  ];
  await Promise.all(endpoints.map(([id, name, url, validate]) => check(id, name, () => probe(url(), validate))));
}
