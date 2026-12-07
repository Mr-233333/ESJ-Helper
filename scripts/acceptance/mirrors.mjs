export const guestBook = {
  title: '雨狐小姐的日常',
  author: '明太子沙律',
  detail: '/detail/1788983302.html',
  chapter: '/forum/1788983302/580517.html',
  chapterTitle: /第五[話话]/,
};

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

export async function withGuestMirror(visit) {
  const attempts = [];
  for (const mirror of mirrors) {
    const start = performance.now();
    const { detail, chapter, ...session } = await visit(mirror);
    const pages = [detail, chapter];
    const finalMirrors = pages.map(page => page.finalUrl && mirrorOf(new URL(page.finalUrl).hostname));
    const complete = pages.every(page => page.expectedContent) && finalMirrors[0] && finalMirrors[0] === finalMirrors[1];
    const reason = complete ? undefined : pages.filter(page => !page.expectedContent)
      .map(page => page.reason).join(' / ') || 'Public detail and chapter did not resolve to the same mirror';
    attempts.push({ mirror, detail, chapter, reason, durationMs: Math.round(performance.now() - start) });
    if (complete) return { selectedMirror: finalMirrors[0], attempts, ...session };
  }
  return { selectedMirror: null, attempts };
}
