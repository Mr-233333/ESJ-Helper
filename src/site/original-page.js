import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';

let originalPage;

export function readOriginalPage() {
  const url = new URL(location.pathname + location.search, location.origin);
  originalPage ||= readResponse(url, { credentials: 'same-origin' }, SAMPLE_TIMEOUT, async response => {
    if (response.url && new URL(response.url).pathname !== url.pathname) throw new Error('Unexpected page URL');
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  }).catch(error => {
    originalPage = undefined;
    throw error;
  });
  return originalPage;
}
