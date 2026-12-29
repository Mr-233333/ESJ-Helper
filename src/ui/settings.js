import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { SCRIPT_VERSION } from '../updates.js';
import { translations } from './messages.js';
import { getSettingsUrl } from './settings-navigation.js';
import { checkForUpdate, updatePageUrl, updatePending } from './update-status.js';
import { uiFontFamily } from './typography.js';

export function mountSettingsFooter(updates, panel, toggle) {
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
      .esj-helper-customizer .esj-managed-note {
        font-size:12px; font-weight:400; opacity:.8; white-space:normal;
      }
      .esj-helper-customizer [data-esj-locked] { opacity:.42; filter:grayscale(1); }
      .esj-helper-customizer [data-esj-locked] a { pointer-events:none; }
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

  function lockGroup(messages) {
    const note = document.createElement('span');
    note.className = 'esj-managed-note';
    const text = document.createElement('span');
    text.style.fontFamily = uiFontFamily;
    note.attachShadow({ mode:'open' }).append(text);
    let group, previous, locked = false;

    function update() {
      if (!group) return;
      if (locked && !previous) {
        previous = { inert:group.hasAttribute('inert'), aria:group.getAttribute('aria-disabled') };
        group.setAttribute('inert', '');
        group.setAttribute('aria-disabled', 'true');
        group.setAttribute('data-esj-locked', '');
        const heading = group.previousElementSibling;
        if (heading?.matches('.customizer-title')) heading.append(note);
      } else if (!locked && previous) {
        group.toggleAttribute('inert', previous.inert);
        if (previous.aria === null) group.removeAttribute('aria-disabled');
        else group.setAttribute('aria-disabled', previous.aria);
        group.removeAttribute('data-esj-locked');
        note.remove();
        previous = undefined;
      }
    }
    return {
      attach(node) {
        group = node;
        // Older engines without inert still need keyboard and pointer protection.
        group.addEventListener('click', event => {
          if (locked && event.isTrusted) {
            event.preventDefault();
            event.stopImmediatePropagation();
          }
        }, true);
        update();
      },
      set(value) { locked = value; update(); },
      translate(simple) { text.textContent = messages[Number(simple)]; },
    };
  }
  const language = lockGroup([' (已由簡繁轉換選項接管)', ' (已由简繁转换选项接管)']);
  const color = lockGroup([' (已由外觀選項接管)', ' (已由外观选项接管)']);
  const syncColor = () => color.set(document.documentElement.hasAttribute('data-esj-managed'));
  new MutationObserver(syncColor).observe(document.documentElement, { attributes:true, attributeFilter:['data-esj-managed'] });
  syncColor();

  const footer = document.createElement('div');
  footer.id = 'esj-helper-settings';
  const root = footer.attachShadow({ mode: 'open' });
  root.innerHTML = `
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${uiFontFamily}; }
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
        <a id="more-settings"></a>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`;
  panel.appendChild(footer);

  const checkUpdate = root.getElementById('check-update');
  const moreSettings = root.getElementById('more-settings');
  moreSettings.href = getSettingsUrl();
  const updateLabel = checkUpdate.querySelector('.update-label');
  const updateActionDot = checkUpdate.querySelector('.update-action-dot');
  const result = root.querySelector('.result');
  const resultText = result.querySelector('span');
  const updateLink = result.querySelector('a');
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
    footer.lang = lang;
    moreSettings.textContent = translations.moreSettings[Number(simplified)];
    language.translate(simplified);
    color.translate(simplified);
    refreshUpdateIndicators();
    if (renderResult) resultText.textContent = renderResult(simplified);
    updateLink.href = updatePageUrl(simplified);
    updateLink.hidden = !showUpdateLink;
  }

  async function runCheck(pending, work) {
    showUpdateLink = false;
    renderResult = pending;
    checkUpdate.disabled = true;
    result.hidden = false;
    refresh();
    try {
      renderResult = await work();
    } finally {
      refresh();
      checkUpdate.disabled = false;
    }
  }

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
  return {
    attachLanguage: language.attach,
    attachColor: color.attach,
    setReadingScope(scope) { language.set(scope === 'site'); },
    finishLayout() {
      if (footer.nextElementSibling) panel.append(footer);
    }
  };
}
