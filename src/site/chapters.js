import { readResponse, sleep, CHAPTER_TIMEOUT } from '../platform/request.js';

const CONCURRENCY = 3;      // 并发抓取章节数
const RETRY = 3;            // 单章最多尝试次数

export async function fetchRaw(ch) {
  for (let i = 0; i < RETRY; i++) {
    try {
      return await readResponse(ch.url, { credentials: 'include' }, CHAPTER_TIMEOUT, response => response.text());
    } catch (e) {
      if (i === RETRY - 1) throw e;
      await sleep(1500 * (i + 1));
    }
  }
}

// 并发池：按顺序返回结果
export async function runPool(chapters, worker, onProgress) {
  const results = new Array(chapters.length);
  let idx = 0, done = 0;
  onProgress(0, chapters.length);
  async function wt() {
    while (true) {
      const cur = idx++;
      if (cur >= chapters.length) return;
      results[cur] = await worker(chapters[cur]);
      done++;
      onProgress(done, chapters.length);
    }
  }
  const n = Math.min(CONCURRENCY, chapters.length);
  await Promise.all(Array.from({ length: n }, () => wt()));
  return results;
}
