export function checkAbort(signal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
}

// Shared resources can outlive an individual reader.
export function waitWithSignal(promise, signal) {
  if (!signal) return promise;
  return new Promise((resolve, reject) => {
    function abort() {
      signal.removeEventListener('abort', abort);
      try { checkAbort(signal); } catch (error) { reject(error); }
    }
    function finish(settle) {
      return value => {
        signal.removeEventListener('abort', abort);
        if (signal.aborted) abort();
        else settle(value);
      };
    }
    Promise.resolve(promise).then(finish(resolve), finish(reject));
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
  });
}

// Cache successful results and cancel an unsettled fetch when its last reader leaves.
export function shareRead(load, onIdle) {
  let current;
  return async signal => {
    checkAbort(signal);
    if (!current) {
      const controller = new AbortController();
      const entry = { controller, readers: 0, settled: false };
      entry.promise = Promise.resolve().then(() => load(controller.signal)).then(result => {
        entry.settled = true;
        return result;
      }, error => {
        entry.settled = true;
        if (current === entry) current = undefined;
        throw error;
      });
      current = entry;
    }
    const entry = current;
    entry.readers++;
    try {
      return await waitWithSignal(entry.promise, signal);
    } finally {
      if (!--entry.readers && !entry.settled) {
        if (current === entry) current = undefined;
        onIdle?.();
        entry.controller.abort();
      }
    }
  };
}
