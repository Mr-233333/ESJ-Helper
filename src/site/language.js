export function activeSiteEncoding() {
  return document.querySelector('.customizer-text-switch .trans.active[data-encode]')?.dataset.encode;
}

export function readInterfaceLanguage() {
  const active = activeSiteEncoding();
  if (active !== undefined) return active === '1' ? 'zh-Hans' : 'zh-Hant';
  const site = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
  const encoding = Number(site.targetEncoding);
  if (encoding === 1 || encoding === 2) return encoding === 2 ? 'zh-Hans' : 'zh-Hant';
  return /^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement.lang) ? 'zh-Hans' : 'zh-Hant';
}

export function observeInterfaceLanguage(refresh) {
  const siteLanguageControls = document.querySelector('.customizer-text-switch');
  if (siteLanguageControls) {
    new MutationObserver(refresh).observe(siteLanguageControls, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-encode']
    });
  }
  window.addEventListener('pageshow', refresh);
  refresh();
}
