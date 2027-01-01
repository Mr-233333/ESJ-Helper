import { motionStyles } from './dialog-view.js';
import { mountTools, toolRoute } from './settings-tools.js';
import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { whenDocumentNode } from '../site/startup.js';
import { SCRIPT_VERSION } from '../updates.js';
import { mountSettingsControls } from './settings-controls.js';
import { closeMobileMenu, getSettingsUrl, settingsHash, settingsLabel } from './settings-navigation.js';

const settingsPageId = 'esj-helper-settings-page';
const settingsOpen = 'esj-helper-settings-open';
const settingsRouteStyleId = 'esj-helper-settings-route-style';
const settingsRouteStyles = `
    :root.${settingsOpen}:not(.esj-debug-running) body > .offcanvas-wrapper > :not(#${settingsPageId}),
    :root.${settingsOpen}:not(.esj-debug-running) body > .navbar > .customizer,
    :root.${settingsOpen}:not(.esj-debug-running) body > .navbar > .customizer-backdrop,
    :root.${settingsOpen}:not(.esj-debug-running) body > .scroll-to-top-btn,
    :root.${settingsOpen}:not(.esj-debug-running) body > .scroll-to-end-btn { display: none !important; }
`;

const isSettings = () => location.hash === settingsHash || !!toolRoute();

export function prepareSettingsRoute() {
  if (!isSettings()) return;
  let root;
  let timeout;
  let waiting = true;

  function finish(mounted = false) {
    if (!waiting) return;
    waiting = false;
    clearTimeout(timeout);
    // Successful setup keeps the same root class and stylesheet in effect.
    if (!mounted) root?.classList.remove(settingsOpen);
    window.removeEventListener('hashchange', leaveRoute);
    window.removeEventListener('pagehide', recover);
  }

  function recover() {
    finish();
  }

  function leaveRoute() {
    if (!isSettings()) recover();
  }

  whenDocumentNode(() => document.documentElement, element => {
    if (!waiting || !isSettings() || document.getElementById(settingsRouteStyleId)) return;
    const css = document.createElement('style');
    css.id = settingsRouteStyleId;
    css.textContent = settingsRouteStyles;
    (document.head || element).append(css);
    root = element;
    root.classList.add(settingsOpen);
    timeout = setTimeout(recover, 4000);
    window.addEventListener('hashchange', leaveRoute);
    window.addEventListener('pagehide', recover);
  });
  return finish;
}

const timeArrow = color => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M0 0h10L5 6z' fill='%23${color}'/%3E%3C/svg%3E")`;

