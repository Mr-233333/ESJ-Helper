// Shared by the live reader, detached chapter HTML and online acceptance.
export function inspectChapter(page, { status, url, challenge } = {}) {
  const loginPath = /\/my\/login(?:[/?#]|$)/i;
  if (challenge || [403, 429, 451].includes(status) ||
      page?.querySelector('#challenge-form, #cf-challenge-running, #ageGate, .age-gate') ||
      /^(?:just a moment|access denied|attention required|request blocked|captcha)(?:\W|$)/i.test(page?.title ?? '')) {
    return { state: 'restricted' };
  }
  if (status === 401 || loginPath.test(url ?? '')) return { state: 'login' };
  if (status >= 400 || /^(?:HTTP\s+)?[45]\d{2}(?:\s|$)|^(?:bad gateway|service unavailable|gateway timeout)\b/i.test(page?.title ?? '')) {
    return { state: 'request-error' };
  }
  if (!page) return { state: 'missing' };

  const body = page.querySelector('.forum-content');
  if (body?.querySelector('#oops')) {
    const password = body.querySelector('input#pw, input[type="password"]');
    if (password && body.querySelector('button, input[type="submit"], input[type="button"], [role="button"], a[onclick]')) {
      return { state: 'locked', body };
    }
    const notice = body.querySelector('#oops');
    if (notice.querySelector('a[href*="/my/login"]') ||
        /(?:請|请|需要|必須|必须|未)(?:先)?登[入录錄]|會員登入|会员登录/.test(notice.textContent)) {
      return { state: 'login', body };
    }
    return { state: 'restricted', body };
  }

  if (body) {
    const { SHOW_ELEMENT, SHOW_TEXT, FILTER_ACCEPT, FILTER_REJECT, FILTER_SKIP } = NodeFilter;
    const walker = page.createTreeWalker(body, SHOW_ELEMENT | SHOW_TEXT, node => {
      if (node.nodeType === 3) return /[^\s\u200b\ufeff]/u.test(node.data) ? FILTER_ACCEPT : FILTER_REJECT;
      if (node.matches('script, style, noscript, template, form, button, textarea, select, [hidden]')) return FILTER_REJECT;
      return node.matches('img') && ['src', 'data-src', 'data-original'].some(name => node.getAttribute(name)?.trim())
        ? FILTER_ACCEPT : FILTER_SKIP;
    });
    if (walker.nextNode()) return { state: 'readable', body };
  }
  if (loginPath.test(page.URL) || page.querySelector('form[action*="/my/login"] input[type="password"]')) {
    return { state: 'login', body };
  }
  return { state: 'missing', body };
}
