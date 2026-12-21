import { charge } from '../debug/session.js';
import { trace } from '../diagnostics.js';
import { checkAbort, waitWithSignal } from './abort.js';

export const CHAPTER_TIMEOUT = 20000;
export const SAMPLE_TIMEOUT = 6000;

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    checkAbort(signal);
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      try { checkAbort(signal); } catch (error) { reject(error); }
    }
    signal?.addEventListener('abort', abort, { once: true });
  });
}

export async function readResponse(url, options, timeout, readBody) {
  const signal = options?.signal;
  checkAbort(signal);
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const saved = charge();
    if (saved) { await saved; checkAbort(signal); }
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { status: response.status, url: response.url, challenge: response.headers?.get('cf-mitigated') === 'challenge' });
    // 保持计时直到正文读完，响应头抵达后正文也可能停住。
    const result = await readBody(response);
    checkAbort(signal);
    return result;
  } catch (error) {
    checkAbort(signal);
    if (controller.signal.aborted) throw Object.assign(new Error('请求超时'), { kind: 'timeout' });
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function imageError(kind, retryable = false) {
  return Object.assign(new Error(kind === 'timeout' ? '图片请求超时' : '图片请求失败'), { kind, retryable });
}

function httpError(status, fields) {
  const error = imageError('http', [408, 429, 500, 502, 503, 504].includes(status));
  error.status = status;
  const after = fields.get('Retry-After');
  if (after && error.retryable) {
    const delay = /^\d+$/.test(after) ? Number(after) * 1000 : Date.parse(after) - Date.now();
    if (delay > 15000) error.retryable = false; // Do not retry ahead of a long server cooldown.
    else if (delay > 0) error.retryAt = Date.now() + delay;
  }
  return error;
}

// One budget per URL, including both transports, partial reads and the
// recovery pass. Time queued behind other images does not consume it.
export function imageBudget() {
  return { remaining: 180000, requests: 64, blockRetry: true };
}

async function timedImage(load, headers, signal, limit, budget, manager) {
  checkAbort(signal);
  if (!budget.requests || budget.remaining <= 0) throw imageError('budget');
  charge();
  budget.requests--;
  if (headers) budget.ranged = true;
  const start = performance.now();
  const controller = new AbortController();
  const hard = Math.min(limit, headers ? 45000 : 90000, budget.remaining);
  let idle;
  const timeout = () => controller.abort(imageError('timeout'));
  const abort = () => controller.abort(signal.reason);
  function arm(ms) {
    clearTimeout(idle);
    if (!controller.signal.aborted) idle = setTimeout(timeout, ms);
  }
  const timer = setTimeout(timeout, hard);
  arm(manager ? 60000 : 20000);
  signal?.addEventListener('abort', abort, { once: true });
  try {
    trace(signal, 'beginRead', 'image');
    return await waitWithSignal(load(headers, controller.signal, (ms = 15000) => arm(ms), hard), controller.signal);
  } catch (error) {
    checkAbort(signal);
    if (controller.signal.aborted) throw imageError('timeout', true);
    throw error;
  } finally {
    clearTimeout(timer);
    clearTimeout(idle);
    signal?.removeEventListener('abort', abort);
    const elapsed = performance.now() - start;
    budget.remaining -= elapsed;
    trace(signal, 'read', 'image', elapsed);
  }
}

function responseFields(response) {
  const fields = new Headers();
  for (const line of (response?.responseHeaders || '').split(/\r?\n/)) {
    const colon = line.indexOf(':');
    const name = line.slice(0, colon).trim();
    if (colon > 0 && /^(content-(length|range|encoding)|etag|last-modified|retry-after)$/i.test(name)) {
      fields.append(name, line.slice(colon + 1).trim());
    }
  }
  return fields;
}

export function imageManager() {
  return typeof GM_xmlhttpRequest === 'function'
    ? GM_xmlhttpRequest
    : typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
      ? GM.xmlHttpRequest.bind(GM)
      : null;
}

function managerImage(url, headers, signal, progress, timeout) {
  const sendRequest = imageManager();
  if (!sendRequest) return Promise.reject(imageError('unsupported'));

  return new Promise((resolve, reject) => {
    checkAbort(signal);
    let request, settled = false, received = 0;
    function finish(settle, value) {
      if (settled) return;
      settled = true;
      signal.removeEventListener('abort', abort);
      settle(value);
    }
    function fail(error) { finish(reject, error); }
    function abort() {
      fail(signal.reason);
      try { request?.abort?.(); } catch {}
    }
    signal.addEventListener('abort', abort, { once: true });
    function failed(error) {
      if (settled) return;
      if (error?.status >= 400) {
        try { fail(httpError(error.status, responseFields(error))); }
        catch { fail(imageError('headers')); }
        return;
      }
      if (error?.name === 'AbortError') return fail(imageError('abort'));
      const detail = error?.message || error?.error || error?.statusText || '';
      if (error?.name === 'TimeoutError' || /timeout|timed out|超时/i.test(detail)) return fail(imageError('timeout', true));
      if (/network|offline|connection|dns|网络/i.test(detail)) return fail(imageError('network', true));
      // Some managers expose response-size limits only as an opaque error.
      fail(imageError('body', true));
    }
    function loaded(response) {
      if (settled) return;
      if (!response?.status) return failed(response);
      try {
        finish(resolve, { status: response.status, image: response.response, fields: responseFields(response), manager: true });
      } catch { fail(imageError('headers')); }
    }
    try {
      request = sendRequest({
        method: 'GET', url, headers, anonymous: true, timeout, responseType: 'blob',
        onprogress(event) {
          if (!settled && Number.isFinite(event?.loaded) && event.loaded > received) {
            received = event.loaded;
            progress();
          }
        },
        onload: loaded, onerror: failed,
        ontimeout: () => fail(imageError('timeout', true)),
        onabort: () => fail(imageError('abort'))
      });
      if (typeof request?.then === 'function') request.then(loaded, failed);
      if (signal.aborted) abort();
    } catch (error) { failed(error); }
  });
}

const chunkSize = 4 * 1024 * 1024;

function validateImage({ status, image, fields, manager, opaqueLength }, partial) {
  if (status >= 400) throw httpError(status, fields);
  if (status !== (partial ? 206 : 200)) throw imageError('range');
  const type = image?.type?.split(';')[0].trim();
  if ((partial || manager) && type && !type.startsWith('image/') && type !== 'application/octet-stream') throw imageError('format');
  const length = fields.get('Content-Length');
  const encoded = fields.has('Content-Encoding') && fields.get('Content-Encoding') !== 'identity';
  if (partial && encoded) throw imageError('range');
  // A CORS response can expose compressed Content-Length but hide Content-Encoding.
  if (!image?.size) throw imageError('body', true);
  if (!encoded && length !== null && Number(length) !== image.size && (partial || !opaqueLength)) {
    throw imageError('truncated', true);
  }
  return image;
}

// The entire sequence occupies one image task. Never restart a partial
// download or accept a full response to If-Range as a continuation.
async function rangedImage(load, signal, budget) {
  const parts = [];
  let start = 0, total, etag, modified;
  do {
    checkAbort(signal);
    const end = Math.min(start + chunkSize, total ?? Infinity) - 1;
    const headers = { Range: 'bytes=' + start + '-' + end };
    const validator = /^"[^"]*"$/.test(etag) ? etag : modified;
    if (validator && (validator === etag || Number.isFinite(Date.parse(validator)))) headers['If-Range'] = validator;
    let response;
    try { response = await load(headers); }
    catch (error) {
      checkAbort(signal);
      if (!start || !budget.blockRetry || error.kind !== 'body') throw error;
      budget.blockRetry = false;
      continue;
    }
    checkAbort(signal);
    const image = validateImage(response, true);
    const { fields } = response;
    const range = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(fields.get('Content-Range'));
    const size = Number(range?.[3]);
    if (!Number.isSafeInteger(size) || size <= start || size > 0xffffffff ||
        Number(range[1]) !== start || Number(range[2]) !== Math.min(end, size - 1)) throw imageError('range');
    if (image.size !== Number(range[2]) - start + 1) throw imageError('truncated', true);
    const tag = fields.get('ETag'), date = fields.get('Last-Modified');
    if (start && (size !== total || tag !== etag || date !== modified)) throw imageError('changed');
    total = size;
    etag = tag;
    modified = date;
    budget.range = true;
    parts.push(image);
    start += image.size;
  } while (start !== total);
  const result = new Blob(parts, { type: parts[0].type });
  if (result.size !== total) throw imageError('range');
  return result;
}

