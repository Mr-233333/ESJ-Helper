import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { SCRIPT_VERSION } from '../updates.js';
import { mountSettingsControls } from './settings-controls.js';

const settingsHash = '#esj-helper-settings-view';
const settingsPageId = 'esj-helper-settings-page';
const settingsOpen = 'esj-helper-settings-open';
const compactNavigation = 'esj-helper-compact-nav';

export function getSettingsUrl() {
  return new URL(settingsHash, location.href).href;
}

function closeMobileMenu() {
  document.querySelector('body.offcanvas-open > .site-backdrop')?.click();
}

function addSettingsEntry(menu, mobile) {
  if (!menu) return null;
  const nativeLinks = menu.querySelectorAll(':scope > li > a, :scope > li > span > a');
  const announcement = [...nativeLinks].find(link => link.textContent.trim() === '站方公告');
  announcement?.querySelector(':scope > span')?.style.removeProperty('font-size');

  const activeItems = menu.querySelectorAll(':scope > li.active');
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
  menu.append(item);
  new MutationObserver(() => {
    if (item.parentElement === menu && menu.lastElementChild !== item) menu.append(item);
  }).observe(menu, { childList: true });
  return { item, link, label: mobile ? link : span, activeItems };
}

function mountResponsiveNavigation(menu) {
  const navbar = menu.closest('.navbar');
  const branding = navbar.querySelector('.site-branding');
  const toggle = branding?.querySelector('.menu-toggle[href="#mobile-menu"]');
  const toolbar = navbar.querySelector('.toolbar');
  if (!toggle || !toolbar) return;

  function update() {
    const { width, left, right } = menu.getBoundingClientRect();
    const logoRight = branding.getBoundingClientRect().right - toggle.getBoundingClientRect().width;
    const toolbarLeft = toolbar.getBoundingClientRect().left;
    navbar.classList.toggle(compactNavigation, width > 0 && (left < logoRight + 8 || right > toolbarLeft - 8));
  }

  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(update);
    for (const element of [navbar, branding, menu, toolbar]) resize.observe(element);
  } else {
    window.addEventListener('resize', update);
  }
  update();
}

