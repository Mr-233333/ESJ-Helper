import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { compile, registry, type, limits } from '../../src/debug/protocol.js';
import { schema } from './debug-schema.mjs';
import { fixturePage, origin, settingsHash } from './browser-fixtures.mjs';
import { shapes } from './fixtures/shapes.mjs';

const plan = { type, name: 'fixture-secret: <i>demo</i>', version: 'v1', description: 'fixture-secret', schemaVersion: 2, onError: 'continue', onFinish: 'prompt', steps: [
  { op: 'site.book', args: { id: '9001' } },
  { op: 'inspect.catalog', assert: { field: 'chapters', eq: 3 } }, { op: 'panel.open' }, { op: 'panel.observe', assert: 'ready' },
  { op: 'select.chapter', args: { id: '70001' } }, { op: 'export.configure', args: { font: 'keep' } },
  { op: 'export.start', args: { format: 'epub' } }, { op: 'export.wait', args: { stage: 'preparing' } },
  { op: 'export.cancel' }, { op: 'panel.return' }, { op: 'export.start', args: { format: 'epub' } },
  { op: 'export.wait' }, { op: 'artifact.structure' }, { op: 'artifact.inspect', assert: 'bound' }, { op: 'panel.close' },
  { op: 'export.start', args: { mode: 'direct', format: 'epub' } }, { op: 'export.wait' },
  { op: 'artifact.compare', assert: 'sameBody' }, { op: 'site.book', args: { id: '9002' } },
  { op: 'site.language', args: { value: 'original' } }, { op: 'inspect.catalog' },
  { op: 'sample.language', repeat: 2 }, { op: 'site.language', args: { value: 'simplified' } },
  { op: 'site.reload' }, { op: 'panel.open' }, { op: 'select.chapter', args: { match: 'comicArt' } },
  { op: 'export.configure', args: { script: 'simplified', engine: 'opencc', idioms: true } },
  { op: 'export.start', args: { format: 'txt' } }, { op: 'export.wait' }, { op: 'artifact.inspect', assert: 'title' },
  { op: 'panel.close' }, { op: 'site.language', args: { value: 'restore' } }
] };

