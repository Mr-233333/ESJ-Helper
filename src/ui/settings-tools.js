import { diagnosticState, observeDiagnostics, refreshDiagnostics, switchDiagnostics } from '../diagnostic-store.js';
import { parsePlan } from '../debug/protocol.js';
import { enabled, lastDebug, switchDebug, detailId, preflight, resume, complete, reconcileLanguage } from '../debug/navigation.js';
import { debugOverlay } from './debug-overlay.js';
import { execute, interrupted, recordRestore } from '../debug/runner.js';
import { inspectCache } from '../debug-plan.js';
import { saveDiagnostic } from '../platform/download.js';
import { showSettingsDialog } from './settings-controls.js';
import { settingsHash } from './settings-navigation.js';

const labels = {
  cache: ['快取管理', '缓存管理'], cacheHint: ['查看詞庫和字型資源的快取狀態', '查看词库和字体资源的缓存状态'],
  diagnostics: ['診斷與調試', '诊断与调试'], diagnosticsHint: ['記錄匯出過程，排查異常', '记录导出过程，排查异常'],
  feedback: ['回饋問題', '反馈问题'], feedbackHint: ['前往 GitHub 提交問題', '前往 GitHub 提交问题'],
  resources: ['快取資源', '缓存资源'], operations: ['快取操作', '缓存操作'],
  cc: ['OpenCC 詞庫', 'OpenCC 词库'], c2: ['簡轉繁詞表', '简转繁词表'], br: ['Brotli 字典', 'Brotli 字典'],
  ccHint: ['用於簡繁及慣用語轉換', '用于简繁及惯用语转换'], c2Hint: ['用於加速簡轉繁轉換', '用于加速简转繁转换'],
  brHint: ['用於解碼混淆字型', '用于解码混淆字体'],
  site: ['本站簡繁字表', '本站简繁字表'], siteHint: ['用於站內轉換及語言偵測', '用于站内转换及语言检测'],
  clear: ['清除快取', '清除缓存'], noClear: ['目前無需清除快取', '当前无需清除缓存'],
  hit: ['已快取', '已缓存'], missing: ['未快取', '未缓存'],
  corrupt: ['損壞', '损坏'], expired: ['過期', '过期'], denied: ['權限受限', '权限受限'], unknown: ['無法確認', '无法确认'],
  unnecessary: ['無需快取', '无需缓存'],
  back: ['返回設定', '返回设置'], record: ['診斷', '诊断'], toggle: ['啟用診斷', '启用诊断'],
  scope: ['記錄匯出過程與異常', '记录导出过程与异常'], erase: ['關閉後清除診斷記錄','关闭后清除诊断记录'], local: ['僅本頁有效', '仅本页有效'],
  save: ['匯出診斷報告', '导出诊断报告'], saveHint: ['啟用診斷後可產生報告', '启用诊断后可生成报告'],
  waiting: ['等待下一次匯出', '等待下一次导出'], temporary: ['報告僅本頁有效', '报告仅本页有效'],
  cancelled: ['已取消', '已取消'], failure: ['匯出失敗', '导出失败'], lost: ['缺失', '缺失'],
  export: ['匯出', '导出'], failed: ['檢查失敗', '检查失败'], retry: ['無法匯出，請重試', '无法导出，请重试'],
  debug: ['調試', '调试'], import: ['匯入', '导入'],
  file: ['匯入調試腳本', '导入调试脚本'], fileHint: ['按檔案指定的項目執行內建檢查', '按文件指定的项目运行内置检查'],
  warn: ['警告', '警告'], cancel: ['取消', '取消'], yes: ['確認啟用', '确认启用'], execute: ['確認執行', '确认运行'],
  start: ['ESJ Helper 將記錄匯出時的執行環境、章節序號、處理耗時及異常資訊。報告不含書名、正文、密碼或登入憑證，不會自動上傳。',
    'ESJ Helper 将记录导出时的运行环境、章节序号、处理耗时及异常信息。报告不含书名、正文、密码或登录凭据，不会自动上传。'],
  privacy: ['診斷報告可能間接反映您的閱讀記錄。', '诊断报告可能间接反映您的阅读记录。'],
  share: ['分享前請核查報告內容並確認接收方可信。自行披露報告產生的風險由您承擔。', '分享前请核查报告内容并确认接收方可信。自行披露报告产生的风险由您承担。'],
  retention: ['本機僅保留最近一份報告，24 小時後失效。關閉診斷將清除相關記錄。', '本机仅保留最近一份报告，24 小时后失效。关闭诊断将清除相关记录。'],
  transient: ['本頁只保留最近一份報告。重新整理、離開書頁或關閉診斷會清空記錄。', '本页只保留最近一份报告。刷新、离开书页或关闭诊断会清空记录。'],
  enable: ['啟用調試','启用调试'], debugHint: ['關閉後清除報告與待續任務','关闭后清除报告和待恢复任务'],
  intro: ['調試功能僅供故障排查及功能測試使用。經您確認，ESJ Helper 可按腳本自動存取站內頁面、讀取章節、切換設定並試匯出檔案，可能產生額外流量和裝置資源消耗。',
    '调试功能仅供故障排查及功能测试使用。经您确认，ESJ Helper 可按脚本自动访问站内页面、读取章节、切换设置并试导文件，可能产生额外流量和设备资源消耗。'],
  trust: ['請勿執行來源不明或未經核實的調試腳本。','请勿运行来源不明或未经核实的调试脚本。'],
  risk: ['ESJ Helper 僅允許呼叫預設介面，不執行外部程式碼，不自動上傳調試報告。請核實腳本用途，自行承擔執行第三方腳本的風險。',
    'ESJ Helper 仅允许调用预设接口，不执行外部代码，不自动上传调试报告。请核实脚本用途，自行承担运行第三方脚本的风险。'],
  'artifact.structure': ['比較章首結構','比较章首结构'], structure: ['讀取章首節點特徵與清理原因','读取章首节点特征和清理原因'],
  'panel.wait': ['等待面板狀態','等待面板状态'], 'wait.delay': ['短暫等待','短暂等待'],
  active: ['調試執行中','调试运行中'], pause: ['結束調試','结束调试'],
  paused: ['等待確認','等待确认'], continue: ['繼續調試','继续调试'], stop: ['確認結束','确认结束'],
  progress: ['調試進度','调试进度'], locked: ['頁面互動已鎖定','页面交互已锁定'],
  skipped: ['跳過','跳过'], error: ['失敗','失败'], interrupted: ['調試中斷，請先儲存部分報告','调试中断，请先保存部分报告'],
  recover: ['頁面意外重新整理，是否從已記錄的安全步驟繼續？','页面意外刷新，是否从已记录的安全步骤继续？'],
  page: ['請在 HTTPS 作品詳情頁執行或指定起始作品','请在 HTTPS 作品详情页运行或指定起始作品'],
  catalog: ['找不到可用目錄，請確認登入並等待目錄載入','找不到可用目录，请确认登录并等待目录加载'],
  panel: ['下載面板未就緒，請等待頁面載入','下载面板未就绪，请等待页面加载'],
  dialog: ['請使用支援原生對話框的瀏覽器','请使用支持原生对话框的浏览器'],
  storage: ['請檢查腳本管理器私有儲存與分頁儲存權限，並關閉其他調試任務','请检查脚本管理器私有存储和标签页存储权限，并关闭其他调试任务'],
  navigation: ['跳轉或續跑驗證失敗，請確認頁面及網站語言','跳转或续跑校验失败，请确认页面及网站语言'],
  languageError: ['切換或還原未確認，請手動核對網站語言','切换或还原未确认，请手动核对网站语言'],
  missingTarget: ['目錄中未找到目標範圍','目录中未找到目标范围'], assertion: ['斷言未通過','断言未通过'],
  inProgress: ['尚未確認其他調試任務是否完成','尚未确认其他调试任务是否完成'],
  unobserved: ['尚未觀察到目標頁初始化','尚未观察到目标页初始化'],
  lockBusy: ['續跑鎖被佔用','续跑锁被占用'],
  originMismatch: ['跳轉後網站來源不符','跳转后网站来源不符'],
  pathMismatch: ['跳轉後頁面路徑不符','跳转后页面路径不符'],
  unlinked: ['無法確認分頁歸屬，請在原任務結束或逾時後重新匯入','无法确认标签页归属，请在原任务结束或超时后重新导入'],
  interfaces: ['呼叫介面','调用接口'],
  expand: ['展開','展开'], collapse: ['收起','收起'],
  authorNotice: ['腳本名稱與說明由作者提供，ESJ Helper 無法保證其真實性。','脚本名称与说明由作者提供，ESJ Helper 无法保证其真实性。'],
  verify: ['請核對下方介面，僅執行來源可信且用途明確的腳本。','请核对下方接口，仅运行来源可信且用途明确的脚本。'],
  invalid: ['調試檔案格式無效','调试文件格式无效'],
  oldVersion: ['ESJ Helper 版本過低，請先更新','ESJ Helper 版本过低，请先更新'],
  unknownOp: ['未知的調試介面','未知的调试接口'], bounds: ['調試參數超出範圍','调试参数越界'],
  limit: ['調試預算超限','调试预算超限'],
  'inspect.cache': ['唯讀快取', '只读缓存'], 'check.conversion': ['短句轉換', '短句转换'],
  'inspect.chapter': ['章節類型', '章节类型'], 'check.font': ['字型 Worker 與 Brotli', '字体 Worker 与 Brotli'],
  'inspect.catalog': ['檢視目錄', '查看目录'], 'select.chapter': ['選擇章節', '选择章节'],
  'sample.language': ['原文抽樣', '原文抽样'], 'export.configure': ['設定轉換和字型', '设置转换和字体'],
  'export.start': ['啟動匯出', '启动导出'], 'export.wait': ['等待匯出', '等待导出'], 'export.cancel': ['取消匯出', '取消导出'],
  'panel.open': ['開啟下載面板', '打开下载面板'], 'panel.observe': ['觀察面板', '观察面板'],
  'panel.return': ['返回下載設定', '返回下载设置'], 'panel.close': ['關閉面板', '关闭面板'],
  'artifact.inspect': ['核對成品', '核对成品'], 'artifact.compare': ['比較成品', '比较成品'],
  'site.book': ['切換作品', '切换作品'], 'site.language': ['切換網站語言', '切换网站语言'], 'site.reload': ['重新整理', '刷新页面'],
  result: ['匯出調試報告', '导出调试报告'], empty: ['等待執行調試腳本', '等待运行调试脚本'],
  download: ['下載調試報告', '下载调试报告'], ask: ['調試結束，現在下載報告？', '调试结束，现在下载报告？'],
  saveFiles: ['另存包含作品內容的測試檔案', '另存包含作品内容的测试文件'],
  pass: ['通過', '通过'], observed: ['已觀察', '已观察'], partial: ['部分完成', '部分完成'], na: ['不適用', '不适用'],
  failedRun: ['調試失敗', '调试失败'], budget: ['已達請求上限', '已达请求上限'], timeout: ['已逾時', '已超时'],
  revoke: ['未能儲存關閉狀態', '未能保存关闭状态'], cleanup: ['舊報告未能清除', '旧报告未能清除'],
  retryOff: ['重試關閉', '重试关闭'], missingCover: ['缺少封面', '缺少封面'], illustrations: ['張插圖', '张插图']
};

