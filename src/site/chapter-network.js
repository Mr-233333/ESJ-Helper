import { checkAbort, waitWithSignal } from '../platform/abort.js';

// Count only outstanding network reads. A chapter waiting for a password may
// hold a pool slot, but must never wait for that slot to be released.
let readers = 0;
let drained;
let exclusive;

export async function chapterRead(signal, read) {
  while (exclusive) await waitWithSignal(exclusive, signal);
  checkAbort(signal);
  readers++;
  try { return await read(); }
  finally {
    if (!--readers) {
      drained?.();
      drained = undefined;
    }
  }
}

export function withChapterContext(signal, authorize) {
  // Reserve the lane synchronously, before the first await. Subsequent locks
  // queue behind this one without allowing a queued reader in between.
  const ready = exclusive ?? (readers ? new Promise(resolve => { drained = resolve; }) : Promise.resolve());
  const current = ready.then(() => {
    checkAbort(signal);
    return authorize();
  });
  const release = () => { if (exclusive === barrier) exclusive = undefined; };
  const barrier = exclusive = current.then(release, release);
  return waitWithSignal(current, signal);
}
