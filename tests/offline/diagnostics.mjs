import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { bookPath, download, exportField, fixturePage, openEpub, origin, settingsHash, showExport } from './browser-fixtures.mjs';
import { shapes } from './fixtures/shapes.mjs';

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
  const { page } = await fixturePage(t, browser, { candidate: true, respond: async (route, url) => {
    const index = Number(/(7080\d)\.html/.exec(url.pathname)?.[1]) - 70801;
    const content = url.pathname === bookPath ? book : entries[index];
    if (content === 403) await route.fulfill({ status: 403, headers: index === 4 ? { 'cf-mitigated': 'challenge' } : {}, body: secret });
    else if (content) await route.fulfill({ contentType: 'text/html;charset=utf-8', body: content });
    else if (url.pathname === '/images/shared.png' && !attempts++) await route.fulfill({ status: 503 });
    else if (url.pathname === '/images/missing.png') { missing++; await route.fulfill({ status: 404 }); }
    else return false;
    return true;
  } });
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
  async function finish() {
    await field('[data-return-download]').waitFor();
    await field('.esj-close').click();
    await settings();
  }
  async function report(result, sample) {
    const event = page.waitForEvent('download');
    await save.click();
    const file = await event;
    assert.match(file.suggestedFilename(), /^ESJ-Helper-diagnostics-\d+\.json$/);
    const bytes = await readFile(await file.path());
    assert(bytes.length <= 524288);
    const json = bytes.toString();
    assert.doesNotMatch(json, /fixture-private|9001|7080\d|測試書|測試作者|雲远|https?:|Mozilla|base64|\.html|\.png|Cookie|password=/i);
    const data = JSON.parse(json);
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
  await page.goBack();
  await menu.waitFor();
  await page.locator('[data-open=cache]').click();
  assert.equal(await page.locator('[data-view=cache] [data-tool-label=unknown]').count(), 4);
  await page.locator('[data-view=cache] [data-back]').click();
  await menu.click();
  await toggle.click();
  await warn.locator('button').first().click();
  assert(!await toggle.isChecked());
  await toggle.click();
  assert(await warn.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await warn.locator('[value=confirm]').click();
  await page.goto(origin + bookPath + '?fresh=1' + settingsHash);
  await menu.click();
  await toggle.waitFor();
  assert(await toggle.isChecked() && await save.isDisabled());
  await bookView();
  await field('[name=end]').fill('1');
  const txt = await readFile(await download(page, 'txt'));
  assert(txt.toString().includes(secret));
  await finish();
  const normal = await report('success', 'normal');
  assert.equal(normal.handoff, 'returned');
  assert.equal(normal.counts.chapters, 1);
  assert.equal(normal.details.length, 0);
  await page.locator('#diagnostics').click();
  await page.locator('#diagnostics:enabled').waitFor({ timeout: 6500 });
  assert.deepEqual(await report('success'), normal);
  await bookView();
  await field('[name=script]').selectOption('simplified');
  await field('[name=engine][value=opencc]').check();
  const pending = download(page, 'epub');
  await field('[data-skip]').click();
  const epub = openEpub(await pending);
  assert(epub.xml('chapter2.xhtml').includes('font1'));
  await finish();
  const multi = await report('partial', 'multiple');
  assert.deepEqual(multi.range.extraSlots, [7]);
  assert.equal(multi.conversion.path, 'opencc');
  assert.equal(multi.conversion.protected, 1);
  assert.equal(multi.conversion.converted, 2);
  assert(['cached', 'memory'].includes(multi.dependencies.opencc.state));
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
  await bookView();
  await field('[value=txt]').click();
  await field('[data-skip]').waitFor();
  await field('[data-cancel-download]').click();
  await finish();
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
  await finish();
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
    Object.defineProperty(window, 'sessionStorage', { get() { throw Error('unavailable'); } });
  });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('.trans')) el.classList.toggle('active', el.dataset.encode === '1');
  });
  await toggle.click();
  assert.match(await warn.innerText(), /从下一次导出开始/);
  await warn.locator('[value=confirm]').click();
  assert.match(await page.locator('[data-tool-label=scope]').textContent(), /僅本頁有效|仅本页有效/);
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
    const { trace, diagnosticState, switchDiagnostics } = await import('/__src/diagnostics.js');
    diagnosticState();
    switchDiagnostics(true);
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
    const stale = begin();
    trace(first, 'finish', 'success', {});
    if (diagnosticState().latest !== saved) throw Error('running task replaced report');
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
