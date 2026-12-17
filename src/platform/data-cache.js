import { trace } from '../diagnostics.js';
import { checkAbort, waitWithSignal } from './abort.js';
import { inspectRecord, putVerified, readVerified, removeRecord } from './public-store.js';
import { downloadData } from './data-sources.js';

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

export function inspectData(spec, signal) {
  const key = keyOf(spec);
  const bytes = memory.get(key)?.bytes;
  return bytes ? { status: 'memory', bytes } : inspectRecord(key, spec, signal);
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
  const stored = await readVerified(key, spec, signal);
  if (stored.status === 'hit') {
    const state = metadata(key);
    if (state.failures) save(key, { source: state.source });
    return { bytes: stored.bytes, status: 'cached' };
  }
  if (stored.status === 'corrupt') await removeRecord(key, signal);
  checkAbort(signal);
  const { bytes, source } = await downloadData(spec, metadata(key).source, job);
  checkAbort(signal);
  save(key, { source });
  return { bytes, status: await putVerified(key, bytes, signal) ? 'cached' : 'memory' };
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
  if (memory.has(key)) {
    trace(signal, 'dependency', spec.id, 'memory', 0);
    return memory.get(key).bytes;
  }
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
  try {
    const bytes = await waitWithSignal(job.promise, signal);
    trace(signal, 'dependency', spec.id, memory.get(key)?.status, job.attempts);
    return bytes;
  } catch (error) {
    if (!signal?.aborted) trace(signal, 'dependency', spec.id, 'failed', job.attempts);
    throw error;
  } finally {
    if (!--job.clients && pending.get(key) === job) {
      pending.delete(key);
      job.controller.abort();
    }
  }
}
