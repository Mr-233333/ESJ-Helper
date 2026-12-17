import { diagnosticState, observeDiagnostics, refreshDiagnostics, switchDiagnostics } from '../diagnostic-store.js';
import { inspectCache, parsePlan, runCheck } from '../debug-plan.js';
import { saveDiagnostic } from '../platform/download.js';
import { settingsHash } from './settings-navigation.js';

const labels = {
  cache: ['快取管理', '缓存管理'], cacheHint: ['查看詞庫和字型資源的快取狀態', '查看词库和字体资源的缓存状态'],
  diagnostics: ['診斷與調試', '诊断与调试'], diagnosticsHint: ['記錄匯出過程，排查異常', '记录导出过程，排查异常'],
  feedback: ['回饋問題', '反馈问题'], feedbackHint: ['前往 GitHub 提交問題', '前往 GitHub 提交问题'],
  resources: ['快取資源', '缓存资源'], operations: ['快取操作', '缓存操作'],
  cc: ['OpenCC 詞庫', 'OpenCC 词库'], c2: ['簡轉繁詞表', '简转繁词表'], br: ['Brotli 字典', 'Brotli 字典'],
  ccHint: ['用於簡繁和慣用語轉換', '用于简繁和惯用语转换'], c2Hint: ['加快簡轉繁引擎啟動', '加快简转繁引擎启动'],
  brHint: ['瀏覽器不支援原生解碼時，用於解碼 WOFF2 字型', '浏览器不支持原生解码时，用于解码 WOFF2 字体'],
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
  pass: ['通過', '通过'], error: ['異常', '异常'], skipped: ['未執行', '未执行'], na: ['不適用', '不适用'],
  noChapter: ['無章節正文', '无章节正文'], normal: ['普通章節', '普通章节'], mapped: ['混淆章節', '混淆章节'],
  locked: ['密碼章節', '密码章节'], login: ['需要登入', '需要登录'], restricted: ['存取受限', '访问受限'],
  uncertain: ['疑似混淆', '疑似混淆'], worker: ['Worker 驗證失敗', 'Worker 验证失败'],
  timeout: ['逾時', '超时'], matched: ['轉換符合預期', '转换符合预期'], mismatch: ['轉換不符', '转换不符'],
  dictionary: ['字典解碼通過', '字典解码通过'], inspected: ['已檢查快取狀態', '已检查缓存状态'],
  result: ['匯出檢查結果', '导出检查结果']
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
      `<label class="esj-setting-row">${caption('toggle', label('scope'))}<input class="esj-setting-switch" type="checkbox" role="switch" data-record></label>` +
      row('save', label('saveHint'), button('export', 'data-report disabled')))}
    ${card('debug', row('file', label('fileHint'), button('import', 'data-import')) +
      `<input type="file" hidden accept=".json,application/json">
      <div class="esj-setting-hint" data-check-result role="status" hidden></div>
      ${button('cancel', 'data-stop hidden')}${button('result', 'data-debug-save hidden')}`)}
    ${back}</div>
    ${warning('record', ['start','privacy','retention'].map(key => '<p>' + label(key) + '</p>').join(''), 'yes')}
    ${warning('debug', `<p>${label('trust')}</p><p>${label('offline')}</p><strong>${label('checks')}</strong><ul></ul>`, 'execute')}`;
  page.append(tools);
  const find = selector => tools.querySelector(selector);
  const toggle = find('[data-record]');
  const save = find('[data-report]');
  const prompt = find('[data-warning=record]');
  let lang = 0, current, cache, reader;
  const text = key => labels[key]?.[lang] ?? labels.unknown[lang];
  function refresh() {
    const state = diagnosticState();
    toggle.checked = state.enabled;
    find('[data-tool-label=scope]').textContent = text('scope') + (state.local ? ' · ' + text('local') : '');
    find('[data-tool-label=retention]').textContent = text(state.memory ? 'transient' : 'retention');
    save.disabled = !state.latest;
    let hint = text(state.enabled ? 'waiting' : 'saveHint');
    if (state.latest) {
      const { format, result, counts } = JSON.parse(state.latest);
      const summary = result === 'cancelled' ? text('cancelled') : result === 'failed' ? text('failure') :
        counts.chapters + ' 章' + (counts.failedChapters ? ' · ' + text('lost') + ' ' + counts.failedChapters + ' 章' : '');
      hint = format.toUpperCase() + ' · ' + summary;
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
      node.textContent = prefix + text(cache?.[id] ?? 'unknown');
    }
  }
  const debug = find('[data-warning=debug]');
  const file = find('input[type=file]');
  const status = find('[data-check-result]');
  const output = find('[data-debug-save]');
  const stop = find('[data-stop]');
  let selection, steps, results, message;
  function render() {
    find('[data-warning=debug] ul').replaceChildren(...(steps || []).map(step => {
      const li = document.createElement('li');
      li.textContent = text(step) + ' · ' + step;
      return li;
    }));
    status.textContent = results ? results.map(item => [item.step, item.status, item.reason].map(text).join(' · ')).join('\n') :
      message ? text(message) : '';
    status.hidden = !status.textContent;
    stop.hidden = message !== 'running';
    output.hidden = !results;
  }
  function reset(note) {
    selection?.abort();
    selection = steps = results = undefined;
    message = note;
    file.value = '';
    if (debug.open) debug.close();
    render();
  }
  find('[data-import]').onclick = () => { reset(); file.click(); };
  file.onchange = async () => {
    const input = file.files[0];
    reset();
    if (!input || current !== 'diagnostics') return;
    const { signal } = selection = new AbortController();
    try {
      const plan = await parsePlan(input);
      if (signal.aborted) return;
      steps = plan;
      render();
      debug.showModal();
    } catch { if (!signal.aborted) reset('invalid'); }
  };
  debug.oncancel = () => reset();
  stop.onclick = () => reset('cancelled');
  debug.onsubmit = async event => {
    event.preventDefault();
    if (!debug.open || !steps || event.submitter?.value !== 'confirm') return reset();
    debug.close();
    const { signal } = selection;
    const list = [];
    message = 'running';
    render();
    try {
      for (const step of steps) list.push(await runCheck(step, signal));
      if (signal.aborted) return;
      steps = message = undefined;
      results = list;
      render();
    } catch { if (!signal.aborted) reset('failed'); }
  };
  output.onclick = () => {
    if (!results) return;
    try { saveDiagnostic(JSON.stringify({ schemaVersion: 1, results }), 'debug'); }
    catch { status.textContent = text('retry'); }
  };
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
