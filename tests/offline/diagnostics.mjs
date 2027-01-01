import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { bookPath, download, exportField, fixturePage, openEpub, origin, settingsHash, showExport } from './browser-fixtures.mjs';
import { shapes } from './fixtures/shapes.mjs';

// The same result-page control is exercised by several scenarios. Keep the
// normal Playwright timeout and include only bounded synthetic state on failure.
async function clickReport(page, control, scenario) {
  try {
    await control.click();
  } catch (error) {
    const state = await page.evaluate(() => {
      const root = document.querySelector('#esj-download-panel')?.shadowRoot;
      const save = root?.querySelector('[data-save-report]');
      const back = root?.querySelector('[data-return-download]');
      return {
        saveHidden: save?.hidden, backHidden: back?.hidden,
        localConsent: Boolean(localStorage.getItem('esj-helper-diagnostic-consent')),
        revoked: Boolean(localStorage.getItem('esj-helper-diagnostic-consent-revoked')),
        retriesRemaining: window.retryCase?.length,
        storageReads: window.o48StorageReads?.slice(-6).map(entry => ({
          kind: entry.kind, ageMs: Math.round(performance.now() - entry.start), elapsedMs: entry.elapsedMs,
          present: entry.present, failed: entry.failed
        }))
      };
    }).catch(() => null);
    throw new Error('O48 ' + scenario + ': ' + error.message.split('\n')[0] +
      '; state=' + JSON.stringify(state));
  }
}