export function mountSettingsPage(updates, pageTitle) {
  const content = document.querySelector('body > .offcanvas-wrapper');
  if (!content || document.getElementById(settingsPageId)) return;

  const mobileMenu = document.querySelector('#mobile-menu .offcanvas-menu > ul.menu');
  const desktopMenu = document.querySelector('.navbar .site-menu > ul');
  const entries = [addSettingsEntry(mobileMenu, true), addSettingsEntry(desktopMenu, false)].filter(Boolean);

  const copyright = content.querySelector('.site-footer .footer-copyright');
  if (copyright) {
    const link = document.createElement('a');
    link.className = 'esj-footer-settings-link';
    link.href = getSettingsUrl();
    link.textContent = `ESJ Helper V${SCRIPT_VERSION}`;
    copyright.prepend(link, document.createElement('br'));
  }

  const page = document.createElement('main');
  page.id = settingsPageId;
  page.hidden = true;
  page.innerHTML = `
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`;
  page.setAttribute('aria-labelledby', 'esj-helper-settings-title');
  content.append(page);

  const css = document.createElement('style');
  css.textContent = `
    body.${settingsOpen} > .offcanvas-wrapper > :not(#${settingsPageId}),
    body.${settingsOpen} > .navbar > .customizer,
    body.${settingsOpen} > .navbar > .customizer-backdrop,
    body.${settingsOpen} > .scroll-to-top-btn,
    body.${settingsOpen} > .scroll-to-end-btn,
    #${settingsPageId}[hidden],
    #${settingsPageId} [hidden] { display: none !important; }

    #${settingsPageId} .page-title { margin-bottom: 32px; }
    #${settingsPageId} .esj-settings-panels { max-width: 830px; }
    #${settingsPageId} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${settingsPageId} .card-body { padding: 1rem 1.25rem; }
    #${settingsPageId} .esj-settings-card fieldset { min-width: 0; }
    #${settingsPageId} .esj-settings-unavailable .card-header h2,
    #${settingsPageId} .esj-settings-unavailable .card-body,
    #${settingsPageId} .esj-setting-options:disabled { color: #677580; }
    #${settingsPageId} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${settingsPageId} .esj-embed-row { align-items: flex-end; }
    #${settingsPageId} .esj-reset-footer,
    #${settingsPageId} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${settingsPageId} .esj-reset-dialog form { justify-content: flex-end; }
    #${settingsPageId} .esj-reset-footer .btn,
    #${settingsPageId} .esj-reset-dialog .btn { margin: 0; }
    #${settingsPageId} .esj-reset-dialog:not([open]) { display: none; }
    #${settingsPageId} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${settingsPageId} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${settingsPageId} .esj-setting-row small { display: block; color: #677580; }
    #${settingsPageId} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${settingsPageId} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${settingsPageId} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${settingsPageId} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${settingsPageId} .esj-reading-details { margin-top: 12px; }
    #${settingsPageId} .esj-setting-options { display: grid; gap: 10px; }
    #${settingsPageId} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${settingsPageId} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${settingsPageId} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${settingsPageId} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${settingsPageId} .esj-setting-modes input:disabled { opacity: .45; }
    #${settingsPageId} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${settingsPageId} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${settingsPageId} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${settingsPageId} .esj-setting-hint:empty { display: none; }
    #${settingsPageId} [data-update-result] { margin-bottom: 0; }
    #${settingsPageId} [data-update-link] { margin-inline-start: .5em; }
    #${settingsPageId} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${settingsPageId} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${settingsPageId} .esj-setting-switch:checked { background: #087dab; }
    #${settingsPageId} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${settingsPageId} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${settingsPageId} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
    .navbar.${compactNavigation} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${compactNavigation} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link {
      text-transform: none;
      white-space: nowrap;
    }
  `;
  document.head.append(css);

  const heading = page.querySelector('h1');
  const { loadPreferences, closeResetDialog } = mountSettingsControls(page.querySelector('.esj-settings-panels'), updates);

  observeInterfaceLanguage(() => {
    const language = readInterfaceLanguage();
    const simplified = language === 'zh-Hans';
    page.lang = language;
    heading.textContent = simplified ? 'ESJ Helper 设置' : 'ESJ Helper 設定';
    for (const { link, label } of entries) {
      link.lang = language;
      label.textContent = heading.textContent;
    }
    if (!page.hidden) pageTitle.setViewTitle(heading.textContent + ' - ESJ Zone');
  });

  if (mobileMenu && desktopMenu) mountResponsiveNavigation(desktopMenu);

  function showRoute() {
    const showSettings = location.hash === settingsHash;
    if (showSettings === !page.hidden) return;
    if (!showSettings) closeResetDialog();

    document.body.classList.toggle(settingsOpen, showSettings);
    page.hidden = !showSettings;
    for (const { item, link, activeItems } of entries) {
      item.classList.toggle('active', showSettings);
      for (const activeItem of activeItems) activeItem.classList.toggle('active', !showSettings);
      if (showSettings) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (showSettings) {
      void loadPreferences();
      pageTitle.setViewTitle(heading.textContent + ' - ESJ Zone');
      closeMobileMenu();
      document.querySelector('.customizer.open > .customizer-toggle')?.click();
      window.scrollTo(0, 0);
      heading.focus({ preventScroll: true });
    } else {
      pageTitle.setViewTitle(undefined);
    }
  }

  document.addEventListener('click', event => {
    if (page.hidden || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

    const currentPage = new URL(location.href);
    currentPage.hash = '';
    if (link.href !== currentPage.href) return;

    event.preventDefault();
    history.pushState(history.state, '', link.href);
    showRoute();
    closeMobileMenu();
  });

  window.addEventListener('hashchange', showRoute);
  window.addEventListener('pageshow', event => {
    if (event.persisted && !page.hidden) void loadPreferences();
    showRoute();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !page.hidden) void loadPreferences();
  });
  showRoute();
}
