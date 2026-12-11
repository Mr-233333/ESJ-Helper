import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { bookPath, download, exportField, fixturePage, launchBrowser, openEpub,
  openExport, origin, returnToDownloadSettings } from './browser-fixtures.mjs';
import { downloadTips } from '../../src/ui/download-tips.js';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

const chapter = id => `/forum/9001/${id}.html`;
const status = page => exportField(page, '.esj-status');
const cancel = page => exportField(page, '[data-cancel-download]');
const back = page => exportField(page, '[data-return-download]');

function trackDownloads(page) {
  const downloads = [];
  page.on('download', file => downloads.push(file));
  return downloads;
}

async function cancelExport(page) {
  // Dispatch a second click in the same turn to exercise the cancellation guard.
  await cancel(page).evaluate(button => {
    button.click();
    if (!button.disabled) throw new Error('Cancel did not disable immediately');
    button.click();
  });
  await back(page).waitFor();
  assert.match(await status(page).textContent(), /^下[載载]已取消$/);
  assert.equal(await status(page).getAttribute('data-error'), null);
  assert.equal(await cancel(page).isHidden(), true);
}

test('O30 Cancellation releases the raw detail fetch and chapter retry without a file', async t => {
  const body = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
  const { page, requests } = await fixturePage(t, browser, { candidate: true, clock: true, respond: async (route, url) => {
    if (url.pathname === bookPath) {
      if (route.request().isNavigationRequest()) {
        await route.fulfill({ contentType: 'text/html', body: body.replace('data-encode="0"', 'data-encode="1"') });
      } else if (requests.get(bookPath) === 2) {
        // Hold the shared original detail response until AbortController stops it.
        return true;
      } else await route.fulfill({ contentType: 'text/html', body });
      return true;
    }
    if (url.pathname === chapter(101) && requests.get(chapter(101)) === 1) {
      await route.fulfill({ status: 503, body: 'Synthetic failure' });
      return true;
    }
    return false;
  } });
  const files = trackDownloads(page);
  await page.goto(origin + bookPath);
  await page.evaluate(() => {
    // Simulate an active site preference and record transport cancellation.
    const control = document.querySelector('.trans.active');
    control.dataset.encode = '1';
    window.abortedPaths = [];
    const fetch = window.fetch;
    window.fetch = (input, options) => {
      options?.signal?.addEventListener('abort', () => window.abortedPaths.push(new URL(input, location.href).pathname), { once: true });
      return fetch(input, options);
    };
  });
  await page.locator('#esj-download-trigger').click();
  await exportField(page, '[name=end]').fill('1');
  await exportField(page, '[name=title]').fill('自訂書名');
  await exportField(page, 'button[value=txt]').click();
  assert.match(await status(page).textContent(), /原始書名|原始书名/);
  await cancelExport(page);
  assert.deepEqual(await page.evaluate(() => window.abortedPaths), [bookPath]);
  assert.equal(requests.get(bookPath), 2, 'Original detail preview and export share one request');
  assert.equal(files.length, 0);
  await returnToDownloadSettings(page);
  assert.equal(await exportField(page, '[name=title]').inputValue(), '自訂書名');

  const response = page.waitForResponse(res => res.url().endsWith(chapter(101)) && res.status() === 503);
  await exportField(page, 'button[value=txt]').click();
  await response;
  await cancelExport(page);
  await page.clock.runFor(1700);
  assert.equal(requests.get(chapter(101)), 1, 'Cancellation must not retry a failed chapter');
  assert.equal(files.length, 0);

  const output = await readFile(await download(page, 'txt'), 'utf8');
  assert.equal(files.length, 1);
  assert.match(output, /^\ufeff自訂書名/);
  assert.match(output, /雲端地圖 & 測試/);
  assert.doesNotMatch(output, /抓取失败/);
});

test('O31 EPUB cancellation aborts a live GM image and compression Worker before browser handoff', async t => {
  const { page } = await fixturePage(t, browser, { candidate: true, respond: async (route, url) => {
    if (url.pathname !== chapter(102)) return false;
    await route.fulfill({ contentType: 'text/html', body: '<div class="forum-content"><p>' +
      '文字與插圖，用來測試 EPUB 打包。'.repeat(450) + '</p><p><img src="https://art.invalid/fail.png"></p></div>' });
    return true;
  } });
  const files = trackDownloads(page);
  await page.addInitScript(() => {
    window.imageAborts = 0;
    window.workerAborts = 0;
    window.holdWorker = true;
    window.Worker = new Proxy(Worker, {
      construct(NativeWorker, args) {
        if (!window.holdWorker) return new NativeWorker(...args);
        window.workerStarted = true;
        return { postMessage() {}, terminate() { window.workerAborts++; } };
      }
    });
  });
  await openExport(page);
  await exportField(page, '[name=end]').fill('2');
  await exportField(page, '[name=start]').fill('2');
  await page.evaluate(() => {
    const original = window.GM_xmlhttpRequest;
    window.GM_xmlhttpRequest = request => {
      if (!request.url.endsWith('fail.png') || window.imageAborts) return original(request);
      window.waitingForImage = true;
      return { abort() {
        window.imageAborts++;
        // Simulate callbacks delivered after abort in a script manager.
        setTimeout(() => request.onload({ status: 200, response: new Blob(['late'], { type: 'image/png' }) }), 80);
      } };
    };
  });
  await exportField(page, 'button[value=epub]').click();
  await page.waitForFunction(() => window.waitingForImage);
  assert.match(await status(page).textContent(), /插[圖图].*[01] \/ 2/);
  await cancelExport(page);
  assert.equal(await page.evaluate(() => window.imageAborts), 1);
  assert.equal(files.length, 0);

  await returnToDownloadSettings(page);
  await exportField(page, 'button[value=epub]').click();
  await page.waitForFunction(() => window.workerStarted);
  assert.match(await status(page).textContent(), /打包 EPUB/);
  await cancelExport(page);
  assert.equal(await page.evaluate(() => window.workerAborts), 1);
  assert.equal(files.length, 0);

  await page.evaluate(() => {
    window.holdWorker = false;
    // A cancel click inside browser handoff is too late, even though it remains the same JS task.
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.download) document.querySelector('#esj-download-panel').shadowRoot.querySelector('[data-cancel-download]').click();
      return click.call(this);
    };
  });
  const result = openEpub(await download(page, 'epub'));
  assert.match(result.xml('chapter1.xhtml'), /文字與插圖/);
  assert.equal(files.length, 1);
  assert.match(await status(page).textContent(), /^EPUB 已[匯导]出/);
});

