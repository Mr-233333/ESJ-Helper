import { checkAbort } from '../platform/abort.js';
import { CHAPTER_TIMEOUT } from '../platform/request.js';
import { inspectChapter } from './chapter-status.js';

export function matchesChapter(page, url) {
  if (page.querySelectorAll('.forum-content').length !== 1) return false;
  const target = new URL(url);
  for (const node of page.head.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    const declared = node.getAttribute('href') || node.getAttribute('content');
    if (declared && new URL(declared, url).pathname !== target.pathname) return false;
  }
  return true;
}

function hiddenNotice(element) {
  const view = element.ownerDocument.defaultView;
  for (let node = element; node; node = node.parentElement) {
    if (node.matches('script, style, template, [hidden], [aria-hidden=true], .swal2-hide')) return true;
    if (view && node.isConnected) {
      const css = view.getComputedStyle(node);
      if (css.display === 'none' || css.visibility === 'hidden') return true;
    }
  }
  return false;
}

export function passwordRejected(node) {
  if (!node) return false;
  const walker = node.ownerDocument.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let notice = '';
  for (let part = walker.nextNode(); part && notice.length < 256; part = walker.nextNode()) {
    if (!hiddenNotice(part.parentElement)) notice += part.data.slice(0, 256);
  }
  return /[請请][確确][認认]您[輸输]入的密[碼码]是否正[確确]|密[碼码](?:不正確|不正确|錯誤|错误|有[誤误]|未通[過过])|(?:incorrect|wrong) password|password incorrect/i.test(notice);
}

export function siteControls(body) {
  if (body.querySelectorAll('#pw').length !== 1 || body.querySelectorAll('button.btn-send-pw').length !== 1) return;
  const input = body.querySelector('input#pw');
  const button = body.querySelector('button.btn-send-pw');
  if (input && button && !input.form && !button.form && ['text', 'password'].includes(input.type)) {
    return { input, button };
  }
}

// Created only after confirmation. The site owns its event handlers and
// session. Neither its injected text nor a success notification is evidence.
export function submitInChapter(url, value, signal) {
  return new Promise((resolve, reject) => {
    checkAbort(signal);
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.inert = true;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    let observer, field;
    let submitted = false;
    let finished = false;
    const timeout = setTimeout(() => finish('passwordNetwork'), CHAPTER_TIMEOUT);
    function finish(error) {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      document.removeEventListener('visibilitychange', onVisibility);
      frame.onload = frame.onerror = null;
      observer?.disconnect();
      if (field) field.value = '';
      value = '';
      frame.remove();
      if (signal.aborted) reject(signal.reason);
      else resolve({ error, submitted });
    }
    function abort() { finish(); }
    function onVisibility() {
      if (!submitted && document.hidden) finish('passwordProtocol');
    }
    document.addEventListener('visibilitychange', onVisibility);
    signal.addEventListener('abort', abort, { once: true });
    frame.onerror = () => finish('passwordProtocol');
    frame.onload = () => {
      try {
        const page = frame.contentDocument;
        if (!page || page.URL !== url || frame.contentWindow.location.href !== url || !matchesChapter(page, url)) {
          return finish('passwordProtocol');
        }
        if (submitted) return finish();
        const { state, body } = inspectChapter(page);
        if (state === 'readable') return finish();
        const controls = state === 'locked' && siteControls(body);
        if (!controls || controls.button.disabled || controls.input.disabled || document.hidden) return finish('passwordProtocol');
        field = controls.input;
        const notices = () => new Set([...page.querySelectorAll(
          '.swal2-container .swal2-modal.swal2-show[role=dialog] #swal2-content, .swal2-popup, .alert-danger, [role=alert]'
        )].filter(passwordRejected));
        let previous = notices();
        observer = new MutationObserver(() => {
          if (!submitted || finished) return;
          const current = notices();
          for (const node of current) if (!previous.has(node)) return finish('passwordMismatch');
          previous = current;
          if (!page.querySelector('.forum-content #oops') || !field.isConnected) finish();
        });
        observer.observe(page.body, {
          childList: true, subtree: true, characterData: true,
          attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'role', 'id']
        });
        field.value = value;
        value = '';
        submitted = true;
        controls.button.click();
      } catch { finish('passwordProtocol'); }
    };
    frame.src = url;
    document.body.append(frame);
  });
}
