import { getData, dataStatus, retryTime } from './data-cache.js';
import { openccData, brotliData } from './data-sources.js';
import { nativeBrotli } from './brotli.js';

let busy = false;
let schedule;
let current, resource, localWrite;
export function exportBusy(value, usingOpenCC) {
  busy = value;
  if (!busy) schedule?.();
  else if (!usingOpenCC || resource !== openccData) current?.abort();
}

// A single optional local write shares the existing idle slot. Unlike a
// download, it may run offline. Each interested reader can detach separately.
export function deferLocalWrite(write, signal) {
  if (signal?.aborted) return;
  const first = !localWrite;
  localWrite ||= { write, clients: new Set() };
  const job = localWrite;
  job.detach ||= event => {
    job.clients.delete(event.target);
    if (job.clients.size || localWrite !== job) return;
    localWrite = undefined;
    if (resource === job) current.abort();
    schedule?.();
  };
  if (!job.clients.has(signal)) {
    job.clients.add(signal);
    signal?.addEventListener('abort', job.detach, { once: true });
  }
  if (first) schedule?.();
}

export function prepareIdleData() {
  let timer, idle, active, listening = false, away = false, lastInput = 0;
  const eligible = () => !busy && !away && !document.hidden && (localWrite || navigator.onLine !== false);
  const defer = event => {
    if (event.type === 'pagehide') away = true;
    if (event.type === 'pageshow') away = false;
    lastInput = Date.now();
    if (!eligible() || (event.type === 'offline' && resource !== localWrite)) current?.abort();
    schedule();
  };
  const resources = new Set([openccData, brotliData]);
  const wake = ['online', 'offline', 'pageshow', 'pagehide', 'pointerdown', 'keydown'];
  schedule = (delay = 2500) => {
    clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback?.(idle);
    if (!resources.size && !localWrite) {
      listening = false;
      for (const event of wake) window.removeEventListener(event, defer);
      document.removeEventListener('visibilitychange', defer);
      return;
    }
    if (!listening) {
      listening = true;
      for (const event of wake) window.addEventListener(event, defer, { passive: true });
      document.addEventListener('visibilitychange', defer);
    }
    if (!active && eligible()) timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = requestIdleCallback(run);
      else void run();
    }, delay);
  };
  async function run(deadline) {
    if (active || !eligible() || (!resources.size && !localWrite)) return;
    if (deadline?.timeRemaining() < 6 || Date.now() - lastInput < 1800) return schedule();
    const next = localWrite || [...resources].find(spec => retryTime(spec) <= Date.now());
    if (!next) return schedule(Math.max(1000, Math.min(...[...resources].map(retryTime)) - Date.now()));
    active = true;
    resource = next;
    current = new AbortController();
    try {
      if (next === localWrite) {
        await next.write(current.signal);
        return;
      }
      if (next !== brotliData || !await nativeBrotli()) {
        if (dataStatus(next) === 'loading') return;
        await getData(next, current.signal, true);
      }
      resources.delete(next);
    } catch { /* Only the download loader maintains persistent retry times. */ }
    finally {
      if (next === localWrite && !current.signal.aborted) {
        for (const client of next.clients) client?.removeEventListener('abort', next.detach);
        localWrite = undefined;
      }
      resource = current = active = undefined;
      schedule();
    }
  }
  schedule();
}