export async function checkProtocol(t, browser) {
  if (!process.env.ESJ_DEBUG_FULL) await checkHandoff(t, browser);
  const source = process.env.ESJ_DEBUG_FULL;
  const raw = source ? JSON.parse(await readFile(source, 'utf8')) : plan;
  const compiled = compile(raw);
  const ops = [...new Set(compiled.steps.map(item => item.op))];
  assert.deepEqual(JSON.parse(await readFile('docs/debug-script.schema.json')), schema);
  const full = source?.endsWith('debug-full.json');
  if (full) assert.deepEqual(ops.toSorted(), Object.keys(registry).sort());
  for (const step of [{ op: 'constructor' }, { op: 'inspect.cache', args: { url: '/' } },
    { op: 'select.chapter', args: { id: '01' } }, { op: 'export.start', args: { format: 'txt' } },
    { op: 'wait.delay', args: { ms: 2001 } }, { op: 'panel.wait', args: { state: 'busy' } },
    { op: 'select.chapter', args: { position: 1, count: 4 } }, { op: 'artifact.structure' },
    { op: 'inspect.catalog', assert: { field: 'fonts', eq: 0 } }, { op: 'check.font', group: 97 },
    { op: 'check.font', assert: 'title' }, { op: 'check.font', repeat: 4 }]) {
    assert.throws(() => compile({ ...plan, steps: [{ op: 'inspect.cache' }, step] }));
  }
  assert.throws(() => compile({ ...plan, steps: Array(33).fill({ op: 'inspect.chapter', repeat: 3 }) }));
  for (const [key, [,max]] of Object.entries(limits)) {
    for (const value of [0, -1, 1.2, null, max + 1]) assert.throws(() => compile({ ...plan, budget: { [key]:value } }));
    assert.equal(compile({ ...plan, budget: { [key]:max } }).budget[key], max);
  }
  for (const item of [{ budget:{ unknown:1 } }, { name:'a'.repeat(65) }, { description:'a\nb' },
    { minHelperVersion:'bad' }, { steps:[{ op:'check.font', retry:3 }] },
    { steps:[{ op:'site.language', args:{ value:'original' }, retry:1 }] },
    { steps:[{ op:'inspect.catalog', assert:{ field:'chapters', gt:0, lt:1 } }] }]) assert.throws(() => compile({ ...plan, ...item }));
  assert.throws(() => compile({ ...plan, minHelperVersion:'2.7.2-alpha.10' }, '2.7.2-alpha.9'), /oldVersion/);
  assert(compile({ ...plan, minHelperVersion:'2.7.2-alpha.9' }, '2.7.2-alpha.10'));
  const examples = [];
  if (!source) {
    const doc = await readFile('docs/debug-script.md', 'utf8');
    for (const op of Object.keys(registry)) assert(doc.includes('`' + op + '`'), op);
    for (const example of doc.matchAll(/```json\n([^`]+)```/g)) {
      compile(JSON.parse(example[1]));
      examples.push(example[1]);
    }
    assert(examples.length >= 4);
  }
  const start = process.env.ESJ_DEBUG_START || '9001';
  const other = raw.steps.findLast(item => item.op === 'site.book')?.args.id || '9002';
  const ids = raw.steps.filter(item => item.op === 'select.chapter' && item.args.id).map(item => item.args.id);
  const [a = '70001', b = '70002', c = '70003', d = '70004'] = ids;
  const detail = await readFile(new URL('fixtures/detail.html', import.meta.url), 'utf8');
  const face = '<style>@font-face{font-family:"EncryptedFont";src:url("data:font/ttf;base64,' + shapes.ttf +
    '")}.forum-content{font-family:"EncryptedFont",sans-serif}</style>';
  let prefix = '', slow = false, journey = false;
  const gm = new Map();
  let resumed;
  const { page } = await fixturePage(t, browser, {
    candidate: true,
    init: () => {
      if (window.self === window.top && location.pathname === '/detail/9001.html' && sessionStorage.fixtureNoLink) {
        sessionStorage.removeItem('esj-helper-debug-next');
        history.replaceState(history.state, '', location.pathname + location.search);
      }
      window.GM = { getValue: key => window.readGM(key), setValue: (key, value) => window.writeGM(key, value) };
      document.addEventListener('DOMContentLoaded', () => {
        function apply(value) {
          for (const node of document.querySelectorAll('.trans')) node.classList.toggle('active', node.dataset.encode === value);
          const title = document.querySelector('#chapterList a:last-of-type');
          if (value === '1' && title) title.textContent = '漫画与艺术';
        }
        for (const node of document.querySelectorAll('.trans')) node.onclick = () => {
          localStorage.fixtureLanguage = node.dataset.encode;
          apply(node.dataset.encode);
          if (!window.inPlace) setTimeout(() => location.reload(), 750);
        };
        apply(localStorage.fixtureLanguage || '2');
      });
    },
    async respond(route, url) {
      if (url.origin !== origin) return;
      const match = /^\/detail\/(\d+)\.html$/.exec(url.pathname);
      let body;
      if (!source && match?.[1] === other && route.request().isNavigationRequest() && !journey) {
        journey = true;
        await new Promise(resolve => setTimeout(resolve, 350));
      }
      if (url.pathname === '/shelf') body = detail;
      else if (match && [start, other].includes(match[1])) {
        const entries = match[1] === start ? [a, b, c] : [d, '70005', '70006', '70007'];
        const links = entries.map(id => '<a href="/forum/' + match[1] + '/' + id + '.html">' +
          (id === '70007' ? '漫畫與藝術' : '雲圖測試') + '</a>').join('');
        body = detail.replace(/<div id="chapterList">[\s\S]*?<\/div>/, '<div id="chapterList">' + links + '</div>');
      } else if (url.pathname.startsWith('/forum/')) {
        if (slow) await new Promise(resolve => setTimeout(resolve, 900));
        const id = url.pathname.split('/').pop().split('.')[0];
        const mapped = (ids.length ? [a,b,d] : [b]).includes(id);
        body = (mapped ? face : '') + '<div class="forum-content">' + prefix + '<p>' +
          (mapped ? '雲远' : '雲圖測試軟體與歸橋'.repeat(10)) + '</p></div>';
      } else return;
      await route.fulfill({ contentType: 'text/html;charset=utf-8', body });
      return true;
    }
  });
  // Keep native navigation timing entries intact. Advance just the timestamps
  // used by the two deadlines during the held second book request.
  if (!source) await page.context().addInitScript(() => {
    const wall = Date.now, monotonic = performance.now.bind(performance);
    let delta = Number(sessionStorage.fixtureDelta || 0);
    Date.now = () => wall() + delta;
    performance.now = () => monotonic() + delta;
    document.addEventListener('DOMContentLoaded', () => {
      if (location.pathname !== '/detail/9001.html') return;
      const save = window.GM.setValue;
      window.GM.setValue = (key, value) => {
        if (key === 'esj-helper-debug-next' && value && JSON.parse(value).pending?.op === 'site.book') {
          setTimeout(() => { sessionStorage.fixtureDelta = delta = 9000; }, 75);
        }
        return save(key, value);
      };
    });
  });
  await page.context().exposeFunction('readGM', key => gm.get(key) ?? null);
  await page.context().exposeFunction('writeGM', (key, value) => {
    gm.set(key, value);
    if (!resumed && key === 'esj-helper-debug-report' && value) {
      const snapshot = JSON.parse(value);
      if (snapshot.pending?.stage === 'resumed') resumed = snapshot;
    }
  });
  await page.setViewportSize({ width: 320, height: 700 });
  const downloads = [];
  page.on('download', file => downloads.push(file.suggestedFilename()));
  const startPath = source && !full ? '/detail/' + start + '.html' : '/shelf';
  await page.goto(origin + startPath + settingsHash + '-diagnostics');
  await page.locator('[data-enable]').click();
  await page.locator('[data-warning=enable] [value=confirm]').click();
  await page.locator('[data-enable]:checked').waitFor();
  if (source) await page.evaluate(async () => {
    const { brotliData } = await import('/__src/platform/data-sources.js');
    const { getData } = await import('/__src/platform/data-cache.js');
    await getData(brotliData);
  });
  const input = page.locator('input[type=file]').last();
  if (!source) {
    await input.setInputFiles({ name: 'page.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...plan, steps: [{ op: 'inspect.catalog' }] })) });
    await page.locator('[data-check-result]').filter({ hasText: /HTTPS/ }).waitFor();
  }
  const prompt = page.locator('[data-warning=debug]');
  await input.setInputFiles(source || { name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(raw)) });
  await prompt.waitFor();
  assert.deepEqual(await prompt.locator('code').allTextContents(), compiled.impacts.map(([op]) => op));
  if (!source || full) {
    assert.equal(await prompt.locator('[data-fold]').getAttribute('aria-expanded'), 'false');
    assert(await prompt.locator('[data-high]').first().isHidden());
    if (!source) {
      assert.equal(await prompt.locator('[data-author] strong').textContent(), plan.name);
      assert.equal(await prompt.locator('[data-author] i').count(), 0);
      assert.deepEqual(await prompt.locator('[data-high] code').allTextContents(), ['site.book','site.language','site.reload']);
    }
    await prompt.locator('[data-fold]').click();
    assert(await prompt.locator('[data-high]').first().isVisible());
    assert(await prompt.evaluate(el => {
      const action = el.querySelector('[value=confirm]').getBoundingClientRect();
      return action.bottom <= innerHeight && el.querySelector('ul').scrollHeight > el.querySelector('ul').clientHeight;
    }));
  }
  assert(!/\d{4}|https?:/.test(await prompt.innerText()));
  assert.equal(gm.get('esj-helper-debug-next'), undefined);
  await prompt.locator('[value=confirm]').click();
  const hashes = [];
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) hashes.push(new URL(frame.url()).hash); });
  const done = page.locator('[data-warning=finish]');
  await done.waitFor({ timeout: 23000 }).catch(async error => {
    console.log(await page.locator('[data-check-result]').textContent(), await page.locator('[data-count]').allTextContents());
    throw error;
  });
  assert.deepEqual(downloads, []);
  assert.equal(new URL(page.url()).hash, settingsHash + '-diagnostics');
  assert(hashes.slice(0,-1).every(hash => !hash || /^#esj-helper-hop=\d+(?:-\d+){3}$/.test(hash)));
  await done.locator('button').first().click();
  const event = page.waitForEvent('download');
  await page.locator('[data-debug-save]').click();
  const bytes = await readFile(await (await event).path());
  if (source) await writeFile(source + '.result', bytes);
  const report = JSON.parse(bytes);
  assert(!bytes.toString().includes('fixture-secret'));
  assert.equal(report.results.length, compiled.steps.length);
  if (!source || full) {
    assert.equal(report.results[0].reason, 'verified');
    assert.equal(resumed.completed, 1);
    assert.deepEqual(resumed.results, report.results.slice(0,1));
    assert.equal(resumed.pending.index, 2);
  }
  assert.equal(report.requests <= compiled.budget.maxRequests && bytes.length <= 524288, true);
  assert.doesNotMatch(bytes.toString(), /https?:|\.html|base64|雲圖|藝術|漫画|測試書|cookie|password=/i);
  assert.equal(report.result, 'pass', JSON.stringify(report.results.filter(row => ['skipped','error'].includes(row.status))
    .map(row => [row.index, row.step, row.reason])));
  if (source && !full) {
    if (ops.includes('artifact.structure')) assert(report.results.find(r => r.step === 'artifact.structure').data.xhtml);
    else assert(report.results.some(item => item.reason === 'expectedCancel'));
    return;
  }
  assert.equal(report.results.some(item => item.reason === 'expectedCancel'), true);
  const original = compiled.steps.findIndex(step => step.op === 'site.language' && step.args.value === 'original');
  assert.equal(report.results[original].reason, 'verified');
  assert.equal(report.results[original + 1].step, 'inspect.catalog');
  assert(report.results.some(item => item.reason === 'alreadyReloaded'));
  assert(report.results.some(item => item.data?.artifact?.bound));
  assert(report.results.some(item => item.data?.artifact?.pageChanged && item.data.artifact.title));
  assert(report.results.some(item => item.data?.reuse));
  assert.equal(await page.evaluate(() => localStorage.fixtureLanguage), '2');
  assert.equal(gm.get('esj-helper-debug-next'), '');
  assert.equal(gm.has('esj-helper-last-report'), false);
  if (source) return;
  assert(journey && report.results.some(r => r.step === 'site.book' && r.durationMs >= 9000));
  assert.equal(report.languageRestore, 'restored');
  assert.equal(gm.get('esj-helper-debug-language'), '');
  assert.equal(report.budget.usedRequests, report.requests);
  assert(report.capabilities.privateStorage && report.capabilities.resume);
  const series = Object.values(report.repeats)[0];
  assert.equal(series.count, 2);
  assert.equal(series.observed, 2);
  assert.equal(series.passRate, 0);
  assert(series.minMs <= series.averageMs && series.averageMs <= series.maxMs);
  for (const text of examples) {
    await input.setInputFiles({ name: 'example.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await prompt.locator('form button').first().click();
  }
  async function manual(steps) {
    const json = JSON.stringify({ type, schemaVersion: 2, mode: 'direct', steps });
    await page.locator('#esj-helper-settings-page input[type=file]').setInputFiles({
      name: 'manual.json', mimeType: 'application/json', buffer: Buffer.from(json)
    });
    await prompt.locator('[value=confirm]').click();
    await page.locator('[data-debug-save]:enabled').waitFor({ timeout: 5000 });
    const event = page.waitForEvent('download', { predicate: file => file.suggestedFilename().endsWith('.json') });
    await page.locator('[data-debug-save]').click();
    return JSON.parse(await readFile(await (await event).path()));
  }
  assert.equal(await page.locator('[data-enable]').isChecked(), true);
  assert.equal(report.results.filter(r => r.step === 'export.start').length, 4);
  assert.equal(report.results.filter(r => r.reason === 'verified').length, 5);
  assert(!report.results.find(r => r.step === 'export.wait')?.data?.structure);
  const sample = { op: 'inspect.cache', repeat: 3 };
  const na = { op: 'inspect.chapter' };
  assert.equal((await manual([sample, sample, sample, na])).result, 'pass');
  assert.equal((await manual([na])).result, 'na');
  const direct = [{ op: 'export.start', args: { format: 'txt', keep: true } }, { op: 'export.wait' }];
  const missing = await manual([{ op: 'select.chapter', args: { id: '99999' } }, ...direct]);
  assert.equal(missing.result, 'partial');
  assert.equal(missing.counts.skipped, 3);
  assert(!downloads.some(name => name.endsWith('.txt')));
  const keep = await manual([{ op: 'select.chapter', args: { id: '99999', fallback: '70007' } }, ...direct]);
  assert(keep.results[0].data.fallback && keep.results[2].data.artifact.saveAttempted);
  assert.equal(downloads.filter(name => name.endsWith('.txt')).length, 1);

  await page.evaluate(() => { window.inPlace = true; });
  const language = await manual([{ op: 'site.language', args: { value: 'original' } }]);
  assert.equal(language.restored, true);
  assert.equal(gm.get('esj-helper-debug-next'), '');
  const structure = [];
  for (const head of ['<p>　<br></p>',
    '<p class="fixture-secret"><br style="line-height:1"></p><p style="margin:7px">　<br></p>',
    '<hr><p class="fixture-secret"><br></p>', '<span><hr></span>',
    '<p class="fixture-secret" style="margin:7px" id="fixture-secret" data-fixture-secret=""><br></p>',
    '<p class="fixture-secret"><br><a id="fixture-secret"></a></p>']) {
    prefix = head;
    const output = await manual([{ op: 'select.chapter', args: { position: 2, count: 2 } },
      { op: 'export.start', args: { format: 'epub' } }, { op: 'export.wait' },
      { op: 'artifact.structure', group: 5 }, { op: 'artifact.inspect', assert: { field: 'fonts', eq: 0 } }]);
    assert.equal(output.result, 'pass');
    assert.equal(output.results[2].data.counts.chapters, 2);
    assert.equal(output.results[3].group, 5);
    assert.doesNotMatch(JSON.stringify(output), /fixture-secret|7px|雲圖|70005|https?:|<p|class=|style=/);
    structure.push(output.results[3].data);
  }
  const [plain, marked, rule, span, protectedNode, anchor] = structure;
  assert.deepEqual([plain.source.empty,plain.source.spaces,plain.source.br,plain.clean.empty,plain.xhtml.empty], [1,1,1,0,0]);
  assert.equal(plain.origin.empty, 'source');
  assert.deepEqual([marked.source.empty,marked.source.br,marked.source.attributes], [2,2,3]);
  for (const phase of [marked.clean, marked.xhtml]) assert.deepEqual([phase.empty,phase.br,phase.attributes], [0,0,0]);
  assert.deepEqual([protectedNode.stop,protectedNode.blockedAttributes,protectedNode.xhtml.empty,protectedNode.xhtml.spacing],
    ['attributes',['class','style','id','other'],1,1]);
  assert.deepEqual([anchor.blockedAttributes,anchor.xhtml.br,anchor.xhtml.attributes], [['id'],1,2]);
  assert.deepEqual([rule.stop,rule.xhtml.hr,rule.origin.hr,rule.xhtml.empty], ['hr',1,'retained',1]);
  assert.deepEqual([span.source.hr,span.clean.separator,span.xhtml.border,span.origin.separator], [1,1,1,'cleaned']);
  prefix = '';
  async function launch(steps, options = {}) {
    await input.setInputFiles({ name: 'pause.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ type, schemaVersion: 2, steps, ...options })) });
    await prompt.locator('[value=confirm]').click();
  }
  const delay = { op:'wait.delay', args:{ ms:400 } };
  await page.setViewportSize({ width: 540, height: 324 });
  await page.emulateMedia({ reducedMotion:'reduce', colorScheme:'dark' });
  await launch([{ op:'panel.open' }, delay, { op:'panel.wait', args:{ state:'ready' } }, { op:'panel.close' }]);
  const pause = page.locator('[data-pause]');
  await page.locator('dialog[data-probe][open]').waitFor();
  assert(await page.locator('#esj-helper-settings-page').isHidden());
  await pause.click();
  await page.locator('[data-stop]:enabled').waitFor();
  const count = page.locator('#esj-debug-overlay [data-count]');
  const frozen = await count.innerText();
  assert.match(frozen, /[12] \/ 4/);
  await page.waitForTimeout(450);
  assert.equal(await count.innerText(), frozen);
  assert(await page.locator('dialog[data-probe][open]').isVisible());
  await pause.click();
  await page.locator('[data-debug-save]:enabled').waitFor();
  assert.equal(JSON.parse(gm.get('esj-helper-debug-report')).result, 'pass');
  assert.equal(await page.locator('#esj-debug-overlay').count(), 0);
  const trial = [
    { op:'panel.open' }, { op:'select.chapter',args:{ position:2 } },
    { op:'export.configure',args:{ animation:'reduced', chapterConcurrency:2, imageConcurrency:1 } },
    { op:'export.start',args:{ format:'txt' } }, { op:'export.wait', group:1 },
    { op:'artifact.inspect' }, { op:'panel.close' },
    { op:'inspect.catalog', assert:{ field:'chapters', gte:1 }, group:2 }
  ];
  const last = () => JSON.parse(gm.get('esj-helper-debug-report'));
  slow = true;
  await launch(trial);
  await count.filter({ hasText:/4 \/ 8/ }).waitFor();
  await pause.click();
  assert.match(await page.locator('#debug-state').innerText(), /等待確認/);
  await pause.click();
  await page.locator('[data-debug-save]:enabled').waitFor();
  assert.equal(last().result,'pass');
  assert.equal(last().results[4].data.concurrency.chapters,2);
  await launch(trial);
  await count.filter({ hasText:/4 \/ 8/ }).waitFor();
  await pause.click();
  await page.locator('[data-stop]').click();
  await page.locator('[data-debug-save]:enabled').waitFor();
  assert.equal(last().result,'cancelled');
  assert(last().unexecuted > 0);
  await launch(trial, { onError:'continue', budget:{ exportMs:150 } });
  await page.locator('[data-debug-save]:enabled').waitFor();
  const expired = last();
  assert.equal(expired.results[4].reason,'timeout');
  assert.equal(expired.results[5].status,'skipped');
  assert.equal(expired.groups[1].error,1);
  assert.equal(expired.groups[2].pass,1);
  assert.equal(expired.groups[2].result,'pass');
  assert.equal(expired.summary.timeouts,1);
  slow = false;
  await launch([na, { op:'wait.delay', args:{ ms:1000 } }, na]);
  await page.locator('[data-count]').filter({ hasText: /1 \/ 3/ }).waitFor();
  await page.reload();
  const recover = page.locator('[data-warning=recover]');
  await recover.waitFor();
  assert.equal(JSON.parse(gm.get('esj-helper-debug-report')).completed, 1);
  assert.equal(await pause.count(), 0);
  await recover.locator('[value=confirm]').click();
  await page.locator('[data-debug-save]:enabled').waitFor();
  assert.equal(JSON.parse(gm.get('esj-helper-debug-report')).completed, 3);
  await launch([{ op:'panel.open' }, delay, { op:'panel.close' }]);
  await page.locator('[data-count]').filter({ hasText: /1 \/ 3/ }).waitFor();
  await page.reload();
  await page.locator('[data-debug-save]:enabled').waitFor();
  assert.equal(JSON.parse(gm.get('esj-helper-debug-report')).reason, 'interrupted');
  assert.equal(await pause.count(), 0);
  // Lose both associations on arrival. A matching book cannot
  // authorize execution or disposal of another tab's private ticket.
  await page.evaluate(() => { sessionStorage.fixtureNoLink = '1'; });
  await launch([plan.steps[0], na]);
  await page.waitForURL(origin + '/detail/' + start + '.html');
  await page.locator('[data-enable]:enabled').waitFor({ state:'attached' });
  assert.equal(await pause.count(), 0);
  assert.equal(new URL(page.url()).hash, '');
  const ticket = gm.get('esj-helper-debug-next');
  assert.equal(JSON.parse(ticket).pending.index, 0);
  await page.evaluate(hash => { location.hash = hash; }, settingsHash + '-diagnostics');
  const partial = page.waitForEvent('download');
  await page.locator('[data-debug-save]').click();
  const json = await readFile(await (await partial).path(), 'utf8');
  assert.doesNotMatch(json, /nonce|9001|https?:|\.html|raw|steps|fixture-secret/);
  const snapshot = JSON.parse(json);
  assert.deepEqual([snapshot.reason,snapshot.completed,snapshot.results], ['unlinked',0,[]]);
  assert.deepEqual(snapshot.pending, { index:1, step:'site.book', stage:'initializing' });
  assert.equal(gm.get('esj-helper-debug-next'), ticket);
  await page.locator('[data-enable]').click();
  await page.locator('[data-enable]:enabled:not(:checked)').waitFor();
  assert.equal(gm.get('esj-helper-debug-report'), '');
  assert.equal(gm.get('esj-helper-debug-next'), '');
  assert(await page.locator('[data-import]').isDisabled());
}

// Use the browser's real per-ticket lock. Release only after a denied
// acquisition, so even a slow CI machine exercises the contention path.
export async function checkHandoff(t, browser) {
  const key = 'esj-helper-debug-next';
  const latest = 'esj-helper-debug-report';
  const gm = new Map([['esj-helper-debug-enabled', true]]);
  const short = process.env.ESJ_DEBUG_HOP ? JSON.parse(await readFile(process.env.ESJ_DEBUG_HOP)) :
    { type, schemaVersion:2, onFinish:'prompt', steps:[plan.steps[0], { op:'wait.delay', args:{ ms:500 } }] };
  const path = '/detail/' + short.steps[0].args.id + '.html';
  let second = 0;
  const { page } = await fixturePage(t, browser, {
    candidate: true,
    async respond(route, url) {
      if (url.pathname !== path) return;
      const body = await readFile(new URL('fixtures/detail.html', import.meta.url), 'utf8');
      await route.fulfill({ contentType:'text/html;charset=utf-8', body });
      return true;
    },
    init: () => {
      window.GM = { getValue:key => window.readGM(key), setValue:(key, value) => window.writeGM(key, value) };
      const key = 'esj-helper-debug-next';
      if (sessionStorage.fixtureHold === 'missing' && location.pathname.startsWith('/detail/')) {
        sessionStorage.removeItem(key);
      }
      const nonce = sessionStorage.getItem(key);
      if (!nonce || location.pathname !== '/detail/9001.html') return;
      const request = navigator.locks.request.bind(navigator.locks);
      let release;
      request(key + nonce, () => new Promise(done => { release = done; }));
      window.denials = 0;
      navigator.locks.request = (name, ...args) => {
        if (name !== key + nonce) return request(name, ...args);
        const run = args.pop();
        return request(name, ...args, lock => {
          if (!lock) {
            window.denials++;
            if (sessionStorage.fixtureHold === 'short') release();
          }
          return run(lock);
        });
      };
    }
  });
  await page.context().exposeFunction('readGM', key => gm.get(key) ?? null);
  await page.context().exposeFunction('writeGM', (name, value) => {
    if (name === key && value && JSON.parse(value).state.next === 1) second++;
    gm.set(name, value);
  });
  let visit = 0;
  async function launch(hold, sample) {
    await page.goto(origin + '/forum/9001/101.html?visit=' + (++visit) + settingsHash + '-diagnostics');
    await page.locator('[data-import]:enabled').waitFor();
    await page.evaluate(value => {
      sessionStorage.fixtureHold = value;
      if (value !== 'missing') return;
      // Keep the actual dispatching document alive, without pagehide.
      navigation.addEventListener('navigate', event => {
        if (!event.destination.url.includes('#esj-helper-hop=') || window.captured) return;
        event.preventDefault();
        window.captured = event.destination.url;
      });
      window.addEventListener('pagehide', event => event.stopImmediatePropagation(), true);
    }, hold);
    await page.locator('input[type=file]').last().setInputFiles({
      name:'handoff.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(sample ?? {
        type, schemaVersion:2, steps:[plan.steps[0], { op:'inspect.cache' }]
      }))
    });
    await page.locator('[data-warning=debug] [value=confirm]').click();
    if (sample) return page.waitForFunction(() => !!window.captured);
    await page.waitForURL(url => url.pathname === '/detail/9001.html');
    await page.waitForFunction(() => window.denials > 0);
  }
  await launch('short');
  await page.locator('[data-debug-save]:enabled').waitFor();
  const report = JSON.parse(gm.get(latest));
  assert.equal(report.results[0].reason, 'verified');
  assert.equal(report.results[0].association, 'session');
  assert.equal(report.results[1].step, 'inspect.cache');
  assert.equal(report.completed, 2);
  assert.equal(report.results[1].status, 'pass');
  assert.equal(second, 1);
  assert.equal(gm.get(key), '');

  const output = page.locator('[data-debug-save]:enabled');
  await launch('missing', short);
  const original = gm.get(key);
  const link = await page.evaluate(() => window.captured);
  const copy = await page.context().newPage();
  await copy.goto(link);
  await copy.locator('[data-enable]:enabled').waitFor({ state:'attached' });
  assert(copy.url() === origin + path);
  assert(gm.get(key) === original);
  assert.equal(second, 1);
  assert(await copy.evaluate(async () => !(await navigator.locks.query()).held.some(lock =>
    lock.name.startsWith('esj-helper-debug-next'))));
  await copy.evaluate(hash => { location.hash = hash; }, settingsHash + '-diagnostics');
  const partial = copy.waitForEvent('download');
  await copy.locator('[data-debug-save]').click();
  const denied = JSON.parse(await readFile(await (await partial).path()));
  assert.equal(denied.reason, 'ownerMismatch');

  // Continue in the real history slot. No synthetic key or authorization.
  await page.evaluate(() => location.replace(window.captured));
  await page.locator('[data-warning=finish] button').first().click();
  const done = await save();
  assert.equal(done.completed, 2);
  assert.equal(done.results[0].association, 'fragment');
  assert.equal(done.results[0].reason, 'verified');
  assert.equal(done.results[1].step, 'wait.delay');
  assert.equal(done.result, 'pass');
  const json = JSON.stringify(done);
  const { pending, nonce } = JSON.parse(original);
  assert([pending.entry,pending.hop,nonce,short.steps[0].args.id].every(value => !json.includes(value)));
  assert.equal(gm.get(key), '');
  const final = gm.get(latest);
  await copy.goto(link);
  await copy.waitForFunction(() => !location.hash);
  await copy.goto(origin + '/forum/9001/101.html');
  await copy.goto(link);
  await copy.locator('[data-enable]:enabled').waitFor({ state:'attached' });
  assert(copy.url() === origin + path);
  assert.equal(gm.get(latest), final);
  assert.equal(second, 2);
  await copy.close();

  // Exercise the still-live source's real timeout, both with and without
  // consumption by a destination that has already published its result.
  const limited = { ...short, budget:{ navigationMs:400 } };
  await launch('missing', limited);
  gm.set(key, '');
  gm.set(latest, final);
  await page.waitForFunction(() => !document.body.inert);
  assert.equal(gm.get(latest), final);
  assert.equal(second, 2);
  await launch('missing', limited);
  await page.waitForFunction(() => !document.body.inert);
  const timed = JSON.parse(gm.get(latest));
  assert.deepEqual([timed.reason,timed.completed,timed.pending.stage], ['sourceTimeout',0,'handoff']);
  assert.equal(gm.get(key), '');
  await launch('long');
  const ticket = gm.get(key);
  await page.evaluate(hash => { location.hash = hash; }, settingsHash + '-diagnostics');
  await output.waitFor({ timeout: 6500 });
  const status = page.locator('[data-check-result]');
  const busy = await status.innerText();
  async function save() {
    const event = page.waitForEvent('download');
    await output.click();
    const bytes = await readFile(await (await event).path(), 'utf8');
    assert.doesNotMatch(bytes, /_run|nonce|9001|https?:|\.html|raw|steps|fixture-secret/);
    return JSON.parse(bytes);
  }
  const waiting = await save();
  assert.deepEqual([waiting.reason, waiting.pending.stage, waiting.completed], ['lockBusy','lock',0]);
  await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 65000; });
  const expired = await save();
  assert.deepEqual([expired.reason,expired.summary.timeouts,expired.pending.stage], ['timeout',1,'lock']);
  assert.notEqual(await status.innerText(), busy);
  assert.equal(gm.get(key), ticket);
  // Replacing the manager's latest report cannot swap the run on screen.
  gm.set(latest, JSON.stringify(report));
  assert.deepEqual(await save(), expired);
  assert.equal(second, 2);
}