test('O32 Download interaction keeps real progress, focus and bilingual rotating tips scoped to the task', async t => {
  assert.equal(downloadTips.length, 32);
  for (const column of [0, 1]) assert.equal(new Set(downloadTips.map(pair => pair[column])).size, downloadTips.length);
  const { page } = await fixturePage(t, browser, { candidate: true, clock: true, respond: async (route, url) => {
    if (url.pathname === chapter(101)) return true;
    return false;
  } });
  const files = trackDownloads(page);
  await page.addInitScript(() => { Math.random = () => 0; });
  await openExport(page);
  await exportField(page, '[name=end]').fill('1');
  const dialog = exportField(page, 'dialog');
  const tip = exportField(page, '.esj-tip span');
  const track = exportField(page, '[role=progressbar]');
  const options = exportField(page, '.esj-options');
  const engine = exportField(page, '.esj-engine-motion');
  const idioms = exportField(page, '.esj-idioms-motion');
  const estimatedHeight = async () => (await dialog.boundingBox()).height;
  await exportField(page, '[name=script]').selectOption('simplified');
  await exportField(page, '[name=engine][value=opencc]').check();
  await engine.locator('[name=idioms]').check();
  assert.equal(await idioms.getAttribute('data-expanded'), '');
  await exportField(page, '[name=engine][value=site]').check();
  assert.equal(await idioms.getAttribute('inert'), '');
  await exportField(page, '[name=script]').selectOption('original');
  assert.equal(await engine.getAttribute('inert'), '');
  await page.clock.runFor(320);
  const expanded = await estimatedHeight();
  await exportField(page, 'button[value=txt]').click();
  assert.equal(await options.getAttribute('inert'), '');
  assert.equal(await exportField(page, '[name=title]').isDisabled(), true);
  assert.equal(await exportField(page, '.esj-close').isDisabled(), true);
  await page.clock.runFor(420);
  assert.ok(await estimatedHeight() < expanded);
  assert.match(await status(page).textContent(), /章[節节] 0 \/ 1/);
  assert.equal(await track.getAttribute('aria-valuenow'), '0');
  assert.equal(await track.getAttribute('aria-valuemax'), '1');
  assert.equal(await track.locator('.esj-progress-slide').evaluate(node => getComputedStyle(node).animationDuration), '1.6s');
  const first = await tip.textContent();
  const tipIndex = downloadTips.findIndex(pair => pair[0] + '…' === first);
  assert.ok(tipIndex >= 0);
  await page.evaluate(() => {
    document.querySelector('.trans.active').classList.remove('active');
    document.querySelector('.trans[data-encode="1"]').classList.add('active');
  });
  assert.equal(await tip.textContent(), downloadTips[tipIndex][1] + '…');
  assert.equal(await tip.evaluate(node => getComputedStyle(node).animationDuration), '3s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await exportField(page, '.esj-tip[data-animating]').waitFor({ state: 'detached' });
  await page.clock.runFor(6200);
  assert.notEqual(await tip.textContent(), downloadTips[tipIndex][1] + '…');
  assert.equal(await tip.evaluate(node => getComputedStyle(node).animationName), 'none');
  assert.equal(await track.locator('.esj-progress-slide').evaluate(node => getComputedStyle(node).animationName), 'none');

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const paused = await tip.textContent();
  await page.clock.runFor(6200);
  assert.equal(await tip.textContent(), paused);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(6200);
  assert.notEqual(await tip.textContent(), paused);
  assert.match(await exportField(page, '[role=timer]').textContent(), /^00:(?:1[89]|20)$/);
  await cancelExport(page);
  assert.equal(await tip.isHidden(), true);
  assert.equal(files.length, 0);
  const finalTime = await exportField(page, '[role=timer]').textContent();
  await page.clock.runFor(1000);
  assert.equal(await exportField(page, '[role=timer]').textContent(), finalTime);
  await returnToDownloadSettings(page);
  assert.equal(await exportField(page, '[name=end]').inputValue(), '1');
  assert.equal(await exportField(page, '[name=title]').isEnabled(), true);
  assert.equal(await exportField(page, '[role=timer]').isHidden(), true);
});
