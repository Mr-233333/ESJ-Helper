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

export function requestExternalImage(url, timeout, signal) {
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
    function loaded(response) {
      if (settled) return;
      if (response.status < 200 || response.status >= 300) {
        fail(new Error('图片请求失败：HTTP ' + response.status));
        return;
      }
      const image = response.response;
      const mediaType = image?.type?.split(';')[0].trim();
      if (!image?.size || (mediaType && !mediaType.startsWith('image/') && mediaType !== 'application/octet-stream')) {
        fail(new Error('图床未返回图片数据'));
        return;
      }
      finish(resolve, image);
    }
    try {
      request = sendRequest({
        method: 'GET',
        url,
        anonymous: true,
        timeout,
        responseType: 'blob',
        onload: loaded,
        onerror: () => fail(new Error('图片请求失败')),
        ontimeout: () => fail(new Error('图片请求超时')),
        onabort: () => fail(new Error('图片请求已取消'))
      });
      if (typeof request?.then === 'function') request.then(loaded, fail);
      if (signal?.aborted) stopRequest();
    } catch (error) {
      fail(error);
    }
  });
}
