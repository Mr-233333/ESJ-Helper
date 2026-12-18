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

export function mountSettingsPageStyles() {
  const css = document.createElement('style');
  const needsRouteStyles = !document.getElementById(settingsRouteStyleId);
  if (needsRouteStyles) css.id = settingsRouteStyleId;
  css.textContent = `${needsRouteStyles ? settingsRouteStyles : ''}
    #${settingsPageId}[hidden],
    #${settingsPageId} [hidden] { display: none !important; }

    #${settingsPageId} .page-title { margin-bottom: 32px; }
    #${settingsPageId} .esj-settings-panels { max-width: 830px; }
    #${settingsPageId} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${settingsPageId} .card-body { padding: 1rem 1.25rem; }
    #${settingsPageId} .esj-settings-card fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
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
    #${settingsPageId} .esj-setting-row small { display: block; margin-top: 4px; color: #677580; }
    #${settingsPageId} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${settingsPageId} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${settingsPageId} .esj-settings-card .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${settingsPageId} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; padding: 0; margin: 0 0 6px; font-size: 1rem; }
    #${settingsPageId} .esj-settings-card :is(.esj-reading-details, [data-reading-options], [data-option-group]) { margin-top: 12px; }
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
    #${settingsPageId} .esj-setting-hint { margin: 6px 0 0; color: #677580; font-size: .875rem; }
    #${settingsPageId} .esj-setting-hint:empty { display: none; }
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
    #${settingsPageId} .esj-tool-rows { display: grid; gap: 10px; }
    #${settingsPageId} .esj-tool-rows > * { min-width: 0; }
    #${settingsPageId} .esj-tool-rows strong { font-weight: 700; }
    #${settingsPageId} .esj-more { border-bottom: 1px solid #e1e7ec; padding-bottom: 16px; margin-bottom: 12px; }
    #${settingsPageId} .esj-more [data-open] {
      background: none; border: 0; padding: 0; font: inherit; color: inherit; text-decoration: none; text-align: left; width: 100%; cursor: pointer;
    }
    #${settingsPageId} .esj-more [data-open] > :last-child { font-size: 24px; }
    #${settingsPageId} [data-view] button:disabled, #${settingsPageId} .esj-more button:disabled {
      cursor: default; opacity: .65; filter: grayscale(1);
    }
    #${settingsPageId} [data-check-result] { white-space: pre-line; margin: 0; }
    #${settingsPageId} [data-cache] span { display: inline-block; }
    #${settingsPageId} .esj-warning code { color: #087dab; background: transparent; padding: 0; }
    #${settingsPageId} [data-cache] { text-align: right; max-width: 45%; flex: 0 0 auto; }
    #${settingsPageId} .esj-warning li { overflow-wrap: anywhere; }
    #${settingsPageId} [data-check-result] { overflow-wrap: anywhere; }
    #${settingsPageId} .esj-warning { box-sizing: border-box; width: min(420px, calc(100% - 38px)); font-size: 15px; line-height: 1.6; }
    :root.esj-debug-running, :root.esj-debug-running body { overflow:hidden !important; overscroll-behavior:none; }
    :root.esj-debug-running #${settingsPageId} { display:none !important; }
    #${settingsPageId} [data-view=diagnostics] label.esj-setting-row { padding-bottom:12px; border-bottom:1px solid #88998d52; }
    #${settingsPageId} .esj-muted { opacity:.52; filter:grayscale(1); }
    #${settingsPageId} :is([data-warning=record],[data-warning=enable]) :is(h2,b),
    #${settingsPageId} [data-check-result] b { color:#bc343b; }
    #${settingsPageId} .esj-warning :is(b,strong) { font-weight:700; }
    #${settingsPageId} .esj-warning { overflow:auto; overscroll-behavior:contain; max-height:calc(100dvh - 32px); }
    #${settingsPageId} .esj-warning li { margin:4px 0; }
    #${settingsPageId} .esj-warning [value=confirm] { background:#b6313b; color:white; border-color:#b6313b; }
    @media (prefers-color-scheme:dark) {
      #${settingsPageId} .esj-warning[open] { background:#252b28; color:#f4f7f5; }
      #${settingsPageId} .esj-warning[open] :is(.card-header,.card-body,h2,p) { background:none; color:inherit; }
      #${settingsPageId} .esj-warning[open] code { color:#98c6a9; }
      #${settingsPageId} :is([data-warning=record],[data-warning=enable])[open] :is(h2,b) { color:#ff9395; }
    }
    #${settingsPageId} .esj-warning h2 { font-size: 20px; font-weight:600; margin: 0; text-align: center; }
    #${settingsPageId} .esj-warning p { text-indent:0; text-align:left; font-size:15px; line-height:inherit; margin:0 0 12px; }
    #${settingsPageId} .esj-warning li { list-style: disc; }
    #${settingsPageId} [data-warning=debug][open] {
      display:flex; flex-direction:column; max-height:calc(100vh - 32px); max-height:calc(100dvh - 32px); overflow:hidden;
    }
    #${settingsPageId} [data-warning=debug] .card-body { display:flex; flex-direction:column; min-height:0; }
    #${settingsPageId} [data-warning=debug] form { flex:none; }
    #${settingsPageId} [data-author] {
      border-radius:10px; padding:10px 12px; background:#f2f4f5; margin-bottom:12px;
      text-align:left; font-style:normal; white-space:normal; overflow-wrap:anywhere;
      max-height:24vh; overflow:auto; flex-shrink:1;
    }
    #${settingsPageId} [data-author] strong { font-weight:600; }
    #${settingsPageId} [data-author] :is(small,[data-version]) { opacity:.75; font-size:13px; }
    #${settingsPageId} [data-fold] { color:inherit; font:inherit; font-weight:600; cursor:pointer; text-align:left; padding:0; background:none; border:0; }
    #${settingsPageId} [data-fold]::after { content:"▸"; float:right; }
    #${settingsPageId} [data-fold][aria-expanded=true]::after { content:"▾"; }
    #${settingsPageId} #esj-interfaces { overflow-y:auto; overscroll-behavior:contain; margin:4px 0 0; padding-left:20px; min-height:0; }
    #${settingsPageId} #esj-interfaces [data-high], #${settingsPageId} #esj-interfaces [data-high] code { font-weight:700; }
    #${settingsPageId} [data-fold][aria-expanded=false] + ul > :not([data-high]) { display:none; }
    @media (prefers-color-scheme:dark) { #${settingsPageId} [data-author] { background:#ffffff16; } }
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

export function mountSettingsPage(updates, pageTitle, content, setNavigationActive) {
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
  const showTools = mountTools(page, panels, showRoute);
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
