import { checkAbort } from './abort.js';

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
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { status: response.status, url: response.url });
    // 保持计时直到正文读完，响应头抵达后正文也可能停住。
    const result = await readBody(response);
    checkAbort(signal);
    return result;
  } catch (error) {
    checkAbort(signal);
    if (controller.signal.aborted) throw new Error('请求超时');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function managerImage(url, timeout, signal, headers) {
  const sendRequest = typeof GM_xmlhttpRequest === 'function'
    ? GM_xmlhttpRequest
    : typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
      ? GM.xmlHttpRequest.bind(GM)
      : null;
  if (!sendRequest) return Promise.reject(new Error('脚本管理器不支持跨域图片请求'));

  return new Promise((resolve, reject) => {
    checkAbort(signal);
    let request;
    let settled = false;
    const timer = setTimeout(() => {
      fail(new Error('图片请求超时'));
      stopRequest();
    }, timeout);
    function finish(settle, value) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      settle(value);
    }
    function fail(error) { finish(reject, error); }
    function stopRequest() {
      // Some managers only return a Promise, or throw if the request already ended.
      try { request?.abort?.(); } catch {}
    }
    function abort() {
      try { checkAbort(signal); } catch (error) { fail(error); }
      stopRequest();
    }
    signal?.addEventListener('abort', abort, { once: true });
    function failed(error) {
      if (error?.name === 'AbortError' || error?.status >= 400) return fail(new Error('图片请求失败'));
      // Managers may report a body limit only as a generic network error.
      fail(Object.assign(new Error('图片响应读取失败'), { bodyError: true }));
    }
    function loaded(response) {
      if (settled) return;
      if (!response?.status) return failed(response);
      try {
        const fields = new Headers();
        for (const line of (response.responseHeaders || '').split(/\r?\n/)) {
          const colon = line.indexOf(':');
          const name = line.slice(0, colon).trim();
          if (colon > 0 && /^(content-(length|range|encoding)|etag|last-modified)$/i.test(name)) {
            fields.append(name, line.slice(colon + 1).trim());
          }
        }
        finish(resolve, { status: response.status, image: response.response, fields, manager: true });
      } catch { fail(new Error('图片响应头异常')); }
    }
    try {
      request = sendRequest({
        method: 'GET',
        url,
        headers,
        anonymous: true,
        timeout,
        responseType: 'blob',
        onload: loaded,
        onerror: failed,
        ontimeout: () => fail(new Error('图片请求超时')),
        onabort: () => fail(new Error('图片请求已取消'))
      });
      if (typeof request?.then === 'function') request.then(loaded, failed);
      if (signal?.aborted) stopRequest();
    } catch (error) {
      if (/too large|size limit|exceed|过大|超出/i.test(error?.message)) failed(error);
      else fail(error);
    }
  });
}

const chunkSize = 4 * 1024 * 1024;

function validateImage({ status, image, fields, manager }, partial) {
  if (status !== (partial ? 206 : 200)) throw new Error('图片请求失败：HTTP ' + status);
  const type = image?.type?.split(';')[0].trim();
  if ((partial || manager) && type && !type.startsWith('image/') && type !== 'application/octet-stream') throw new Error('图床未返回图片数据');
  const length = fields.get('Content-Length');
  const encoded = fields.has('Content-Encoding') && fields.get('Content-Encoding') !== 'identity';
  if (partial && encoded) throw new Error('分块编码异常');
  // A CORS response can expose compressed Content-Length but hide Content-Encoding.
  if (!image?.size || (!encoded && length !== null && Number(length) !== image.size && (partial || manager))) {
    throw Object.assign(new Error('图片响应不完整'), { bodyError: true });
  }
  return image;
}

// The entire sequence occupies one image task. Never restart a partial
// download or accept a full response to If-Range as a continuation.
async function rangedImage(load, signal) {
  const parts = [];
  let start = 0, total, etag, modified, retry = true;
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
      if (!start || !retry || !error.bodyError) throw error;
      retry = false;
      continue;
    }
    checkAbort(signal);
    const image = validateImage(response, true);
    const { fields } = response;
    const range = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(fields.get('Content-Range'));
    const size = Number(range?.[3]);
    if (!Number.isSafeInteger(size) || size <= start || size > 0xffffffff ||
        Number(range[1]) !== start || Number(range[2]) !== Math.min(end, size - 1) ||
        image.size !== Number(range[2]) - start + 1) throw new Error('图片分块不完整');
    const tag = fields.get('ETag'), date = fields.get('Last-Modified');
    if (start && (size !== total || tag !== etag || date !== modified)) throw new Error('图片资源已变化');
    total = size;
    etag = tag;
    modified = date;
    parts.push(image);
    start += image.size;
  } while (start !== total);
  const result = new Blob(parts, { type: parts[0].type });
  if (result.size !== total) throw new Error('图片拼接失败');
  return result;
}

async function readImage(load, signal) {
  try {
    return validateImage(await load(), false);
  } catch (error) {
    checkAbort(signal);
    if (!error.bodyError) throw error;
    try { return await rangedImage(load, signal); }
    catch {
      checkAbort(signal);
      throw Object.assign(new Error('图片分块下载失败'), { ranged: true });
    }
  }
}

export function requestExternalImage(url, timeout, signal) {
  return readImage(headers => managerImage(url, timeout, signal, headers), signal);
}

export function fetchImage(url, options, timeout) {
  return readImage(headers => readResponse(url, { ...options, headers }, timeout, async response => {
    if (headers && response.status !== 206) {
      void response.body?.cancel().catch(() => {});
      throw new Error('图片分块请求失败');
    }
    try {
      return { status: response.status, fields: response.headers, image: await response.blob() };
    } catch {
      throw Object.assign(new Error('图片响应读取失败'), { bodyError: true });
    }
  }), options.signal);
}