export function mountSettingsPageStyles() {
  const css = document.createElement('style');
  const needsRouteStyles = !document.getElementById(settingsRouteStyleId);
  if (needsRouteStyles) css.id = settingsRouteStyleId;
  css.textContent = `${needsRouteStyles ? settingsRouteStyles : ''}
    #${settingsPageId}[hidden],
    #${settingsPageId} [hidden] { display: none !important; }

    ${motionStyles('#' + settingsPageId + ' ')}
    #${settingsPageId} {
      color-scheme:var(--esj-scheme); --esj-setting-active:#087dab; --esj-setting-idle:#75838e;
      --esj-time-arrow:${timeArrow('606975')};
    }
    :root[data-esj-dark] #${settingsPageId} { --esj-time-arrow:${timeArrow('b2bcc5')}; }
    #${settingsPageId} :is(.esj-settings-card,.esj-reset-dialog) {
      background-color:var(--esj-panel); color:var(--esj-text); border:1px solid var(--esj-edge);
      margin-block:0; border-radius:7px; box-shadow:none;
    }
    :root[data-esj-dark] #${settingsPageId} :is(.card-header,.card-body,.page-title,.h6,legend,label:not(:where(small *)),.esj-more a,.esj-warning h2) {
      background-color:transparent; color:var(--esj-text)!important; border-color:var(--esj-edge);
    }
    #${settingsPageId} #esj-appearance-panel .form-control {
      flex:0 0 min(58%,17rem); box-sizing:border-box; height:44px; padding-inline:18px 38px;
    }
    #${settingsPageId} #esj-appearance-panel input[type=time] {
      -webkit-appearance:auto; appearance:auto; padding-inline-end:12px;
      text-align:start; font-variant-numeric:tabular-nums; background-image:none;
    }
    #${settingsPageId} #esj-appearance-panel input[data-picker] {
      -webkit-appearance:none; appearance:none; cursor:pointer; padding-inline-end:38px;
      background-image:var(--esj-time-arrow);
      background-repeat:no-repeat; background-size:9px 9px; background-position:center right 17px;
    }
    #${settingsPageId} input[data-picker]::-webkit-calendar-picker-indicator { display:none; }
    #${settingsPageId} input[type=time]::-webkit-datetime-edit { padding:0; }
    #${settingsPageId} .esj-fold {
      width:100%; background:none; color:inherit; font:inherit; border:0; padding:0; text-align:left; cursor:pointer;
    }
    #${settingsPageId} .esj-fold > :first-child { min-width:0; }
    #${settingsPageId} .esj-appearance-experimental { margin-inline-start:.35em; font-size:.85em; font-weight:400; color:var(--esj-muted); }
    #${settingsPageId} .esj-appearance-fold { cursor:pointer; }
    #${settingsPageId} .esj-appearance-fold > :first-child { min-width:0; }
    #${settingsPageId} .esj-appearance-toggle { width:auto; flex:none; }
    #${settingsPageId} .esj-appearance-fold small:not([data-mode]),
    #${settingsPageId} [data-appearance-transition-row] small,
    #${settingsPageId} .esj-compat-help-row small { margin-top:4px; }
    #${settingsPageId} .esj-appearance-help {
      display:inline-flex; align-items:center; justify-content:center; position:relative;
      --esj-help-size:10px; --esj-help-font:7px;
      width:var(--esj-help-size); height:var(--esj-help-size); min-width:0; min-height:0; vertical-align:super; padding:0; margin:0 0 0 2px; border:0;
      border-radius:50%; background:transparent!important; color:var(--esj-muted)!important;
      cursor:pointer; line-height:1;
    }
    #${settingsPageId} .esj-appearance-help[data-appearance-help=experimental] { --esj-help-size:8px; --esj-help-font:6px; }
    #${settingsPageId} .esj-appearance-help > span {
      display:inline-flex; align-items:center; justify-content:center; width:var(--esj-help-size); height:var(--esj-help-size);
      border:1px solid currentColor; border-radius:50%; font-size:var(--esj-help-font); font-weight:600; box-sizing:border-box; line-height:1;
    }
    #${settingsPageId} .esj-appearance-help::after {
      content:''; position:absolute; inset:calc((var(--esj-help-size) - 24px) / 2); border-radius:50%;
    }
    #${settingsPageId} .esj-appearance-help:focus-visible { outline:2px solid var(--esj-accent); outline-offset:1px; }
    #${settingsPageId} .esj-setting-row :is(strong, small) label { margin:0; }

    #${settingsPageId} .esj-fold > :last-child { display:flex; align-items:center; flex:none; gap:8px; }
    #${settingsPageId} [data-mode] { margin:0; line-height:1; white-space:nowrap; }
    #${settingsPageId} .esj-fold svg { transition:transform 180ms ease; }
    #${settingsPageId} .esj-fold[aria-expanded=true] svg { transform:rotate(180deg); }
    #${settingsPageId} .esj-settings-card .esj-motion > div > * { padding-top:12px; }
    @media (prefers-reduced-motion:reduce) {
      #${settingsPageId} .esj-motion, #${settingsPageId} .esj-motion[data-expanded],
      #${settingsPageId} .esj-fold svg { transition:none; }
    }
    #${settingsPageId} .page-title { margin-bottom: 32px; }
    #${settingsPageId} .esj-settings-panels { max-width: 830px; }
    #${settingsPageId} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${settingsPageId} .card-body { padding: 1rem 1.25rem; }
    #${settingsPageId} .esj-settings-card fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
    #${settingsPageId} .esj-setting-options:disabled { color: var(--esj-muted); }
    #${settingsPageId} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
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
    #${settingsPageId} .esj-reset-dialog::backdrop { background-color: var(--esj-backdrop,rgb(0 0 0 / 32%)); }
    #${settingsPageId} .esj-setting-row small { display: block; color: var(--esj-muted); }
    #${settingsPageId} small label { color: inherit !important; }
    #${settingsPageId} .esj-setting-row strong + small { margin-top: 4px; }
    #${settingsPageId} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${settingsPageId} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${settingsPageId} .esj-settings-card .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid var(--esj-edge); }
    #${settingsPageId} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; padding: 0; margin: 0 0 6px; font-size: 1rem; }
    #${settingsPageId} .esj-settings-card :is(.esj-reading-details, [data-reading-options], [data-option-group]) { margin-top: 12px; }
    #${settingsPageId} .esj-setting-options { display: grid; gap: 10px; }
    #${settingsPageId} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${settingsPageId} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${settingsPageId} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid var(--esj-setting-idle); border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${settingsPageId} .esj-setting-modes input:checked { border-color: var(--esj-setting-active); background-color: var(--esj-setting-active); }
    #${settingsPageId} .esj-setting-modes input:disabled { opacity: .45; }
    #${settingsPageId} .esj-setting-modes input:disabled:checked { border-color: var(--esj-setting-idle); background-color: var(--esj-setting-idle); }
    #${settingsPageId} .esj-setting-modes input:focus-visible { outline: 2px solid var(--esj-link); outline-offset: 2px; }
    #${settingsPageId} .esj-setting-hint { margin: 6px 0 0; color: var(--esj-muted); font-size: .875rem; }
    #${settingsPageId} .esj-setting-hint:empty { display: none; }
    #${settingsPageId} [data-update-link] { margin-inline-start: .5em; }
    #${settingsPageId} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: var(--esj-setting-idle); border: 0; border-radius: 11px; cursor: pointer;
    }
    #${settingsPageId} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${settingsPageId} .esj-setting-switch:checked { background: var(--esj-setting-active); }
    #${settingsPageId} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${settingsPageId} .esj-setting-switch:focus-visible { outline: 2px solid var(--esj-link); outline-offset: 2px; }
    #${settingsPageId} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    #${settingsPageId} .esj-tool-rows { display: grid; gap: 10px; }
    #${settingsPageId} .esj-tool-rows > * { min-width: 0; }
    #${settingsPageId} .esj-tool-rows strong { font-weight: 700; }
    #${settingsPageId} .esj-more { border-bottom: 1px solid var(--esj-edge); padding-bottom: 16px; margin-bottom: 12px; }
    #${settingsPageId} .esj-more [data-open] {
      background: none; border: 0; padding: 0; font: inherit; color: inherit; text-decoration: none; text-align: left; width: 100%; cursor: pointer;
    }
    #${settingsPageId} .esj-more [data-open] > :last-child { flex: 0 0 18px; text-align: center; }
    #${settingsPageId} .esj-more button[data-open] > :last-child { font-size: 24px; }
    #${settingsPageId} [data-view] button:disabled, #${settingsPageId} .esj-more button:disabled {
      cursor: default; opacity: .65; filter: grayscale(1);
    }
    #${settingsPageId} [data-check-result] { white-space: pre-line; margin: 0; }
    #${settingsPageId} .esj-warning code { color: var(--esj-link); background: transparent; padding: 0; }
    #${settingsPageId} [data-cache] { white-space:nowrap; text-align: right; max-width: 45%; flex: 0 0 auto; }
    #${settingsPageId} .esj-warning li { overflow-wrap: anywhere; }
    #${settingsPageId} [data-check-result] { overflow-wrap: anywhere; }
    #${settingsPageId} .esj-warning { box-sizing: border-box; width: min(420px, calc(100% - 38px)); font-size: 15px; line-height: 1.6; }
    :root.esj-debug-running, :root.esj-debug-running body { overflow:hidden !important; overscroll-behavior:none; }
    :root.esj-debug-running #${settingsPageId} { display:none !important; }
    #${settingsPageId} [data-view=diagnostics] label.esj-setting-row { padding-bottom:12px; border-bottom:1px solid var(--esj-edge); }
    #${settingsPageId} .esj-muted { opacity:.52; filter:grayscale(1); }
    :root #${settingsPageId} .esj-warning:is([data-warning=record],[data-warning=enable],[data-warning=appearance])[open] h2,
    #${settingsPageId} .esj-warning b, #${settingsPageId} [data-check-result] b { color:var(--esj-danger)!important; }
    #${settingsPageId} [data-error] { color:var(--esj-feedback-error,#bc343b)!important; }
    #${settingsPageId} #esj-helper-settings-title:focus,
    #${settingsPageId} .esj-reset-dialog h2[tabindex="-1"]:focus { outline:none; }
    #${settingsPageId} [data-view=diagnostics] button:focus-visible,
    #${settingsPageId} .esj-reset-dialog button:focus-visible { outline:2px solid var(--esj-accent); outline-offset:2px; }
    #${settingsPageId} .esj-warning :is(b,strong) { font-weight:700; }
    #${settingsPageId} .esj-warning { overflow:auto; overscroll-behavior:contain; max-height:calc(100dvh - 32px); }
    #${settingsPageId} .esj-warning li { margin:4px 0; }
    #${settingsPageId} .esj-warning h2 { font-size: 20px; font-weight:600; margin: 0; text-align: center; }
    #${settingsPageId} .esj-warning p { text-indent:0; text-align:left; font-size:15px; line-height:inherit; margin:0 0 12px; }
    #${settingsPageId} .esj-warning:is([data-warning=appearance],[data-warning=appearance-transition],[data-warning=apple-toc],[data-warning=apple-pagination]) p + p { margin-top:1em; }
    #${settingsPageId} .esj-warning li { list-style: disc; }
    #${settingsPageId} [data-warning=debug][open] {
      display:flex; flex-direction:column; max-height:calc(100vh - 32px); max-height:calc(100dvh - 32px); overflow:hidden;
    }
    #${settingsPageId} [data-warning=debug] .card-body { display:flex; flex-direction:column; min-height:0; }
    #${settingsPageId} [data-warning=debug] form { flex:none; }
    #${settingsPageId} .esj-plan { min-height:0; overflow:auto; overscroll-behavior:contain; }
    #${settingsPageId} [data-author] {
      text-align:left; font-style:normal; overflow-wrap:anywhere; background:none; box-shadow:none;
      padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid var(--esj-edge);
    }
    #${settingsPageId} [data-author] small { opacity:.78; font-size:13px; }
    #${settingsPageId} [data-description] { white-space:pre-line; }
    #${settingsPageId} [data-fold] {
      display:flex; width:100%; min-height:44px; align-items:center; justify-content:space-between;
      color:inherit; font:inherit; font-weight:600; cursor:pointer; padding:0 4px; background:none; border:0;
    }
    #${settingsPageId} [data-fold] span:last-child { font-size:14px; white-space:nowrap; }
    #${settingsPageId} [data-fold] span:last-child::after {
      content:""; display:inline-block; width:9px; height:9px; margin:0 4px 3px 10px;
      border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(45deg);
    }
    #${settingsPageId} [data-fold][aria-expanded=true] span:last-child::after { transform:rotate(225deg); margin-bottom:-1px; }
    #${settingsPageId} #esj-interfaces { overflow-y:auto; overscroll-behavior:contain; margin:4px 0 0; padding-left:20px; max-height:32vh; }
    #${settingsPageId} #esj-interfaces [data-high], #${settingsPageId} #esj-interfaces [data-high] code { font-weight:700; }
    @media (max-height:430px) {
      #${settingsPageId} [data-warning=debug] :is(.card-header,.card-body) { padding:6px 12px; }
      #${settingsPageId} [data-warning=debug] :is(form,p,[data-author]) { margin:4px 0; }
      #${settingsPageId} [data-warning=debug] { line-height:1.3; }
    }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `;
  document.head.append(css);
}

