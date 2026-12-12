import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkEpubCompliance } from '../../scripts/acceptance/epubcheck.mjs';
import { readBomTxt } from '../../scripts/acceptance/download-files.mjs';
import { bookPath, download, exportField, fixturePage, launchBrowser, openEpub, openExport,
  origin, preferencesKey, settingsHash, returnToDownloadSettings } from './browser-fixtures.mjs';
import { shapes } from './fixtures/shapes.mjs';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

const detail = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
const chapter = body => '<div class="forum-content">' + body + '</div>';
const text = chapter('<p>正常章節</p>');
const waitFor = (page, selector) => exportField(page, selector).waitFor();
const result = (page, key) => exportField(page, '[data-result=' + key + ']').textContent();

function mapped(key) {
  const numeric = key === 'cff';
  const family = numeric ? '12345' : 'EncryptedFont';
  const style = `@font-face{font-family:"${family}";src:url("data:application/octet-stream;base64,${shapes[key]}")}
  .forum-content span{font-family:"${family}"}`;
  return (numeric ? '<link rel="stylesheet" href="data:text/css,' + encodeURIComponent(style) + '">' : '<style>' + style + '</style>') +
    chapter('<p><span>雲圖惡</span></p>');
}

async function setup(t, entries, preferences = {}, onRequest) {
  const links = entries.map((_, i) => '<a href="/forum/9001/' + (200 + i) + '.html">合成章 ' + (i + 1) + '</a>');
  const book = detail.replace(/<a href="\/forum\/9001\/101.html".*<\/a>/, links.join(''))
    .replace(/<a href="[^"]*\/forum\/9001\/10[239].*?<\/a>/g, '');
  const { page } = await fixturePage(t, browser, { candidate: true, preferences, respond: async (route, url) => {
    const id = /\/forum\/9001\/(\d+)\.html/.exec(url.pathname);
    const index = id ? Number(id[1]) - 200 : -1;
    const body = url.pathname === bookPath ? book : entries[index];
    if (!body) return false;
    if (index >= 0 && await onRequest?.(route, index)) return true;
    await route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    return true;
  } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openExport(page);
  assert.equal(await exportField(page, '[name=end]').inputValue(), String(entries.length));
  await exportField(page, 'option[value=original]:not([data-text=originalPending])').waitFor({ state: 'attached' });
  return page;
}

function tables(bytes) {
  const woff = bytes.toString('ascii', 0, 4) === 'wOFF';
  const out = {};
  for (let i = 0; i < bytes.readUInt16BE(woff ? 12 : 4); i++) {
    const p = woff ? 44 + i * 20 : 12 + i * 16;
    const start = bytes.readUInt32BE(p + (woff ? 4 : 8));
    const size = bytes.readUInt32BE(p + 12);
    const length = woff ? bytes.readUInt32BE(p + 8) : size;
    const stored = bytes.subarray(start, start + length);
    out[bytes.toString('ascii', p, p + 4)] = length < size ? inflateSync(stored) : stored;
  }
  return out;
}

function glyphs({ glyf, loca, head }, hinted) {
  const offset = i => head.readInt16BE(50) ? loca.readUInt32BE(i * 4) : loca.readUInt16BE(i * 2) * 2;
  return Array.from({ length: 4 }, (_, i) => {
    const data = Buffer.from(glyf.subarray(offset(i), offset(i + 1)));
    const compound = i === 3;
    let p = 12;
    if (compound) {
      p = 10;
      for (let j = 0; j < 2; j++) {
        const flags = data.readUInt16BE(p);
        if (j) assert.equal(Boolean(flags & 256), hinted);
        data.writeUInt16BE(flags & ~256, p);
        p += flags & 1 ? 8 : 6;
      }
    }
    if (compound && !hinted) return data.subarray(0, p);
    const length = data.readUInt16BE(p);
    assert.equal(length, hinted ? 288 : 0);
    const tail = data.subarray(p + 2 + length);
    if (compound) return data.subarray(0, p);
    return Buffer.concat([data.subarray(0, p), tail]);
  });
}

test('O34 Real synthetic glyphs preserve outlines, mappings, metrics, bindings and EPUB conformance', async t => {
  const formats = ['ttf', 'woff', 'cff', 'woff2', 'ttf', 'other'];
  const page = await setup(t, formats.map(mapped));
  // Simulate WebKit resolving the blob asynchronously. Keep the URL alive
  // through the first response, but release it before file handoff.
  await page.evaluate(() => {
    const urls = window.fontWorkerUrls = new Set();
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = url => { urls.delete(url); revoke(url); };
    window.Worker = class extends Worker {
      constructor(url) { super(url); this.address = url; urls.add(url); }
      postMessage(data, ...rest) {
        if (data?.bytes) {
          queueMicrotask(() => {
            if (!urls.has(this.address)) window.earlyRevoke = true;
          });
        }
        super.postMessage(data, ...rest);
      }
    };
  });
  await exportField(page, '[name=script]').selectOption('simplified');
  const dir = await mkdtemp(join(tmpdir(), 'esj-shapes-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'sample.epub');
  await copyFile(await download(page, 'epub'), path);
  assert.deepEqual(await page.evaluate(() => [Boolean(window.earlyRevoke), window.fontWorkerUrls.size]), [false, 0]);
  const epub = openEpub(path);
  const unique = new Map();
  for (const [index, key] of formats.entries()) {
    const xml = epub.xml('chapter' + (index + 1) + '.xhtml');
    assert.match(xml, /雲圖惡/);
    const [, family, href] = xml.match(/@font-face\{font-family:(font\d+);src:url\("(fonts\/[^"]*)"\)/) ?? [];
    assert.ok(family && xml.includes('font-family: ' + family + ' !important'));
    assert.ok(epub.xml('package.opf').includes('href="' + href + '"'));
    const source = Buffer.from(shapes[key], 'base64');
    const stored = epub.entry('OEBPS/' + href);
    if (unique.has(key)) assert.equal(href, unique.get(key));
    unique.set(key, href);
    if (key === 'cff' || key === 'woff2') assert.deepEqual(stored, source);
    else {
      assert.ok(stored.length < source.length, key + ' did not shrink');
      const original = tables(source), optimized = tables(stored);
      for (const name of ['cmap', 'hmtx', 'hhea', 'OS/2']) assert.deepEqual(optimized[name], original[name]);
      assert.deepEqual(glyphs(optimized, false), glyphs(original, true));
    }
  }
  assert.equal(new Set(unique.values()).size, 5);
  assert.equal(epub.entries.filter(name => name.startsWith('OEBPS/fonts/')).length, 5);
  assert.match(await result(page, 'fonts'), /4 章 · 保留 2 章/);
  const validation = {};
  assert.equal(await checkEpubCompliance(path, validation), undefined, JSON.stringify(validation.details));
  assert.deepEqual(validation.details.counts, { fatal: 0, error: 0, warning: 0 });
});

const native = chapter('<div id="oops"><input id="pw" type="text"><button type="button">送出</button></div>');
const formLock = chapter('<div id="oops"><form method="post"><input id="pw" type="text" name="pw"><button>送出</button></form></div>');
const respond = async (route, body) => {
  await route.fulfill({ contentType: 'text/html; charset=utf-8', body });
  return true;
};

test('O35 Password queue pauses dispatch, verifies reuse once, recovers and counts overlapping mapped chapters', async t => {
  let checking = false;
  const submitted = [], requested = [];
  const page = await setup(t, [formLock, formLock, text, text], { chapterConcurrency: 2 }, async (route, index) => {
    if (!checking) return;
    const request = route.request();
    if (request.method() === 'POST') {
      const value = new URLSearchParams(request.postData()).get('pw');
      submitted.push(index);
      return respond(route, value === String(index) ? (index ? text : mapped('ttf')) : formLock);
    }
    requested.push(index);
  });
  await page.setViewportSize({ width: 320, height: 526 });
  await exportField(page, '[name=script]').selectOption('simplified');
  await exportField(page, '[name=engine][value=opencc]').check();
  await exportField(page, '[name=idioms]').check();
  checking = true;
  const file = download(page, 'epub');
  const password = exportField(page, '#esj-secret');
  await password.waitFor();
  const first = Number((await exportField(page, '.esj-password small').textContent()).at(-1)) - 1;
  assert.match(await exportField(page, '.esj-status').textContent(), /等待章[節节]密[碼码] · 0 \/ 4/);
  assert.equal(await exportField(page, '[role=progressbar]').getAttribute('aria-valuenow'), null);
  assert.equal(await password.getAttribute('type'), 'password');
  await password.press('Enter');
  assert.ok(await exportField(page, '[role=alert]').textContent());
  assert.equal(submitted.length, 0);
  await exportField(page, '.esj-password [data-text=showPassword]').click();
  assert.equal(await password.getAttribute('type'), 'text');
  await password.fill('x');
  await password.press('Enter');
  await waitFor(page, '.esj-password [role=alert]:has-text("未通")');
  assert.deepEqual(submitted, [first]);
  assert.ok(requested.every(i => i < 2), 'A new chapter started during a lock');
  await exportField(page, '.esj-password input[type=checkbox]').check();
  await password.fill(String(first));
  await exportField(page, '[data-confirm]').evaluate(button => { button.click(); button.click(); });
  await waitFor(page, '.esj-password small:has-text("合成章 ' + (2 - first) + '")');
  assert.deepEqual(submitted, [first, first, 1 - first]);
  assert.equal(await password.inputValue(), '');
  await password.fill(String(1 - first));
  await password.press('Enter');
  const epub = openEpub(await file);
  assert.match(epub.xml('chapter1.xhtml'), /雲圖惡/);
  assert.match(epub.xml('chapter2.xhtml'), /正常章节/);
  assert.match(await result(page, 'locks'), /2 章/);
  assert.match(await result(page, 'chapters'), /成功 4 章/);
  assert.match(await result(page, 'fonts'), /1 章/);
  assert.match(await result(page, 'conversion'), /OpenCC.*慣用語|OpenCC.*惯用语/);
  assert.equal(await exportField(page, '[data-result] svg').count(), 5);
  assert.ok(await exportField(page, 'dialog').evaluate(node => [node, ...node.querySelectorAll('[data-result]')].every(
    element => element.scrollWidth <= element.clientWidth + 1)));
  assert.equal(await password.inputValue(), '');
  assert.equal(submitted.length, 4);
  assert.equal(requested.length, 4);
});

test('O36 Native unlock uses an explicit same-chapter recheck, rejects false successes, cancels and skips all', async t => {
  const entries = [native, native];
  let rechecking = false;
  const checked = [];
  const page = await setup(t, entries, {}, async (route, index) => {
    if (!rechecking) return;
    const request = route.request();
    checked.push([index, request.method()]);
    if (checked.length === 1) return respond(route, '<title>Just a moment...</title>' + text);
    if (checked.length === 2) return respond(route, chapter('<p>短提示</p>'));
    if (checked.length === 3) return respond(route, native);
    return respond(route, chapter('<p>正常章節，這是一段足夠長的合成測試段落，確認有實際內容。</p>'));
  });
  const files = [];
  page.on('download', file => files.push(file));
  await exportField(page, 'button[value=txt]').click();
  await waitFor(page, '[data-visit]');
  await exportField(page, '[data-cancel-download]').click();
  await waitFor(page, '[data-return-download]');
  assert.equal(files.length, 0);
  assert.equal(await exportField(page, '.esj-password').getAttribute('aria-hidden'), 'true');
  const skipped = download(page, 'txt');
  await exportField(page, '.esj-password input[type=checkbox]').check();
  await exportField(page, '[data-skip]').click();
  assert.equal((await readBomTxt(await skipped)).split('章节需要密码').length, 3);
  assert.match(await result(page, 'locks'), /2 章/);
  assert.equal(await exportField(page, '.esj-warning').count(), 2);
  assert.equal(await exportField(page, '.esj-outcome').getAttribute('data-result-state'), 'partial');
  await returnToDownloadSettings(page);
  await exportField(page, '[name=end]').fill('1');
  const pending = download(page, 'txt');
  await waitFor(page, '[data-visit]');
  assert.equal(await exportField(page, '[data-visit]').getAttribute('href'), origin + '/forum/9001/200.html');
  assert.equal(await exportField(page, '#esj-secret').isVisible(), false);
  rechecking = true;
  await exportField(page, '[data-confirm]').click();
  await waitFor(page, '[role=alert]:has-text("解")');
  await exportField(page, '[data-confirm]').click();
  await waitFor(page, '[role=alert]:has-text("解")');
  await exportField(page, '[data-confirm]').click();
  await waitFor(page, '[role=alert]:has-text("仍")');
  await exportField(page, '[data-confirm]').click();
  assert.match(await readBomTxt(await pending), /正常章節/);
  assert.deepEqual(checked, Array(4).fill([0, 'GET']));
  assert.match(await result(page, 'locks'), /1 章/);
  assert.equal(files.length, 2);
  assert.equal(await exportField(page, '.esj-outcome').getAttribute('data-result-state'), 'complete');
});

test('O37 Font preferences migrate, keep, skip, reset and safely fall back when workers are blocked', async t => {
  const page = await setup(t, [mapped('ttf'), mapped('restricted'), text], { embedSynopsis: false });
  await page.evaluate(() => {
    window.Worker = class {
      postMessage() { window.fontStarted = true; }
      terminate() { window.fontStopped = true; }
    };
  });
  await exportField(page, 'button[value=epub]').click();
  await page.waitForFunction(() => window.fontStarted);
  await exportField(page, '[data-cancel-download]').click();
  await waitFor(page, '[data-return-download]');
  assert.ok(await page.evaluate(() => window.fontStopped));
  await page.evaluate(() => { window.Worker = undefined; });
  const fallback = openEpub(await download(page, 'epub'));
  const fontPath = fallback.entries.find(path => path.endsWith('.ttf'));
  assert.deepEqual(fallback.entry(fontPath), Buffer.from(shapes.ttf, 'base64'));
  assert.match(fallback.xml('chapter2.xhtml'), /不允许嵌入/);
  assert.doesNotMatch(fallback.xml('chapter2.xhtml'), /雲圖惡/);
  assert.match(await result(page, 'fonts'), /保留 1 章.*不可用 1 章/);
  await exportField(page, '.esj-close').click();
  const setting = mode => page.locator('[name=fontMode][value=' + mode + ']:enabled');
  await page.goto(origin + bookPath + settingsHash);
  await setting('optimize').waitFor();
  assert.ok(await setting('optimize').isChecked());
  assert.equal(await page.locator('[name=embedSynopsis]').isChecked(), false);
  for (const mode of ['keep', 'skip']) {
    await setting(mode).check();
    await page.waitForFunction(([key, mode]) => JSON.parse(localStorage.getItem(key)).fontMode === mode, [preferencesKey, mode]);
    await openExport(page);
    const epub = openEpub(await download(page, 'epub'));
    if (mode === 'skip') {
      assert.ok(!epub.entries.some(path => path.includes('/fonts/')));
      assert.match(await result(page, 'fonts'), /2 章/);
    } else assert.deepEqual(epub.entry(fontPath), Buffer.from(shapes.ttf, 'base64'));
    await exportField(page, '.esj-close').click();
    await page.goto(origin + bookPath + settingsHash);
    await setting(mode).waitFor();
    assert.ok(await setting(mode).isChecked());
  }
  await page.locator('[data-reset-preferences]').click();
  await page.locator('#esj-helper-settings-page dialog button[value=reset]').click();
  await page.waitForFunction(() => document.querySelector('[name=fontMode][value=optimize]').checked);
  await openExport(page);
  await exportField(page, '[name=start]').fill('3');
  await download(page, 'txt');
  assert.equal(await exportField(page, '[data-result]').count(), 2);
  assert.equal(await result(page, 'conversion'), '文字轉換不轉換');
  await page.evaluate(() => {
    document.querySelector('.trans.active').classList.remove('active');
    document.querySelector('.trans[data-encode="1"]').classList.add('active');
  });
  assert.equal(await result(page, 'conversion'), '文字转换不转换');
  assert.match(await exportField(page, '.esj-size').textContent(), / B$/);
});
