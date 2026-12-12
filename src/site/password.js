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

async function authorize(url, data, signal) {
  try {
    return await readResponse(url, {
      method: data ? 'POST' : 'GET', body: data, credentials: 'same-origin', mode: 'same-origin',
      redirect: 'error', cache: 'no-store', signal
    }, CHAPTER_TIMEOUT, async response => {
      if (response.url !== url || response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type'))) {
        return { error: 'passwordProtocol' };
      }
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const { state, body } = inspectChapter(page, {
        url, status: response.status, challenge: response.headers.get('cf-mitigated') === 'challenge'
      });
      if (state === 'locked') return { error: data ? 'passwordMismatch' : 'stillLocked', lock: body };
      if (state !== 'readable' || (!data && (!body.querySelector('p, br') ||
          body.textContent.replace(/\s/g, '').length < 20)) || body.querySelector('#pw, .alert-danger, [role=alert]') ||
          /^(?:密[碼码](?:有[誤误]|錯誤|错误)|password incorrect)/i.test(body.textContent.trim())) {
        return { error: 'passwordProtocol' };
      }
      return { body };
    });
  } catch {
    checkAbort(signal);
    return { error: 'passwordNetwork' };
  }
}

// One prompt at a time, including automatic reuse. The outstanding chapter
// keeps its pool slot and never needs a second slot for its POST.
export function createPasswordGate(signal, prompt, waiting, counts) {
  let tail = Promise.resolve();
  let pending = 0;
  let remembered;
  let skip = false;
  signal.addEventListener('abort', () => { remembered = undefined; }, { once: true });

  async function resolve(ch, lock) {
    checkAbort(signal);
    let error;
    while (!skip) {
      if (!sameChapter(ch.url)) throw new Error('章节地址不匹配');
      let submit;
      try { submit = passwordForm(lock, ch.url); } catch { /* invalid action */ }
      const choice = remembered && submit
        ? { value: remembered, reuse: true }
        : await prompt(ch, error, !submit);
      checkAbort(signal);
      if (!choice.value && !choice.recheck) {
        if (choice.reuse) {
          skip = true;
          remembered = undefined;
        }
        break;
      }
      const result = await authorize(ch.url, submit?.(choice.value), signal);
      checkAbort(signal);
      if (result.body) {
        if (choice.reuse && submit) remembered = choice.value;
        counts.unlocked++;
        return result.body;
      }
      remembered = undefined;
      error = result.error;
      if (result.lock) lock = result.lock;
    }
    counts.lockSkipped++;
    throw new Error('章节需要密码');
  }

  return {
    get pending() { return pending > 0; },
    async ready() { while (pending) await tail; },
    unlock(ch, lock) {
      if (++pending === 1) waiting(true);
      const result = tail.then(() => resolve(ch, lock)).finally(() => {
        if (!--pending) waiting(false);
      });
      tail = result.catch(() => {});
      return result;
    }
  };
}