export async function checkDiagnostics(t, browser) {
  const detail = await readFile(new URL('fixtures/detail.html', import.meta.url), 'utf8');
  const secret = 'fixture-private-987654';
  const image = '<img src="/images/shared.png"><img src="/images/missing.png?token=' + secret + '">';
  const face = '<style>@font-face{font-family:"EncryptedFont";src:url("data:font/ttf;base64,' + shapes.ttf +
    '")}.forum-content{font-family:"EncryptedFont",sans-serif}</style>';
  const body = value => '<div class="forum-content">' + value + '</div>';
  const entries = [
    body('<p>' + secret + '</p>' + image), face + body('<p>雲远</p>' + image),
    body('<div id="oops"><input type="password"><button>Submit</button></div>'),
    403, 403, face + body('<p>雲\ue000</p>'), body('<p>ordinary</p>')
  ];
  const links = entries.map((_, i) => '<a href="/forum/9001/' + (70801 + i) + '.html">' + (i === 6 ? '插圖：' : '') + secret + i + '</a>');
  const book = detail.replace(/<a href="\/forum\/9001\/101.html".*<\/a>/, links.join(''))
    .replace(/<a href="[^"]*\/forum\/9001\/10[239].*?<\/a>/g, '');
  let attempts = 0, missing = 0;
  const { page } = await fixturePage(t, browser, { candidate: true, preferences:{appearanceMode:'system'}, respond: async (route, url) => {
    const index = Number(/(7080\d)\.html/.exec(url.pathname)?.[1]) - 70801;
    const content = url.pathname === bookPath ? book : entries[index];
    if (content === 403) await route.fulfill({ status: 403, headers: index === 4 ? { 'cf-mitigated': 'challenge' } : {}, body: secret });
    else if (content) await route.fulfill({ contentType: 'text/html;charset=utf-8', body: content });
    else if (url.pathname === '/images/shared.png' && !attempts++) await route.fulfill({ status: 503 });
    else if (url.pathname === '/images/missing.png') { missing++; await route.fulfill({ status: 404 }); }
    else return false;
    return true;
  } });
  await page.addInitScript(() => sessionStorage.setItem('esj-helper-diagnostics', '1'));
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto(origin + bookPath);
  const field = selector => exportField(page, selector);
  const menu = page.locator('[data-open=diagnostics]');
  const toggle = page.locator('[data-record]');
  const save = page.locator('[data-report]');
  const warn = page.locator('[data-warning=record]');
  async function settings() {
    await page.locator('#more-settings').click();
    await menu.click();
    await toggle.waitFor();
  }
  async function bookView() {
    await page.evaluate(() => { location.hash = ''; });
    await showExport(page);
  }
  let quick;
  async function finish(result) {
    await field('[data-return-download]').waitFor();
    const button = field('[data-save-report]');
    if (!result) assert(await button.isHidden());
    else {
      quick = await report(result, null, button);
      assert(await field('[data-return-download]').isVisible());
      assert(await button.evaluate(el => {
        const group = el.parentElement;
        const bar = group.parentElement;
        const rect = el.getBoundingClientRect();
        const back = el.nextElementSibling.getBoundingClientRect();
        return back.x > rect.right && Math.abs(rect.y - back.y) < 1 && bar.scrollWidth <= bar.clientWidth + 1 &&
          bar.querySelector('.esj-elapsed').getBoundingClientRect().x <= rect.x;
      }));
    }
    await field('.esj-close').click();
    await settings();
  }
  async function report(result, sample, control = save) {
    assert.equal(await control.evaluate(button => {
      const click = HTMLAnchorElement.prototype.click;
      let calls = 0;
      HTMLAnchorElement.prototype.click = () => { calls++; };
      try { button.click(); return calls; } finally { HTMLAnchorElement.prototype.click = click; }
    }), 0);
    const event = page.waitForEvent('download');
    await clickReport(page, control, 'local-' + result + (control === save ? '-settings' : '-result'));
    const file = await event;
    assert.match(file.suggestedFilename(), /^ESJ-Helper-diagnostics-\d+\.json$/);
    const bytes = await readFile(await file.path());
    assert(bytes.length <= 524288);
    const json = bytes.toString();
    assert.doesNotMatch(json, /fixture-private|9001|7080\d|測試書|測試作者|雲远|https?:|Mozilla|base64|\.html|\.png|Cookie|password=/i);
    const data = JSON.parse(json);
    if (control === save) assert.deepEqual(data, quick);
    assert.equal(data.result, result);
    assert.equal(data.schema, 1);
    assert(data.details.length <= 500);
    if (sample && process.env.ESJ_DIAGNOSTIC_SAMPLES) {
      await writeFile(join(process.env.ESJ_DIAGNOSTIC_SAMPLES, sample + '.json'), bytes);
    }
    return data;
  }
  await settings();
  assert(await save.isDisabled() && !await toggle.isChecked());
  await toggle.evaluate(el => el.click());
  assert(!await toggle.isChecked() && !await warn.isVisible());
  await toggle.click();
  await warn.locator('[value=confirm]').evaluate(el => { el.click(); el.form.requestSubmit(el); });
  assert(!await toggle.isChecked());
  await page.goBack();
  await menu.waitFor();
  await page.locator('[data-open=cache]').click();
  assert.equal(await page.locator('[data-cache]').count(), 4);
  await page.locator('[data-cache=br][data-ready]').waitFor();
  assert.equal(await page.locator('[data-cache=br]').evaluate(node => node.scrollWidth <= node.clientWidth), true);
  assert(await page.locator('[data-view=cache] button:disabled').isDisabled());
  await page.locator('[data-view=cache] [data-back]').click();
  await menu.click();
  await toggle.click();
  await warn.locator('button').first().click();
  assert(!await toggle.isChecked());
  await toggle.click();
  assert(await warn.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  assert.deepEqual(await warn.locator('h2,b').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).color)),
    ['rgb(255, 175, 185)', 'rgb(255, 175, 185)']);
  await warn.locator('[value=confirm]').click();
  await page.goto(origin + bookPath + '?fresh=1' + settingsHash);
  await menu.click();
  await toggle.waitFor();
  await page.locator('[data-record]:checked').waitFor();
  assert(await toggle.isChecked() && await save.isDisabled());
  await bookView();
  await field('[name=end]').fill('1');
  const txt = await readFile(await download(page, 'txt'));
  assert(txt.toString().includes(secret));
  await finish('success');
  const normal = await report('success', 'normal');
  assert.equal(normal.handoff, 'returned');
  assert.equal(normal.counts.chapters, 1);
  assert.equal(normal.details.length, 0);
  assert.match(await page.locator('[data-tool-label=saveHint]').innerText(), /TXT · 1 章 · 報告僅本頁有效/);
  await enableDebug(page);
  await runPlan(page, 'chapter');
  assert.deepEqual(await report('success'), normal);
  await page.setViewportSize({ width: 360, height: 700 });
  await bookView();
  await field('[name=script]').selectOption('simplified');
  await field('[name=engine][value=opencc]').check();
  const pending = download(page, 'epub');
  await field('[data-skip]').click();
  const epub = openEpub(await pending);
  assert(epub.xml('chapter2.xhtml').includes('font1'));
  await finish('partial');
  const multi = await report('partial', 'multiple');
  assert.deepEqual(multi.range.extraSlots, [7]);
  assert.equal(multi.conversion.path, 'opencc');
  assert.equal(multi.conversion.protected, 1);
  assert.equal(multi.conversion.converted, 2);
  assert(['cached', 'memory'].includes(multi.dependencies.opencc.state));
  assert(multi.summary.first && multi.summary.slowest);
  assert.equal(multi.summary.recovered, multi.counts.recovered);
  assert.equal(multi.counts.failedImages, 1);
  assert.equal(multi.counts.failedChapters, 4);
  assert.equal(multi.counts.lockSkipped, 1);
  assert.equal(multi.counts.invalid, 1);
  assert(multi.counts.glyphFallbacks > 0);
  assert.equal(attempts, 2);
  assert.equal(missing, 1);
  assert.deepEqual(multi.details.find(d => d.http === 404).slots.toSorted(), [1, 2]);
  assert(multi.details.some(d => d.http === 503 && d.attempts === 2 && d.outcome === 'recovered'));
  for (const [slot, code] of [[3,'locked'],[4,'http403'],[5,'challenge']]) {
    assert.deepEqual(multi.details.find(d => d.slot === slot), { stage: 'chapter', slot, code, outcome: 'failed' });
  }
  assert(multi.concurrency.peakChapters > 0 && multi.concurrency.peakImages > 0);
  await page.setViewportSize({ width: 768, height: 800 });
  await bookView();
  await field('[value=txt]').click();
  await field('[data-skip]').waitFor();
  await field('[data-cancel-download]').click();
  await finish('cancelled');
  const cancelled = await report('cancelled');
  assert.equal(cancelled.handoff, 'notStarted');
  assert.equal(cancelled.format, 'txt');
  await bookView();
  await field('[name=end]').fill('1');
  await page.evaluate(() => {
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      HTMLAnchorElement.prototype.click = click;
      throw Error('fixture-private-987654');
    };
  });
  await field('[value=txt]').click();
  await finish('failed');
  assert.equal((await report('failed')).handoff, 'threw');
  await page.reload();
  await toggle.waitFor();
  assert(await save.isDisabled());
  await toggle.click();
  await bookView();
  await field('[name=end]').fill('1');
  assert.deepEqual(await readFile(await download(page, 'txt')), txt);
  await finish();
  assert(await save.isDisabled());
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'esj-helper-diagnostic-consent') throw Error('unavailable');
      return set.call(this, key, value);
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('.trans')) el.classList.toggle('active', el.dataset.encode === '1');
  });
  await toggle.click();
  assert.match(await warn.innerText(), /ESJ Helper 将记录导出时的运行环境/);
  await warn.locator('[value=confirm]').click();
  await page.locator('[data-tool-label=scope]').filter({ hasText: /僅本頁有效|仅本页有效/ }).waitFor();
  await bookView();
  await field('[name=end]').fill('1');
  await page.evaluate(() => {
    const stringify = JSON.stringify;
    JSON.stringify = function (value, ...args) {
      if (value?.schema === 1 && value.handoff) throw Error('diagnostic fault');
      return stringify(value, ...args);
    };
  });
  assert.deepEqual(await readFile(await download(page, 'txt')), txt);
  await finish();
  assert(await save.isDisabled());
  await page.reload();
  const clipped = await page.evaluate(async () => {
    const { trace } = await import('/__src/diagnostics.js');
    const { diagnosticState, switchDiagnostics } = await import('/__src/diagnostic-store.js');
    await switchDiagnostics(true);
    const begin = () => {
      const { signal } = new AbortController();
      trace(signal, 'start', 'test', true, { start: 1, end: 5 }, {});
      return signal;
    };
    const first = begin();
    for (let i = 0; i < 600; i++) trace(first, 'request', 'timeout', 1, true, 2);
    trace(first, 'request', 'fixture-private-987654', 3, false, 1, 987654);
    trace(first, 'access', 'login', 5);
    trace(first, 'finish', 'partial', {});
    const saved = diagnosticState().latest;
    const before = begin();
    if (diagnosticState().latest !== saved) throw Error('running task replaced report');
    await switchDiagnostics(false);
    await switchDiagnostics(true);
    trace(before, 'finish', 'success', {});
    if (diagnosticState().latest) throw Error('stale generation');
    const stale = begin();
    trace(first, 'finish', 'success', {});
    if (diagnosticState().latest) throw Error('running task replaced report');
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    trace(stale, 'finish', 'success', {});
    if (diagnosticState().latest) throw Error('late report after pagehide');
    return saved;
  });
  const summary = JSON.parse(clipped);
  assert.equal(summary.details.length, 500);
  assert.doesNotMatch(clipped, /fixture-private|987654/);
  assert.equal(summary.dropped, 102);
  assert.equal(summary.details.at(-1).code, 'login');
  assert(Buffer.byteLength(clipped) <= 524288);
}

