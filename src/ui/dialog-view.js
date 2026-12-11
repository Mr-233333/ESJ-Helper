import { uiFontFamily } from './typography.js';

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
      .esj-status-row { margin-top: 10px; }
      .esj-meta input:disabled { opacity: .68; }
      .esj-motion {
        display: grid; grid-template-rows: 0fr; opacity: 0; visibility: hidden;
        transition: grid-template-rows 290ms ease, opacity 180ms ease, visibility 0s 290ms;
      }
      .esj-motion:not([data-expanded]) { pointer-events: none; }
      .esj-motion[data-expanded] {
        grid-template-rows: 1fr; opacity: 1; visibility: visible;
        transition: grid-template-rows 290ms ease, opacity 180ms ease, visibility 0s;
      }
      .esj-motion > div { min-height: 0; overflow: hidden; }
      .esj-motion :focus-visible { outline-offset: -2px; }
      .esj-progress-box { padding: 8px 1px 1px; }
      .esj-progress-track {
        height: 8px; margin-bottom: 10px; border-radius: 8px; background: #e8ebe8; position: relative; overflow: hidden;
      }
      .esj-progress-track > span {
        position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: #4f755d;
        transition: transform 200ms ease, opacity 180ms ease;
      }
      .esj-progress-value {
        width: 100%; transform-origin: left; transform: scaleX(var(--esj-progress, 0));
      }
      .esj-progress-track[data-paused] > span { transition: none; }
      .esj-progress-slide { width: 30%; opacity: 0; }
      .esj-progress-track[data-indeterminate] .esj-progress-value { opacity: 0; }
      .esj-progress-track[data-indeterminate] .esj-progress-slide { opacity: 1; }
      .esj-progress-track[data-indeterminate]:not([data-paused]) .esj-progress-slide {
        animation: esj-progress-sweep 1.6s ease-in-out infinite;
      }
      @keyframes esj-progress-sweep {
        0%, 100% { transform: translateX(0); }
        50% { transform: translateX(233.333%); }
      }
      .esj-progress-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .esj-progress-actions button {
        min-height: 36px; padding: 5px 10px; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #46564c; font-size: 14px; cursor: pointer;
      }
      .esj-tip {
        display: flex; justify-content: center; align-items: center; gap: 6px;
        margin: 0; padding-top: 8px; text-align: center; color: #586e60; font-size: 13px;
        visibility: hidden;
        transition: opacity 180ms ease;
      }
      .esj-tip[data-showing] { visibility: inherit; }
      .esj-tip[data-fading] { opacity: 0; }
      .esj-tip svg { flex: none; }
      @supports ((background-clip: text) or (-webkit-background-clip: text)) {
        .esj-tip[data-animating] span {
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
      @media (prefers-reduced-motion: reduce) {
        .esj-motion, .esj-motion[data-expanded], .esj-progress-track > span, .esj-tip { transition: none; }
        .esj-progress-track[data-indeterminate] .esj-progress-slide, .esj-tip[data-animating] span { animation: none !important; }
        .esj-tip[data-animating] span { color: inherit; }
      }
      .esj-status[data-error] { color: #a43131; }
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
    </style>
    <dialog id="esj-download-dialog" aria-labelledby="esj-dialog-title">
      <header>
        <h2 id="esj-dialog-title" data-text="download" tabindex="-1" autofocus></h2>
        <button class="esj-close" type="button" data-aria="close"><span class="esj-close-icon" aria-hidden="true"></span></button>
      </header>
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
        <div class="esj-status-row">
          <p class="esj-status" id="esj-export-status" role="status" aria-live="polite"></p>
          <div class="esj-motion esj-progress-area" inert aria-hidden="true"><div>
            <div class="esj-progress-box">
              <div class="esj-motion esj-track-motion" inert aria-hidden="true"><div>
                <div class="esj-progress-track" role="progressbar" aria-labelledby="esj-export-status">
                  <span class="esj-progress-value"></span><span class="esj-progress-slide"></span>
                </div>
              </div></div>
              <div class="esj-progress-actions">
                <span class="esj-elapsed" hidden><span data-text="elapsedLabel"></span> <span role="timer" data-aria="elapsedTime" hidden></span></span>
                <button type="button" data-cancel-download data-text="cancelDownload" hidden></button>
                <button type="button" data-return-download data-text="returnDownload" hidden></button>
              </div>
              <div class="esj-motion esj-tip-motion" inert aria-hidden="true"><div>
              <p class="esj-tip" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M7 0 8.7 5.3 14 7 8.7 8.7 7 14 5.3 8.7 0 7 5.3 5.3Z M13 10l.7 2.3L16 13l-2.3.7L13 16l-.7-2.3L10 13l2.3-.7Z"/></svg>
                <span></span>
              </p>
              </div></div>
            </div>
          </div></div>
        </div>
      </form>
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
