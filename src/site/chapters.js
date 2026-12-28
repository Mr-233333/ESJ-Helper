import { trace } from '../diagnostics.js';
import { chapterAddress, sameChapterResponse } from './chapter-url.js';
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

export function chapterFailure(error, url) {
  const target = chapterAddress(url);
  const message = error?.message;
  const reason = /^(?:HTTP \d{3}|请求超时|章节需要(?:密码|登录)|章节访问受限|未找到正文|按设置跳过混淆章节|TXT 无法嵌入混淆字体|字体不可用（(?:字体绑定|字体解析|Worker|FontFace 加载|cmap 覆盖)）)$/.test(message)
    ? message : chapterErrors[error?.state] || '章节请求失败';
  return reason + (target ? ' ' + target.split('?')[0] : '');
}

// The heading belongs to the verified response, including an independent unlock reread.
export function chapterHeading(body, fallback, convert) {
  let heading = body.previousElementSibling;
  if (heading?.matches('div.entry-navigation')) heading = heading.previousElementSibling;
  const title = heading?.matches('h2:not([hidden])') && heading.textContent.trim();
  return title ? (convert ? convert(title) : title) : fallback;
}

export async function fetchChapter(ch, signal, gate, slot) {
  const url = chapterAddress(ch.url);
  if (!url) {
    trace(signal, 'request', 'identity', slot, false, 1);
    throw chapterError('missing');
  }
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
          // same-origin applies to each redirect hop, including redirects to login.
          return await readResponse(url, { credentials: 'include', mode: 'same-origin', signal }, CHAPTER_TIMEOUT,
            async result => [sameChapterResponse(result, url)
              ? new DOMParser().parseFromString(await result.text(), 'text/html') : null, result]);
        } finally { trace(signal, 'read', 'chapter', performance.now() - start); }
      });
    } catch (error) {
      checkAbort(signal);
      const { state } = inspectChapter(null, { status: error.status, url: error.url, challenge: error.challenge });
      status = error.status;
      previous = status ? 'http' : error.kind === 'timeout' ? 'timeout' : 'network';
      history.push(status || (previous === 'timeout' ? 'TIMEOUT' : 'NETWORK'));
      if (state === 'login' || state === 'restricted' || [400, 404, 410].includes(status) || i === RETRY - 1) {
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
    if (!page && state !== 'login' && state !== 'restricted') {
      trace(signal, 'request', 'identity', slot, false, i + 1, status, [...history, 'IDENTITY']);
      throw chapterError('missing');
    }
    if (state !== 'readable' && state !== 'locked') {
      if (state === 'login' || state === 'restricted') trace(signal, 'access',
        response.headers?.get('cf-mitigated') === 'challenge' || page?.querySelector('#challenge-form, #cf-challenge-running') ||
        /^(just a moment|captcha|attention required)\b/i.test(page?.title ?? '') ? 'challenge' : state, slot);
      else trace(signal, 'request', state, slot, false, i + 1, status, [...history, 'MISSING']);
      throw chapterError(state);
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