const plan = steps => ({ type: 'esj-helper-debug-plan', schemaVersion: 1, steps });
const all = ['inspect.cache', 'check.conversion', 'inspect.chapter', 'check.font'];
const plans = {
  cache: plan([all[0]]), conversion: plan([all[1]]), chapter: plan([all[2]]), font: plan([all[3]]), all: plan(all),
  invalid: plan([all[0], 'unknown']), duplicate: plan([all[1], all[1]])
};

async function enableDebug(page) {
  assert(await page.locator('[data-import]').isDisabled());
  await page.locator('[data-enable]').click();
  await page.locator('[data-warning=enable] [value=confirm]').click();
  await page.locator('[data-enable]:checked').waitFor();
}
async function choose(page, value) {
  await page.locator('#esj-helper-settings-page input[type=file]').setInputFiles({
    name: 'plan.json', mimeType: 'application/json', buffer: Buffer.from(typeof value === 'string' ? value : JSON.stringify(value))
  });
}
async function runPlan(page, key) {
  await choose(page, plans[key]);
  const dialog = page.locator('[data-warning=debug]');
  await dialog.waitFor();
  const items = await dialog.locator('li').allTextContents();
  assert.deepEqual(items.map(text => text.split(' · ')[1]), plans[key].steps);
  await dialog.locator('[value=confirm]').click();
  const event = page.waitForEvent('download');
  await page.locator('[data-debug-save]').click();
  const file = await event;
  assert.match(file.suggestedFilename(), /^ESJ-Helper-debug-\d+\.json$/);
  const json = await readFile(await file.path(), 'utf8');
  assert.doesNotMatch(json, /fixture-private|9001|https?:|base64|測試書|\.html/i);
  return JSON.parse(json).results;
}

