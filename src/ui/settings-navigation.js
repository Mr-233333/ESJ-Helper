import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { watchMountTargets } from '../site/startup.js';

const compactNavigation = 'esj-helper-compact-nav';

export const settingsHash = '#esj-helper-settings-view';

export function getSettingsUrl() {
  return new URL(settingsHash, location.href).href;
}

export function settingsLabel(language) {
  return language === 'zh-Hans' ? 'ESJ Helper 设置' : 'ESJ Helper 設定';
}

export function closeMobileMenu() {
  document.querySelector('body.offcanvas-open > .site-backdrop')?.click();
}

export function mountSettingsNavigationStyles() {
  const css = document.createElement('style');
  css.textContent = `
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${compactNavigation} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${compactNavigation} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `;
  document.head.append(css);
}

function visibleBounds(element) {
  const rect = element.getBoundingClientRect();
  return rect.width && rect.height && getComputedStyle(element).visibility === 'visible' ? rect : undefined;
}

function mountResponsiveNavigation(menu, toggle, tools) {
  const navbar = menu.closest('.navbar');
  const branding = toggle.closest('.site-branding');
  let requestedFrame;

  function update() {
    const { width, left, right } = menu.getBoundingClientRect();
    if (!width) {
      navbar.classList.remove(compactNavigation);
      return;
    }

    // The collapsed menu keeps its layout box. Measure the logo as it would
    // appear without the extra menu toggle, using that toggle's real width.
    const toggleWidth = navbar.classList.contains(compactNavigation) ? toggle.getBoundingClientRect().width : 0;
    let brandingRight = -Infinity;
    for (const element of branding.querySelectorAll('.site-logo, .offcanvas-toggle')) {
      if (element === toggle) continue;
      const rect = visibleBounds(element);
      if (!rect) continue;
      const followsToggle = element.parentElement === toggle.parentElement && (toggle.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
      brandingRight = Math.max(brandingRight, rect.right - (followsToggle ? toggleWidth : 0));
    }
    let controlsLeft = Infinity;
    for (const control of tools.children) {
      const rect = visibleBounds(control);
      if (rect) controlsLeft = Math.min(controlsLeft, rect.left);
    }
    navbar.classList.toggle(compactNavigation, left < brandingRight + 8 || right > controlsLeft - 8);
  }

  function scheduleUpdate() {
    if (requestedFrame !== undefined) return;
    requestedFrame = requestAnimationFrame(() => {
      requestedFrame = undefined;
      update();
    });
  }

  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(scheduleUpdate);
    for (const element of [navbar, branding, menu, tools]) resize.observe(element);
  }
  const changes = new MutationObserver(scheduleUpdate);
  changes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  changes.observe(tools, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  changes.observe(menu, { childList: true, subtree: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('orientationchange', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  update();
}

export function mountSettingsNavigation(body) {
  const entries = [];
  let language;
  let active = false;
  let desktopMenu;
  let mobileMenu;

  function syncLabel({ link, label }) {
    link.lang = language;
    const title = settingsLabel(language);
    if (label.textContent !== title) label.textContent = title;
  }

  function syncActiveEntry({ menu, item, link, activeItems }) {
    item.classList.toggle('active', active);
    if (active) {
      for (const native of menu.querySelectorAll(':scope > li.active')) {
        if (native === item) continue;
        activeItems.add(native);
        native.classList.remove('active');
      }
      link.setAttribute('aria-current', 'page');
    } else {
      for (const native of activeItems) native.classList.add('active');
      activeItems.clear();
      link.removeAttribute('aria-current');
    }
  }

  function addEntry(menu, mobile) {
    function normalizeAnnouncement() {
      const links = menu.querySelectorAll(':scope > li > a, :scope > li > span > a');
      const announcement = [...links].find(link => link.textContent.trim() === '站方公告');
      announcement?.querySelector(':scope > span[style]')?.style.removeProperty('font-size');
    }

    normalizeAnnouncement();
    const item = document.createElement('li');
    const link = document.createElement('a');
    const span = document.createElement('span');
    link.href = getSettingsUrl();
    link.className = 'esj-helper-settings-link';
    if (mobile) {
      span.append(link);
      item.append(span);
      link.addEventListener('click', closeMobileMenu);
    } else {
      link.append(span);
      item.append(link);
    }

    const entry = { menu, item, link, label: mobile ? link : span, activeItems: new Set() };
    entries.push(entry);
    syncLabel(entry);
    menu.append(item);
    syncActiveEntry(entry);
    new MutationObserver(() => {
      if (item.parentElement !== menu) return;
      if (menu.lastElementChild !== item) {
        menu.append(item);
        normalizeAnnouncement();
      }
      if (active) syncActiveEntry(entry);
    }).observe(menu, { childList: true });
  }

  function mountLayout() {
    if (!mobileMenu || !desktopMenu) return;
    let toggle;
    let tools;
    function update() {
      if (toggle && tools) mountResponsiveNavigation(desktopMenu, toggle, tools);
    }
    watchMountTargets(desktopMenu.closest('.navbar'), [
      ['.site-branding .menu-toggle[href="#mobile-menu"]', element => { toggle = element; update(); }],
      ['.toolbar .tools', element => { tools = element; update(); }]
    ]);
  }

  observeInterfaceLanguage(() => {
    language = readInterfaceLanguage();
    for (const entry of entries) syncLabel(entry);
  });
  watchMountTargets(body, [
    ['#mobile-menu .offcanvas-menu > ul.menu', menu => { mobileMenu = menu; addEntry(menu, true); mountLayout(); }],
    ['.navbar .site-menu > ul', menu => { desktopMenu = menu; addEntry(menu, false); mountLayout(); }]
  ]);

  return open => {
    active = open;
    for (const entry of entries) syncActiveEntry(entry);
  };
}
