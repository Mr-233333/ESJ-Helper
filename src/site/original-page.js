import { chapterRead } from './chapter-network.js';
import { shareRead } from '../platform/abort.js';
import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';
import { inspectChapter } from './chapter-status.js';

let current;
let generation = 0;
window.addEventListener('pagehide', () => { generation++; current = undefined; });

export function pageContext() {
  return [generation, location.origin, location.pathname, location.search,
    Boolean(document.querySelector('a[href*="/my/logout"]'))].join('|');
}

export function discardOriginalPage(page) {
  if (current?.page === page) current = undefined;
}

export function readOriginalPage(signal, priority = 'auto', timeout = SAMPLE_TIMEOUT) {
  const key = pageContext();
  // A debug step cannot inherit an idle reader's shorter deadline.
  // Keep settled pages and ordinary consumers on the shared path.
  if (current?.key !== key || (!current.page && timeout > current.timeout)) {
    const url = new URL(location.pathname + location.search, location.origin);
    const entry = { key, timeout };
    entry.read = shareRead(async reader => {
      const read = () => readResponse(url, { credentials: 'same-origin', signal: reader, priority }, timeout, async response => {
        if (response.url && new URL(response.url).href !== url.href) throw new Error('Unexpected page URL');
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (key !== pageContext() || (url.pathname.startsWith('/detail/') &&
            (response.status !== 200 || response.headers.get('cf-mitigated') === 'challenge' ||
            ['restricted', 'login', 'request-error'].includes(inspectChapter(page).state)))) {
          throw new Error('Original page unavailable');
        }
        entry.page = page;
        return page;
      });
      try { return await (url.pathname.startsWith('/forum/') ? chapterRead(reader, read) : read()); }
      catch (error) {
        if (current === entry && !reader.aborted) current = undefined;
        throw error;
      }
    }, () => { if (current === entry) current = undefined; });
    current = entry;
  }
  return current.read(signal);
}
