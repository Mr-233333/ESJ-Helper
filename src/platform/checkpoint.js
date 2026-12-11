import { checkAbort } from './abort.js';
import { sleep } from './request.js';

export function createCheckpoint(signal) {
  let started = performance.now();
  return function (force = false) {
    checkAbort(signal);
    if (force || performance.now() - started >= 8) {
      return sleep(0, signal).then(() => {
        checkAbort(signal);
        started = performance.now();
      });
    }
  };
}