const label = key => `<span data-tool-label="${key}"></span>`;
const caption = (name, hint) => `<span><strong>${label(name)}</strong><small>${hint}</small></span>`;
const card = (title, body) => `<section class="card esj-settings-card">
  <div class="card-header"><h2 class="h6">${label(title)}</h2></div><div class="card-body esj-tool-rows">${body}</div></section>`;
const row = (title, hint, control) => `<div class="esj-setting-row">${caption(title, hint)}${control}</div>`;
const button = (key, attrs) => `<button class="btn btn-primary btn-sm" type="button" ${attrs}>${label(key)}</button>`;
const warning = (name, body, action) => `<dialog class="card esj-reset-dialog esj-warning" data-warning="${name}" aria-labelledby="warn-${name}">
  <div class="card-header"><h2 id="warn-${name}" tabindex="-1" autofocus>${label('warn')}</h2></div>
  <div class="card-body">${body}<form method="dialog">
    <button class="btn btn-outline-secondary btn-sm">${label('cancel')}</button>
    <button class="btn btn-danger btn-sm" value="confirm">${label(action)}</button>
  </form></div></dialog>`;

export function toolRoute() {
  return ['cache', 'diagnostics'].find(name => location.hash === settingsHash + '-' + name);
}

export function mountTools(page, main, showRoute, siteReady) {
  const menu = main.querySelector('#esj-updates-heading').parentElement.nextElementSibling;
  menu.insertAdjacentHTML('afterbegin', `<div class="esj-tool-rows esj-more">${['cache', 'diagnostics'].map(name =>
    `<button class="esj-setting-row" type="button" data-open="${name}">
      ${caption(name, label(name + 'Hint'))}<span aria-hidden="true">›</span></button>`).join('')}
    <a class="esj-setting-row" data-open="feedback" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"
      href="https://github.com/Mr-233333/ESJ-Helper/issues">${caption('feedback', label('feedbackHint'))}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5M11 2h7v7M18 2l-9 9"/></svg></a></div>`);
  const tools = document.createElement('div');
  tools.className = main.className;
  tools.hidden = true;
  const back = `<div class="esj-reset-footer"><button type="button" class="btn btn-outline-secondary btn-sm" data-back>${label('back')}</button></div>`;
  tools.innerHTML = `<div data-view="cache">${card('resources', ['cc','c2','br','site'].map(id =>
    row(id, label(id + 'Hint'), `<span data-cache="${id}"></span>`)).join(''))}
    ${card('operations', `<div class="esj-setting-row"><small>${label('noClear')}</small><button class="btn btn-outline-secondary btn-sm" disabled>${label('clear')}</button></div>`)}
    ${back}</div>
    <div data-view="diagnostics">${card('record',
      `<label class="esj-setting-row">${caption('toggle', label('scope'))}<input class="esj-setting-switch" type="checkbox" role="switch" data-record></label>
      ${button('retryOff', 'data-retry-off hidden')}` +
      row('save', label('saveHint'), button('export', 'data-report disabled')))}
    ${card('debug', `<label class="esj-setting-row">${caption('enable', label('debugHint'))}<input class="esj-setting-switch" type="checkbox" role="switch" data-enable disabled></label>` +
      row('file', label('fileHint'), button('import', 'data-import disabled')) +
      row('result', '<span data-check-result role="status"></span>', button('export', 'data-debug-save disabled')))}
    <input type="file" hidden accept=".json,application/json">
    ${back}</div>
    ${warning('record', `<p>${label('start')}</p><p><b>${label('privacy')}</b>${label('share')}</p><p>${label('retention')}</p>`, 'yes')}
    ${warning('enable', `<p>${label('intro')}</p><p><b>${label('trust')}</b>${label('risk')}</p>`, 'yes')}
    ${warning('debug', `<div class="esj-plan">
      <div data-author hidden>
        <div><strong></strong> <small data-version></small></div>
        <div data-description></div>
      </div>
      <p><b>${label('authorNotice')}</b></p><p>${label('verify')}</p>
      <button data-fold type="button" aria-controls="esj-interfaces"><span></span><span></span></button>
      <ul id="esj-interfaces"></ul></div>`, 'execute')}
    ${warning('recover', `<p>${label('recover')}</p>`, 'continue')}
    ${warning('finish', `<p>${label('ask')}</p>`, 'download')}`;
  page.append(tools);
  const find = selector => tools.querySelector(selector);
  const toggle = find('[data-record]');
  const save = find('[data-report]');
  const prompt = find('[data-warning=record]');
  let lang = 0, current, cache, reader, runLanguage;
  const text = key => labels[key]?.[lang] ?? labels.unknown[lang];
  const retryOff = find('[data-retry-off]');
  retryOff.onclick = () => { void switchDiagnostics(false); };
  function refresh() {
    const state = diagnosticState();
    toggle.checked = state.enabled;
    const error = state.revokeError === 'revoking' ? undefined : state.revokeError;
    retryOff.hidden = !error;
    toggle.disabled = !!state.revokeError;
    const scope = find('[data-tool-label=scope]');
    scope.toggleAttribute('data-error', !!error);
    scope.textContent = error ? text(error) : text(state.enabled ? 'erase' : 'scope') + (state.local ? ' · ' + text('local') : '');
    find('[data-tool-label=retention]').textContent = text(state.memory ? 'transient' : 'retention');
    save.disabled = !state.enabled || !state.latest;
    save.closest('.esj-setting-row').classList.toggle('esj-muted', !state.enabled);
    let hint = text(state.enabled ? 'waiting' : 'saveHint');
    if (state.latest) {
      const { format, result, counts, cover } = JSON.parse(state.latest);
      const summary = result === 'cancelled' ? text('cancelled') : result === 'failed' ? text('failure') :
        counts.chapters + ' 章' + (counts.failedChapters ? ' · ' + text('lost') + ' ' + counts.failedChapters + ' 章' : '');
      const parts = [format.toUpperCase(), summary];
      if (cover === 'coverMissing' || cover === 'coverFailed') parts.push(text('missingCover'));
      if (counts.failedImages) parts.push(text('lost') + ' ' + counts.failedImages + ' ' + text('illustrations'));
      hint = parts.join(' · ');
    }
    find('[data-tool-label=saveHint]').textContent = hint + (state.enabled && state.memory ? ' · ' + text('temporary') : '');
  }
  observeDiagnostics(refresh);
  for (const entry of menu.querySelectorAll('button[data-open]')) {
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
      showSettingsDialog(prompt);
    } else void switchDiagnostics(false);
  };
  prompt.onsubmit = event => {
    event.preventDefault();
    if (prompt.open && event.submitter?.value === 'confirm') void switchDiagnostics(true);
    prompt.close();
  };
  save.onclick = () => {
    const { latest } = diagnosticState();
    if (!latest) return refresh();
    try { saveDiagnostic(latest); }
    catch { find('[data-tool-label=export]').textContent = text('retry'); }
  };

  function showCache() {
    for (const node of tools.querySelectorAll('[data-cache]')) {
      const id = node.dataset.cache;
      const value = cache?.[id];
      node.textContent = text(value === 'memory' ? 'hit' :
        id === 'br' && value === 'missing' && cache.native ? 'unnecessary' : value);
      node.toggleAttribute('data-ready', !!cache);
    }
  }
  const debug = find('[data-warning=debug]');
  const file = find('input[type=file]');
  const list = find('#esj-interfaces');
  const fold = find('[data-fold]');
  function expand(open) {
    fold.setAttribute('aria-expanded', String(open));
    fold.lastElementChild.textContent = text(open ? 'collapse' : 'expand');
    list.hidden = !open;
    list.scrollTop = 0;
  }
  fold.onclick = () => expand(fold.getAttribute('aria-expanded') !== 'true');
  const status = find('[data-check-result]');
  const output = find('[data-debug-save]');
  const on = find('[data-enable]');
  const enable = find('[data-warning=enable]');
  const recovery = find('[data-warning=recover]');
  recovery.querySelector('h2 span').dataset.toolLabel = 'debug';
  recovery.querySelector('button span').dataset.toolLabel = 'stop';
  debug.querySelector('h2 span').dataset.toolLabel = 'execute';
  const choose = find('[data-import]');
  const finish = find('[data-warning=finish]');
  finish.querySelector('h2 span').dataset.toolLabel = 'result';
  const saveDebug = async () => {
    const shown = results;
    if (!shown || !active || running) return;
    try {
      if (shown.pending) {
        const updated = await lastDebug(shown);
        if (results !== shown || running || !active || leaving || current !== 'diagnostics') return;
        results = updated;
        message = undefined;
        render();
      }
      saveDiagnostic(JSON.stringify(results), 'debug');
    } catch { status.textContent = text('retry'); }
  };
  let selection, inputPlan, results, message, overlay, running, active = false;
  let resuming, busy = false;
  function render() {
    const plan = inputPlan?.plan;
    if (plan && !inputPlan.state) {
      const info = inputPlan.raw;
      const block = find('[data-author]');
      block.hidden = !(info.name || info.description || info.version);
      block.querySelector('strong').textContent = info.name ?? '';
      block.querySelector('strong').hidden = !info.name;
      find('[data-version]').textContent = info.version ?? '';
      find('[data-version]').hidden = !info.version;
      find('[data-description]').hidden = !info.description;
      find('[data-description]').textContent = info.description ?? '';
      fold.firstElementChild.textContent = text('interfaces') + '（' + plan.impacts.length + '）';
      fold.lastElementChild.textContent = text(list.hidden ? 'expand' : 'collapse');
      list.replaceChildren(...plan.impacts.map(([op, level]) => {
        const li = document.createElement('li');
        const code = document.createElement('code');
        code.textContent = op;
        li.toggleAttribute('data-high', level === 2);
        li.append(text(op === 'export.start' && level === 2 ? 'saveFiles' : op) + ' · ', code);
        return li;
      }));
    }
    status.toggleAttribute('data-error', !!message);
    status.textContent = message ? text(message) : text('empty');
    if (!message && results) {
      const { counts, result, reason } = results;
      const bad = results.results.find(row => ['error','skipped'].includes(row.status) && row.reason !== 'stopped');
      status.textContent = text(result === 'failed' ? 'failedRun' : result) + '\n' +
        ['pass','observed','skipped','error','na'].filter(key => counts[key]).map(key => text(key) + ' ' + counts[key]).join(' · ');
      const why = reason || bad?.reason;
      if (results.pending) {
        const { index, step } = results.pending;
        status.textContent = '#' + index + ' ' + step;
      } else if (reason && results.lastStep) status.append('\n' + results.lastStep);
      if (why) {
        const detail = document.createElement('b');
        detail.textContent = (!reason && bad ? '#' + bad.index + ' ' + bad.step + ' · ' : '') + (labels[why] ? text(why) : why);
        status.append('\n', detail);
      }
    }
    on.checked = active;
    choose.disabled = !active || !!running || !!resuming || on.disabled;
    file.disabled = choose.disabled;
    output.disabled = !active || !results || !!running;
    for (const item of [choose,output]) item.closest('.esj-setting-row').classList.toggle('esj-muted', !active);
    overlay?.translate();
  }
  function reset(note) {
    selection?.abort('cancelled');
    selection = inputPlan = undefined;
    message = note;
    file.value = '';
    for (const item of [debug,enable,recovery,finish]) if (item.open) item.close();
    render();
  }
  choose.onclick = () => { if (!choose.disabled) { reset(); file.click(); } };
  file.onchange = async () => {
    const input = file.files[0];
    if (running || resuming || !active || on.disabled) return;
    reset();
    if (!input || current !== 'diagnostics') return;
    const { signal } = selection = new AbortController();
    try {
      const parsed = await parsePlan(input);
      const issue = await preflight(parsed);
      if (signal.aborted) return;
      if (issue) return reset(issue);
      inputPlan = parsed;
      render();
      expand(false);
      showSettingsDialog(debug);
      find('.esj-plan').scrollTop = 0;
    } catch (error) {
      if (!signal.aborted) reset(['oldVersion','unknownOp','bounds','limit'].includes(error.message) ? error.message : 'invalid');
    }
  };
  let internal = false, leaving = false;
  function routeDebug(open) {
    const url = location.pathname + location.search + (open ? settingsHash + '-diagnostics' : '');
    history.replaceState(history.state, '', url);
    internal = true;
    try { showRoute(); } finally { internal = false; }
  }
  async function start(parsed) {
    if (leaving || !active || running || (!parsed.state && current !== 'diagnostics')) return;
    runLanguage = parsed.state?.uiLanguage ?? (lang ? 'zh-Hans' : 'zh-Hant');
    parsed.uiLanguage = runLanguage;
    const first = parsed.plan.steps[0];
    const jumping = !parsed.state && first.op === 'site.book' && first.args.id !== detailId();
    const inert = document.body.inert;
    running = selection = new AbortController();
    inputPlan = message = results = undefined;
    try {
      routeDebug(false);
      if (jumping) document.body.inert = true;
      else overlay = debugOverlay(running, parsed.plan.steps.length, text);
      render();
      results = await execute(parsed, running, overlay ?? { onPause() {}, pausing: () => false, update() {} });
    } catch { message = 'failedRun'; }
    finally {
      if (jumping) document.body.inert = inert;
      overlay?.close();
      overlay = running = selection = undefined;
      if (!leaving && (results || message)) routeDebug(true);
      runLanguage = undefined;
      render();
      if (current === 'diagnostics') (results ? output : choose).focus({ preventScroll:true });
    }
    if (!leaving && results && parsed.plan.onFinish === 'prompt' && current === 'diagnostics') showSettingsDialog(finish);
  }
  async function setActive(value) {
    if (!value) resuming?.abort('cancelled');
    on.disabled = true;
    reset();
    try {
      await switchDebug(value);
      active = value;
      if (!active) results = undefined;
    } catch { message = 'storage'; }
    on.disabled = false;
    render();
  }
  on.onchange = () => {
    on.checked = active;
    if (!active) showSettingsDialog(enable);
    else void setActive(false);
  };
  let confirmed;
  enable.onsubmit = event => {
    event.preventDefault();
    if (confirmed === enable && enable.open && event.submitter?.value === 'confirm') void setActive(true);
    enable.close();
  };
  debug.oncancel = () => reset();
  for (const dialog of [enable, debug, recovery, finish]) {
    dialog.querySelector('[value=confirm]').addEventListener('click', event => {
      if (!event.isTrusted) return event.preventDefault();
      confirmed = dialog;
      setTimeout(() => { confirmed = undefined; }, 0);
    });
  }
  debug.onsubmit = event => {
    event.preventDefault();
    if (confirmed !== debug || !debug.open || !inputPlan || event.submitter?.value !== 'confirm') return reset();
    debug.close();
    void start(inputPlan);
  };
  output.onclick = saveDebug;
  finish.onsubmit = event => {
    event.preventDefault();
    if (confirmed === finish && finish.open && event.submitter?.value === 'confirm') saveDebug();
    finish.close();
  };
  async function saveRestore(outcome) {
    if (!outcome || !results) return;
    recordRestore(results, outcome.status);
    await complete(null, results);
    render();
  }
  async function compensate(parsed) {
    if (parsed?.state) await saveRestore(await reconcileLanguage(parsed.state, true));
  }
  function endRecovery() {
    void compensate(inputPlan).catch(() => reset('storage'));
    reset();
  }
  recovery.oncancel = endRecovery;
  recovery.onsubmit = event => {
    event.preventDefault();
    if (confirmed !== recovery || !recovery.open || !inputPlan || event.submitter?.value !== 'confirm') return endRecovery();
    recovery.close();
    void start(inputPlan);
  };
  async function showWaiting() {
    const controller = resuming;
    if (current !== 'diagnostics' || !controller || !busy) return;
    try {
      const saved = await lastDebug(results);
      if (resuming !== controller || controller.signal.aborted || running) return;
      results = saved;
      render();
    } catch { status.textContent = text('storage'); }
  }
  async function load(restore) {
    if (running || selection) return;
    on.disabled = true;
    try {
      const allowed = await enabled();
      const saved = allowed && !restore ? await lastDebug() : undefined;
      if (running || selection) return;
      active = allowed;
      results = saved;
      if (!restore || !active) return;
      const controller = new AbortController();
      resuming = controller;
      let parsed;
      try {
        parsed = await resume(controller, () => {
          busy = true;
          on.disabled = false;
          void showWaiting();
        });
      } finally {
        busy = false;
        resuming = undefined;
      }
      if (leaving || controller.signal.reason === 'cancelled') return;
      if (!parsed) {
        const outcome = await reconcileLanguage();
        if (current === 'diagnostics' || outcome?.returning) results = await lastDebug(results);
        if (outcome?.returning) {
          await saveRestore(outcome);
          routeDebug(true);
          if (results && outcome.prompt) showSettingsDialog(finish);
        }
      } else if (parsed.issue || parsed.ask) {
        runLanguage = parsed.state.uiLanguage;
        results = interrupted(parsed);
        try { await complete(parsed.state, results); } catch { results.reason = 'storage'; }
        if (parsed.ask && !parsed.issue) {
          routeDebug(true);
          inputPlan = parsed;
          showSettingsDialog(recovery);
        } else {
          await compensate(parsed);
          if (!leaving) routeDebug(true);
        }
      } else await start(parsed);
    } catch { message = 'storage'; }
    finally {
      on.disabled = false;
      render();
    }
  }
  let initialized = false;
  siteReady.then(async () => {
    const resetButton = main.querySelector('[data-reset-preferences]');
    const red = resetButton && getComputedStyle(resetButton).backgroundColor;
    if (red && red !== 'rgba(0, 0, 0, 0)') page.style.setProperty('--esj-danger', red);
    try { await load(true); } finally { initialized = true; runLanguage = undefined; }
  });
  window.addEventListener('pagehide', () => {
    leaving = true;
    resuming?.abort('cancelled');
    current = undefined;
    reader?.abort();
    reset();
    prompt.close();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) { leaving = false; showRoute(); }
  });
  return (route, language) => {
    lang = Number((runLanguage ?? language) === 'zh-Hans');
    if (runLanguage) tools.lang = runLanguage;
    else tools.removeAttribute('lang');
    if (current !== route) {
      reader?.abort();
      if (!internal) reset();
      prompt.close();
      current = route;
      if (route === 'diagnostics') {
        void refreshDiagnostics();
        if (busy) void showWaiting();
        else if (initialized && !internal) void load(false);
      }
      if (route === 'cache') {
        cache = undefined;
        const { signal } = reader = new AbortController();
        const timer = setTimeout(() => reader?.signal === signal && reader.abort(), 5000);
        void inspectCache(signal).then(value => {
          if (!signal.aborted) { cache = value; showCache(); }
        }, () => {}).finally(() => clearTimeout(timer));
      }
    }
    main.hidden = !!route;
    tools.hidden = !route;
    for (const view of tools.querySelectorAll('[data-view]')) view.hidden = route !== view.dataset.view;
    for (const node of page.querySelectorAll('[data-tool-label]')) node.textContent = text(node.dataset.toolLabel);
    showCache();
    render();
    refresh();
    return labels[route]?.[lang];
  };
}
