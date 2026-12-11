import { Deflate, deflate } from 'fflate';
import { sleep } from '../../platform/request.js';

// Treat a missing Worker callback (for example, when a manager's CSP blocks
// blob workers) as a worker failure and use cooperative compression afterwards.
const level = 3;
const workerMin = 4 * 1024;
const workerMax = 4 * 1024 * 1024;
const streamBlock = 32 * 1024;

export function checkAbort(signal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException('The operation was aborted', 'AbortError');
}

export function packingCheckpoint(signal) {
  let started = performance.now();
  return function (force = false) {
    checkAbort(signal);
    if (force || performance.now() - started >= 8) {
      return sleep(0).then(() => {
        checkAbort(signal);
        started = performance.now();
      });
    }
  };
}

function workerDeflate(data, signal) {
  return new Promise((resolve, reject) => {
    let stop;
    const timeout = setTimeout(() => {
      stop?.();
      finish(undefined);
    }, 4_000);
    function abort() {
      stop?.();
      finish(undefined, true);
    }
    function finish(result, canceled = false) {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
      if (canceled) reject(signal.reason ?? new DOMException('The operation was aborted', 'AbortError'));
      else resolve(result);
    }
    signal?.addEventListener('abort', abort, { once: true });
    try {
      // Keep the original buffer for STORE fallback. The single worker gets
      // one bounded copy, and fflate transfers the output back.
      stop = deflate(data, { level }, (error, bytes) => finish(error ? null : bytes));
    } catch {
      finish(undefined);
    }
  });
}

export function createCompressor(signal, checkpoint) {
  let useWorker = typeof Worker === 'function';
  return async data => {
    checkAbort(signal);
    if (useWorker && data.length >= workerMin && data.length <= workerMax) {
      const result = await workerDeflate(data, signal);
      checkAbort(signal);
      if (result instanceof Uint8Array) return { parts: [result], size: result.length };
      useWorker = false;
      if (result === null) return null;
    }

    const parts = [];
    let size = 0;
    const stream = new Deflate({ level }, bytes => { parts.push(bytes); size += bytes.length; });
    for (let offset = 0; offset < data.length; offset += streamBlock) {
      const end = Math.min(offset + streamBlock, data.length);
      stream.push(data.subarray(offset, end), end === data.length);
      if (size >= data.length) return null;
      const pause = checkpoint();
      if (pause) await pause;
    }
    return { parts, size };
  };
}

const deflateTypes = new Set([
  'application/xhtml+xml', 'text/html', 'application/xml', 'text/xml',
  'application/oebps-package+xml', 'application/x-dtbncx+xml',
  'text/css', 'text/plain', 'image/svg+xml', 'font/ttf', 'font/otf',
]);

export function shouldDeflate(path, type, strategy) {
  if (path === 'mimetype' || strategy === 'store') return false;
  if (strategy === 'deflate') return true;
  if (type) return deflateTypes.has(type.split(';', 1)[0].trim().toLowerCase());
  return /\.(?:x?html?|xml|opf|ncx|css|txt|svg|ttf|otf)$/i.test(path);
}
