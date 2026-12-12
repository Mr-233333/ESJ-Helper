import { getData, dataStatus, retryTime } from './data-cache.js';
import { openccData, brotliData } from './data-sources.js';
import { nativeBrotli } from './brotli.js';

let busy = false;
let schedule;
let current, resource;
export function exportBusy(value, usingOpenCC) {
  busy = value;
  if (!busy) schedule?.();
  else if (!usingOpenCC || resource !== openccData) current?.abort();
}

export function prepareIdleData() {
  let timer, idle, active, lastInput = 0;
  const eligible = () => !busy && !document.hidden && navigator.onLine !== false;
  const defer = event => {
    lastInput = Date.now();
    if (!eligible() || event.type === 'pagehide') current?.abort();
    schedule();
  };
  const resources = new Set([openccData, brotliData]);
  const wake = ['online', 'offline', 'pageshow', 'pagehide', 'pointerdown', 'keydown'];
  schedule = (delay = 2500) => {
    clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback?.(idle);
    if (!resources.size) {
      for (const event of wake) window.removeEventListener(event, defer);
      document.removeEventListener('visibilitychange', defer);
    } else if (!active && eligible()) timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = requestIdleCallback(run);
      else void run();
    }, delay);
  };
  async function run(deadline) {
    if (!eligible()) return;
    if (deadline?.timeRemaining() < 6 || Date.now() - lastInput < 1800) return schedule();
    const next = [...resources].find(spec => retryTime(spec) <= Date.now());
    if (!next) return schedule(Math.max(1000, Math.min(...[...resources].map(retryTime)) - Date.now()));
    active = true;
    resource = next;
    current = new AbortController();
    try {
      if (next !== brotliData || !await nativeBrotli()) {
        if (dataStatus(next) === 'loading') return;
        await getData(next, current.signal, true);
      }
      resources.delete(next);
    } catch { /* Persistent retry time is maintained by the shared loader. */ }
    finally {
      resource = current = active = undefined;
      schedule();
    }
  }
  for (const event of wake) window.addEventListener(event, defer, { passive: true });
  document.addEventListener('visibilitychange', defer);
  schedule();
}