export async function checkPlans(page, requests, native) {
  const out = process.env.ESJ_DIAGNOSTIC_SAMPLES;
  if (out) for (const [key, value] of Object.entries(plans)) await writeFile(join(out, 'plan-' + key + '.json'), JSON.stringify(value));
  await enableDebug(page);
  assert(!await page.locator('[data-record]').isChecked());
  const feedback = page.locator('a[data-open=feedback]');
  assert.equal(await feedback.getAttribute('href'), 'https://github.com/Mr-233333/ESJ-Helper/issues');
  assert.equal(await feedback.getAttribute('referrerpolicy'), 'no-referrer');
  await page.evaluate(async () => {
    const { openccData, brotliData } = await import('/__src/platform/data-sources.js');
    const { getData } = await import('/__src/platform/data-cache.js');
    window.prime = async font => {
      window.seeding = true;
      try { await getData(font ? brotliData : openccData); }
      finally { window.seeding = false; }
    };
    window.effects = { reads: 0, writes: 0, workers: 0 };
    for (const [object, key] of [[Storage.prototype, 'setItem'], [Storage.prototype, 'removeItem'],
      [IDBDatabase.prototype, 'transaction'], [IDBFactory.prototype, 'open'], [IDBFactory.prototype, 'databases']]) {
      const original = object[key];
      object[key] = function (...args) {
        if (!window.seeding) {
          if (key === 'open' || key === 'databases' || (key === 'transaction' && args[1] === 'readonly')) effects.reads++;
          else effects.writes++;
        }
        return original.apply(this, args);
      };
    }
    window.Worker = class extends Worker { constructor(url) { super(url); effects.workers++; } };
  });
  const snapshot = () => [...requests].filter(([key]) => !key.includes('pythonhosted') && !key.includes('jsdelivr'));
  const before = snapshot();
  const diagnostic = page.locator('[data-warning=debug]');
  for (const invalid of [plans.invalid, plans.duplicate, { ...plans.cache, url: 'private' }, plan([]), plan([{ id: all[0] }]),
    'alert(1)', ' '.repeat(32769), JSON.stringify(plans.cache).replace('{', '{"schemaVersion":1,')]) {
    await choose(page, invalid);
    const hasText = invalid === plans.invalid || typeof invalid.steps?.[0] === 'object' ? /未知/ :
      typeof invalid === 'string' && invalid.length > 32768 ? /超限/ : /無效/;
    await page.locator('[data-check-result]').filter({ hasText }).waitFor();
    assert(!await diagnostic.isVisible());
  }
  await choose(page, plans.all);
  await diagnostic.locator('form button').first().click();
  assert.deepEqual(await page.evaluate(() => effects), { reads: 0, writes: 0, workers: 0 });
  assert.equal((await runPlan(page, 'conversion'))[0].status, 'skipped');
  assert.equal((await runPlan(page, 'cache'))[0].cache.cc, 'missing');
  assert.equal(await page.evaluate(async () => (await indexedDB.databases()).length), 0);
  await page.evaluate(() => prime(false));
  const results = await runPlan(page, 'all');
  assert.deepEqual(results.map(item => item.step), all);
  assert.deepEqual(results.map(item => item.status), ['pass', 'pass', 'na', native ? 'pass' : 'skipped']);
  assert.equal(results[0].cache.cc, 'hit');
  assert.equal(results[1].reason, 'matched');
  if (native) assert.equal(results[3].reason, 'native');
  await page.evaluate(() => {
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => create(blob.type === 'text/javascript'
      ? new Blob(['self.DecompressionStream = undefined;\n', blob], { type: blob.type }) : blob);
  });
  assert.equal((await runPlan(page, 'font'))[0].status, 'skipped');
  await page.evaluate(() => prime(true));
  assert.equal((await runPlan(page, 'font'))[0].reason, 'dictionary');
  await page.evaluate(() => { window.Worker = undefined; });
  assert.equal((await runPlan(page, 'font'))[0].status, 'error');
  assert.deepEqual(snapshot(), before);
  assert.equal([...requests].filter(([key]) => key.includes('pythonhosted') || key.includes('jsdelivr')).reduce((n, [, count]) => n + count, 0), 2);
  assert.deepEqual(await page.evaluate(() => [effects.writes, fixtureImageRequests.length]), [0, 0]);
  await page.evaluate(() => {
    window.Worker = class { postMessage() {} terminate() { window.stopped = true; } };
  });
  await choose(page, plan(['check.font','inspect.cache']));
  await diagnostic.locator('[value=confirm]').click();
  await page.locator('[data-pause]').click();
  await page.locator('[data-stop]').click();
  assert(await page.evaluate(() => window.stopped));
  await page.locator('[data-check-result]').filter({ hasText: /已取消/ }).waitFor();
}

