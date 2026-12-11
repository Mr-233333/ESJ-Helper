import { shareRead } from '../platform/abort.js';
import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';

export const readOriginalPage = shareRead(signal => {
  const url = new URL(location.pathname + location.search, location.origin);
  return readResponse(url, { credentials: 'same-origin', signal }, SAMPLE_TIMEOUT, async response => {
    if (response.url && new URL(response.url).pathname !== url.pathname) throw new Error('Unexpected page URL');
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  });
});
