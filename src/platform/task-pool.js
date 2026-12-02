export function createTaskPool(getConcurrency) {
  const pending = [];
  let active = 0;

  function startNext() {
    while (pending.length && active < getConcurrency()) {
      active++;
      pending.shift()();
    }
  }

  return task => new Promise((resolve, reject) => {
    pending.push(async () => {
      try {
        resolve(await task());
      } catch (error) {
        reject(error);
      } finally {
        active--;
        startNext();
      }
    });
    startNext();
  });
}

export function runPool(items, runTask, worker, onProgress) {
  let done = 0;
  onProgress(done, items.length);
  return Promise.all(items.map(item => runTask(async () => {
    const result = await worker(item);
    onProgress(++done, items.length);
    return result;
  })));
}
