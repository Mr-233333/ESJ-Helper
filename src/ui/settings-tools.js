import { checkFontSupport } from '../export/epub/fonts.js';
import { dataStatus } from '../platform/data-cache.js';
import { openccData } from '../platform/data-sources.js';
import { getOpenCCConverter } from '../conversion/opencc.js';
import { diagnosticState, switchDiagnostics } from '../diagnostics.js';
import { downloadFile } from '../platform/download.js';
import { settingsHash } from './settings-navigation.js';

function mountCheck(root) {
  const diagnostics = root.querySelector('#diagnostics');
  const status = root.querySelector('[data-check-result]');
  let message, simple;
  async function runCheck(pending, work) {
    diagnostics.disabled = true;
    message = pending;
    status.textContent = message(simple);
    try { message = await work(); }
    finally {
      status.textContent = message(simple);
      diagnostics.disabled = false;
    }
  }
  const states = {
    cached: ['快取已驗證', '缓存已验证'], memory: ['僅本次可用', '仅本次可用'],
    native: ['原生可用', '原生可用'], failed: ['載入失敗', '加载失败'],
    loading: ['載入中', '加载中'], empty: ['未快取', '未缓存']
  };
  function diagnosis(cc, font) {
    return simple => simple
      ? `网页注入已加载\nOpenCC 依赖库 · ${states[cc][1]}\n字体处理依赖库 · ${states[font][1]}`
      : `網頁注入已載入\nOpenCC 依賴庫 · ${states[cc][0]}\n字型處理依賴庫 · ${states[font][0]}`;
  }
  diagnostics.addEventListener('click', () => runCheck(
    diagnosis('loading', 'loading'),
    async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const [cc, font] = await Promise.all([
          getOpenCCConverter('simplified', true, controller.signal)
            .then(convert => convert('軟體與滑鼠') === '软件与鼠标' ? dataStatus(openccData) : 'failed').catch(() => 'failed'),
          checkFontSupport(controller.signal).catch(() => 'failed')
        ]);
        return diagnosis(cc, font);
      } finally { clearTimeout(timer); }
    }
  ));

  return value => {
    simple = value;
    if (message) status.textContent = message(simple);
  };
}

const labels = {
  cache: ['快取管理', '缓存管理'], cacheHint: ['查看相依資源和本站簡繁字表', '查看依赖资源和本站简繁字表'],
  diagnostics: ['診斷與調試', '诊断与调试'], diagnosticsHint: ['管理匯出診斷資料和調試腳本', '管理导出诊断数据和调试脚本'],
  feedback: ['回饋問題', '反馈问题'], feedbackHint: ['前往 GitHub 查看或回報問題', '前往 GitHub 查看或反馈问题'],
  resources: ['快取資源', '缓存资源'], operations: ['快取操作', '缓存操作'], unknown: ['未偵測', '未检测'],
  cc: ['OpenCC 詞庫', 'OpenCC 词库'], c2: ['簡轉繁詞表', '简转繁词表'], br: ['Brotli 字典', 'Brotli 字典'],
  native: ['原生解碼可用 · 字典未快取', '原生解码可用 · 字典未缓存'],
  site: ['本站簡繁字表', '本站简繁字表'], siteHint: ['供站內簡繁和語言抽樣使用', '供站内简繁和语言抽样使用'],
  clear: ['清除快取', '清除缓存'], noClear: ['目前無需清除快取', '当前无需清除缓存'],
  back: ['返回設定', '返回设置'], record: ['診斷', '诊断'], toggle: ['開啟診斷', '开启诊断'],
  scope: ['在目前分頁的同一網站生效', '在当前标签页的同一站点生效'], local: ['僅本頁有效', '仅本页有效'],
  save: ['匯出診斷資料', '导出诊断数据'], saveHint: ['分享前請檢查報告內容', '分享前请检查报告内容'],
  export: ['匯出', '导出'], failed: ['無法匯出，請重試', '无法导出，请重试'],
  test: ['環境自檢', '环境自检'], testHint: ['檢查轉換與字型處理能力，缺少相依資源時可能下載', '检查转换与字体处理能力，缺少依赖时可能下载'],
  run: ['自檢', '自检'], debug: ['調試', '调试'], import: ['匯入', '导入'],
  file: ['匯入調試腳本', '导入调试脚本'], fileHint: ['匯入調試檔案，確認後執行內建檢查', '导入调试文件，确认后运行内置检查'],
  warn: ['警告', '警告'], cancel: ['取消', '取消'], yes: ['確認開啟', '确认开启'], execute: ['確認執行', '确认运行'],
  start: ['從下一次匯出開始，ESJ Helper 會記錄執行環境、章節序號及出錯原因。',
    '从下一次导出开始，ESJ Helper 会记录运行环境、章节序号及出错原因。'],
  retention: ['本頁只保留最近一次匯出的報告。關閉診斷、重新整理或離開書頁會清空記錄。需要保留時，請先匯出報告。',
    '本页只保留最近一次导出的报告。关闭诊断、刷新或离开书页会清空记录。需要保留时，请先导出报告。'],
  privacy: ['報告不含書名、正文、真實章節 ID 或登入憑證，也不會自動上傳。', '报告不含书名、正文、真实章节 ID 或登录凭据，也不会自动上传。'],
  trust: ['請確認檔案來源可信，並核對下方列出的檢查項目。', '请确认文件来源可信，并核对下方列出的检查项目。'],
  offline: ['本次只在本機執行所列的內建檢查，不執行外部程式碼，不連網，也不會修改快取。',
    '本次只在本机运行所列的内置检查，不执行外部代码，不联网，也不会修改缓存。'],
  checks: ['本次檢查項目', '本次检查项目'], example: ['檢查名稱 · 介面名稱', '检查名称 · 接口名']
};

