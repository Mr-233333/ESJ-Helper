import { checkAbort } from './abort.js';

export function createTaskPool(getConcurrency) {
  const pending = [];
  let active = 0;

  function startNext() {
    while (pending.length && active < getConcurrency()) {
      active++;
      pending.shift()();
    }
  }

  return (task, signal) => new Promise((resolve, reject) => {
    checkAbort(signal);
    function abort() {
      const i = pending.indexOf(start);
      if (i >= 0) pending.splice(i, 1);
      try { checkAbort(signal); } catch (error) { reject(error); }
    }
    async function start() {
      signal?.removeEventListener('abort', abort);
      try {
        checkAbort(signal);
        resolve(await task());
      } catch (error) {
        reject(error);
      } finally {
        active--;
        startNext();
      }
    }
    pending.push(start);
    signal?.addEventListener('abort', abort, { once: true });
    startNext();
  });
}

export async function runPool(items, runTask, worker, onProgress, signal) {
  let done = 0;
  checkAbort(signal);
  onProgress(done, items.length);
  const results = await Promise.allSettled(items.map((item, index) => runTask(async () => {
    checkAbort(signal);
    const result = await worker(item, index);
    checkAbort(signal);
    onProgress(++done, items.length);
    return result;
  }, signal)));
  const failure = results.find(result => result.status === 'rejected');
  if (failure) throw failure.reason;
  return results.map(result => result.value);
}
