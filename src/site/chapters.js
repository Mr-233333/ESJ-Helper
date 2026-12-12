import { chapterRead } from './chapter-network.js';
import { checkAbort } from '../platform/abort.js';
import { readResponse, sleep, CHAPTER_TIMEOUT } from '../platform/request.js';
import { inspectChapter } from './chapter-status.js';

const RETRY = 3;            // 单章最多尝试次数
const chapterErrors = {
  locked: '章节需要密码',
  login: '章节需要登录',
  restricted: '章节访问受限',
  missing: '未找到正文'
};

function chapterError(state, error) {
  const reason = chapterErrors[state];
  if (reason) return Object.assign(new Error(reason + (error ? '（' + error.message + '）' : '')), { state });
  return Object.assign(error ?? new Error('章节请求失败'), { state: 'request-error' });
}

export async function fetchChapter(ch, signal, gate) {
  // Only retry request failures. A returned lock, login page, or empty body is decisive.
  for (let i = 0; i < RETRY; i++) {
    let page, response;
    try {
      [page, response] = await chapterRead(signal, () => readResponse(ch.url, { credentials: 'include', signal }, CHAPTER_TIMEOUT,
        async result => [new DOMParser().parseFromString(await result.text(), 'text/html'), result]));
    } catch (error) {
      checkAbort(signal);
      const { state } = inspectChapter(null, { status: error.status, url: error.url });
      if (state === 'login' || state === 'restricted' || i === RETRY - 1) throw chapterError(state, error);
      await sleep(1500 * (i + 1), signal);
      continue;
    }
    const { state, body } = inspectChapter(page, {
      status: response.status, url: response.url, challenge: response.headers?.get('cf-mitigated') === 'challenge'
    });
    if (state !== 'readable' && state !== 'locked') throw chapterError(state);
    if (response.url && new URL(response.url).pathname !== new URL(ch.url, location.href).pathname) {
      throw chapterError('missing');
    }
    if (state === 'locked') {
      if (!gate || response.url !== ch.url) throw chapterError(state);
      return gate.unlock(ch, body);
    }
    return body;
  }
}
