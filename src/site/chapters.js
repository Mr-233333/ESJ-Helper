import { trace } from '../diagnostics.js';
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

export async function fetchChapter(ch, signal, gate, slot) {
  // Only retry request failures. A returned lock, login page, or empty body is decisive.
  let previous, status;
  const history = [];
  for (let i = 0; i < RETRY; i++) {
    let page, response;
    try {
      [page, response] = await chapterRead(signal, async () => {
        trace(signal, 'beginRead', 'chapter');
        const start = performance.now();
        try {
          return await readResponse(ch.url, { credentials: 'include', signal }, CHAPTER_TIMEOUT,
            async result => [new DOMParser().parseFromString(await result.text(), 'text/html'), result]);
        } finally { trace(signal, 'read', 'chapter', performance.now() - start); }
      });
    } catch (error) {
      checkAbort(signal);
      const { state } = inspectChapter(null, { status: error.status, url: error.url });
      status = error.status;
      previous = status ? 'http' : error.kind === 'timeout' ? 'timeout' : 'network';
      history.push(status || (previous === 'timeout' ? 'TIMEOUT' : 'NETWORK'));
      if (state === 'login' || state === 'restricted' || i === RETRY - 1) {
        if (state === 'login' || state === 'restricted') trace(signal, 'access', error.challenge ? 'challenge' :
          state === 'login' ? 'login' : status === 403 ? 'http403' : status === 429 ? 'http429' : 'restricted', slot);
        else trace(signal, 'request', previous, slot, false, i + 1, status, history);
        throw chapterError(state, error);
      }
      await sleep(1500 * (i + 1), signal);
      continue;
    }
    const { state, body } = inspectChapter(page, {
      status: response.status, url: response.url, challenge: response.headers?.get('cf-mitigated') === 'challenge'
    });
    if (state !== 'readable' && state !== 'locked') {
      if (state === 'login' || state === 'restricted') trace(signal, 'access',
        response.headers?.get('cf-mitigated') === 'challenge' || page.querySelector('#challenge-form, #cf-challenge-running') ||
        /^(just a moment|captcha|attention required)\b/i.test(page.title) ? 'challenge' : state, slot);
      else trace(signal, 'request', state, slot, false, i + 1, status, [...history, 'MISSING']);
      throw chapterError(state);
    }
    if (response.url && new URL(response.url).pathname !== new URL(ch.url, location.href).pathname) {
      trace(signal, 'request', 'identity', slot, false, i + 1, status, [...history, 'IDENTITY']);
      throw chapterError('missing');
    }
    if (state === 'locked') {
      try {
        if (!gate || response.url !== ch.url) throw chapterError(state);
        return await gate.unlock(ch, body);
      } catch (error) {
        if (!signal?.aborted) trace(signal, 'access', 'locked', slot);
        throw error;
      }
    }
    if (i) trace(signal, 'request', previous, slot, true, i + 1, status, [...history, 'OK']);
    return body;
  }
}