async function readImage(request, signal, timeout, budget, manager) {
  const load = headers => timedImage(request, headers, signal, timeout, budget, manager);
  if (!budget.range) {
    try { return validateImage(await load(), false); }
    catch (error) {
      checkAbort(signal);
      if (error.kind !== 'body') throw error;
    }
  }
  try { return await rangedImage(load, signal, budget); }
  catch (failure) {
    checkAbort(signal);
    failure.ranged = true;
    throw failure;
  }
}

export function requestExternalImage(url, timeout, signal, budget = imageBudget()) {
  return readImage((...args) => managerImage(url, ...args), signal, timeout, budget, true);
}

export function fetchImage(url, options, timeout, budget = imageBudget()) {
  return readImage(async (headers, signal, progress) => {
    let response;
    try { response = await fetch(url, { ...options, headers, signal }); }
    catch { throw imageError('network', true); }
    const { status, headers: fields } = response;
    if (status !== (headers ? 206 : 200)) {
      void response.body?.cancel().catch(() => {});
      if (status >= 400) throw httpError(status, fields);
      throw imageError('range');
    }
    const reader = response.body?.getReader?.();
    const chunks = [];
    let image, received = 0;
    // The fallback blob reader cannot expose incremental progress.
    progress(reader ? 15000 : 60000);
    try {
      if (!reader) image = await response.blob();
      else {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value.byteLength) {
            received += value.byteLength;
            chunks.push(value);
            progress();
          }
        }
        image = new Blob(chunks, { type: fields.get('Content-Type') || '' });
      }
    } catch {
      if (received && received < Number(fields.get('Content-Length'))) throw imageError('truncated', true);
      throw imageError('body', true);
    } finally { reader?.releaseLock(); }
    return { status, fields, image, opaqueLength: response.type === 'cors' };
  }, options.signal, timeout, budget, false);
}
