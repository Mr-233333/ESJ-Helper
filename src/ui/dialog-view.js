import { uiFontFamily } from './typography.js';

export function motionStyles(scope = '') {
  return `
    ${scope}.esj-motion {
        display: grid; grid-template-rows: 0fr; opacity: 0; visibility: hidden;
        transition: grid-template-rows 290ms ease, opacity 180ms ease, visibility 0s 290ms;
      }
    ${scope}.esj-motion:not([data-expanded]) { pointer-events: none; }
    ${scope}.esj-motion[data-expanded] {
        grid-template-rows: 1fr; opacity: 1; visibility: visible;
        transition: grid-template-rows 290ms ease, opacity 180ms ease, visibility 0s;
      }
    ${scope}.esj-motion > div { min-height: 0; overflow: hidden; }
    ${scope}.esj-motion :focus-visible { outline-offset: -2px; }`;
}

export function setExpanded(element, expanded) {
  element.toggleAttribute('data-expanded', expanded);
  element.toggleAttribute('inert', !expanded);
  element.setAttribute('aria-hidden', String(!expanded));
}

export function createDialogView(actions) {
  const triggerStyle = document.createElement('style');
  triggerStyle.textContent = `
    #esj-download-trigger.btn { color: #fff; background-color: #4f755d; border-color: #4f755d; }
    #esj-download-trigger.btn:hover { background-color: #40614d; border-color: #40614d; }
    #esj-download-trigger.btn:focus-visible { outline: 2px solid #4f755d; outline-offset: 3px; }
    @media (max-width: 400px) {
      #esj-download-trigger.btn { padding-inline: 12px; }
    }
  `;
  (document.head || document.documentElement).appendChild(triggerStyle);

  const trigger = document.createElement('button');
  trigger.id = 'esj-download-trigger';
  trigger.type = 'button';
  trigger.className = 'btn btn-success m-b-10';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.innerHTML = '<i class="icon-download" aria-hidden="true"></i> <span></span>';
  const triggerLabel = trigger.querySelector('span');
  actions.appendChild(trigger);

  // 隔离站点的全局排版和整页简繁转换，界面文字由当前站内设置统一更新。
  const panel = document.createElement('div');
  panel.id = 'esj-download-panel';
  const root = panel.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      dialog, *, *::before, *::after { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: min(420px, calc(100% - 28px));
        max-height: calc(100% - 28px); max-height: calc(100dvh - 28px);
        margin: auto; padding: clamp(16px, 5vw, 24px); border: 1px solid #e3e3e3; border-radius: 16px;
        background: #fff; color: #242424; font: inherit; font-family: ${uiFontFamily};
        line-height: 1.45; color-scheme: light;
        box-shadow: 0 16px 48px rgb(0 0 0 / 16%); overflow: auto; overscroll-behavior: contain;
      }
      dialog::backdrop { background: rgb(0 0 0 / 30%); }
      :focus-visible { outline: 2px solid #4f755d; outline-offset: 2px; }
      header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      h2 { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 650; }
      #esj-dialog-title:focus { outline: none; }
      button, input, select { font: inherit; }
      dialog[data-probe] {
        z-index:2147483646; pointer-events:none; inset:64px 0 208px;
        max-height:calc(100% - 280px); max-height:calc(100dvh - 280px);
      }
      @media (max-height:480px) {
        dialog[data-probe] { inset:38px 0 148px; max-height:calc(100% - 190px); }
      }
      .esj-close {
        position: relative; display: grid; place-items: center; flex: 0 0 38px; width: 38px; height: 36px;
        padding: 0; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #46564c; cursor: pointer;
      }
      .esj-close::before { content: ""; position: absolute; inset: -5px -4px; }
      .esj-close-icon { position: relative; width: 16px; height: 16px; }
      .esj-close-icon::before, .esj-close-icon::after {
        content: ""; position: absolute; inset: 7px 1px auto; height: 2px;
        border-top: 2px solid currentColor; border-radius: 2px;
      }
      .esj-close-icon::before { transform: rotate(45deg); }
      .esj-close-icon::after { transform: rotate(-45deg); }
      @media (hover: hover) {
        .esj-close:hover:not(:disabled) { background: #f4f4f4; }
      }
      .esj-close:active:not(:disabled) { background: #e8eee9; }
      .esj-meta { display: grid; gap: 8px; margin: 0 0 16px; padding: 12px 0; border-block: 1px solid #e8e8e8; }
      .esj-meta-row { display: grid; grid-template-columns: 3em minmax(0, 1fr); gap: 12px; align-items: center; }
      .esj-meta-row label { color: #5b5b5b; font-size: 14px; }
      fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
      .esj-section + .esj-section { margin-top: 16px; }
      .esj-label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 650; }
      .esj-range { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; }
      .esj-separator { color: #5b5b5b; font-size: 14px; }
      input, select {
        width: 100%; min-width: 0; height: 42px; margin: 0; padding: 0 10px;
        border: 1px solid #d6d6d6; border-radius: 9px; background: #fff; color: #242424; font-size: 16px;
      }
      #esj-export-script[data-inset-arrow] {
        appearance: none; padding-right: 34px; text-overflow: ellipsis;
        background-image: linear-gradient(45deg, transparent 41%, currentColor 42% 58%, transparent 59%),
          linear-gradient(-45deg, transparent 41%, currentColor 42% 58%, transparent 59%);
        background-position: right 17px center, right 12px center;
        background-size: 5px 6px; background-repeat: no-repeat;
      }
      [hidden] { display: none !important; }
      .esj-engine { margin-top: 10px; padding: 6px 12px; border: 1px solid #e8e8e8; border-radius: 9px; }
      .esj-choice, .esj-idioms { display: flex; align-items: center; gap: 9px; min-height: 34px; font-size: 14px; }
      .esj-choice input { width: 16px; height: 16px; accent-color: #4f755d; }
      .esj-choice input:disabled + span { color: #767676; }
      .esj-idioms { justify-content: space-between; border-top: 1px solid #e8e8e8; margin-top: 5px; padding: 7px 0 1px; }
      .esj-switch { position: relative; flex: 0 0 36px; height: 22px; }
      .esj-switch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
      .esj-switch-track { display: block; height: 100%; padding: 2px; border-radius: 11px; background: #767676; }
      .esj-switch-track::before {
        display: block; width: 18px; height: 18px; border-radius: 50%; background: #fff; content: "";
      }
      .esj-switch input:focus-visible + .esj-switch-track { outline: 2px solid #4f755d; outline-offset: 2px; }
      .esj-switch input:checked + .esj-switch-track { background: #4f755d; }
      .esj-switch input:checked + .esj-switch-track::before { transform: translateX(14px); }
      .esj-hint, .esj-preview, .esj-status, .esj-elapsed {
        margin: 6px 0 0; color: #5b5b5b; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere;
      }
      .esj-preview { margin-top: 2px; }
      .esj-preview:empty, .esj-status:empty { display: none; }
      .esj-password, .esj-details { font-size: 14px; overflow-wrap: anywhere; }
      .esj-password small { display:block; color:#677580; }
      .esj-password-actions { margin:5px 0 8px; }
      .esj-unlock { display:grid; margin:5px 0; }
      .esj-unlock > * { grid-area:1/1; min-width:0; }
      .esj-unlock a {
        display:flex; align-items:center; justify-content:center; gap:6px; height:42px;
        color:#395d45; background:#edf5ef; border:1px solid #81a48b; border-radius:9px; text-decoration:none;
      }
      .esj-password:not([data-manual]) a, .esj-password[data-manual] .esj-unlock > div {
        opacity:0; visibility:hidden; pointer-events:none;
      }
      .esj-password input[aria-invalid=true] { border-color:#b53a3a; outline-color:#b53a3a; background:#fff6f6; }
      @media (prefers-reduced-motion: no-preference) {
        .esj-unlock > * { transition:opacity 200ms ease, visibility 200ms; }
        .esj-unlock input { transition:border-color 200ms ease, background-color 200ms ease; }
        .esj-password [data-confirm] { transition:opacity 160ms ease; }
      }
      .esj-password .esj-choice input { flex:0 0 16px; }
      .esj-password-actions button { flex:1; }
      .esj-password button[data-confirm] { background:#4f755d; color:white; border-color:#4f755d; }
      .esj-password [role=alert] { overflow:hidden; font-size:13px; color:#a43131; }
      .esj-outcome { position: relative; display:flex; align-items:baseline; gap:8px; justify-content:space-between; }
      .esj-outcome[data-result-state] { align-items:center; margin:0 0 14px; color:#465f50; }
      .esj-outcome[data-result-state] .esj-status { color:inherit; font-size:16px; font-weight:600; margin:0; flex:1; }
      .esj-outcome[data-result-state="partial"] { color:#946529; }
      .esj-outcome:not([data-result-state]) svg { display:none; }
      .esj-outcome svg { flex:0 0 18px; }
      .esj-details > div { box-shadow:inset 0 1px #e8e8e8, inset 0 -1px #e8e8e8; }
      .esj-details[data-expanded] { margin-bottom:6px; }
      .esj-size { white-space:nowrap; font-size:13px; color:#677580; }
      .esj-details [data-result] {
        display:grid; grid-template-columns:16px auto minmax(0,1fr); align-items:center;
        gap:5px 8px; margin:16px 0; color:#5b5b5b;
      }
      .esj-details svg { color:#718079; }
      .esj-details span:last-of-type { color:#242424; }
      .esj-details span:last-of-type, .esj-details small { text-align:right; }
      .esj-details small { grid-column:2/-1; margin-top:-2px; color:#677580; font-size:13px; }
      .esj-details :is(span, small).esj-warning { color:#a25b26; }
      .esj-body { position:relative; display:flow-root; }
      .esj-body[data-moving] { overflow:hidden; }
      .esj-body[data-moving] .esj-motion, .esj-options.esj-motion, .esj-status-row .esj-motion { transition:none; }
      .esj-input-slot { min-width:0; flex:1; height:42px; }
      .esj-input-slot:empty { border:1px solid #d6d6d6; border-radius:9px; }
      .esj-status-row { margin-top: 10px; }
      .esj-meta input:disabled { opacity: .68; }
      ${motionStyles()}
      .esj-motion.esj-engine-motion, .esj-motion.esj-idioms-motion { transition: none; }

      .esj-progress-box { padding: 8px 1px 1px; }
      .esj-progress-track {
        --track-height: 8px; height: var(--track-height); margin-bottom: 10px; border-radius: var(--track-height); background: #e8ebe8; position: relative; overflow: hidden;
      }
      .esj-progress-capsule {
        position: absolute; inset: 0 auto 0 0; width: 30%; min-width: min(100%, var(--track-height));
        border-radius: inherit; background: #4f755d;
      }
      .esj-progress-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .esj-progress-actions button {
        min-height: 36px; padding: 5px 10px; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #46564c; font-size: 14px; cursor: pointer;
      }
      .esj-result-actions { flex-wrap: wrap; gap: 4px; }
      .esj-result-buttons { display: flex; gap: 6px; margin-left: auto; white-space: nowrap; }
      @media (max-width: 370px) {
        .esj-result-buttons { gap: 3px; }
        .esj-result-buttons button { padding-inline: 4px; }
      }
      .esj-progress-actions [data-cancel-download] { border-color: #c75151; color: #c75151; }
      .esj-tip {
        position: relative; display: grid; justify-items: center; align-items: center;
        margin: 0; padding-top: 8px; text-align: center; color: #586e60; font-size: 13px;
        visibility: hidden;
      }
      .esj-tip[data-showing] { visibility: inherit; }
      .esj-tip svg { position: absolute; left: 50%; inset-block: 8px 0; margin-block: auto; }
      .esj-tip-text, .esj-tip-measure {
        width: max-content; max-width: max(0px, calc(100% - 40px)); white-space: nowrap;
        overflow: hidden; text-overflow: ellipsis;
      }
      .esj-tip-text { transform: translateX(10px); }
      .esj-tip-measure { position: absolute; visibility: hidden; pointer-events: none; }
      @supports ((background-clip: text) or (-webkit-background-clip: text)) {
        .esj-tip[data-animating] .esj-tip-text {
          background-image: linear-gradient(90deg, #586e60 34%, #91a798 50%, #586e60 66%);
          background-size: 300% 100%; background-repeat: no-repeat;
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: esj-tip-shimmer 3s linear infinite;
        }
      }
      @keyframes esj-tip-shimmer {
        from { background-position: 100% 0; }
        to { background-position: 0% 0; }
      }
      dialog[data-reduced] .esj-motion { transition:none !important; }
      @media (prefers-reduced-motion: reduce) {
        .esj-motion, .esj-motion[data-expanded] { transition: none; }
        .esj-tip[data-animating] .esj-tip-text { animation: none !important; }
        .esj-tip[data-animating] .esj-tip-text { color: inherit; }
      }
      .esj-status[data-error] { color: #a43131; }
      dialog[data-probe] :is(.esj-status[data-error],.esj-warning,[role=alert],[data-cancel-download]) { color:var(--esj-danger,#dc3545); }
      dialog[data-probe] [data-cancel-download] { border-color:currentColor; }
      .esj-elapsed {
        margin: 0; white-space: nowrap; font-variant-numeric: tabular-nums;
      }
      .esj-formats { display: grid; grid-template-columns: auto repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 18px; }
      .esj-more-settings {
        display: grid; place-items: center; padding-inline: 4px;
        color: inherit; font-size: 14px; text-decoration: none; white-space: nowrap;
      }
      .esj-more-settings[aria-disabled="true"] { opacity: .55; cursor: default; }
      .esj-formats button {
        height: 42px; padding: 0 8px; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #333; font-size: 14px; font-weight: 650; white-space: nowrap; cursor: pointer;
      }
      @media (max-width: 360px) {
        .esj-formats { gap: 8px; }
        .esj-formats button { padding-inline: 4px; }
      }
      .esj-formats .esj-epub { background: #46614f; border-color: #46614f; color: #fff; }
      .esj-formats button:hover:not(:disabled) { background: #f4f4f4; }
      .esj-formats .esj-epub:hover:not(:disabled) { background: #384f40; border-color: #384f40; }
      button:disabled { opacity: .55; cursor: default; }
      @media (prefers-color-scheme: dark) {
        dialog { background:#252b28; color:#f4f7f5; color-scheme:dark; border-color:#58655e; }
        input, select, .esj-close, .esj-progress-actions button:not([data-confirm]), .esj-formats button:not(.esj-epub) {
          background:#303834; color:#f4f7f5; border-color:#708077;
        }
        .esj-meta-row label, .esj-password small, .esj-status, .esj-hint, .esj-preview, .esj-elapsed, .esj-separator,
        .esj-outcome[data-result-state], .esj-details [data-result], .esj-details span:last-of-type,
        .esj-details small, .esj-tip, .esj-size { color:#c0ccc5; }
        .esj-progress-track { background:#414d46; }
        .esj-progress-capsule { background:#98c6a9; }
        .esj-password .esj-unlock input[aria-invalid=true] { background:#422c2c; border-color:#ff9999; outline-color:#ff9999; }
        .esj-unlock a { color:#d8f6e0; background:#304839; }
        .esj-password [role=alert], .esj-status[data-error], .esj-progress-actions button[data-cancel-download] { color:#ffa8a8; }
        .esj-details :is(span, small).esj-warning, .esj-outcome[data-result-state="partial"] { color:#efbf87; }
        .esj-tip[data-animating] .esj-tip-text { background-image:linear-gradient(90deg,#b0c8b5 34%,#fff 50%,#b0c8b5 66%); }
      }
    </style>
    <dialog id="esj-download-dialog" aria-labelledby="esj-dialog-title">
      <header>
        <h2 id="esj-dialog-title" data-text="download" tabindex="-1" autofocus></h2>
        <button class="esj-close" type="button" data-aria="close"><span class="esj-close-icon" aria-hidden="true"></span></button>
      </header>
      <div class="esj-body">
      <form novalidate>
        <fieldset>
          <div class="esj-meta">
            <div class="esj-meta-row">
              <label for="esj-export-title" data-text="title"></label>
              <input id="esj-export-title" name="title" type="text" required>
            </div>
            <div class="esj-meta-row">
              <label for="esj-export-author" data-text="author"></label>
              <input id="esj-export-author" name="author" type="text" data-placeholder="unknownAuthor">
            </div>
          </div>
          <div class="esj-motion esj-options" data-expanded><div>
          <div class="esj-section" role="group" aria-labelledby="esj-range-label">
            <span class="esj-label" id="esj-range-label" data-text="chapters"></span>
            <div class="esj-range">
              <input name="start" type="number" inputmode="numeric" data-aria="start" aria-describedby="esj-range-hint esj-range-preview" min="1" step="1" required>
              <span class="esj-separator" aria-hidden="true">至</span>
              <input name="end" type="number" inputmode="numeric" data-aria="end" aria-describedby="esj-range-hint esj-range-preview" min="1" step="1" required>
            </div>
            <p class="esj-hint" id="esj-range-hint"></p>
            <p class="esj-preview" id="esj-range-preview"></p>
          </div>
          <div class="esj-section">
            <label class="esj-label" for="esj-export-script" data-text="script"></label>
            <select id="esj-export-script" name="script">
              <option value="original" data-text="original"></option>
              <option value="simplified" data-text="simplified"></option>
              <option value="traditional" data-text="traditional"></option>
            </select>
            <div class="esj-motion esj-engine-motion" inert aria-hidden="true"><div>
            <div class="esj-engine" role="group" data-aria="engines">
              <label class="esj-choice">
                <input type="radio" name="engine" value="site" checked>
                <span data-text="siteEngine"></span>
              </label>
              <label class="esj-choice">
                <input type="radio" name="engine" value="opencc">
                <span>OpenCC</span>
              </label>
              <label class="esj-choice">
                <input type="radio" name="engine" value="fanhuaji" disabled>
                <span data-text="fanhuajiEngine"></span>
              </label>
              <div class="esj-motion esj-idioms-motion" inert aria-hidden="true"><div>
              <label class="esj-idioms">
                <span data-text="convertIdioms"></span>
                <span class="esj-switch">
                  <input type="checkbox" name="idioms" role="switch">
                  <span class="esj-switch-track" aria-hidden="true"></span>
                </span>
              </label>
              </div></div>
            </div>
            </div></div>
          </div>
          <div class="esj-formats">
            <a class="esj-more-settings" data-text="moreSettings"></a>
            <button type="submit" value="txt" data-text="txt"></button>
            <button class="esj-epub" type="submit" value="epub" data-text="epub"></button>
          </div>
          </div></div>
        </fieldset>
      </form>
        <div class="esj-status-row">
          <div class="esj-motion esj-password" inert aria-hidden="true"><div>
            <label for="esj-secret" class="esj-label" data-text="passwordRequired"></label>
            <small></small>
            <div class="esj-unlock">
              <div class="esj-progress-actions">
                <span class="esj-input-slot"></span>
                <button type="button" style="flex:none" data-text="showPassword"></button>
              </div>
              <a data-visit target="_blank" rel="noopener noreferrer">
                <span data-text="nativeUnlock"></span>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2h5v5M14 2 7 9M6 3H3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-3"/></svg>
              </a>
            </div>
            <div id="esj-password-message" role="alert"></div>
            <label class="esj-choice"><input type="checkbox"><span data-text="reuse"></span></label>
            <div class="esj-progress-actions esj-password-actions">
              <button type="button" data-skip data-text="skip"></button>
              <button type="button" data-confirm data-text="confirm"></button>
            </div>
          </div></div>
          <div class="esj-outcome">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path/></svg>
            <p class="esj-status" id="esj-export-status" role="status" aria-live="polite"></p>
            <span class="esj-size"></span>
          </div>
          <div class="esj-motion esj-details" inert aria-hidden="true"><div></div></div>
          <div class="esj-motion esj-progress-area" inert aria-hidden="true"><div>
            <div class="esj-progress-box">
              <div class="esj-motion esj-track-motion" inert aria-hidden="true"><div>
                <div class="esj-progress-track" role="progressbar" aria-labelledby="esj-export-status">
                  <span class="esj-progress-capsule"></span>
                </div>
              </div></div>
              <div class="esj-progress-actions esj-result-actions">
                <span class="esj-elapsed" hidden><span data-text="elapsedLabel"></span> <span role="timer" data-aria="elapsedTime" hidden></span></span>
                <button type="button" data-cancel-download data-text="cancelDownload" hidden></button>
                <span class="esj-result-buttons" hidden>
                  <button type="button" data-save-report data-text="exportDiagnostic" hidden></button>
                  <button type="button" data-return-download data-text="returnDownload" hidden></button>
                </span>
              </div>
              <div class="esj-motion esj-tip-motion" inert aria-hidden="true"><div>
              <p class="esj-tip" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M7 0 8.7 5.3 14 7 8.7 8.7 7 14 5.3 8.7 0 7 5.3 5.3Z M13 10l.7 2.3L16 13l-2.3.7L13 16l-.7-2.3L10 13l2.3-.7Z"/></svg>
                <span class="esj-tip-text"></span><span class="esj-tip-measure"></span>
              </p>
              </div></div>
            </div>
          </div></div>
        </div>
      </div>
    </dialog>`;
  document.body.appendChild(panel);

  const dialog = root.querySelector('dialog');
  const dialogTitle = root.querySelector('#esj-dialog-title');
  const form = dialog.querySelector('form');
  const fields = dialog.querySelector('fieldset');
  const close = dialog.querySelector('.esj-close');
  const moreSettings = dialog.querySelector('.esj-more-settings');
  const titleInput = form.elements.namedItem('title');
  const authorInput = form.elements.namedItem('author');
  const rangeHint = dialog.querySelector('#esj-range-hint');
  const rangePreview = dialog.querySelector('#esj-range-preview');
  const status = dialog.querySelector('.esj-status');
  const elapsed = dialog.querySelector('[role=timer]');
  const from = form.elements.namedItem('start');
  const to = form.elements.namedItem('end');
  const scriptOption = form.elements.namedItem('script');
  // Chromium's native arrow ignores padding. Keep native rendering when
  // Android can't be identified (including desktop UA without client hints).
  if ((navigator.userAgentData?.platform === 'Android' || /Android/i.test(navigator.userAgent)) &&
      /(?:Chrome|Chromium)\//.test(navigator.userAgent)) scriptOption.dataset.insetArrow = '';
  const engineOptions = form.elements.namedItem('engine');
  const enginePanel = form.querySelector('.esj-engine-motion');
  const idiomsOption = form.elements.namedItem('idioms');
  const originalOption = scriptOption.querySelector('[value="original"]');
  return {
    trigger, triggerLabel, root, dialog, dialogTitle, form, fields, close, moreSettings,
    titleInput, authorInput, rangeHint, rangePreview, status, elapsed, from, to,
    scriptOption, engineOptions, enginePanel, idiomsOption, originalOption
  };
}
