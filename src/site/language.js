let siteLanguageControls;
let restorePending = false;
const listeners = new Set();

function restoreSavedLanguage() {
  if (!restorePending || !siteLanguageControls) return;
  const site = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
  const prefix = `${site.targetEncodingCookie || 'targetEncodingwwwesjzonecc2'}=`;
  const cookies = document.cookie.split(/;\s*/);
  const index = cookies.findIndex(cookie => cookie.startsWith(prefix));
  const saved = cookies[index]?.slice(prefix.length);
  const choice = saved === '2' ? '1' : saved === '1' ? '2' : undefined;
  // 站点的 getCookie 会漏掉没有前导空格的第一个 Cookie。
  if (!choice || (index > 0 && activeSiteEncoding() === choice)) {
    restorePending = false;
    return;
  }

  const control = siteLanguageControls.querySelector(`.trans[data-encode="${choice}"]`);
  if (!control) return;
  restorePending = false;
  const click = new MouseEvent('click', { bubbles: true, cancelable: true });
  click.preventDefault();
  control.dispatchEvent(click);
}

function refreshInterfaceLanguage() {
  restoreSavedLanguage();
  for (const refresh of listeners) refresh();
}

export function connectSiteLanguage(controls) {
  siteLanguageControls = controls;
  new MutationObserver(refreshInterfaceLanguage).observe(controls, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-encode']
  });
  refreshInterfaceLanguage();
}

export function restoreSiteLanguage() {
  restorePending = true;
  window.addEventListener('pageshow', refreshInterfaceLanguage);
  refreshInterfaceLanguage();
}

// Use only the native language buttons already bound to this page.
export function chooseSiteEncoding(value) {
  if (!['0', '1', '2'].includes(value)) throw Error();
  const control = siteLanguageControls?.querySelector(`.trans[data-encode="${value}"]`);
  if (!control || !control.isConnected) throw Error();
  const click = new MouseEvent('click', { bubbles: true, cancelable: true });
  click.preventDefault();
  control.dispatchEvent(click);
}

export function activeSiteEncoding() {
  return siteLanguageControls?.querySelector('.trans.active[data-encode]')?.dataset.encode;
}

export function readInterfaceLanguage() {
  const active = activeSiteEncoding();
  if (active !== undefined) return active === '1' ? 'zh-Hans' : 'zh-Hant';
  const site = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
  const encoding = Number(site.targetEncoding);
  if (encoding === 1 || encoding === 2) return encoding === 2 ? 'zh-Hans' : 'zh-Hant';
  return /^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang) ? 'zh-Hans' : 'zh-Hant';
}

export function observeInterfaceLanguage(refresh) {
  listeners.add(refresh);
  refresh();
}