export function mountSettingsPage(updates, pageTitle, content, setNavigationActive, siteReady) {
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

  const heading = page.querySelector('h1');
  const panels = page.querySelector('.esj-settings-panels');
  const { loadPreferences, closeResetDialog } = mountSettingsControls(panels, updates);
  const showTools = mountTools(page, panels, showRoute, siteReady);
  let route;

  function syncInterface() {
    const language = readInterfaceLanguage();
    page.lang = language;
    heading.textContent = showTools(route, language) || settingsLabel(language);
    if (!page.hidden) pageTitle.setViewTitle(heading.textContent + ' - ESJ Zone');
  }

  function showRoute() {
    const showSettings = isSettings();
    const changed = route !== toolRoute();
    route = toolRoute();
    syncInterface();
    document.documentElement.classList.toggle(settingsOpen, showSettings);
    if (!changed && showSettings === !page.hidden) return;
    if (!showSettings) closeResetDialog();

    page.hidden = !showSettings;
    setNavigationActive(showSettings);
    if (showSettings) {
      if (!route) void loadPreferences();
      pageTitle.setViewTitle(heading.textContent + ' - ESJ Zone');
      closeMobileMenu();
      document.querySelector('.customizer.open > .customizer-toggle')?.click();
      window.scrollTo(0, 0);
      heading.focus({ preventScroll: true });
    } else {
      pageTitle.setViewTitle(undefined);
    }
  }

  content.append(page);
  try {
    showRoute();
  } catch (error) {
    document.documentElement.classList.remove(settingsOpen);
    page.remove();
    setNavigationActive(false);
    pageTitle.setViewTitle(undefined);
    throw error;
  }

  observeInterfaceLanguage(syncInterface);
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
    if (event.persisted && !page.hidden && !route) void loadPreferences();
    showRoute();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !page.hidden && !route) void loadPreferences();
  });
  return copyright => {
    const link = document.createElement('a');
    link.className = 'esj-footer-settings-link';
    link.href = getSettingsUrl();
    link.textContent = `ESJ Helper V${SCRIPT_VERSION}`;
    copyright.prepend(link, document.createElement('br'));
  };
}
