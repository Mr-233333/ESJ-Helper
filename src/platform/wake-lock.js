import { trace } from '../diagnostics.js';
// The export signal covers preparation and password prompts as well as transfer.
// A request cannot be aborted, so retire stale sentinels when they arrive.
export function keepScreenAwake(signal) {
  let manager;
  try { manager = navigator.wakeLock; } catch { return; }
  if (!manager?.request || signal.aborted) return;
  let held, pending = false, revision = 0, retry;

  async function release(lock) {
    try { await lock.release(); } catch { /* Already released by the system. */ }
  }

  function suspend() {
    revision++;
    clearTimeout(retry);
    retry = undefined;
    if (held) {
      const lock = held;
      held = undefined;
      trace(signal, 'wake', 'released');
      void release(lock);
    }
  }

  async function acquire() {
    if (signal.aborted || document.hidden || pending || held || retry !== undefined) return;
    const request = revision;
    pending = true;
    trace(signal, 'wake', 'requesting');
    try {
      const lock = await manager.request('screen');
      if (request !== revision || document.hidden || signal.aborted) {
        await release(lock);
      } else if (!lock.released) {
        held = lock;
        trace(signal, 'wake', 'held');
        lock.addEventListener('release', () => {
          if (held !== lock) return;
          held = undefined;
          trace(signal, 'wake', 'released');
          // Do not spin synchronously if the OS revokes a newly granted lock.
          if (!document.hidden && !signal.aborted) {
            retry = setTimeout(() => {
              retry = undefined;
              void acquire();
            }, 2000);
          }
        }, { once: true });
      }
    } catch { trace(signal, 'wake', 'denied'); }
    finally {
      pending = false;
      if (request !== revision) void acquire();
    }
  }

  function visibility() {
    if (document.hidden) suspend();
    else void acquire();
  }

  document.addEventListener('visibilitychange', visibility);
  signal.addEventListener('abort', () => {
    document.removeEventListener('visibilitychange', visibility);
    suspend();
  }, { once: true });
  void acquire();
}