const label = key => `<span data-tool-label="${key}"></span>`;
const caption = (name, hint) => `<span><strong>${label(name)}</strong><small>${hint}</small></span>`;
const card = (title, body) => `<section class="card esj-settings-card">
  <div class="card-header"><h2 class="h6">${label(title)}</h2></div><div class="card-body esj-tool-rows">${body}</div></section>`;
const row = (title, hint, control) => `<div class="esj-setting-row">${caption(title, hint)}${control}</div>`;
const button = (key, attrs) => `<button class="btn btn-primary btn-sm" type="button" ${attrs}>${label(key)}</button>`;
const warning = (name, body, action) => `<dialog class="card esj-reset-dialog esj-warning" data-warning="${name}" aria-labelledby="warn-${name}">
  <div class="card-header"><h2 id="warn-${name}">${label('warn')}</h2></div>
  <div class="card-body">${body}<form method="dialog">
    <button class="btn btn-outline-secondary btn-sm" autofocus>${label('cancel')}</button>
    <button class="btn btn-danger btn-sm" value="confirm" ${name === 'debug' ? 'disabled' : ''}>${label(action)}</button>
  </form></div></dialog>`;

export function toolRoute() {
  return ['cache', 'diagnostics'].find(name => location.hash === settingsHash + '-' + name);
}

export function mountTools(page, main, showRoute) {
  const menu = main.querySelector('#esj-updates-heading').parentElement.nextElementSibling;
  menu.insertAdjacentHTML('afterbegin', `<div class="esj-tool-rows esj-more">${['cache', 'diagnostics', 'feedback'].map(name =>
    `<button class="esj-setting-row" type="button" data-open="${name}" ${name === 'feedback' ? 'disabled' : ''}>
      ${caption(name, label(name + 'Hint'))}<span aria-hidden="true">›</span></button>`).join('')}</div>`);
  const tools = document.createElement('div');
  tools.className = main.className;
  tools.hidden = true;
  const back = `<div class="esj-reset-footer"><button type="button" class="btn btn-outline-secondary btn-sm" data-back>${label('back')}</button></div>`;
  tools.innerHTML = `<div data-view="cache">${card('resources',
    row('cc', '1.4.2 · 553,157 B', label('unknown')) + row('c2', 'C2 · 1,089,022 B', label('unknown')) +
    row('br', '122,784 B', label('unknown')) + row('site', label('siteHint'), label('unknown')))}
    ${card('operations', `<div class="esj-setting-row"><small>${label('noClear')}</small><button class="btn btn-outline-secondary btn-sm" disabled>${label('clear')}</button></div>`)}
    ${back}</div>
    <div data-view="diagnostics">${card('record',
      `<label class="esj-setting-row">${caption('toggle', label('scope'))}<input class="esj-setting-switch" type="checkbox" role="switch" data-record></label>` +
      row('save', label('saveHint'), button('export', 'data-report disabled')) +
      row('test', label('testHint'), button('run', 'id="diagnostics"')) +
      '<div class="esj-setting-hint" data-check-result role="status"></div>')}
    ${card('debug', row('file', label('fileHint'), button('import', 'disabled')))}
    ${back}</div>
    ${warning('record', ['start','retention','privacy'].map(key => '<p>' + label(key) + '</p>').join(''), 'yes')}
    ${warning('debug', `<p>${label('trust')}</p><p>${label('offline')}</p><strong>${label('checks')}</strong><ul><li>${label('example')}</li></ul>`, 'execute')}`;
  page.append(tools);
  const check = mountCheck(tools);
  const toggle = tools.querySelector('[data-record]');
  const save = tools.querySelector('[data-report]');
  const prompt = tools.querySelector('[data-warning=record]');
  const scope = tools.querySelector('[data-tool-label=scope]');
  let lang = 0;
  function refresh() {
    const state = diagnosticState();
    toggle.checked = state.enabled;
    scope.textContent = labels[state.local ? 'local' : 'scope'][lang];
    save.disabled = !state.latest;
  }
  for (const entry of menu.querySelectorAll('[data-open]:enabled')) {
    entry.onclick = () => {
      history.pushState({ ...history.state, esjTools: true }, '', settingsHash + '-' + entry.dataset.open);
      showRoute();
    };
  }
  for (const control of tools.querySelectorAll('[data-back]')) {
    control.onclick = () => history.state?.esjTools ? history.back() : location.replace(settingsHash);
  }
  toggle.onchange = () => {
    if (toggle.checked) {
      toggle.checked = false;
      prompt.showModal();
    } else { switchDiagnostics(false); refresh(); }
  };
  prompt.onsubmit = event => {
    event.preventDefault();
    if (prompt.open && event.submitter?.value === 'confirm') switchDiagnostics(true);
    prompt.close();
    refresh();
  };
  save.onclick = () => {
    const { latest } = diagnosticState();
    if (!latest) return refresh();
    try {
      save.textContent = labels.export[lang];
      downloadFile('ESJ-Helper-diagnostics-' + Date.now() + '.json', new Blob([latest], { type: 'application/json' }));
    } catch { save.textContent = labels.failed[lang]; }
  };
  return (route, language) => {
    lang = Number(language === 'zh-Hans');
    if (prompt.open && route !== 'diagnostics') prompt.close();
    main.hidden = !!route;
    tools.hidden = !route;
    for (const view of tools.querySelectorAll('[data-view]')) view.hidden = route !== view.dataset.view;
    for (const node of page.querySelectorAll('[data-tool-label]')) node.textContent = labels[node.dataset.toolLabel][lang];
    check(!!lang);
    refresh();
    return labels[route]?.[lang];
  };
}
