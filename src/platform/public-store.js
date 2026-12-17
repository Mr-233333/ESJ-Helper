import { checkAbort } from './abort.js';
import { verifyData } from './data-sources.js';

export function storageFailure(error) {
  return ['SecurityError', 'NotAllowedError'].includes(error?.name) ? 'denied' : 'unknown';
}

// A transaction, including opening the database, gets a single time budget.
// Neither a late open nor a request's success can stand in for a commit.
function transact(mode, issue, signal, budget = 600, inspect = false) {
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
      const request = inspect ? indexedDB.open('esj-public-data') : indexedDB.open('esj-public-data', 1);
      request.onerror = () => finish(inspect ? storageFailure(request.error) : undefined);
      request.onblocked = () => finish();
      request.onupgradeneeded = () => {
        if (ended || inspect) request.transaction.abort();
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
        } catch (error) { stop(inspect ? storageFailure(error) : 'unavailable'); }
      };
    } catch (error) { finish(inspect ? storageFailure(error) : undefined); }
  });
}

// An ordinary open may create or upgrade the database. In inspection mode
// enumerate first, never request a version and abort any creation race.
export async function inspectRecord(key, spec, signal) {
  try {
    if (!indexedDB.databases || !crypto.subtle) return { status: 'unknown' };
    const databases = await indexedDB.databases();
    checkAbort(signal);
    if (!databases.some(db => db.name === 'esj-public-data')) return { status: 'missing' };
    const result = await readVerified(key, spec, signal, 1200, true);
    return ['hit', 'missing', 'corrupt', 'denied'].includes(result.status) ? result : { status: 'unknown' };
  } catch (error) {
    checkAbort(signal);
    return { status: storageFailure(error) };
  }
}

export async function readVerified(key, spec, signal, budget, inspect = false) {
  const { status, value } = await transact('readonly', store => store.get(key), signal, budget, inspect);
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
