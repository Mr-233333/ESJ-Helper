export const SITE_HOSTS = new Set(['www.esjzone.one', 'esjzone.one', 'www.esjzone.cc', 'esjzone.cc']);

// Only catalog links may switch mirrors. A response must already be local.
export function chapterAddress(value) {
  if (typeof value !== 'string' || !value.trim()) return;
  try {
    const url = new URL(value, location.href);
    if (!SITE_HOSTS.has(location.hostname) || !SITE_HOSTS.has(url.hostname) ||
        !['https:', 'http:'].includes(url.protocol) || url.port || url.username || url.password ||
        !/^\/forum\/\d+\/\d+\.html$/.test(url.pathname)) return;
    return location.origin + url.pathname + url.search;
  } catch { /* Malformed catalog entry. */ }
}

// Only a link in an export. Never pass this address to a request.
export function externalAddress(value) {
  try {
    const url = new URL(value, location.href);
    if (!SITE_HOSTS.has(url.hostname) && ['https:', 'http:'].includes(url.protocol) &&
        !url.username && !url.password) return url.href;
  } catch { /* Malformed catalog entry. */ }
}

export function sameChapterResponse(response, expected) {
  if (!response.url) return false;
  const url = new URL(response.url);
  return url.origin === location.origin && chapterAddress(url.href) === expected;
}
