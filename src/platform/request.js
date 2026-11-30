export const CHAPTER_TIMEOUT = 20000;
export const SAMPLE_TIMEOUT = 6000;

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

export async function readResponse(url, options, timeout, readBody) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    // 保持计时直到正文读完，响应头抵达后正文也可能停住。
    return await readBody(response);
  } catch (error) {
    if (controller.signal.aborted) throw new Error('请求超时');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function requestExternalImage(url, timeout) {
  const sendRequest = typeof GM_xmlhttpRequest === 'function'
    ? GM_xmlhttpRequest
    : typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
      ? GM.xmlHttpRequest.bind(GM)
      : null;
  if (!sendRequest) return Promise.reject(new Error('脚本管理器不支持跨域图片请求'));

  return new Promise((resolve, reject) => {
    let request;
    const timer = setTimeout(() => {
      reject(new Error('图片请求超时'));
      request?.abort?.();
    }, timeout);
    function fail(error) {
      clearTimeout(timer);
      reject(error);
    }
    function loaded(response) {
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
      clearTimeout(timer);
      resolve(image);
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
    } catch (error) {
      fail(error);
    }
  });
}
