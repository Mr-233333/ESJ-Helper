import { checkAbort, waitWithSignal } from './abort.js';
import { downloadData, verifyData } from './data-sources.js';

const keyOf = spec => ['esj', spec.id, spec.version, spec.format, spec.sha].join(':');
const memory = new Map();
const pending = new Map();
const localOnly = new Map();
const backoff = [1, 5, 15, 30, 60];

function metadata(key) {
  if (localOnly.has(key)) return localOnly.get(key);
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
function save(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    localOnly.delete(key);
  } catch { localOnly.set(key, state); }
}

// Bound blocked upgrades and stalled private-mode transactions. A missing or
// unwritable store must never prevent use of a verified in-memory resource.
function storage(key, op, bytes) {
  return new Promise(resolve => {
    let db, tx, ended;
    function finish(result) {
      ended = true;
      clearTimeout(timer);
      db?.close();
      resolve(result);
    }
    const timer = setTimeout(() => {
      try { tx?.abort(); } catch { /* Already closed. */ }
      finish();
    }, 600);
    try {
      const request = indexedDB.open('esj-public-data', 1);
      request.onerror = request.onblocked = () => finish();
      request.onupgradeneeded = () => request.result.createObjectStore('data');
      request.onsuccess = () => {
        db = request.result;
        if (ended) return db.close();
        try {
          tx = db.transaction('data', op === 'get' ? 'readonly' : 'readwrite');
          const store = tx.objectStore('data');
          const result = op === 'put' ? store.put(bytes, key) : store[op](key);
          tx.oncomplete = () => finish(result.result);
          tx.onabort = () => finish();
        } catch { finish(); }
      };
    } catch { finish(); }
  });
}

export function dataStatus(spec) {
  const key = keyOf(spec);
  return memory.get(key)?.status ?? (pending.has(key) ? 'loading' : metadata(key).failures ? 'failed' : 'empty');
}

export function retryTime(spec) {
  const time = metadata(keyOf(spec)).nextRetryAt;
  return Number.isFinite(time) && time <= Date.now() + 65 * 60000 ? time : 0;
}

async function obtain(spec, key, job) {
  const { signal } = job.controller;
  const stored = await storage(key, 'get');
  checkAbort(signal);
  if (stored !== undefined) {
    try {
      const bytes = await verifyData(spec, stored);
      const state = metadata(key);
      if (!signal.aborted && state.failures) save(key, { source: state.source });
      return { bytes, status: 'cached' };
    } catch { await storage(key, 'delete'); }
  }
  checkAbort(signal);
  const { bytes, source } = await downloadData(spec, metadata(key).source, job);
  checkAbort(signal);
  save(key, { source });
  return { bytes, status: await storage(key, 'put', bytes) === key ? 'cached' : 'memory' };
}

async function load(spec, key, job) {
  const signal = job.controller.signal;
  const deadline = setTimeout(() => job.controller.abort(), 12000);
  const read = () => obtain(spec, key, job);
  try {
    let task;
    // Web Locks are released when the page disappears. Never queue forever
    // behind a suspended tab or a stale lock.
    if (globalThis.navigator?.locks?.request) {
      const lock = new AbortController();
      const limit = setTimeout(() => lock.abort(), 1400);
      const cancel = () => lock.abort();
      signal.addEventListener('abort', cancel, { once: true });
      let entered = false;
      try {
        task = navigator.locks.request(key, { signal: lock.signal }, () => {
          entered = true;
          clearTimeout(limit);
          return waitWithSignal(read(), signal);
        }).catch(error => {
          if (entered || signal.aborted) throw error;
          return read();
        }).finally(() => {
          clearTimeout(limit);
          signal.removeEventListener('abort', cancel);
        });
      } catch { clearTimeout(limit); }
    }
    const result = await waitWithSignal(task ?? read(), signal);
    checkAbort(signal);
    memory.set(key, result);
    return result.bytes;
  } catch (error) {
    if (job.clients && pending.get(key) === job) {
      const { source, failures } = metadata(key);
      const index = Number.isInteger(failures) && failures > 0 ? Math.min(failures, backoff.length - 1) : 0;
      save(key, { source, failures: index + 1, nextRetryAt: Date.now() + backoff[index] * 60000 + Math.random() * 3000 });
    }
    throw error;
  } finally {
    clearTimeout(deadline);
    if (pending.get(key) === job) pending.delete(key);
  }
}

export async function getData(spec, signal, background = false) {
  checkAbort(signal);
  const key = keyOf(spec);
  if (memory.has(key)) return memory.get(key).bytes;
  let job = pending.get(key);
  if (!job) {
    job = { controller: new AbortController(), clients: 0, foreground: !background };
    pending.set(key, job);
    job.promise = load(spec, key, job);
  } else if (!background && !job.foreground) {
    job.foreground = true;
    job.promote?.();
  }
  job.clients++;
  try { return await waitWithSignal(job.promise, signal); }
  finally {
    if (!--job.clients && pending.get(key) === job) {
      pending.delete(key);
      job.controller.abort();
    }
  }
}
