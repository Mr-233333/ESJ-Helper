import { setTimeout as delay } from 'node:timers/promises';

export const guestBook = {
  title: '雨狐小姐的日常',
  author: '明太子沙律',
  detail: '/detail/1788983302.html',
  chapter: '/forum/1788983302/580517.html',
  chapterTitle: /第五[話话]/,
};

export const downloadChapters = [
  { path: guestBook.chapter, title: /第五[話话]/, simplified: '第五话：情债2' },
  { path: '/forum/1788983302/580652.html', title: /第六[話话]/, simplified: '第六话：情债3' },
];

const mirrors = ['esjzone.one', 'esjzone.cc'];
export const mirrorOf = hostname => mirrors.find(host => hostname === host || hostname === 'www.' + host);
export const mirrorUrl = (mirror, path) => 'https://' + (mirror === 'esjzone.cc' ? 'www.' : '') + mirror + path;

export function accessIssue(status, final, { challenge, title = '' } = {}) {
  if (challenge || /just a moment|access denied|attention required|request blocked|captcha/i.test(title)) {
    return { code: 'challenge', reason: 'Challenge or access restriction page returned' };
  }
  if (status === 408 || status === 504) return { code: 'timeout', reason: 'HTTP request or gateway timeout' };
  if (status < 200 || status >= 300) return { code: 'http', reason: 'Unexpected HTTP status ' + status };
  if (mirrorOf(final.hostname) && /^\/my\/login(?:\/|$)/.test(final.pathname)) {
    return { code: 'login-required', reason: 'Redirected to the ESJ Zone login page' };
  }
}

export function publicAddress(value) {
  const url = new URL(value);
  return url.origin + url.pathname;
}

export const retryDelayMs = 5_000;

const temporaryFailures = new Set([
  'timeout', 'site-content-timeout', 'site-startup-timeout',
  'net::ERR_TIMED_OUT', 'net::ERR_CONNECTION_TIMED_OUT', 'net::ERR_CONNECTION_RESET',
]);

export async function withGuestMirror(visit, pagesToVerify = ['detail', 'chapter'], { retry = false } = {}) {
  const attempts = [];
  let retried = false;
  for (let index = 0; index < mirrors.length;) {
    const mirror = mirrors[index];
    const start = performance.now();
    const number = attempts.length + 1;
    const { session, discard, ...observations } = await visit(mirror, number);
    const pages = pagesToVerify.map(key => observations[key]);
    const finalMirrors = pages.map(page => page.finalUrl && mirrorOf(new URL(page.finalUrl).hostname));
    const complete = finalMirrors[0] && pages.every((page, index) =>
      page.expectedContent && finalMirrors[index] === finalMirrors[0]);
    const failures = pages.filter(page => !page.expectedContent);
    const reason = complete ? undefined : failures.map(page => page.reason).join(' / ') ||
      'The public pages did not resolve to the same mirror';
    attempts.push({ number, mirror, ...observations, reason, durationMs: Math.round(performance.now() - start) });
    if (complete) return { selectedMirror: finalMirrors[0], attempts, ...session };
    await discard?.();
    const transient = failures.some(page => temporaryFailures.has(page.code)) &&
      failures.every(page => temporaryFailures.has(page.code) || page.code === 'dependency');
    if (retry && !retried && transient) {
      retried = true;
      attempts.at(-1).next = 'retry after 5 seconds';
      await delay(retryDelayMs);
    } else {
      if (index + 1 < mirrors.length) attempts.at(-1).next = 'fallback mirror';
      index++;
    }
  }
  return { selectedMirror: null, attempts };
}
