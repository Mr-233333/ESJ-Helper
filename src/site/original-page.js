import { chapterRead } from './chapter-network.js';
import { shareRead } from '../platform/abort.js';
import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';

export const readOriginalPage = shareRead(signal => {
  const url = new URL(location.pathname + location.search, location.origin);
  const read = () => readResponse(url, { credentials: 'same-origin', signal }, SAMPLE_TIMEOUT, async response => {
    if (response.url && new URL(response.url).pathname !== url.pathname) throw new Error('Unexpected page URL');
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  });
  return url.pathname.startsWith('/forum/') ? chapterRead(signal, read) : read();
});