export async function checkPrivate(t, browser) {
  const values = new Map();
  const key = 'esj-helper-last-report';
  let quota = false, reject, delay = false;
  const { page } = await fixturePage(t, browser, { candidate: true,
    preferences: { exportMode: 'auto', script: 'simplified', engine: 'opencc', idioms: true },
    init: () => {
      window.o48StorageReads = [];
      window.GM = { getValue(key) {
        const pending = window.readPrivate(key);
        const kind = key === 'esj-helper-diagnostic-consent' ? 'consent' :
          key === 'esj-helper-last-report' ? 'report' : null;
        if (kind) {
          const reads = window.o48StorageReads;
          const entry = { kind, start: performance.now() };
          reads.push(entry);
          if (reads.length > 12) reads.shift();
          // Observe the existing promise without changing its return value.
          pending.then(value => {
            entry.elapsedMs = Math.round(performance.now() - entry.start);
            entry.present = Boolean(value);
          }, () => {
            entry.elapsedMs = Math.round(performance.now() - entry.start);
            entry.failed = true;
          });
        }
        return pending;
      }, setValue: (key, value) => window.writePrivate(key, value) };
      const fetch = window.fetch;
      const timer = window.setTimeout;
      window.setTimeout = (fn, ms, ...args) => timer(fn, window.retryCase && ([1500, 3000].includes(ms) || (ms === 20000 && window.retryCase[0] === 'timeout')) ? 10 : ms, ...args);
      window.fetch = (url, options) => {
        if (!window.retryCase || !String(url).includes('/forum/9001/')) return fetch(url, options);
        const code = window.retryCase.shift();
        if (code === 'timeout') return new Promise((_, reject) => options.signal.addEventListener('abort', reject));
        return code ? Promise.resolve(new Response('', { status: code })) : fetch(url, options);
      };
    },
    async respond(route, url) {
      if (!/\/forum\/9001\/10[12]\.html/.test(url.pathname)) return;
      const text = url.pathname.endsWith('101.html') ? '雲圖測試軟體與歸橋'.repeat(5) : '短';
      await route.fulfill({ contentType: 'text/html;charset=utf-8', body: '<div class="forum-content">' + text + '</div>' });
      return true;
    }
  });
  const ctx = page.context();
  await ctx.exposeFunction('readPrivate', async id => {
    if (delay && id.endsWith('-consent')) {
      delay = false;
      await new Promise(resolve => setTimeout(resolve, 1400));
    }
    return values.get(id) ?? null;
  });
  await ctx.exposeFunction('writePrivate', (id, value) => {
    if (reject === id || reject === 'both') throw Error('denied');
    if (quota && id === key && value) throw Error('quota');
    values.set(id, value);
  });
  const settings = origin + bookPath + settingsHash + '-diagnostics';
  await page.goto(settings);
  const enable = async () => {
    await page.locator('[data-record]').click();
    await page.locator('[data-warning=record] [value=confirm]').click();
    await page.waitForFunction(async () => !!await window.readPrivate('esj-helper-diagnostic-consent'));
  };
  await enable();
  const second = await ctx.newPage();
  await second.goto(origin + bookPath);
  await showExport(second);
  const field = selector => exportField(second, selector);
  async function submit(slot, timeout) {
    await field('[name=end]').fill(String(slot));
    await field('[name=start]').fill(String(slot));
    await field(slot === 1 ? '[data-text=originalTraditional]' : '[data-text=originalUnknown]').waitFor({ state: 'attached' });
    await field('[value=txt]').evaluate((button, timeout) => button.addEventListener('click', () => {
      window.retryCase = [503, 522, timeout ? 'timeout' : 0];
    }, { capture: true, once: true }), timeout);
    await field('[value=txt]').click();
    const saved = second.waitForEvent('download', { predicate: file => file.suggestedFilename().endsWith('.json') });
    await clickReport(second, field('[data-save-report]'), 'private-retry-' + slot + (timeout ? '-timeout' : '-recovered'));
    const bytes = await readFile(await (await saved).path());
    if (process.env.ESJ_DIAGNOSTIC_SAMPLES) await writeFile(join(process.env.ESJ_DIAGNOSTIC_SAMPLES, 'retry-' + slot + '.json'), bytes);
    assert.deepEqual(await second.evaluate(() => window.retryCase), []);
    return JSON.parse(bytes);
  }
  const first = await submit(1, false);
  assert.deepEqual(first.details[0].history, ['HTTP_503', 'HTTP_522', 'OK']);
  assert.equal(first.conversion.decision, 'languageMatch');
  assert.equal(first.conversion.detection, 'originalTraditional');
  await page.locator('[data-report]:enabled').waitFor();
  await page.reload();
  await page.locator('[data-report]:enabled').waitFor();
  assert.deepEqual(JSON.parse(JSON.parse(values.get(key)).json), first);
  await field('[data-return-download]').click();
  assert(await field('[data-save-report]').isHidden());
  quota = true;
  const next = await submit(2, true);
  assert.equal(next.conversion.decision, 'undetermined');
  assert.equal(next.conversion.detection, 'originalUnknown');
  assert.deepEqual(next.details[0].history, ['HTTP_503', 'HTTP_522', 'TIMEOUT']);
  assert.equal(next.details[0].outcome, 'failed');
  assert.equal(values.get(key), '');
  assert(!await second.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes('handoff')));
  await field('.esj-close').click();
  await second.locator('#more-settings').click();
  await second.locator('[data-open=diagnostics]').click();
  await second.locator('[data-tool-label=saveHint]').filter({ hasText: '報告僅本頁有效' }).waitFor();
  await page.locator('[data-report]:disabled').waitFor();
  await page.locator('[data-record]').click();
  await second.locator('[data-report]:disabled').waitFor();
  quota = false;
  await enable();
  const generation = values.get('esj-helper-diagnostic-consent');
  values.set(key, JSON.stringify({ generation, at: Date.now() - 86400001, json: JSON.stringify(first) }));
  await page.reload();
  await page.waitForFunction(async () => document.querySelector('[data-record]')?.checked && !await window.readPrivate('esj-helper-last-report'));
  assert(await page.locator('[data-report]').isDisabled());

  // A new tab may submit before an async manager returns its consent key.
  const fresh = await ctx.newPage();
  delay = true;
  await fresh.goto(origin + bookPath);
  await showExport(fresh);
  await exportField(fresh, '[name=end]').fill('2');
  await download(fresh, 'txt');
  const saved = fresh.waitForEvent('download');
  await clickReport(fresh, exportField(fresh, '[data-save-report]'), 'private-fresh-delayed-consent');
  const two = JSON.parse(await readFile(await (await saved).path()));
  assert.equal(two.counts.chapters, 2);
  await page.locator('[data-report]:enabled').waitFor();
  const retry = page.locator('[data-retry-off]');
  reject = 'both';
  await page.locator('[data-record]').click();
  await retry.waitFor();
  await exportField(fresh, '[data-save-report]').waitFor({ state: 'hidden' });
  await page.reload();
  await retry.waitFor();
  assert(await page.locator('[data-report]').isDisabled());
  reject = key;
  await retry.click();
  await page.locator('[data-tool-label=scope]').filter({ hasText: /未能清除/ }).waitFor();
  reject = undefined;
  await retry.click();
  await page.waitForFunction(() => !localStorage.getItem('esj-helper-diagnostic-consent-revoked'));
  assert.equal(values.get(key), '');
  await page.reload();
  await page.locator('[data-record]:enabled').waitFor();
  assert(!await page.locator('[data-record]').isChecked() && await page.locator('[data-report]').isDisabled());
  await fresh.reload();
  await showExport(fresh);
  await exportField(fresh, '[name=end]').fill('1');
  await download(fresh, 'txt');
  assert(await exportField(fresh, '[data-save-report]').isHidden());
}
