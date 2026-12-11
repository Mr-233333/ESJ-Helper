import { checkAbort } from '../platform/abort.js';
import { readResponse, sleep, CHAPTER_TIMEOUT } from '../platform/request.js';

const RETRY = 3;            // 单章最多尝试次数

export async function fetchRaw(ch, signal) {
  for (let i = 0; i < RETRY; i++) {
    try {
      return await readResponse(ch.url, { credentials: 'include', signal }, CHAPTER_TIMEOUT, response => response.text());
    } catch (e) {
      checkAbort(signal);
      if (i === RETRY - 1) throw e;
      await sleep(1500 * (i + 1), signal);
    }
  }
}
