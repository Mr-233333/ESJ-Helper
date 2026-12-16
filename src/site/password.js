import { trace } from '../diagnostics.js';
import { withChapterContext } from './chapter-network.js';
import { matchesChapter, passwordRejected, siteControls, submitInChapter } from './password-frame.js';
import { checkAbort } from '../platform/abort.js';
import { CHAPTER_TIMEOUT, readResponse } from '../platform/request.js';
import { inspectChapter } from './chapter-status.js';

// Only accept a declarative POST back to this very chapter. Never run inline
// handlers, follow redirects with a secret, or guess an endpoint/parameter.
function passwordForm(body, url) {
  const input = body.querySelector('input#pw, input[type=password]');
  const form = input?.form;
  if (!form || !input.name || form.method !== 'post' || form.enctype !== 'application/x-www-form-urlencoded' ||
      form.hasAttribute('onsubmit') || form.querySelector('[onclick]')) return;
  const action = new URL(form.getAttribute('action') || url, url);
  if (action.href !== url || form.querySelector('[formaction], [formmethod]')) return;
  return value => {
    const data = new URLSearchParams();
    for (const field of form.querySelectorAll('input[type=hidden][name]:enabled')) data.append(field.name, field.value);
    data.set(input.name, value);
    const submit = form.querySelector('button:not([type]), button[type=submit], input[type=submit]');
    if (submit?.name && submit.name !== input.name) data.append(submit.name, submit.value);
    return data;
  };
}

function sameChapter(url) {
  const target = new URL(url);
  return target.origin === location.origin && target.protocol === 'https:' &&
    /^\/forum\/\d+\/\d+\.html$/.test(target.pathname) && !target.username && !target.password;
}

function usableBody(body) {
  if (body.querySelector('#pw, #oops, .alert, .alert-danger, [role=alert], form, input, button')) return false;
  const content = body.cloneNode(true);
  content.querySelectorAll('style, script, template, noscript, [hidden]').forEach(node => node.remove());
  const text = content.textContent.trim();
  if (/^[\p{L}]*提示(?:[：:].*)?$/u.test(text)) return false;
  if (/^(?:密[碼码](?:有[誤误]|錯誤|错误)|password incorrect|請先登入|请先登录|access denied|無權限|无权限|出現錯誤|发生错误|章節不存在|章节不存在)[。！! ]*$/i.test(text)) return false;
  return Boolean(content.querySelector('img[src],img[data-src],img[data-original]') ||
    (content.querySelector('p,br,blockquote') && /[^\s\u200b]/u.test(text)));
}

async function readTarget(url, signal, data) {
  return readResponse(url, {
    method: data ? 'POST' : 'GET', body: data, credentials: 'same-origin', mode: 'same-origin',
    redirect: 'error', cache: 'no-store', signal
  }, CHAPTER_TIMEOUT, async response => {
    if (response.url !== url || response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type'))) {
      return { error: 'passwordProtocol' };
    }
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (!matchesChapter(page, url) || page.querySelector('form[action*="/my/login"] input[type=password]')) return { error: 'passwordProtocol' };
    const { state, body } = inspectChapter(page, {
      url, status: response.status, challenge: response.headers.get('cf-mitigated') === 'challenge'
    });
    if (state === 'locked') return {
      error: data && passwordRejected(body.querySelector('#oops')) ? 'passwordMismatch' : 'stillLocked', lock: body
    };
    if (data && (passwordRejected(page.querySelector('.alert-danger, [role=alert]')) ||
        (body?.textContent.length < 80 && passwordRejected(body)))) return { error: 'passwordMismatch' };
    if (state !== 'readable' || !usableBody(body)) return { error: 'passwordProtocol' };
    return { body };
  });
}

async function authorize(url, kind, value, signal) {
  let submitted = false, issue;
  try {
    if (kind === 'frame') {
      const attempt = await submitInChapter(url, value, signal);
      submitted = attempt.submitted;
      if (attempt.error && !submitted) return { error: attempt.error, manual: true };
      issue = attempt.error;
    } else if (kind === 'form') {
      const fresh = await readTarget(url, signal);
      if (fresh.body) return fresh;
      const submit = fresh.lock && passwordForm(fresh.lock, url);
      if (!submit || document.hidden) return { error: 'passwordProtocol', manual: true };
      submitted = true;
      const response = await readTarget(url, signal, submit(value));
      issue = response.error;
    }
  } catch {
    checkAbort(signal);
    if (!submitted) return { error: 'passwordNetwork', manual: true };
    issue = 'passwordNetwork';
  }
  // Even an inconclusive submission can change the session. Never resend it
  // or remember the secret based on an ambiguous response.
  try {
    const verified = await readTarget(url, signal);
    if (verified.body) return { body: verified.body, submitted: submitted && !issue };
    if (verified.lock && (!issue || issue === 'passwordMismatch' || issue === 'stillLocked')) {
      return { error: issue || verified.error, lock: verified.lock };
    }
    return { error: issue === 'passwordNetwork' || issue === 'passwordProtocol' ? issue : verified.error, manual: true };
  } catch {
    checkAbort(signal);
    return { error: 'passwordNetwork', manual: true };
  }
}

// One prompt at a time, including automatic reuse. The outstanding chapter
// keeps its pool slot and never needs a second slot for its POST.
export function createPasswordGate(signal, prompt, waiting, counts) {
  let pending = 0;
  let remembered;
  let skip = false;
  signal.addEventListener('abort', () => { remembered = undefined; }, { once: true });

  async function resolve(ch, lock) {
    checkAbort(signal);
    let error, manual = false;
    while (!skip) {
      if (!sameChapter(ch.url)) throw new Error('章节地址不匹配');
      let kind = 'manual';
      if (!manual) {
        if (siteControls(lock)) kind = 'frame';
        else {
          try { if (passwordForm(lock, ch.url)) kind = 'form'; } catch { /* malformed action */ }
        }
      }
      const automatic = remembered && kind !== 'manual' && !document.hidden;
      if (!automatic) waiting('waitingPassword');
      if (automatic) trace(signal, 'reuse');
      else trace(signal, 'wait', true);
      const choice = automatic
        ? { value: remembered, reuse: true }
        : await prompt(ch, error, kind === 'manual');
      if (!automatic) trace(signal, 'wait', false);
      checkAbort(signal);
      if (!choice.value && !choice.recheck) {
        if (choice.reuse) {
          skip = true;
          remembered = undefined;
        }
        break;
      }
      waiting('unlockingChapter');
      const result = await authorize(ch.url, kind, choice.value, signal);
      checkAbort(signal);
      if (result.body) {
        remembered = choice.reuse && result.submitted ? choice.value : undefined;
        counts.unlocked++;
        return result.body;
      }
      remembered = undefined;
      error = result.error;
      manual = kind === 'manual' || result.manual;
      if (result.lock) lock = result.lock;
    }
    counts.lockSkipped++;
    throw new Error('章节需要密码');
  }

  return {
    unlock(ch, lock) {
      if (++pending === 1) waiting('chapterProgress');
      return withChapterContext(signal, () => resolve(ch, lock)).finally(() => {
        if (!--pending) waiting(false);
      });
    }
  };
}
