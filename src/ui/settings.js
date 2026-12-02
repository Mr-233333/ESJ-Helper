import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { SCRIPT_VERSION } from '../updates.js';
import { loadOpenCC } from '../conversion/opencc.js';
import { translations } from './messages.js';
import { getSettingsUrl } from './settings-page.js';
import { checkForUpdate, updatePageUrl, updatePending } from './update-status.js';

const panelFont = '"Maven Pro", Helvetica, Arial, sans-serif';

export function mountSettingsFooter(updates) {
  const panel = document.querySelector('.customizer .customizer-body');
  const toggle = panel?.parentElement.querySelector('.customizer-toggle');
  if (!toggle || document.getElementById('esj-helper-settings')) return;
  const languageSwitch = panel.querySelector('.customizer-text-switch > .trans[data-encode]')?.parentElement;
  const updateDot = document.createElement('span');
  updateDot.className = 'esj-helper-update-dot';
  updateDot.hidden = true;
  updateDot.setAttribute('role', 'img');
  updateDot.setAttribute('aria-label', '有新版本');
  toggle.appendChild(updateDot);

  const panelStyle = document.createElement('style');
  panelStyle.textContent = `
      .customizer .customizer-body.esj-helper-customizer {
        box-sizing: border-box;
        max-height: calc(100vh - 85px);
        max-height: calc(100dvh - 85px);
        overflow-y: auto;
      }
      .esj-helper-customizer .esj-customizer-reading-hint {
        margin: -8px 0 12px;
        color: #c2cdd8;
        font-size: 13px;
        line-height: 1.5;
      }
      .esj-helper-customizer .esj-customizer-reading-hint[hidden] { display: none; }
      .customizer-toggle > .esj-helper-update-dot:not([hidden]) {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 7px;
        height: 7px;
        box-sizing: border-box;
        border: 1px solid #374250;
        border-radius: 50%;
        background: #ff5151;
        pointer-events: none;
      }
    `;
  document.head.appendChild(panelStyle);
  panel.classList.add('esj-helper-customizer');

  const readingHint = document.createElement('p');
  readingHint.className = 'esj-customizer-reading-hint';
  readingHint.hidden = true;
  const readingHintText = document.createElement('span');
  // Shadow DOM shields selectors, but text still inherits the host's font.
  readingHintText.style.fontFamily = panelFont;
  readingHint.attachShadow({ mode: 'open' }).append(readingHintText);
  languageSwitch?.after(readingHint);

  const footer = document.createElement('div');
  footer.id = 'esj-helper-settings';
  const root = footer.attachShadow({ mode: 'open' });
  root.innerHTML = `
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${panelFont}; }
        p { margin: 0; font-size: 13px; line-height: 1.5; }
        .version { border-top: 1px solid rgba(255,255,255,.16); padding-top: 12px; font-weight: 600; }
        .actions {
          display: flex; align-items: center; gap: 6px; margin: 2px 0;
          -webkit-text-size-adjust: 100%; text-size-adjust: 100%;
        }
        .actions button, .actions a {
          display: inline-flex; align-items: center; box-sizing: border-box;
          flex: none; padding: 5px 0; min-height: 32px; border: 0; background: none;
          color: inherit; font: inherit; font-size: 13px; white-space: nowrap; text-decoration: none; cursor: pointer;
        }
        .separator { flex: 0 0 1px; height: 13px; background: #c2cdd8; }
        #check-update { gap: 4px; text-align: left; }
        .update-action-dot { flex: 0 0 7px; height: 7px; border-radius: 50%; background: #ff5151; }
        .actions button:hover, .actions a:hover, .result a:hover { text-decoration: underline; }
        button:focus-visible, a:focus-visible { outline: 2px solid #cfdeed; outline-offset: 3px; }
        button:disabled { opacity: .6; cursor: wait; }
        .result { color: #c2cdd8; }
        .result:not([hidden]) { margin-top: 3px; }
        .result span { white-space: pre-line; }
        [hidden] { display: none; }
        .result a:not([hidden]) { display: inline-block; margin-inline-start: 6px; color: #e5effb; }
      </style>
      <p class="version">ESJ Helper V${SCRIPT_VERSION}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`;
  panel.appendChild(footer);

  const diagnostics = root.getElementById('diagnostics');
  const checkUpdate = root.getElementById('check-update');
  const moreSettings = root.getElementById('more-settings');
  moreSettings.href = getSettingsUrl();
  const updateLabel = checkUpdate.querySelector('.update-label');
  const updateActionDot = checkUpdate.querySelector('.update-action-dot');
  const result = root.querySelector('.result');
  const resultText = result.querySelector('span');
  const updateLink = result.querySelector('a');
  const controls = [diagnostics, checkUpdate];
  let renderResult;
  let showUpdateLink = false;
  updates.subscribe(refreshUpdateIndicators);

  function refreshUpdateIndicators() {
    const hasUpdate = updates.hasUpdate();
    const simplified = footer.lang === 'zh-Hans';
    const label = simplified ? '检查更新' : '檢查更新';
    const notice = simplified ? '[发现新版本]' : '[發現新版本]';
    updateLabel.textContent = hasUpdate ? label + notice : label;
    updateDot.hidden = updateActionDot.hidden = !hasUpdate;
  }

  function refresh() {
    const lang = readInterfaceLanguage();
    const simplified = lang === 'zh-Hans';
    footer.lang = readingHint.lang = lang;
    diagnostics.textContent = simplified ? '诊断' : '診斷';
    moreSettings.textContent = translations.moreSettings[Number(simplified)];
    readingHintText.textContent = simplified ? '简繁转换已由插件接管' : '簡繁轉換已由外掛接管';
    refreshUpdateIndicators();
    if (renderResult) resultText.textContent = renderResult(simplified);
    updateLink.href = updatePageUrl(simplified);
    updateLink.hidden = !showUpdateLink;
  }

  async function runCheck(pending, work) {
    showUpdateLink = false;
    renderResult = pending;
    controls.forEach(control => { control.disabled = true; });
    result.hidden = false;
    refresh();
    try {
      renderResult = await work();
    } finally {
      refresh();
      controls.forEach(control => { control.disabled = false; });
    }
  }

  diagnostics.addEventListener('click', () => runCheck(
    simple => simple ? '正在诊断…' : '正在診斷…',
    async () => {
      const available = await loadOpenCC().then(() => true, () => false);
      return simple => simple
        ? `网页注入已加载\nOpenCC依赖库${available ? '已加载' : '加载失败'}`
        : `網頁注入已載入\nOpenCC依賴庫${available ? '已載入' : '載入失敗'}`;
    }
  ));

  checkUpdate.addEventListener('click', () => runCheck(
    simple => updatePending[Number(simple)],
    async () => {
      const { message, available } = await checkForUpdate(updates);
      showUpdateLink = available === true;
      return simple => message[Number(simple)];
    }
  ));

  observeInterfaceLanguage(refresh);
  window.addEventListener('pageshow', updates.autoCheckUpdate);
  document.addEventListener('visibilitychange', updates.autoCheckUpdate);
  updates.autoCheckUpdate();
  return scope => {
    readingHint.hidden = scope === 'default';
  };
}
