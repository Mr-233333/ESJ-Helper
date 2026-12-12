import { checkAbort } from './abort.js';
import { verifyData } from './data-sources.js';

// A transaction, including opening the database, gets a single time budget.
// Neither a late open nor a request's success can stand in for a commit.
function transact(mode, issue, signal, budget = 600) {
  checkAbort(signal);
  return new Promise(resolve => {
    let db, tx, ended = false;
    function finish(status = 'unavailable', value) {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      db?.close();
      resolve({ status, value });
    }
    function stop(status) {
      try { tx?.abort(); } catch { /* Already inactive. */ }
      finish(status);
    }
    const cancel = () => stop('cancelled');
    const timer = setTimeout(() => stop('timeout'), budget);
    signal?.addEventListener('abort', cancel, { once: true });
    try {
      const request = indexedDB.open('esj-public-data', 1);
      request.onerror = request.onblocked = () => finish();
      request.onupgradeneeded = () => {
        if (ended) request.transaction.abort();
        else request.result.createObjectStore('data');
      };
      request.onsuccess = () => {
        db = request.result;
        if (ended) return db.close();
        try {
          tx = db.transaction('data', mode);
          const result = issue(tx.objectStore('data'));
          tx.oncomplete = () => finish('complete', result.result);
          tx.onabort = () => finish();
        } catch { stop('unavailable'); }
      };
    } catch { finish(); }
  });
}

export async function readVerified(key, spec, signal, budget) {
  const { status, value } = await transact('readonly', store => store.get(key), signal, budget);
  checkAbort(signal);
  if (status !== 'complete') return { status };
  if (value === undefined) return { status: 'missing' };
  try {
    const bytes = await verifyData(spec, value);
    checkAbort(signal);
    return { status: 'hit', bytes };
  } catch {
    checkAbort(signal);
    return { status: 'corrupt' };
  }
}

export function removeRecord(key, signal) {
  return transact('readwrite', store => store.delete(key), signal);
}

// Callers supply the exact bytes that passed verifyData, never page metadata.
export async function putVerified(key, bytes, signal, prune) {
  const result = await transact('readwrite', store => {
    prune?.(store);
    return store.put(bytes, key);
  }, signal);
  checkAbort(signal);
  return result.status === 'complete' && result.value === key;
}
