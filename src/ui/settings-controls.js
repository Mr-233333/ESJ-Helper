import { setExpanded } from './dialog-view.js';
import { switchDebug } from '../debug/navigation.js';
import { switchDiagnostics } from '../diagnostic-store.js';
import { validTimes, defaultPreferences, downloadConcurrencyTiers, hasSharedPreferenceStorage, readPreferences, savePreferences } from '../preferences.js';
import { observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { isTampermonkey, supportsPageTransition } from '../site/appearance-compat.js';
import { SCRIPT_VERSION } from '../updates.js';
import { translations } from './messages.js';
import { checkForUpdate, updatePageUrl, updatePending } from './update-status.js';

export function showSettingsDialog(dialog) {
  dialog.showModal();
  const heading = dialog.querySelector('h2');
  if (heading && !heading.matches(':focus')) heading.focus({ preventScroll:true });
}

// Consume the actual activation synchronously. requestSubmit() can itself
// produce a trusted submit event, so a submit must never grant consent.
export function trustedClick(button, action) {
  button.addEventListener('click', event => {
    if (!event.isTrusted) return event.preventDefault();
    action(event);
  });
}

export function confirmSettings(dialog, action) {
  trustedClick(dialog.querySelector('[value=confirm], [value=reset]'), event => {
    event.preventDefault();
    if (!dialog.open) return;
    dialog.close();
    action();
  });
}

const labels = {
  appearance: ['外觀', '外观'],
  appearanceExperimental: ['(實驗性)', '(实验性)'],
  appearanceTransition: ['頁面過渡優化', '页面过渡优化'],
  appearanceTransitionHint: ['減少暗色模式切換頁面時的閃白', '减少暗色模式切换页面时的闪白'],
  appearanceTransitionUnavailable: ['目前瀏覽器不支援原生跨頁過渡', '当前浏览器不支持原生跨页过渡'],
  appearanceTransitionSite: ['啟用自訂外觀後可設定', '启用自定义外观后可设置'],
  appearanceCompatTitle: ['實驗性功能提示', '实验性功能提示'],
  appearanceCompatIntro: [
    '自訂外觀屬於實驗性功能。受瀏覽器及腳本管理器的相容性和載入時機影響，頁面切換時可能短暫出現閃白或顯示原站配色。',
    '自定义外观属于实验性功能。受浏览器及脚本管理器的兼容性和加载时机影响，页面切换时可能短暂出现闪白或显示原站配色。'],
  appearanceCompatEffect: [
    '啟用頁面過渡優化可改善此現象，具體效果因瀏覽器而異。',
    '启用页面过渡优化可改善此现象，具体效果因浏览器而异。'],
  appearanceCompatTMDetected: [
    '已偵測到 Tampermonkey。建議前往「管理面板 → 設定 → 配置模式 → 進階 → 安全 → Content Script API」，選擇 UserScripts API Dynamic，以獲得最佳閱讀體驗。',
    '已检测到 Tampermonkey。建议前往「管理面板 → 设置 → 配置模式 → 高级 → 安全 → Content Script API」，选择 UserScripts API Dynamic，以获得最佳阅读体验。'],
  appearanceCompatTransition: [
    '利用瀏覽器原生的跨頁過渡功能，在頁面切換時保留上一頁畫面，減少暗色模式下的閃白現象。',
    '利用浏览器原生的跨页过渡功能，在页面切换时保留上一页画面，减少暗色模式下的闪白现象。'],
  appearanceTransitionEffect: [
    '不同瀏覽器的支援程度有所差異，建議根據實際使用體驗選擇是否啟用。',
    '不同浏览器的支持程度有所差异，建议根据实际使用体验选择是否启用。'],
  appearanceCompatConfirm: ['確定', '确定'],
  appearanceCompatDismiss: ['不再提醒', '不再提醒'],
  appearanceHelp: ['實驗性功能說明', '实验性功能说明'],
  appearanceTransitionHelp: ['頁面過渡優化說明', '页面过渡优化说明'],
  lookHint: ['設定網站配色與切換時間', '设置网站配色与切换时间'],
  theme: ['主題', '主题'],
  site: ['沿用網站', '沿用网站'],
  system: ['跟隨系統', '跟随系统'],
  clock: ['固定時間', '固定时间'],
  dark: ['固定暗色', '固定暗色'],
  depth: ['暗色深度', '暗色深度'],
  gray: ['柔灰', '柔灰'],
  standard: ['標準', '标准'],
  black: ['深黑', '深黑'],
  darkStart: ['暗色開始', '暗色开始'],
  darkEnd: ['暗色結束', '暗色结束'],
  clockInvalid: ['請選擇不同的起止時間。', '请选择不同的起止时间。'],
  exportHint: ['設定匯出時的簡繁轉換', '设置导出时的简繁转换'],
  readingHint: ['設定閱讀時的簡繁轉換', '设置阅读时的简繁转换'],
  appleBooks: ['Apple Books 相容', 'Apple Books 兼容'],
  appleHint: ['管理閱讀器相容選項', '管理阅读器兼容选项'],
  appleBooksToc: ['多級目錄相容', '多级目录兼容'],
  appleBooksTocHelp: ['多級目錄相容說明', '多级目录兼容说明'],
  appleBooksTocSolution: [
    '對於存在特定多級目錄結構的 EPUB，採用傳統 NCX 目錄替代 EPUB 3 導覽目錄，以改善 Apple Books 中的目錄層級錯亂問題。',
    '对于存在特定多级目录结构的 EPUB，采用传统 NCX 目录替代 EPUB 3 导航目录，以改善 Apple Books 中的目录层级错乱问题。'],
  appleBooksTocRisk: [
    '此方案不符合 EPUB 3 的導覽文件規範，可能導致其他閱讀器無法正確顯示目錄。',
    '此方案不符合 EPUB 3 的导航文档规范，可能导致其他阅读器无法正确显示目录。'],
  tocHint: ['按需修復多級目錄顯示異常', '按需修复多级目录显示异常'],
  appleBooksFoldPagination: ['摺疊分頁相容', '折叠分页兼容'],
  appleBooksFoldPaginationHelp: ['摺疊分頁相容說明', '折叠分页兼容说明'],
  appleBooksFoldPaginationSolution: [
    '在含有摺疊內容的簡介及書內目錄末尾加入強制分頁，以改善 Apple Books 展開摺疊內容後的異常跳頁問題。',
    '在含有折叠内容的简介及书内目录末尾加入强制分页，以改善 Apple Books 展开折叠内容后的异常跳页问题。'],
  appleBooksFoldPaginationRisk: [
    '此方案可能在簡介及書內目錄末尾產生額外的空白頁。',
    '此方案可能在简介及书内目录末尾产生额外的空白页。'],
  foldPaginationHint: ['改善展開後跳頁，可能增加空白頁', '改善展开后跳页，可能增加空白页'],
  randomSuffix: ['隨機檔名後綴', '随机文件名后缀'],
  suffixHint: ['避免匯入時重複使用舊快取', '避免导入时复用旧缓存'],
  ...translations,
  fontHandling: ['混淆章節處理', '混淆章节处理'],
  optimizeMode: ['壓縮字型', '压缩字体'],
  keepMode: ['保留原字型', '保留原字体'],
  skipMode: ['跳過章節', '跳过章节'],
  optimizeHint: ['縮小混淆字型體積，無法壓縮時保留原字型', '减小混淆字体体积，无法压缩时保留原字体'],
  keepHint: ['嵌入原始字型，不進行字型壓縮', '嵌入原始字体，不进行字体压缩'],
  skipHint: ['不匯出混淆章節，在完成頁記錄跳過數量', '不导出混淆章节，在完成页记录跳过数量'],
  exportSection: ['下載匯出', '下载导出'],
  embedSynopsis: ['嵌入簡介頁', '嵌入简介页'],
  synopsisHint: ['在 EPUB 中加入保留原排版的簡介頁', '在 EPUB 中加入保留原排版的简介页'],
  embedContents: ['嵌入目錄頁', '嵌入目录页'],
  contentsHint: ['在 EPUB 中加入可跳轉的目錄頁', '在 EPUB 中加入可跳转的目录页'],
  exportPreferences: ['轉換偏好', '转换偏好'],
  defaultMode: ['預設', '默认'],
  overrideMode: ['覆寫', '覆盖'],
  autoMode: ['自動偵測', '自动检测'],
  defaultHint: ['使用下載視窗的預設選項', '使用下载窗口的默认选项'],
  overrideHint: ['每次開啟下載視窗時套用下方選項', '每次打开下载窗口时应用下方选项'],
  autoHint: ['原文的簡繁與網站目前的語言不同時，套用下方選項', '原文的简繁与网站当前的语言不同时，应用下方选项'],
  exportLanguage: ['匯出語言', '导出语言'],
  readingSection: ['線上閱讀', '在线阅读'],
  readingMode: ['簡繁轉換', '简繁转换'],
  chapterMode: ['僅正文', '仅正文'],
  siteMode: ['全站覆寫', '全站覆盖'],
  defaultScopeHint: ['沿用網站原有的簡繁設定', '沿用网站原有的简繁设置'],
  chapterScopeHint: ['只轉換小說章節正文', '只转换小说章节正文'],
  siteScopeHint: ['轉換網頁文字與瀏覽器分頁標題', '转换网页文字和浏览器标签页标题'],
  hideComments: ['隱藏留言區', '屏蔽评论区'],
  hideCommentsHint: ['隱藏小說詳情頁與章節頁的留言和回應', '隐藏小说详情页和章节页的评论及回复'],
  hideSocialIcons: ['隱藏社群圖示', '屏蔽社群图标'],
  hideSocialIconsHint: ['隱藏網站頂欄的 Discord 與 QQ 入口', '隐藏网站顶栏的 Discord 和 QQ 入口'],
  blockingSettings: ['隱藏設定', '屏蔽设置'],
  blockingHint: ['留言區、社群圖示與廣告', '评论区、社群图标和广告'],
  blockAds: ['隱藏廣告', '屏蔽广告'],
  blockAdsHint: ['隱藏已知廣告，不攔截廣告請求或追蹤', '隐藏已知广告，不拦截广告请求或追踪'],
  readingLanguage: ['閱讀語言', '阅读语言'],
  readingAutoHint: ['辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換', '识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换'],
  readingOverrideHint: ['用 OpenCC 將每章正文轉為下方設定的語言', '用 OpenCC 将每章正文转为下方设置的语言'],
  networkSection: ['網路效能', '网络性能'],
  chapterConcurrency: ['章節並發數', '章节并发数'],
  chapterConcurrencyHint: ['匯出 TXT 或 EPUB 時同時下載的章節數', '导出 TXT 或 EPUB 时同时下载的章节数'],
  imageConcurrency: ['圖片並發數', '图片并发数'],
  imageConcurrencyHint: ['匯出 EPUB 時同時下載的封面及插圖數', '导出 EPUB 时同时下载的封面和插图数'],
  more: ['更多', '更多'],
  updateSection: ['檢查更新', '检查更新'],
  resetPreferences: ['恢復預設設定', '恢复默认设置'],
  resetWarning: ['這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定', '这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置'],
  resetLocalWarning: ['這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定', '这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置'],
  resetCancel: ['取消', '取消'],
  resetConfirm: ['確認', '确认'],
  resetDone: ['已恢復預設設定', '已恢复默认设置'],
  resetLocal: ['已恢復本站的預設設定', '已恢复本站的默认设置'],
  installed: ['目前版本', '当前版本'],
  viewUpdate: ['查看新版', '查看新版'],
  saveLocal: ['此腳本管理器的偏好目前僅保存在本站', '此脚本管理器的偏好目前仅保存在本站'],
  saveFailed: ['無法儲存偏好，目前只在這個頁面生效', '无法保存偏好，目前只在这个页面生效'],
};

function modeOptions(name, modes = ['default', 'auto', 'override']) {
  return modes.map((mode, index) => `<label>
    <input name="${name}" type="radio" value="${mode}" ${index === 0 ? 'checked' : ''}>
    <span data-label="${mode}Mode"></span>
  </label>`).join('');
}

function appearanceRow(name, title, options) {
  const attrs = `name="${name}" class="form-control"`;
  const control = options
    ? `<select ${attrs}>${options.map(key => `<option value="${key}" data-label="${key}"></option>`).join('')}</select>`
    : `<input type="time" ${attrs} required>`;
  return `<label class="esj-setting-row"><span data-label="${title}"></span>${control}</label>`;
}

function concurrencyOptions(name) {
  return downloadConcurrencyTiers[name].map(value => `<option value="${value}">${value}</option>`).join('');
}

function helpButton(kind) {
  return `<button type="button" class="esj-appearance-help" data-appearance-help="${kind}" aria-haspopup="dialog"><span aria-hidden="true">?</span></button>`;
}

function infoDialog(kind, title, first, second) {
  return `<dialog class="card esj-reset-dialog esj-warning" data-warning="${kind}" aria-labelledby="esj-${kind}-title">
    <div class="card-header"><h2 class="h6" id="esj-${kind}-title" tabindex="-1" autofocus data-label="${title}"></h2></div>
    <div class="card-body">
      <p data-label="${first}"></p>
      <p data-label="${second}"></p>
      <form method="dialog">
        <button class="btn btn-primary btn-sm" type="submit" value="confirm" data-label="appearanceCompatConfirm"></button>
      </form>
    </div>
  </dialog>`;
}

function fold(name, title, hint, mode = true) {
  const arrow = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const panel = `<div id="esj-${name}-panel" class="esj-motion" inert aria-hidden="true"><div>`;
  if (name === 'appearance') return `<div class="esj-setting-row esj-appearance-fold">
    <span><strong><span id="esj-appearance-fold-title" data-label="${title}"></span><span class="esj-appearance-experimental" data-label="appearanceExperimental"></span></strong>${helpButton('experimental')}<small data-label="${hint}"></small></span>
    <button class="esj-fold esj-appearance-toggle" type="button" aria-expanded="false" aria-controls="esj-appearance-panel" aria-labelledby="esj-appearance-fold-title">
      <span><small data-mode></small>${arrow}</span>
    </button></div>${panel}`;
  return `<button class="esj-setting-row esj-fold" type="button" aria-expanded="false" aria-controls="esj-${name}-panel">
    <span><strong data-label="${title}"></strong><small data-label="${hint}"></small></span>
    <span>${mode ? '<small data-mode></small>' : ''}${arrow}</span></button>${panel}`;
}

export function mountSettingsControls(container, updates) {
  const tampermonkey = isTampermonkey();
  container.innerHTML = `
    <section class="card esj-settings-card" aria-labelledby="esj-export-heading">
      <div class="card-header"><h2 class="h6" id="esj-export-heading" data-label="exportSection"></h2></div>
      <div class="card-body">
        <form id="esj-export-preferences">
          <fieldset data-preference-fields disabled>
            <div class="esj-setting-options esj-embed-options">
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="embedSynopsis"></strong><small data-label="synopsisHint"></small></span>
                <input name="embedSynopsis" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="embedContents"></strong><small data-label="contentsHint"></small></span>
                <input name="embedContents" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
            </div>
            <fieldset class="esj-export-choices esj-embed-options" aria-describedby="esj-font-hint">
              <legend data-label="fontHandling"></legend>
              <div class="esj-setting-modes">${modeOptions('fontMode', ['optimize', 'keep', 'skip'])}</div>
              <p class="esj-setting-hint" id="esj-font-hint"></p>
            </fieldset>
            <div class="esj-embed-options">
              ${fold('export', 'exportPreferences', 'exportHint')}
              <fieldset class="esj-export-choices" aria-describedby="esj-export-mode-hint">
              <div class="esj-setting-modes">${modeOptions('exportMode')}</div>
              <p class="esj-setting-hint" id="esj-export-mode-hint"></p>
              <fieldset class="esj-setting-options" aria-label="" data-option-group hidden>
                <label class="esj-setting-row">
                  <span data-label="exportLanguage"></span>
                  <select class="form-control" name="script">
                    <option value="original" data-label="original"></option>
                    <option value="simplified" data-label="simplified"></option>
                    <option value="traditional" data-label="traditional"></option>
                  </select>
                </label>
                <label class="esj-setting-row">
                  <span data-label="engines"></span>
                  <select class="form-control" name="engine">
                    <option value="site" data-label="siteEngine"></option>
                    <option value="opencc">OpenCC</option>
                    <option value="fanhuaji" data-label="fanhuajiEngine" disabled></option>
                  </select>
                </label>
                <label class="esj-setting-row" data-idioms-row>
                  <span data-label="convertIdioms"></span>
                  <input name="idioms" class="esj-setting-switch" type="checkbox" role="switch">
                </label>
              </fieldset>
              </fieldset></div></div>
            </div>
            ${fold('apple', 'appleBooks', 'appleHint', false)}
              <div class="esj-setting-options">
                <div class="esj-setting-row esj-embed-row esj-compat-help-row">
                  <span><strong><label for="esj-appleBooksToc-switch" data-label="appleBooksToc"></label></strong>${helpButton('toc')}<small><label for="esj-appleBooksToc-switch" data-label="tocHint"></label></small></span>
                  <input id="esj-appleBooksToc-switch" name="appleBooksToc" class="esj-setting-switch" type="checkbox" role="switch">
                </div>
                <div class="esj-setting-row esj-embed-row esj-compat-help-row">
                  <span><strong><label for="esj-appleBooksFoldPagination-switch" data-label="appleBooksFoldPagination"></label></strong>${helpButton('pagination')}<small><label for="esj-appleBooksFoldPagination-switch" data-label="foldPaginationHint"></label></small></span>
                  <input id="esj-appleBooksFoldPagination-switch" name="appleBooksFoldPagination" class="esj-setting-switch" type="checkbox" role="switch">
                </div>
                <label class="esj-setting-row esj-embed-row">
                  <span><strong data-label="randomSuffix"></strong><small data-label="suffixHint"></small></span>
                  <input name="randomSuffix" class="esj-setting-switch" type="checkbox" role="switch">
                </label>
              </div>
            </div></div>
          </fieldset>
          <p class="esj-setting-hint" role="status" data-save-status></p>
        </form>
      </div>
    </section>
    <section class="card esj-settings-card" aria-labelledby="esj-reading-heading">
      <div class="card-header"><h2 class="h6" id="esj-reading-heading" data-label="readingSection"></h2></div>
      <div class="card-body">
        <form id="esj-reading-preferences">
          <fieldset data-preference-fields disabled>
            <div class="esj-embed-options">
              ${fold('appearance', 'appearance', 'lookHint')}
                <div class="esj-setting-options">
                  ${appearanceRow('appearanceMode', 'theme', ['site','system','clock','dark'])}
                  ${appearanceRow('appearanceDepth', 'depth', ['gray','standard','black'])}
                  ${appearanceRow('appearanceStart', 'darkStart')}
                  ${appearanceRow('appearanceEnd', 'darkEnd')}
                  <div class="esj-setting-row esj-embed-row" data-appearance-transition-row>
                    <span><strong><label for="esj-appearance-transition-switch" data-label="appearanceTransition"></label></strong>${helpButton('transition')}<small data-appearance-transition-hint></small></span>
                    <input id="esj-appearance-transition-switch" name="appearanceTransition" class="esj-setting-switch" type="checkbox" role="switch">
                  </div>
                </div>
              </div></div>
            </div>
            <div class="esj-embed-options">
              ${fold('blocking', 'blockingSettings', 'blockingHint', false)}
                <div class="esj-setting-options">
                  <label class="esj-setting-row esj-embed-row">
                    <span><strong data-label="hideComments"></strong><small data-label="hideCommentsHint"></small></span>
                    <input name="hideComments" class="esj-setting-switch" type="checkbox" role="switch">
                  </label>
                  <label class="esj-setting-row esj-embed-row">
                    <span><strong data-label="hideSocialIcons"></strong><small data-label="hideSocialIconsHint"></small></span>
                    <input name="hideSocialIcons" class="esj-setting-switch" type="checkbox" role="switch">
                  </label>
                  <label class="esj-setting-row esj-embed-row">
                    <span><strong data-label="blockAds"></strong><small data-label="blockAdsHint"></small></span>
                    <input name="blockAds" class="esj-setting-switch" type="checkbox" role="switch">
                  </label>
                </div>
              </div></div>
            </div>
            ${fold('reading', 'readingMode', 'readingHint')}
            <fieldset class="esj-reading-choices" aria-describedby="esj-reading-scope-hint">
              <div class="esj-setting-modes">${modeOptions('readingScope', ['default', 'chapter', 'site'])}</div>
              <p class="esj-setting-hint" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${modeOptions('readingMode', ['auto', 'override'])}</div>
                <p class="esj-setting-hint" id="esj-reading-mode-hint"></p>
              </div>
              <fieldset class="esj-setting-options" data-reading-options hidden>
                <label class="esj-setting-row">
                  <span data-label="readingLanguage"></span>
                  <select class="form-control" name="readingScript">
                    <option value="simplified" data-label="simplified"></option>
                    <option value="traditional" data-label="traditional"></option>
                  </select>
                </label>
                <label class="esj-setting-row">
                  <span data-label="convertIdioms"></span>
                  <input name="readingIdioms" class="esj-setting-switch" type="checkbox" role="switch">
                </label>
              </fieldset>
            </fieldset></div></div>
          </fieldset>
          <p class="esj-setting-hint" role="status" data-save-status></p>
        </form>
      </div>
    </section>
    <section class="card esj-settings-card" aria-labelledby="esj-network-heading">
      <div class="card-header"><h2 class="h6" id="esj-network-heading" data-label="networkSection"></h2></div>
      <div class="card-body">
        <form id="esj-network-preferences">
          <fieldset class="esj-setting-options" data-preference-fields disabled>
            <label class="esj-setting-row">
              <span><strong data-label="chapterConcurrency"></strong><small data-label="chapterConcurrencyHint"></small></span>
              <select class="form-control" name="chapterConcurrency">${concurrencyOptions('chapterConcurrency')}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${concurrencyOptions('imageConcurrency')}</select>
            </label>
          </fieldset>
          <p class="esj-setting-hint" role="status" data-save-status></p>
        </form>
      </div>
    </section>
    <section class="card esj-settings-card" aria-labelledby="esj-updates-heading">
      <div class="card-header"><h2 class="h6" id="esj-updates-heading" data-label="more"></h2></div>
      <div class="card-body">
        <div class="esj-setting-row">
          <span><span data-label="installed"></span> <strong>V${SCRIPT_VERSION}</strong></span>
          <button class="btn btn-primary btn-sm" type="button" data-check-updates data-label="updateSection"></button>
        </div>
        <div class="esj-setting-hint" role="status" data-update-result hidden>
          <span data-update-status></span>
          <a target="_blank" rel="noopener noreferrer" data-update-link data-label="viewUpdate" hidden></a>
        </div>
      </div>
    </section>
    <div class="esj-reset-footer">
      <button class="btn btn-danger btn-sm" type="button" aria-haspopup="dialog" data-reset-preferences data-label="resetPreferences" disabled></button>
      <p class="esj-setting-hint mb-0" role="status" data-reset-status></p>
    </div>
    <dialog class="card esj-reset-dialog" aria-labelledby="esj-reset-title" aria-describedby="esj-reset-warning">
      <div class="card-header"><h2 class="h6" id="esj-reset-title" tabindex="-1" autofocus data-label="resetPreferences"></h2></div>
      <div class="card-body">
        <p class="mb-0" id="esj-reset-warning" data-label="${hasSharedPreferenceStorage ? 'resetWarning' : 'resetLocalWarning'}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel"></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>
    <dialog class="card esj-reset-dialog esj-warning" data-warning="appearance" aria-labelledby="esj-appearance-warning-title">
      <div class="card-header"><h2 class="h6" id="esj-appearance-warning-title" tabindex="-1" autofocus data-label="appearanceCompatTitle"></h2></div>
      <div class="card-body">
        <p data-label="appearanceCompatIntro"></p>
        <p data-label="appearanceCompatEffect"></p>
        ${tampermonkey ? '<p><strong data-label="appearanceCompatTMDetected"></strong></p>' : ''}
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="button" value="dismiss" data-label="appearanceCompatDismiss" hidden></button>
          <button class="btn btn-danger btn-sm" type="submit" value="confirm" data-label="appearanceCompatConfirm"></button>
        </form>
      </div>
    </dialog>
    ${infoDialog('appearance-transition', 'appearanceTransition', 'appearanceCompatTransition', 'appearanceTransitionEffect')}
    ${infoDialog('apple-toc', 'appleBooksToc', 'appleBooksTocSolution', 'appleBooksTocRisk')}
    ${infoDialog('apple-pagination', 'appleBooksFoldPagination', 'appleBooksFoldPaginationSolution', 'appleBooksFoldPaginationRisk')}`;

  const form = container.querySelector('#esj-export-preferences');
  const { embedSynopsis, embedContents, appleBooksToc, appleBooksFoldPagination, randomSuffix, fontMode, exportMode, script, engine, idioms } = form.elements;
  const readingForm = container.querySelector('#esj-reading-preferences');
  const { hideComments, hideSocialIcons, blockAds, readingScope, readingMode, readingScript, readingIdioms } = readingForm.elements;
  const { appearanceMode, appearanceDepth, appearanceStart, appearanceEnd, appearanceTransition } = readingForm.elements;
  const compatibilityDialog = container.querySelector('[data-warning=appearance]');
  const transitionDialog = container.querySelector('[data-warning=appearance-transition]');
  const experimentHelp = container.querySelector('[data-appearance-help=experimental]');
  const transitionHelp = container.querySelector('[data-appearance-help=transition]');
  const infoEntries = [
    [transitionHelp, transitionDialog, 'appearanceTransitionHelp'],
    [container.querySelector('[data-appearance-help=toc]'), container.querySelector('[data-warning=apple-toc]'), 'appleBooksTocHelp'],
    [container.querySelector('[data-appearance-help=pagination]'), container.querySelector('[data-warning=apple-pagination]'), 'appleBooksFoldPaginationHelp'],
  ];
  const transitionRow = container.querySelector('[data-appearance-transition-row]');
  const transitionHint = container.querySelector('[data-appearance-transition-hint]');
  const supportedTransition = supportsPageTransition();
  const noticeKey = 'esj-helper-appearance-notice-dismissed-v2';
  const dismissNoticeButton = compatibilityDialog.querySelector('[value=dismiss]');
  let noticeDismissed = false;
  let previousAppearanceMode = defaultPreferences.appearanceMode;
  function showCompatibility(automatic = false) {
    if (compatibilityDialog.open) return;
    if (automatic) {
      if (noticeDismissed) return;
      try { if (localStorage.getItem(noticeKey) === '1') return; } catch {}
    }
    dismissNoticeButton.hidden = !automatic;
    showSettingsDialog(compatibilityDialog);
  }
  trustedClick(experimentHelp, () => showCompatibility());
  confirmSettings(compatibilityDialog, () => {});
  for (const [help, dialog] of infoEntries) {
    trustedClick(help, () => { if (!dialog.open) showSettingsDialog(dialog); });
    confirmSettings(dialog, () => {});
  }
  trustedClick(dismissNoticeButton, event => {
    event.preventDefault();
    if (!compatibilityDialog.open || dismissNoticeButton.hidden) return;
    noticeDismissed = true;
    try { localStorage.setItem(noticeKey, '1'); } catch {}
    compatibilityDialog.close();
  });
  let times = defaultPreferences;
  for (const field of [appearanceStart, appearanceEnd]) {
    if (typeof field.showPicker !== 'function') continue;
    function openPicker(event) {
      if (event.defaultPrevented || !event.isTrusted ||
          (event.pointerType !== 'touch' && event.clientX < field.getBoundingClientRect().right - 44)) return;
      try {
        field.showPicker();
        field.toggleAttribute('data-picker', true);
        event.preventDefault();
      } catch {
        field.removeAttribute('data-picker');
        field.removeEventListener('click', openPicker);
      }
    }
    field.addEventListener('click', openPicker);
  }
  const networkForm = container.querySelector('#esj-network-preferences');
  const { chapterConcurrency, imageConcurrency } = networkForm.elements;
  const preferenceFields = container.querySelectorAll('[data-preference-fields]');
  const modeHint = form.querySelector('#esj-export-mode-hint');
  const options = form.querySelector('[data-option-group]');
  const readingHint = readingForm.querySelector('#esj-reading-mode-hint');
  const scopeHint = readingForm.querySelector('#esj-reading-scope-hint');
  const readingModes = readingForm.querySelector('[data-reading-modes]');
  const readingOptions = readingForm.querySelector('[data-reading-options]');
  let saveStatus = form.querySelector('[data-save-status]');
  const resetStatus = container.querySelector('[data-reset-status]');
  const resetButton = container.querySelector('[data-reset-preferences]');
  const resetDialog = container.querySelector('.esj-reset-dialog');
  const checkButton = container.querySelector('[data-check-updates]');
  const updateResult = container.querySelector('[data-update-result]');
  const updateStatus = container.querySelector('[data-update-status]');
  const updateLink = container.querySelector('[data-update-link]');
  let languageIndex = 0;
  let saveMessage;
  let resetMessage;
  let loadRevision = 0;
  let saveRevision = 0;
  let updateMessage;

  for (const button of container.querySelectorAll('.esj-fold')) {
    const panel = container.querySelector('#' + button.getAttribute('aria-controls'));
    const toggle = () => {
      const expanded = !panel.hasAttribute('data-expanded');
      button.setAttribute('aria-expanded', String(expanded));
      setExpanded(panel, expanded);
    };
    button.addEventListener('click', toggle);
    if (panel.id === 'esj-appearance-panel') button.parentElement.addEventListener('click', event => {
      if (!button.matches(':disabled') && !event.target.closest('button')) toggle();
    });
  }

  function refreshOptions() {
    form.querySelector('[data-mode]').textContent = labels[exportMode.value + 'Mode'][languageIndex];
    readingForm.querySelector('[aria-controls=esj-appearance-panel] [data-mode]').textContent = labels[appearanceMode.value][languageIndex];
    appearanceDepth.parentElement.hidden = appearanceMode.value === 'site';
    appearanceTransition.disabled = !supportedTransition || appearanceMode.value === 'site';
    transitionRow.classList.toggle('esj-muted', appearanceTransition.disabled);
    transitionHint.textContent = labels[!supportedTransition ? 'appearanceTransitionUnavailable' :
      appearanceMode.value === 'site' ? 'appearanceTransitionSite' : 'appearanceTransitionHint'][languageIndex];
    appearanceStart.parentElement.hidden = appearanceEnd.parentElement.hidden = appearanceMode.value !== 'clock';
    readingForm.querySelector('[aria-controls=esj-reading-panel] [data-mode]').textContent = labels[readingScope.value + 'Mode'][languageIndex];
    const original = script.value === 'original';
    options.hidden = options.disabled = exportMode.value === 'default';
    engine.disabled = original;
    idioms.closest('[data-idioms-row]').hidden = engine.value !== 'opencc' || original;
    form.querySelector('#esj-font-hint').textContent = labels[fontMode.value + 'Hint'][languageIndex];
    modeHint.textContent = labels[exportMode.value + 'Hint'][languageIndex];
    readingModes.hidden = readingScope.value !== 'chapter';
    readingOptions.hidden = readingScope.value === 'default';
    scopeHint.textContent = labels[readingScope.value + 'ScopeHint'][languageIndex];
    readingHint.textContent = labels[readingMode.value === 'override' ? 'readingOverrideHint' : 'readingAutoHint'][languageIndex];
  }

  function refreshPreferenceStatus() {
    saveStatus.textContent = labels[saveMessage]?.[languageIndex] ?? '';
    resetStatus.textContent = labels[resetMessage]?.[languageIndex] ?? '';
  }

  async function persistPreferences(preferences, reset = false) {
    const revision = ++saveRevision;
    saveMessage = resetMessage = undefined;
    refreshPreferenceStatus();
    const result = await savePreferences(preferences);
    if (revision !== saveRevision) return;
    const message = result === 'temporary' ? 'saveFailed' : result === 'local' ? 'saveLocal' : undefined;
    if (reset) resetMessage = result === 'shared' ? 'resetDone' : result === 'local' ? 'resetLocal' : message;
    else saveMessage = message;
    refreshPreferenceStatus();
  }

  function saveForm(event) {
    if (event.target === appearanceStart || event.target === appearanceEnd) {
      if (!validTimes(appearanceStart.value, appearanceEnd.value)) {
        event.target.setCustomValidity(labels.clockInvalid[languageIndex]);
        event.target.reportValidity();
        event.target.setCustomValidity('');
        appearanceStart.value = times.appearanceStart;
        appearanceEnd.value = times.appearanceEnd;
        return;
      }
      times = { appearanceStart:appearanceStart.value, appearanceEnd:appearanceEnd.value };
    }
    saveStatus.textContent = '';
    saveStatus = event.currentTarget.querySelector('[data-save-status]');
    void persistPreferences({
      embedSynopsis: embedSynopsis.checked,
      embedContents: embedContents.checked,
      appleBooksToc: appleBooksToc.checked,
      appleBooksFoldPagination: appleBooksFoldPagination.checked,
      randomSuffix: randomSuffix.checked,
      fontMode: fontMode.value,
      exportMode: exportMode.value,
      script: script.value,
      engine: engine.value,
      idioms: idioms.checked,
      appearanceMode: appearanceMode.value,
      appearanceTransition: appearanceTransition.checked,
      appearanceDepth: appearanceDepth.value,
      appearanceStart: times.appearanceStart,
      appearanceEnd: times.appearanceEnd,
      hideComments: hideComments.checked,
      hideSocialIcons: hideSocialIcons.checked,
      blockAds: blockAds.checked,
      readingScope: readingScope.value,
      readingMode: readingMode.value,
      readingScript: readingScript.value,
      readingIdioms: readingIdioms.checked,
      chapterConcurrency: Number(chapterConcurrency.value),
      imageConcurrency: Number(imageConcurrency.value),
    });
    refreshOptions();
    if (event.target === appearanceMode) {
      const enteringCustom = previousAppearanceMode === 'site' && appearanceMode.value !== 'site';
      previousAppearanceMode = appearanceMode.value;
      if (enteringCustom) showCompatibility(true);
    }
  }
  form.addEventListener('change', saveForm);
  readingForm.addEventListener('change', saveForm);
  networkForm.addEventListener('change', saveForm);

  function refreshUpdateResult() {
    updateStatus.textContent = updateMessage?.message[languageIndex]?.replace(/。/g, '') ?? '';
    updateLink.href = updatePageUrl(languageIndex === 1);
    updateLink.hidden = updateMessage?.available !== true;
    updateResult.hidden = !updateMessage;
  }

  checkButton.addEventListener('click', async () => {
    checkButton.disabled = true;
    updateMessage = { message: updatePending };
    refreshUpdateResult();
    updateMessage = await checkForUpdate(updates);
    checkButton.disabled = false;
    refreshUpdateResult();
  });

  function applyPreferences(preferences) {
    embedSynopsis.checked = preferences.embedSynopsis;
    embedContents.checked = preferences.embedContents;
    appleBooksToc.checked = preferences.appleBooksToc;
    appleBooksFoldPagination.checked = preferences.appleBooksFoldPagination;
    randomSuffix.checked = preferences.randomSuffix;
    fontMode.value = preferences.fontMode;
    exportMode.value = preferences.exportMode;
    script.value = preferences.script;
    engine.value = preferences.engine;
    idioms.checked = preferences.idioms;
    times = preferences;
    appearanceMode.value = preferences.appearanceMode;
    previousAppearanceMode = appearanceMode.value;
    appearanceTransition.checked = preferences.appearanceTransition === true;
    appearanceDepth.value = preferences.appearanceDepth;
    appearanceStart.value = preferences.appearanceStart;
    appearanceEnd.value = preferences.appearanceEnd;
    hideComments.checked = preferences.hideComments;
    hideSocialIcons.checked = preferences.hideSocialIcons;
    blockAds.checked = preferences.blockAds;
    readingScope.value = preferences.readingScope;
    readingMode.value = preferences.readingMode;
    readingScript.value = preferences.readingScript;
    readingIdioms.checked = preferences.readingIdioms;
    chapterConcurrency.value = preferences.chapterConcurrency;
    imageConcurrency.value = preferences.imageConcurrency;
    refreshOptions();
  }

  trustedClick(resetButton, () => {
    showSettingsDialog(resetDialog);
  });

  confirmSettings(resetDialog, () => {
    void switchDiagnostics(false);
    void switchDebug(false).catch(() => {});
    noticeDismissed = false;
    try { localStorage.removeItem(noticeKey); } catch {}
    applyPreferences(defaultPreferences);
    void persistPreferences(defaultPreferences, true);
  });

  async function loadPreferences() {
    const revision = ++loadRevision;
    resetButton.disabled = true;
    for (const fieldset of preferenceFields) fieldset.disabled = true;
    const preferences = await readPreferences();
    if (revision !== loadRevision) return;
    applyPreferences(preferences);
    resetButton.disabled = false;
    for (const fieldset of preferenceFields) fieldset.disabled = false;
  }

  observeInterfaceLanguage(() => {
    languageIndex = readInterfaceLanguage() === 'zh-Hans' ? 1 : 0;
    for (const node of container.querySelectorAll('[data-label]')) node.textContent = labels[node.dataset.label][languageIndex];
    experimentHelp.setAttribute('aria-label', labels.appearanceHelp[languageIndex]);
    for (const [help, , label] of infoEntries) help.setAttribute('aria-label', labels[label][languageIndex]);
    for (const select of [chapterConcurrency, imageConcurrency]) {
      const recommended = select.options[1];
      recommended.textContent = `${recommended.value}（${labels.defaultMode[languageIndex]}）`;
    }
    options.setAttribute('aria-label', labels.exportPreferences[languageIndex]);
    refreshOptions();
    refreshPreferenceStatus();
    refreshUpdateResult();
  });
  return { loadPreferences, closeResetDialog: () => { resetDialog.close(); compatibilityDialog.close(); for (const [, dialog] of infoEntries) dialog.close(); } };
}
