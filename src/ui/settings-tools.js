import { diagnosticState, observeDiagnostics, refreshDiagnostics, switchDiagnostics } from '../diagnostic-store.js';
import { parsePlan } from '../debug/protocol.js';
import { resume } from '../debug/navigation.js';
import { execute } from '../debug/runner.js';
import { inspectCache } from '../debug-plan.js';
import { saveDiagnostic } from '../platform/download.js';
import { settingsHash } from './settings-navigation.js';

const labels = {
  cache: ['快取管理', '缓存管理'], cacheHint: ['查看詞庫和字型資源的快取狀態', '查看词库和字体资源的缓存状态'],
  diagnostics: ['診斷與調試', '诊断与调试'], diagnosticsHint: ['記錄匯出過程，排查異常', '记录导出过程，排查异常'],
  feedback: ['回饋問題', '反馈问题'], feedbackHint: ['前往 GitHub 提交問題', '前往 GitHub 提交问题'],
  resources: ['快取資源', '缓存资源'], operations: ['快取操作', '缓存操作'],
  cc: ['OpenCC 詞庫', 'OpenCC 词库'], c2: ['簡轉繁詞表', '简转繁词表'], br: ['Brotli 字典', 'Brotli 字典'],
  ccHint: ['用於簡繁和慣用語轉換', '用于简繁和惯用语转换'], c2Hint: ['加快簡轉繁引擎啟動', '加快简转繁引擎启动'],
  brHint: ['用於解碼混淆章節的字型', '用于解码混淆章节的字体'],
  site: ['本站簡繁字表', '本站简繁字表'], siteHint: ['用於預設轉換和原文語言偵測', '用于默认转换和原文语言检测'],
  clear: ['清除快取', '清除缓存'], noClear: ['目前無需清除快取', '当前无需清除缓存'],
  memory: ['記憶體可用', '内存可用'], hit: ['已快取', '已缓存'], missing: ['未快取', '未缓存'],
  corrupt: ['損壞', '损坏'], expired: ['過期', '过期'], denied: ['權限受限', '权限受限'], unknown: ['無法確認', '无法确认'],
  native: ['原生解碼可用', '原生解码可用'], fallback: ['原生解碼不可用', '原生解码不可用'],
  back: ['返回設定', '返回设置'], record: ['診斷', '诊断'], toggle: ['啟用診斷', '启用诊断'],
  scope: ['記錄匯出耗時和異常', '记录导出耗时和异常'], local: ['僅本頁有效', '仅本页有效'],
  save: ['匯出診斷報告', '导出诊断报告'], saveHint: ['啟用診斷後可產生報告', '启用诊断后可生成报告'],
  waiting: ['等待下一次匯出', '等待下一次导出'], temporary: ['報告僅本頁有效', '报告仅本页有效'],
  cancelled: ['已取消', '已取消'], failure: ['匯出失敗', '导出失败'], lost: ['缺失', '缺失'],
  export: ['匯出', '导出'], failed: ['檢查失敗', '检查失败'], retry: ['無法匯出，請重試', '无法导出，请重试'],
  debug: ['調試', '调试'], import: ['匯入', '导入'],
  file: ['匯入調試腳本', '导入调试脚本'], fileHint: ['按檔案指定的項目執行內建檢查', '按文件指定的项目运行内置检查'],
  warn: ['警告', '警告'], cancel: ['取消', '取消'], yes: ['確認啟用', '确认启用'], execute: ['確認執行', '确认运行'],
  start: ['啟用後，ESJ Helper 會記錄匯出耗時、章節序號及異常資訊。', '启用后，ESJ Helper 会记录导出耗时、章节序号及异常信息。'],
  privacy: ['報告不含書名、正文、密碼或登入憑證，不會自動上傳。', '报告不含书名、正文、密码或登录凭据，不会自动上传。'],
  retention: ['本機只保留最近一份報告，24 小時後失效。關閉診斷會清除記錄。', '本机只保留最近一份报告，24 小时后失效。关闭诊断会清除记录。'],
  transient: ['本頁只保留最近一份報告。重新整理、離開書頁或關閉診斷會清空記錄。', '本页只保留最近一份报告。刷新、离开书页或关闭诊断会清空记录。'],
  trust: ['請確認檔案來源可信，並核對下方列出的檢查項目。', '请确认文件来源可信，并核对下方列出的检查项目。'],
  offline: ['本次只在本機執行所列的內建檢查，不執行外部程式碼，不連網，也不會修改快取。',
    '本次只在本机运行所列的内置检查，不执行外部代码，不联网，也不会修改缓存。'],
  checks: ['本次檢查項目', '本次检查项目'], invalid: ['調試檔案無效', '调试文件无效'], running: ['檢查中', '检查中'],
  'inspect.cache': ['唯讀快取', '只读缓存'], 'check.conversion': ['短句轉換', '短句转换'],
  'inspect.chapter': ['章節類型', '章节类型'], 'check.font': ['字型 Worker 與 Brotli', '字体 Worker 与 Brotli'],
  'inspect.catalog': ['檢視目錄', '查看目录'], 'select.chapter': ['選擇單章', '选择单章'],
  'sample.language': ['原文抽樣', '原文抽样'], 'export.configure': ['設定轉換和字型', '设置转换和字体'],
  'export.start': ['啟動匯出', '启动导出'], 'export.wait': ['等待匯出', '等待导出'], 'export.cancel': ['取消匯出', '取消导出'],
  'panel.open': ['開啟下載面板', '打开下载面板'], 'panel.observe': ['觀察面板', '观察面板'],
  'panel.return': ['返回下載設定', '返回下载设置'], 'panel.close': ['關閉面板', '关闭面板'],
  'artifact.inspect': ['核對成品', '核对成品'], 'artifact.compare': ['比較成品', '比较成品'],
  'site.book': ['切換作品', '切换作品'], 'site.language': ['切換網站語言', '切换网站语言'], 'site.reload': ['重新整理', '刷新页面'],
  result: ['匯出調試報告', '导出调试报告'], empty: ['等待執行調試腳本', '等待运行调试脚本'],
  download: ['下載調試報告', '下载调试报告'], ask: ['調試結束，現在下載報告？', '调试结束，现在下载报告？'],
  network: ['可能連網讀取章節、圖片和相依資源', '可能联网读取章节、图片和依赖资源'],
  settings: ['臨時調整匯出選項', '临时调整导出选项'], language: ['切換網站語言，結束時嘗試還原', '切换网站语言，结束时尝试恢复'],
  book: ['前往同站其他作品', '前往同站其他作品'], reload: ['重新整理後繼續', '刷新后继续'],
  saveFiles: ['另存包含作品內容的測試檔案', '另存包含作品内容的测试文件'],
  pass: ['通過', '通过'], observed: ['已觀察', '已观察'], partial: ['部分完成', '部分完成'], na: ['不適用', '不适用'],
  failedRun: ['調試失敗', '调试失败'], budget: ['已達請求上限', '已达请求上限'], timeout: ['已逾時', '已超时'],
  revoking: ['正在關閉診斷', '正在关闭诊断'], revoke: ['未能儲存關閉狀態', '未能保存关闭状态'], cleanup: ['舊報告未能清除', '旧报告未能清除'],
  retryOff: ['重試關閉', '重试关闭'], missingCover: ['缺少封面', '缺少封面'], illustrations: ['張插圖', '张插图']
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
    <button class="btn btn-danger btn-sm" value="confirm">${label(action)}</button>
  </form></div></dialog>`;

export function toolRoute() {
  return ['cache', 'diagnostics'].find(name => location.hash === settingsHash + '-' + name);
}

export function mountTools(page, main, showRoute) {
  const menu = main.querySelector('#esj-updates-heading').parentElement.nextElementSibling;
  menu.insertAdjacentHTML('afterbegin', `<div class="esj-tool-rows esj-more">${['cache', 'diagnostics'].map(name =>
    `<button class="esj-setting-row" type="button" data-open="${name}">
      ${caption(name, label(name + 'Hint'))}<span aria-hidden="true">›</span></button>`).join('')}
    <a class="esj-setting-row" data-open="feedback" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"
      href="https://github.com/Mr-233333/ESJ-Helper/issues">${caption('feedback', label('feedbackHint'))}<span aria-hidden="true">›</span></a></div>`);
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
    ${card('debug', row('file', label('fileHint'), button('import', 'data-import') + button('cancel', 'data-stop hidden')) +
      row('result', '<span data-check-result role="status"></span>', button('export', 'data-debug-save disabled')))}
    <input type="file" hidden accept=".json,application/json">
    ${back}</div>
    ${warning('record', ['start','privacy','retention'].map(key => '<p>' + label(key) + '</p>').join(''), 'yes')}
    ${warning('debug', `<p>${label('trust')}</p><p data-effects></p><strong>${label('checks')}</strong><ul></ul>`, 'execute')}
    ${warning('finish', `<p>${label('ask')}</p>`, 'download')}`;
  page.append(tools);
  const find = selector => tools.querySelector(selector);
  const toggle = find('[data-record]');
  const save = find('[data-report]');
  const prompt = find('[data-warning=record]');
  let lang = 0, current, cache, reader;
  const text = key => labels[key]?.[lang] ?? labels.unknown[lang];
  const retryOff = find('[data-retry-off]');
  retryOff.onclick = () => { void switchDiagnostics(false); };
  function refresh() {
    const state = diagnosticState();
    toggle.checked = state.enabled;
    retryOff.hidden = !state.revokeError || state.revokeError === 'revoking';
    toggle.disabled = !!state.revokeError;
    find('[data-tool-label=scope]').textContent = state.revokeError ? text(state.revokeError) : text('scope') + (state.local ? ' · ' + text('local') : '');
    find('[data-tool-label=retention]').textContent = text(state.memory ? 'transient' : 'retention');
    save.disabled = !state.latest;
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
      prompt.showModal();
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
      const prefix = id === 'br' && cache ? text(cache.native ? 'native' : 'fallback') + ' · 字典' : '';
      const value = text(cache?.[id] ?? 'unknown');
      if (!prefix) node.textContent = value;
      else {
        const dictionary = document.createElement('span');
        dictionary.textContent = '字典' + value;
        node.replaceChildren(prefix.slice(0, -2), dictionary);
      }
    }
  }
  const debug = find('[data-warning=debug]');
  const file = find('input[type=file]');
  const status = find('[data-check-result]');
  const output = find('[data-debug-save]');
  const stop = find('[data-stop]');
  const choose = find('[data-import]');
  const finish = find('[data-warning=finish]');
  finish.querySelector('h2 span').dataset.toolLabel = 'result';
  const saveDebug = () => {
    if (!results) return;
    try { saveDiagnostic(JSON.stringify(results), 'debug'); }
    catch { status.textContent = text('retry'); }
  };
  let selection, inputPlan, results, message, progress, running;
  function render() {
    const plan = inputPlan?.plan;
    const names = new Set(plan?.steps.map(step => step.op));
    find('[data-warning=debug] ul').replaceChildren(...[...names].map(op => {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = op;
      li.append(text(op) + ' · ', code);
      return li;
    }));
    find('[data-effects]').textContent = plan?.flags.length ?
      plan.flags.map(key => text(key === 'save' ? 'saveFiles' : key)).join('，') + '。' : text('offline');
    status.textContent = running ? text('running') + ' · ' + progress :
      message ? text(message) : results ? text(results.result === 'failed' ? 'failedRun' : results.result) +
        ' · ' + results.counts.pass + ' ' + text('pass') + ' / ' + results.results.length : text('empty');
    choose.hidden = !!running;
    stop.hidden = !running;
    output.disabled = !results || !!running;
  }
  function reset(note) {
    selection?.abort('cancelled');
    selection = inputPlan = undefined;
    message = note;
    file.value = '';
    if (debug.open) debug.close();
    if (finish.open) finish.close();
    render();
  }
  choose.onclick = () => { if (!running) { reset(); file.click(); } };
  file.onchange = async () => {
    const input = file.files[0];
    if (running) return;
    reset();
    if (!input || current !== 'diagnostics') return;
    const { signal } = selection = new AbortController();
    try {
      const parsed = await parsePlan(input);
      if (signal.aborted) return;
      inputPlan = parsed;
      render();
      debug.showModal();
    } catch { if (!signal.aborted) reset('invalid'); }
  };
  async function start(parsed) {
    if (running || current !== 'diagnostics') return;
    running = selection = new AbortController();
    inputPlan = message = results = undefined;
    progress = '';
    render();
    try {
      results = await execute(parsed, running, (index, total) => {
        progress = index + '/' + total;
        render();
      });
    } catch { message = 'failedRun'; }
    finally {
      running = selection = undefined;
      render();
    }
    if (results && parsed.plan.onFinish === 'prompt' && current === 'diagnostics') finish.showModal();
  }
  debug.oncancel = () => reset();
  stop.onclick = () => running?.abort('cancelled');
  let confirmed;
  for (const dialog of [debug, finish]) {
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
  void resume().then(parsed => {
    if (parsed && !selection && !running) return start(parsed);
  }).catch(() => {});
  window.addEventListener('pagehide', () => {
    current = undefined;
    reader?.abort();
    reset();
    prompt.close();
  });
  return (route, language) => {
    lang = Number(language === 'zh-Hans');
    if (current !== route) {
      reader?.abort();
      reset();
      prompt.close();
      current = route;
      if (route === 'diagnostics') void refreshDiagnostics();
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
