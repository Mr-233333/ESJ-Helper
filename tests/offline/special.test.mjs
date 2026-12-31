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
import { carrier, sheetUrl, templateCarrier, alertCarrier, ordinaryChapter } from './fixtures/chapter-fonts.mjs';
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

async function fontEpub(t, page) {
  const dir = await mkdtemp(join(tmpdir(), 'esj-shapes-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'sample.epub');
  await copyFile(await download(page, 'epub'), path);
  const validation = {};
  assert.equal(await checkEpubCompliance(path, validation), undefined, JSON.stringify(validation.details));
  assert.deepEqual(validation.details.counts, { fatal: 0, error: 0, warning: 0 });
  return openEpub(path);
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
  const epub = await fontEpub(t, page);
  assert.deepEqual(await page.evaluate(() => [Boolean(window.earlyRevoke), window.fontWorkerUrls.size]), [false, 0]);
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
    else t.diagnostic(key + ' bytes ' + source.length + ' -> ' + stored.length);
    unique.set(key, href);
    if (key === 'cff' || key === 'woff2') assert.deepEqual(stored, source);
    else {
      assert.ok(stored.length < source.length, key + ' did not shrink');
      const original = tables(source), optimized = tables(stored);
      for (const name of ['cmap', 'hmtx', 'hhea', 'OS/2', 'name']) assert.deepEqual(optimized[name], original[name]);
      assert.deepEqual(glyphs(optimized, false), glyphs(original, true));
    }
  }
  assert.equal(new Set(unique.values()).size, 5);
  assert.equal(epub.entries.filter(name => name.startsWith('OEBPS/fonts/')).length, 5);
  assert.match(await result(page, 'fonts'), /4 章 · 保留 2 章/);
});

const native = chapter('<div id="oops"><input id="pw" type="text"><button type="button">送出</button></div>');
const formLock = chapter('<div id="oops"><form method="post"><input id="pw" type="text" name="pw"><button>送出</button></form></div>');
const respond = async (route, body) => {
  await route.fulfill({ contentType: 'text/html; charset=utf-8', body });
  return true;
};

test('O35 Password queue pauses dispatch, verifies reuse once, recovers and counts overlapping mapped chapters', async t => {
  let checking = false;
  const phases = [], submitted = [], requested = [], authorized = new Set();
  const page = await setup(t, [formLock, formLock, text, text], { chapterConcurrency: 2, appearanceMode:'system' }, async (route, index) => {
    if (!checking) return;
    const request = route.request();
    if (request.method() === 'POST') {
      const value = new URLSearchParams(request.postData()).get('pw');
      phases.push(await exportField(page, '.esj-status').textContent());
      submitted.push(index);
      if (value === String(index)) authorized.add(index);
      return respond(route, value === String(index) ? (index ? text : mapped('ttf')) :
        formLock.replace('<form', '<strong>密碼錯誤</strong><form'));
    }
    requested.push(index);
    if (authorized.has(index)) return respond(route, index ? text : mapped('ttf'));
  });
  await page.setViewportSize({ width: 320, height: 526 });
  await exportField(page, '[name=script]').selectOption('simplified');
  await exportField(page, '[name=engine][value=opencc]').check();
  await exportField(page, '[name=idioms]').check();
  checking = true;
  const file = download(page, 'epub');
  const password = exportField(page, '#esj-secret');
  await password.waitFor();
  const first = Number((await exportField(page, '.esj-password small:first-of-type').textContent()).at(-1)) - 1;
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
  assert.match(await exportField(page, '[role=alert]').textContent(), /密[碼码]未通[過过]，[請请]重[試试]/);
  assert.equal(await password.getAttribute('aria-invalid'), 'true');
  await page.emulateMedia({ colorScheme:'dark' });
  await page.waitForSelector('html[data-esj-dark=standard]');
  assert.equal(await exportField(page, '.esj-password [role=alert]').evaluate(el => getComputedStyle(el).color), 'rgb(255, 178, 178)');
  await page.emulateMedia({ colorScheme:'light' });
  assert.equal(await exportField(page, '[data-visit]').isVisible(), false);
  assert.equal(await exportField(page, '[data-text=passwordContext]').count(), 0);
  assert.deepEqual(submitted, [first]);
  assert.ok(requested.every(i => i < 2), 'A new chapter started during a lock');
  await exportField(page, '.esj-password input[type=checkbox]').check();
  await password.fill(String(first));
  assert.equal(await password.getAttribute('aria-invalid'), null);
  assert.equal(await exportField(page, '[role=alert]').textContent(), '');
  await exportField(page, '[data-confirm]').evaluate(button => { button.click(); button.click(); });
  await waitFor(page, '.esj-password small:has-text("合成章 ' + (2 - first) + '")');
  assert.deepEqual(submitted, [first, first, 1 - first]);
  assert.match(await exportField(page, '.esj-status').textContent(), /等待章[節节]密[碼码]/);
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
  assert.equal(await password.count(), 0);
  assert.equal(await exportField(page, '[data-result=conversion] small').evaluate(el =>
    getComputedStyle(el).marginTop), '-2px');
  assert.equal(submitted.length, 4);
  assert.equal(phases.length, 4);
  for (const phase of phases) assert.match(phase, /正在解[鎖锁]章[節节] · [01] \/ 4/);
  assert.deepEqual(phases.slice(0, 2).map(s => s.at(-5)), ['0', '0']);
  assert.ok(phases[2].at(-5) <= phases[3].at(-5));
  assert.deepEqual(requested.sort(), [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 3]);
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
  assert.deepEqual(await exportField(page, 'span.esj-warning').evaluateAll(nodes => nodes.map(el => [
    el.parentElement.dataset.result, el.parentElement.children.length, getComputedStyle(el).color,
    el.getBoundingClientRect().top === el.previousElementSibling.getBoundingClientRect().top,
  ])), ['chapters', 'locks'].map(key => [key, 3, 'rgb(162, 91, 38)', true]));
  // Exercise both artwork notices without downloading another book.
  assert.deepEqual(await exportField(page, 'dialog').evaluate(async dialog => {
    const { renderDetails } = await import('/__src/ui/download-details.js');
    const { translations } = await import('/__src/ui/messages.js');
    const panel = dialog.cloneNode(true).querySelector('.esj-details');
    return [0, 1].map(i => {
      renderDetails(panel, (key, n) => translations[key][i].replace('{0}', n), {
        size: 1, total: 1, failedChapters: 0, script: 'original', counts: {},
        coverStatus: 'coverFailed', images: 0, failedImages: 2,
      });
      return panel.querySelector('[data-result=artwork] span.esj-warning:last-child')?.textContent;
    });
  }), ['封面失敗 · 插圖失敗 2 張', '封面失败 · 插图失败 2 张']);
  assert.equal(await exportField(page, '.esj-outcome').getAttribute('data-result-state'), 'partial');
  await returnToDownloadSettings(page);
  await exportField(page, '[name=end]').fill('1');
  const pending = download(page, 'txt');
  await waitFor(page, '[data-visit]');
  assert.equal(await exportField(page, '[data-visit]').getAttribute('href'), origin + '/forum/9001/200.html');
  assert.equal(await exportField(page, '#esj-secret').isVisible(), false);
  assert.match(await exportField(page, '[data-confirm]').textContent(), /已解[鎖锁]，繼續|已解锁，继续/);
  assert.equal(await exportField(page, '[data-visit]').evaluate(el => getComputedStyle(el).textDecorationLine), 'none');
  assert.equal(await exportField(page, '[data-visit] svg').count(), 1);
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
  const page = await setup(t, [mapped('ttf'), mapped('woff2'), text], { embedSynopsis: false });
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
  assert.match(fallback.xml('chapter2.xhtml'), /字体不可用/);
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
  assert.equal(await exportField(page, '[data-result=locks]').count(), 0);
  assert.equal(await result(page, 'conversion'), '文字轉換不轉換');
  await page.evaluate(() => {
    document.querySelector('.trans.active').classList.remove('active');
    document.querySelector('.trans[data-encode="1"]').classList.add('active');
  });
  assert.equal(await result(page, 'conversion'), '文字转换不转换');
  assert.match(await exportField(page, '.esj-size').textContent(), / B$/);
});

const buttonLock = chapter('<div id="oops"><input type="text" id="pw"><button class="btn-send-pw">送出</button></div>') +
  `<script>document.querySelector('.btn-send-pw').onclick = async () => {
    if (!document.querySelector('#pw').value) return;
    const response = await fetch(location.pathname, { method: 'POST' });
    const html = await response.text();
    document.querySelector('.forum-content').innerHTML = html;
    parent.lastInjected = html;
  }</script>`;

test('O38 Independent rereads reject shared-context crossovers in TXT and EPUB, then verify reuse', async t => {
  for (const format of ['txt', 'epub']) {
    const authorized = new Set(), calls = [];
    const content = [chapter('<p>甲</p>'), chapter('<p>乙</p>'), chapter('<p><img src="/images/shared.png"></p>')];
    let active = false, context, interfered = false;
    const page = await setup(t, [buttonLock, text, buttonLock], { chapterConcurrency: 2 }, async (route, index) => {
      if (!active) return;
      const request = route.request();
      if (request.method() === 'POST') {
        calls.push('submit' + index);
        authorized.add(context);
        return respond(route, content[context]);
      }
      if (index === 1 && !interfered) {
        await waitFor(page, '.esj-status-row:has(.esj-status:text-matches("正在下[載载]章")) [role=progressbar]:not([aria-valuenow])');
        assert.equal(await exportField(page, '#esj-secret').count(), 0, 'prompt before in-flight GET finished');
      }
      context = index;
      if (request.isNavigationRequest()) {
        calls.push('frame' + index);
        // The other tab opens B after A. The server then sends B to A's handler.
        if (!interfered) {
          interfered = true;
          await page.evaluate(() => fetch('/forum/9001/201.html').then(r => r.text()));
        }
      } else calls.push('read' + index);
      if (index === 1 || authorized.has(index)) return respond(route, content[index]);
    });
    active = true;
    const file = download(page, format);
    const input = exportField(page, '#esj-secret');
    await input.waitFor();
    assert.equal(await input.evaluate(el => el.form === null && el.matches(':focus')), true);
    assert.equal(await page.locator('iframe[src]').count(), 0);
    await exportField(page, '.esj-password input[type=checkbox]').check();
    await input.fill('fixture');
    await input.press('Enter');
    await waitFor(page, '.esj-password [role=alert]:has-text("仍")');
    assert.deepEqual([...authorized], [1]);
    assert.match(await page.evaluate(() => window.lastInjected), /乙/);
    assert.deepEqual(calls.slice(-4), ['frame0', 'read1', 'submit0', 'read0']);
    assert.equal(await input.inputValue(), '');
    await exportField(page, '.esj-password input[type=checkbox]').check();
    await input.fill('fixture');
    await input.press('Enter');
    const path = await file;
    const confirmed = calls.slice(calls.lastIndexOf('frame0'));
    assert.deepEqual(confirmed.slice(0, 3), ['frame0', 'submit0', 'read0']);
    assert.deepEqual(confirmed.slice(-3), ['frame2', 'submit2', 'read2']);
    assert.equal(calls.filter(call => call.startsWith('submit')).length, 3);
    assert.equal(await page.locator('iframe[src]').count(), 0);
    assert.equal(await input.count(), 0);
    assert.match(await result(page, 'locks'), /2 章/);
    assert.match(await result(page, 'chapters'), /成功 3 章/);
    if (format === 'txt') {
      const txt = await readBomTxt(path);
      assert.match(txt, /合成章 1\s+甲\s+合成章 2\s+乙\s+合成章 3\s+\[图\]/);
    } else {
      const epub = openEpub(path);
      assert.match(epub.xml('chapter1.xhtml'), /甲/);
      assert.doesNotMatch(epub.xml('chapter1.xhtml'), /乙/);
      assert.match(epub.xml('chapter2.xhtml'), /乙/);
      assert.match(epub.xml('chapter3.xhtml'), /<img /);
    }
  }
});

test('O39 In-flight sampling, retries and lock ownership drain independently, cancel and recover manually', async t => {
  const oldNotice = buttonLock.replace('async () => {', `async () => {
    const modal = document.createElement('div');
    modal.className = 'swal2-container';
    modal.innerHTML = '<div class="swal2-modal swal2-show" role="dialog"><div id="swal2-content"><b>請確認您輸入的密碼是否正確!</b></div></div>';
    document.body.append(modal);
    setTimeout(() => modal.remove(), 10);
    return;`);
  let testing = false, blocked = false, manual = false, network = false, mismatch = true;
  const page = await setup(t, [buttonLock], {}, async (route, index) => {
    if (!testing) return;
    if (route.request().isNavigationRequest()) return respond(route, blocked ? '<title>Just a moment...</title>' :
      mismatch ? oldNotice : buttonLock.replace('async () => {', 'async () => { window.clicked = true; return;'));
    if (network) { await route.abort('failed'); return true; }
    if (manual) return respond(route, manual);
  });
  const notices = await page.evaluate(async () => {
    const { passwordRejected } = await import('/__src/site/password-frame.js');
    return ['請確認您輸入的密碼是否正確!', '请确认您输入的密码是否正确！', '請輸入密碼！', '操作完成'].map(message => {
      const sample = document.createElement('div');
      sample.innerHTML = '<div class="swal2-modal swal2-show" role="dialog"><div id="swal2-content"><b>' + message + '</b></div></div>';
      return passwordRejected(sample);
    });
  });
  assert.deepEqual(notices, [true, true, false, false]);
  // Hold a real language sample open, put a failed chapter into retry, then
  // acquire exclusive access. Exercise the modules used by both entry points.
  const events = await page.evaluate(async () => {
    const { withChapterContext } = await import('/__src/site/chapter-network.js');
    const { fetchChapter } = await import('/__src/site/chapters.js');
    const { detectOriginalScript } = await import('/__src/conversion/detect.js');
    const events = [];
    const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { resolve, promise }; };
    const sample = deferred(), seen = deferred(), retry = deferred(), sleeping = deferred();
    const fetch = window.fetch, timeout = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => {
      if (ms !== 1500) return timeout(fn, ms, ...args);
      sleeping.resolve();
      retry.promise.then(fn);
    };
    window.fetch = async (url, options) => {
      if (String(url).endsWith('/forum/9001/700.html')) {
        events.push('sample'); seen.resolve();
        await sample.promise;
        events.push('drain');
      } else if (String(url).endsWith('/forum/9001/701.html')) {
        if (!events.includes('failed')) { events.push('failed'); throw new Error(); }
        events.push('retry');
      } else return fetch(url, options);
      return Object.defineProperty(new Response('<div class="forum-content"><p>正常章節</p></div>'), 'url', { value:url });
    };
    try {
      const reading = detectOriginalScript([{ url: location.origin + '/forum/9001/700.html' }], task => task());
      await seen.promise;
      const chapter = fetchChapter({ url: location.origin + '/forum/9001/701.html' });
      await sleeping.promise;
      const first = withChapterContext(null, () => events.push('first'));
      const second = withChapterContext(null, () => events.push('second'));
      retry.resolve();
      await new Promise(r => timeout(r, 0));
      sample.resolve();
      await Promise.all([first, second, reading, chapter]);
      return events;
    } finally { window.fetch = fetch; window.setTimeout = timeout; }
  });
  assert.deepEqual(events, ['sample', 'failed', 'drain', 'first', 'second', 'retry']);
  testing = true;
  const files = [];
  page.on('download', f => files.push(f));
  const enter = async () => {
    const input = exportField(page, '#esj-secret');
    await input.fill('fixture');
    await input.press('Enter');
  };
  await exportField(page, 'button[value=txt]').click();
  await enter();
  await waitFor(page, '#esj-secret[aria-invalid=true]');
  assert.equal(await page.locator('iframe[src]').count(), 0);
  mismatch = false;
  await enter();
  await page.waitForFunction(() => document.querySelector('iframe[src]')?.contentWindow.clicked);
  assert.equal(await exportField(page, '#esj-secret').count(), 0);
  await exportField(page, '[data-cancel-download]').click();
  await returnToDownloadSettingsAfterResult(page);
  assert.equal(await page.locator('iframe[src]').count(), 0);
  assert.equal(files.length, 0);
  blocked = true;
  const file = download(page, 'txt');
  await enter();
  await waitFor(page, '[data-visit]');
  assert.equal(await exportField(page, '#esj-secret').count(), 0);
  assert.doesNotMatch(await exportField(page, '[role=alert]').textContent(), /未通/);
  assert.ok(await exportField(page, '.esj-password[data-manual]').isVisible());
  network = true;
  await exportField(page, '[data-confirm]').click();
  await waitFor(page, '[data-confirm]:enabled');
  assert.match(await exportField(page, '[role=alert]').textContent(), /網路|网络/);
  assert.equal(await exportField(page, '#esj-secret').count(), 0);
  network = false;
  manual = '<link rel="canonical" href="/forum/9001/201.html">' + chapter('<p>錯章</p>');
  await exportField(page, '[data-confirm]').click();
  await waitFor(page, '[data-confirm]:enabled');
  assert.ok(await exportField(page, '[role=alert]').textContent());
  manual = text;
  await exportField(page, '[data-confirm]').click();
  const txt = await readBomTxt(await file);
  assert.match(txt, /正常章節/);
  assert.doesNotMatch(txt, /錯章/);
  assert.equal(files.length, 1);
});

async function returnToDownloadSettingsAfterResult(page) {
  await waitFor(page, '[data-return-download]');
  await returnToDownloadSettings(page);
}

test('O40 Per-binding glyph coverage rejects missing mappings even after byte reuse, preserves harmless markers', async t => {
  const damaged = Buffer.from(shapes.woff2, 'base64');
  damaged.fill(255, 90, 164);
  const marker = value => chapter('<p class="my-encrypted-content">' + value + '</p>');
  const entries = [mapped('ttf'), ...['ttf', 'woff', 'cff', 'woff2'].map(key =>
    mapped(key).replace('雲圖惡', '雲<b>缺</b>')), marker('\ue001'), marker('照常顯示'),
    mapped('ttf').replace('span{', 'em{').replace('<p>', '<p class="my-encrypted-content">'),
    mapped('woff2').replace(shapes.woff2, damaged.toString('base64')), mapped('woff2')];
  const page = await setup(t, entries);
  const epub = openEpub(await download(page, 'epub'));
  assert.match(epub.xml('chapter1.xhtml'), /雲圖惡/);
  assert.match(epub.xml('chapter7.xhtml'), /照常顯示/);
  assert.match(epub.xml('chapter10.xhtml'), /雲圖惡/);
  for (const n of [2, 3, 4, 5, 6, 8, 9]) {
    const xml = epub.xml('chapter' + n + '.xhtml');
    assert.match(xml, /字体不可用/);
    assert.doesNotMatch(xml, /雲|缺|\ue001/);
  }
  assert.equal(epub.entries.filter(n => n.includes('/fonts/')).length, 2);
  assert.match(await result(page, 'chapters'), /成功 3 章.*7 章/);
  const txt = await readBomTxt(await download(page, 'txt'));
  assert.doesNotMatch(txt.split('合成章 1').at(-1), /雲|\ue001/);
  assert.match(txt, /照常顯示/);
  assert.match(await result(page, 'chapters'), /成功 1 章.*9 章/);
});

// Sample the real layout at controlled animation times rather than sleeping.
async function sampleReturn(page) {
  const samples = await exportField(page, 'dialog').evaluate(async dialog => {
    const body = dialog.querySelector('.esj-body');
    const options = dialog.querySelector('.esj-options');
    const measure = () => body.getBoundingClientRect().height;
    const before = measure();
    dialog.querySelector('[data-return-download]').click();
    const [size] = body.getAnimations();
    const [fade] = options.getAnimations();
    const layer = body.querySelector(':scope > [aria-hidden=true]');
    const [out] = layer.getAnimations();
    const nested = [...options.querySelectorAll('.esj-motion')].flatMap(el => el.getAnimations()).length;
    const frames = [];
    const duration = size.effect.getTiming().duration;
    for (const animation of [size, fade, out]) animation.pause();
    for (let i = 0; i < 20; i++) {
      for (const animation of [size, fade, out]) animation.currentTime = i * duration / 20;
      frames.push([measure(), +getComputedStyle(options).opacity, +getComputedStyle(layer).opacity]);
    }
    for (const animation of [size, fade, out]) animation.finish();
    await size.finished;
    return { before, frames, nested, duration, focus: dialog.getRootNode().activeElement.value };
  });
  await waitFor(page, '.esj-body:not([data-moving])');
  const final = await exportField(page, '.esj-body').evaluate(node => node.getBoundingClientRect().height);
  const { before, frames, nested, duration, focus } = samples;
  const heights = frames.map(frame => frame[0]);
  assert.equal(nested, 0);
  assert.equal(focus, 'txt');
  assert.ok(duration >= 290 && duration <= 420);
  assert.ok(Math.abs(before - heights[0]) < 1 && Math.abs(final - heights.at(-1)) < 2);
  assert.ok(frames[0][2] > .98 && frames[0][1] < .02 && frames.at(-1)[1] > .98 && frames.at(-1)[2] < .02);
  for (const channel of [1, 2]) assert.ok(frames.some(frame => frame[channel] > .05 && frame[channel] < .95));
  const distance = final - before;
  assert.ok(Math.abs(distance) > 5);
  for (let i = 1; i < heights.length; i++) {
    const step = (heights[i] - heights[i - 1]) / distance;
    assert.ok(step >= -.002 && step < .17, JSON.stringify(heights));
  }
}

test('O41 Animated completion, cancellation, interruption and secret-free return across three layouts', async t => {
  let locked = false;
  const page = await setup(t, [text], {}, async route => {
    if (locked) return respond(route, formLock);
  });
  const field = selector => exportField(page, selector);
  const clean = async () => {
    assert.equal(await field('input[type=password], #esj-secret').count(), 0);
    assert.equal(await page.locator('iframe[src]').count(), 0);
    assert.equal(await field('.esj-body > [aria-hidden=true]').count(), 0);
    assert.equal(await field('.esj-password').getAttribute('aria-hidden'), 'true');
  };
  const settled = async () => {
    await field('.esj-body').evaluate(body => body.getAnimations().forEach(a => a.finish()));
    await waitFor(page, '.esj-body:not([data-moving])');
  };
  await clean();
  assert.notEqual(await field('select[name=script]').evaluate(el => getComputedStyle(el).appearance), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await field('[name=author]').fill('手動作者');
  for (const mode of ['original', 'site', 'opencc']) {
    if (mode !== 'original') await field('[name=script]').selectOption('simplified');
    if (mode === 'opencc') {
      await field('[name=engine][value=opencc]').check();
      await field('[name=idioms]').check();
    }
    await field('dialog').evaluate(async dialog => {
      await Promise.all(dialog.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {})));
    });
    const state = () => field('form').evaluate(form => [...new FormData(form)]);
    const before = await state();
    await download(page, 'txt');
    await settled();
    await clean();
    assert.equal(await field('[data-result]').count(), 2);
    await sampleReturn(page);
    assert.deepEqual(await state(), before);
    await clean();
    // Cancel before the first request can settle.
    await field('dialog').evaluate(d => {
      d.querySelector('button[value=txt]').click();
      d.querySelector('[data-cancel-download]').click();
    });
    await waitFor(page, '[data-return-download]');
    await settled();
    await sampleReturn(page);
    assert.deepEqual(await state(), before);
    await clean();
    // Immediately interrupt the return transition with a new export.
    const next = page.waitForEvent('download');
    await field('dialog').evaluate(async d => {
      const start = () => d.querySelector('button[value=txt]').click();
      start();
      d.querySelector('[data-cancel-download]').click();
      for (let i = 0; d.querySelector('[data-return-download]').hidden; i++) {
        if (i > 60) throw new Error('Cancellation did not finish');
        await new Promise(requestAnimationFrame);
      }
      d.querySelector('[data-return-download]').click();
      start();
    });
    assert.equal(await (await next).failure(), null);
    await returnToDownloadSettingsAfterResult(page);
    await settled();
    await clean();
    assert.deepEqual(await state(), before);
  }
  await page.setViewportSize({ width: 320, height: 526 });
  locked = true;
  await field('button[value=txt]').click();
  await waitFor(page, '#esj-secret');
  await settled();
  await field('#esj-secret').fill('fixture');
  await field('#esj-secret').press('Enter');
  await waitFor(page, '#esj-secret');
  assert.equal(await field('#esj-secret').inputValue(), '');
  assert.ok(await field('[role=alert]').textContent());
  assert.equal(await field('.esj-status-row').evaluate(el => el.getAnimations().length), 0);
  assert.equal(await field('#esj-secret').getAttribute('aria-invalid'), null);
  await field('[data-cancel-download]').evaluate(button => button.click());
  await waitFor(page, '[data-return-download]');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settled();
  await returnToDownloadSettingsAfterResult(page);
  await clean();
  assert.equal(await field('.esj-body').evaluate(el => el.getAnimations().length), 0);
});

test('O54 EPUB preserves root, inherited and nested mappings, drops only carriers and guards TXT', async t => {
  const face = (family, data) => `@font-face{font-family:"${family}";src:url("data:application/octet-stream;base64,${data}")}`;
  const root = face('123', shapes.woff2) + '.forum-content{font-family:"123"}';
  const child = face('EncryptedFont', shapes.ttf) + '.accent{font-family:EncryptedFont}';
  const content = `<div class="forum-content" lang="zh-Hant" style="font-feature-settings:'locl' 1">
    ${carrier(root + child)}<p>雲<b>圖</b><ruby class="accent">惡<rt>圖</rt></ruby></p>
    <p style="font-family:serif">普通</p><img alt="art" src="/images/shared.png"></div>`;
  const inherited = `<link rel="stylesheet" href="${sheetUrl(root.replace('.forum-content', 'body'))}">` + chapter('<p>圖</p>');
  const conflict = '<style>' + child + face('EncryptedFont', shapes.other) + '</style>' + chapter('<p class="accent">惡</p>');
  const invalid = content.replace(carrier(root + child), carrier(root + child + face('123', 'AAAA')));
  // A wrong directory checksum prevents rewriting; the original still loads and covers the text.
  const fallback = Buffer.from(shapes.ttf, 'base64');
  fallback[16] ^= 1;
  const page = await setup(t, [content, inherited, conflict, invalid, mapped('ttf').replace(shapes.ttf, fallback.toString('base64')),
    chapter('<p>正常</p><img class="decrypt_hack" src="/images/shared.png" alt="normal">'), templateCarrier, alertCarrier]);
  const epub = await fontEpub(t, page);
  const xml = epub.xml('chapter1.xhtml');
  assert.doesNotMatch(xml, /decrypt_hack|onerror|placeholder|data:text|抓取失败/);
  assert.equal(await page.evaluate(() => Boolean(window.carrierRan)), false);
  assert.match(xml, /lang="zh-Hant"/);
  assert.match(xml, /font-feature-settings: &quot;locl&quot;/);
  assert.match(xml, /雲<b>圖<\/b><ruby [^>]*font-family: font\d+ !important[^>]*>惡<rt>圖<\/rt><\/ruby>/);
  assert.match(xml, /普通/);
  assert.match(xml, /<img [^>]*alt="art"/);
  assert.match(epub.xml('chapter6.xhtml'), /<img [^>]*alt="normal"/);
  for (const n of [1, 2]) {
    const chapterXml = epub.xml('chapter' + n + '.xhtml');
    const id = chapterXml.match(/\.chapter\{font-family:(font\d+) !important/)[1];
    assert.ok(chapterXml.includes('font-family:' + id + ';src:url("fonts/' + id + '.woff2")'));
    assert.ok(epub.xml('package.opf').includes('href="fonts/' + id + '.woff2" media-type="font/woff2"'));
  }
  assert.equal(epub.entries.filter(name => name.endsWith('.woff2')).length, 1);
  assert.deepEqual(epub.entry('OEBPS/' + epub.xml('chapter5.xhtml').match(/url\("(fonts\/[^"]+)"/)[1]), fallback);
  for (const n of [3, 4]) {
    assert.match(epub.xml('chapter' + n + '.xhtml'), /字体不可用/);
    assert.doesNotMatch(epub.xml('chapter' + n + '.xhtml'), /雲|圖|惡/);
  }
  assert.match(await result(page, 'fonts'), /2 章 · 保留 3 章.*不可用 2 章/);
  assert.equal(await exportField(page, '[data-result=fonts] small.esj-warning').evaluate(el =>
    parseFloat(getComputedStyle(el.parentElement).rowGap) + parseFloat(getComputedStyle(el).marginTop)), 3);
  const txt = await readBomTxt(await download(page, 'txt'));
  assert.equal(txt.split('TXT 无法嵌入混淆字体').length - 1, 7);
  assert.doesNotMatch(txt.split('合成章 1').at(-1), /雲|圖|惡/);
  async function embeddedWoff(book, n, second = '远。') {
    const xml = book.xml('chapter' + n + '.xhtml');
    const [, family, href] = xml.match(/@font-face\{font-family:(font\d+);src:url\("(fonts\/[^"]+\.woff)"\)/) ?? [];
    assert.ok(family && xml.includes('font-family: ' + family + ', sans-serif !important'));
    assert.ok(book.xml('package.opf').includes('href="' + href + '" media-type="font/woff"'));
    assert.deepEqual(await page.evaluate(xml => {
      const section = new DOMParser().parseFromString(xml, 'application/xhtml+xml').querySelector('.chapter section');
      const [first, last] = section.children;
      return [section.style.whiteSpace, first.textContent, first.style.marginBottom, last.textContent,
        parseFloat(last.style.marginBottom), section.children.length];
    }, xml), ['pre-wrap', '雲圖惡', '', second, 0, 2]);
    assert.doesNotMatch(xml, /decrypt_hack|font4\.css|onerror|src="none"|抓取失败/);
    return book.entry('OEBPS/' + href);
  }
  const source = Buffer.from(shapes.woff, 'base64');
  assert.equal(source.toString('ascii', 0, 4), 'wOFF');
  const optimized = await embeddedWoff(epub, 7);
  assert.deepEqual(await embeddedWoff(epub, 8, '圖'), optimized);
  assert.ok(optimized.length < source.length);
  assert.deepEqual(tables(optimized).cmap, tables(source).cmap);
  const keep = await setup(t, [templateCarrier, ordinaryChapter, alertCarrier], { fontMode: 'keep', embedSynopsis: false });
  await keep.locator('.book-cover').evaluate(node => node.remove());
  const option = exportField(keep, 'option[value=original]');
  assert.equal(await option.getAttribute('data-text'), 'originalUnknown');
  await exportField(keep, '[name=end]').fill('1');
  await exportField(keep, 'option[data-text=originalMapped]').waitFor({ state: 'attached' });
  assert.equal(await option.textContent(), '原文（混淆字體）');
  await exportField(keep, '[name=end]').fill('3');
  await exportField(keep, '[name=script]').selectOption('simplified');
  await exportField(keep, '[name=engine][value=opencc]').check();
  await exportField(keep, '[name=idioms]').check();
  const converted = openEpub(await download(keep, 'epub'));
  assert.equal(await exportField(keep, '.esj-details').getAttribute('data-cover'), 'coverMissing');
  assert.equal(await exportField(keep, '[data-result=artwork], .esj-warning').count(), 0);
  assert.deepEqual(await embeddedWoff(converted, 1), source);
  assert.deepEqual(await embeddedWoff(converted, 3, '圖'), source);
  assert.match(converted.xml('chapter2.xhtml'), /云图恶/);
  const skip = await setup(t, [templateCarrier, alertCarrier], { fontMode: 'skip' });
  const omitted = openEpub(await download(skip, 'epub'));
  assert.match(omitted.xml('chapter1.xhtml'), /按设置跳过混淆章节/);
  assert.match(omitted.xml('chapter2.xhtml'), /按设置跳过混淆章节/);
  assert.match(await exportField(skip, '[data-result=fonts] span.esj-warning').textContent(), /跳[過过] 2 章/);
  assert.ok(!omitted.entries.some(path => path.includes('/fonts/')));
});

// Reassign the three singleton format-4 segments of the CC0 fixture.
// Keep the original glyphs, recomputing the table and sfnt checksums.
function remap(chars, zero = false) {
  const bytes = Buffer.from(shapes.ttf, 'base64');
  const { cmap, head } = tables(bytes);
  const sum = buffer => {
    let value = 0;
    for (let i = 0; i < buffer.length; i += 4) value = (value + buffer.readUInt32BE(i)) >>> 0;
    return value;
  };
  const base = cmap.readUInt32BE(8);
  for (const [i, char] of [...chars].sort().entries()) {
    const code = char.codePointAt(0);
    cmap.writeUInt16BE(code, base + 14 + i * 2);
    // Extend the first glyph's segment back one code point to map .notdef.
    cmap.writeUInt16BE(zero && char === chars[0] ? code - 1 : code, base + 24 + i * 2);
    cmap.writeUInt16BE((chars.indexOf(char) + 1 - code) & 65535, base + 32 + i * 2);
  }
  bytes.writeUInt32BE(sum(cmap), bytes.indexOf('cmap') + 4);
  head.writeUInt32BE(0, 8);
  head.writeUInt32BE((0xb1b0afba - sum(bytes)) >>> 0, 8);
  return bytes;
}

async function checkGlyphs(browser, epub) {
  const reader = await browser.newPage({ offline: true });
  const loaded = [];
  try {
    await reader.route('**/*', route => {
      const path = new URL(route.request().url()).pathname.slice(1);
      loaded.push(path);
      const contentType = path.endsWith('.ttf') ? 'font/ttf' : path.endsWith('.png') ? 'image/png' : 'application/xhtml+xml';
      return route.fulfill({ contentType, body: epub.entry(path) });
    });
    await reader.goto('https://reader.invalid/OEBPS/chapter1.xhtml');
    const checks = await reader.evaluate(async ([reference, local]) => {
      // Install deterministic reference and fallback shapes even on CI hosts without CJK fonts.
      for (const [name, bytes] of [['Control', reference], ['Fixture Local', local]]) {
        document.fonts.add(await new FontFace(name, Uint8Array.from(atob(bytes), c => c.charCodeAt(0))).load());
      }
      const font = selector => getComputedStyle(document.querySelector(selector)).fontFamily;
      const root = font('.chapter p'), nested = font('.chapter span');
      const faces = await document.fonts.load('64px ' + root, '夥伙');
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 100;
      const ctx = canvas.getContext('2d');
      function render(char, family) {
        ctx.clearRect(0, 0, 100, 100);
        ctx.font = '64px ' + family;
        ctx.fillText(char, 5, 74);
        if (!ctx.getImageData(0, 0, 100, 100).data.some(Boolean)) throw new Error('Empty glyph');
        return canvas.toDataURL();
      }
      return [root, nested, faces.map(face => face.status),
        render('夥', root) === render('窗', 'Control'), render('伙', root) === render('精', 'Control'),
        render('夥', root) !== render('伙', root),
        ...[...'杀遲。'].map(c => render(c, nested) === render(c, '"Fixture Local"'))];
    }, [remap('窗精雲').toString('base64'), remap('杀遲。').toString('base64')]);
    assert.deepEqual(checks, ['font1, sans-serif', 'font1, "Fixture Local", serif', ['loaded'], true, true, true, true, true, true]);
    assert.ok(loaded.includes('OEBPS/fonts/font1.ttf'));
  } finally { await reader.close(); }
}

test('O56 Original code points and per-node fallback survive conversion and EPUB serialization', async t => {
  const font = remap('夥伙雲', true);
  const { glyphLookup } = await import('../../src/export/epub/font-tables.js');
  const { cmap } = tables(Buffer.from(font));
  assert.equal(glyphLookup(cmap, 4)('夤'.codePointAt(0)), false);
  assert.throws(() => glyphLookup(cmap, 3)('雲'.codePointAt(0)));
  const face = '@font-face{font-family:"2";src:url("data:font/ttf;base64,' + font.toString('base64') + '")}';
  const css = face + 'body{font-family:"2",sans-serif}';
  const sheet = '<link rel="stylesheet" href="' + sheetUrl(css) + '">';
  const local = '<span style="font-family:\'2\',\'Fixture Local\',serif">杀遲。</span>';
  const entries = [
    sheet + chapter('<p>夥雲远夤' + local + '</p><img src="/images/shared.png" alt="art">'),
    chapter(carrier(face + '.forum-content{font-family:"2",serif}') + '<p>伙慮</p>'),
    chapter('<p>雲图</p>'),
    sheet + chapter('<p>雲\u{f0000}</p>'),
    sheet + chapter('<p style="font-family:\'2\'">雲远</p>'),
    sheet + chapter('<p style="font-family:\'2\',\'1\'">雲远</p>'),
    sheet + '<style>.forum-content{font-family:"2",serif}</style><div class="forum-content" style="font-family:\'2\',monospace">雲远</div>'
  ];
  const reads = [], diagnostics = [];
  const page = await setup(t, entries, {}, (route, i) => { reads.push([i, new URL(route.request().url()).search]); });
  page.on('console', message => {
    if (message.text().includes('cmap 普通字符回退次数')) diagnostics.push(message.text());
  });
  await page.evaluate(() => {
    const live = document.createElement('div');
    live.className = 'forum-content';
    live.textContent = '伙云远';
    document.body.append(live);
    const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    window.writes = 0;
    Object.defineProperty(document, 'cookie', { get: cookie.get, set() { window.writes++; } });
  });
  for (const [lang, script, engine, ordinary] of [
    ['0', 'original', null, '雲图'], ['1', 'simplified', 'site', '云图'], ['2', 'traditional', 'site', '雲圖'],
    ['1', 'simplified', 'opencc', '云图'], ['2', 'traditional', 'opencc', '雲圖']
  ]) {
    await returnToDownloadSettings(page);
    const cookieValue = ['0', '2', '1'][Number(lang)];
    await page.context().addCookies([{ name: 'targetEncodingwwwesjzonecc2', value: cookieValue, url: origin }]);
    const cookies = await page.context().cookies();
    assert.equal(cookies.find(c => c.name === 'targetEncodingwwwesjzonecc2').value, cookieValue);
    await page.evaluate(id => {
      for (const control of document.querySelectorAll('.trans')) control.classList.toggle('active', control.dataset.encode === id);
    }, lang);
    await exportField(page, '[name=script]').selectOption(script);
    if (engine) await exportField(page, '[name=engine][value=' + engine + ']').check();
    if (engine === 'opencc') await exportField(page, '[name=idioms]').check();
    reads.length = 0;
    const epub = engine ? openEpub(await download(page, 'epub')) : await fontEpub(t, page);
    assert.deepEqual(await page.context().cookies(), cookies);
    assert.deepEqual(diagnostics.splice(0), ['[ESJ EPUB] cmap 普通字符回退次数 6']);
    assert.deepEqual(reads.sort(), entries.map((_, i) => [i, '']));
    assert.deepEqual(await page.evaluate(() => [window.writes, document.querySelector('.trans.active').dataset.encode]), [0, lang]);
    const xml = epub.xml('chapter1.xhtml');
    assert.match(xml, /夥雲远夤<span [^>]+>杀遲。<\/span>/);
    assert.match(xml, /\.chapter\{font-family:font1, sans-serif !important/);
    assert.match(epub.xml('chapter2.xhtml'), /font-family:font1, serif !important.*[\s\S]*伙慮/);
    assert.ok(epub.xml('chapter3.xhtml').includes(ordinary));
    for (const n of [4, 5]) assert.match(epub.xml('chapter' + n + '.xhtml'), /字体不可用（cmap 覆盖）/);
    for (const n of [6, 7]) assert.match(epub.xml('chapter' + n + '.xhtml'), /字体不可用（字体绑定）/);
    assert.equal(epub.entries.filter(n => n.includes('/fonts/')).length, 1);
    assert.match(epub.xml('package.opf'), /href="fonts\/font1.ttf" media-type="font\/ttf"/);
    assert.ok(epub.entry('OEBPS/fonts/font1.ttf').length < font.length);
    const linked = new Set(epub.xml('navigation.xhtml').match(/chapter\d+\.xhtml/g));
    assert.deepEqual([...linked], entries.map((_, i) => 'chapter' + (i + 1) + '.xhtml'));
    if (!engine) await checkGlyphs(browser, epub);
  }
});

test('O57 A ranged illustration occupies one task, progress unit and EPUB entry', async t => {
  const url = 'https://art.invalid/fail.png';
  const image = '<img alt="large" src="' + url + '">';
  const page = await setup(t, [chapter('<p>插圖</p>' + image + image + '<img alt="small" src="/images/shared.png">')],
    { imageConcurrency: 1, embedSynopsis: false });
  const start = '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><!--';
  const end = '--><rect width="2" height="2"/></svg>';
  const size = 8 * 1024 * 1024;
  await page.evaluate(({ start, end, size, url }) => {
    const original = window.GM_xmlhttpRequest;
    const blob = new Blob([start, 'x'.repeat(size), end], { type: 'image/svg+xml' });
    window.parts = [];
    const fetch = window.fetch;
    window.fetch = (resource, options) => {
      if (String(resource).endsWith('/images/shared.png')) window.beforeSmall = window.parts.length;
      return fetch(resource, options);
    };
    window.GM_xmlhttpRequest = request => {
      if (request.url !== url) return original(request);
      const range = request.headers?.Range;
      window.parts.push([range ?? null, document.querySelector('#esj-download-panel').shadowRoot.querySelector('#esj-export-status').textContent]);
      if (!range) return request.onerror({ status: 0 });
      const [, from, to] = range.match(/bytes=(\d+)-(\d+)/).map(Number);
      setTimeout(() => request.onload({ status: 206, response: blob.slice(from, to + 1, blob.type),
        responseHeaders: 'Content-Range: bytes ' + from + '-' + to + '/' + blob.size }), 10);
    };
  }, { start, end, size, url });
  const epub = await fontEpub(t, page);
  const bytes = Buffer.from(start + 'x'.repeat(size) + end);
  const parts = await page.evaluate(() => window.parts);
  assert.deepEqual(parts.map(([range]) => range), [null, 'bytes=0-4194303', 'bytes=4194304-8388607', 'bytes=8388608-' + (bytes.length - 1)]);
  assert.equal(await page.evaluate(() => window.beforeSmall), 4);
  for (const [, status] of parts) assert.match(status, /0 \/ 2/);
  const href = epub.xml('chapter1.xhtml').match(/src="(images\/img\d+.svg)"/)[1];
  assert.equal(epub.xml('chapter1.xhtml').split(href).length, 3);
  assert.ok(epub.xml('package.opf').includes('href="' + href + '" media-type="image/svg+xml"'));
  assert.ok(epub.entry('OEBPS/' + href).equals(bytes));
  assert.match(await result(page, 'artwork'), /插[图圖] 2 [张張]/);

  // The failed images must wait for all first attempts, share the original
  // progress denominator and leave only permanent failures as placeholders.
  const names = ['slow', 'busy', 'slow', 'always', 'gone', 'truncated', 'bad', 'ok'];
  const recovery = await setup(t, [chapter('<p>插圖</p>' +
    names.map(name => '<img alt="' + name + '" src="/retry/' + name + '.png">').join(''))],
    { imageConcurrency: 4, embedSynopsis: false });
  await recovery.evaluate(async () => {
    const fetch = window.fetch;
    const png = await (await fetch('/images/shared.png')).blob();
    const root = document.querySelector('#esj-download-panel').shadowRoot;
    const track = root.querySelector('[role=progressbar]');
    const report = window.recovery = { calls: {}, progress: [], peak: 0, second: [] };
    let active = 0;
    const write = track.setAttribute.bind(track);
    track.setAttribute = (name, value) => {
      write(name, value);
      if (name === 'aria-valuenow' && /插[圖图]/.test(root.querySelector('.esj-status').textContent)) {
        report.progress.push([Number(value), Number(track.getAttribute('aria-valuemax'))]);
      }
    };
    window.fetch = async (url, options) => {
      const key = /\/(?:retry|images)\/(\w+)\.png$/.exec(url)?.[1];
      if (!key) return fetch(url, options);
      const count = report.calls[key] = (report.calls[key] ?? 0) + 1;
      if (count > 1 && key !== 'cover') {
        report.second.push([key, Object.keys(report.calls).length, Number(track.getAttribute('aria-valuenow'))]);
        report.peak = Math.max(report.peak, ++active);
        await new Promise(resolve => setTimeout(resolve, 40));
        active--;
      }
      if (key === 'gone') return new Response('', { status: 410 });
      if (key === 'bad') return new Response('bad', { headers: { 'Content-Type': 'image/png' } });
      if (key === 'always' || (key === 'cover' && count === 1)) return new Response('', { status: 503 });
      if (count === 1) {
        if (key === 'slow') throw new TypeError('network');
        if (key === 'busy') return new Response('', { status: 429, headers: { 'Retry-After': '1' } });
        if (key === 'truncated') return new Response('short', { headers: { 'Content-Length': '32' } });
      }
      return new Response(png);
    };
  });
  const recovered = openEpub(await download(recovery, 'epub'));
  const report = await recovery.evaluate(() => window.recovery);
  assert.deepEqual(report.calls, { cover: 2, slow: 2, busy: 2, always: 2, gone: 1, truncated: 2, bad: 1, ok: 1 });
  assert.ok(report.peak > 0 && report.peak <= 2);
  assert.ok(report.second.every(([, count, done]) => count === 8 && done >= 3 && done < 7));
  assert.deepEqual(report.progress[0], [0, 7]);
  assert.deepEqual(report.progress.at(-1), [7, 7]);
  assert.ok(report.progress.every(([done, total], i) => total === 7 && (!i || done > report.progress[i - 1][0])));
  const xml = recovered.xml('chapter1.xhtml');
  assert.equal(xml.split('[图片下载失败]').length - 1, 3);
  assert.equal(xml.match(/images\/img1\.png/g).length, 2);
  assert.equal(recovered.entries.filter(path => path.endsWith('.png')).length, 4);
  assert.ok(recovered.entries.includes('OEBPS/images/cover.jpg'));
  assert.match(await result(recovery, 'artwork'), /插[图圖] 4 [张張].*失[败敗] 3 [张張]/);
});

// The paths, tokens, passwords, grants and prose below exist only in the offline router.
// Only the old dialog structure and two-step response shape come from site observations.
const simulatedLock = chapter(`<div id="oops"><input type="text" name="pw" id="pw">
  <button class="btn btn-primary btn-send-pw">送出</button></div>`) + `
  <div role="alert">密碼錯誤</div>
  <div style="display:none" class="alert-danger">密碼錯誤</div>
  <div class="swal2-container"><div class="swal2-modal swal2-show" role="dialog" style="display:none">
    <div id="swal2-content"><b>請確認您輸入的密碼是否正確!</b></div></div></div>
  <script>
    document.querySelector('.btn-send-pw').onclick = async () => {
      const input = document.querySelector('#pw');
      const modal = document.querySelector('.swal2-modal');
      const msg = modal.querySelector('b');
      msg.textContent = '請輸入密碼！';
      modal.style.display = 'block';
      if (!input.value) return;
      const extra = document.createElement('div');
      extra.className = 'swal2-popup';
      extra.textContent = '正在檢查';
      document.body.append(extra);
      try {
        const first = await fetch(location.pathname, {method:'POST', body:'stage'});
        if (!first.ok) return;
        const token = await first.text();
        const second = await fetch(location.pathname, {method:'POST', body:JSON.stringify([token, input.value])});
        if (!second.ok) return;
        const result = await second.json();
        if (result.status === 200) document.querySelector('.forum-content').innerHTML = result.html;
        else {
          modal.hidden = true;
          msg.firstChild.data = result.msg;
          setTimeout(() => { modal.hidden = false; setTimeout(() => modal.remove(), 15); }, 15);
        }
      } catch {}
    };
  </script>`;

test('O58 Two-step site controls, temporary prompts, grant scopes, expiry and delayed independent reads', async t => {
  const requests = [], grants = new Set();
  let scope, stage, delayGrant;
  const reset = next => {
    scope = next;
    stage = delayGrant = undefined;
    grants.clear();
    requests.length = 0;
  };
  const page = await setup(t, [simulatedLock, text, simulatedLock, simulatedLock],
    { chapterConcurrency: 2 }, async (route, i) => {
      if (!scope) return;
      const request = route.request();
      if (request.method() === 'GET') {
        const kind = request.isNavigationRequest() ? 'frame' : 'read';
        requests.push(kind + i);
        if (i === 1) {
          await waitFor(page, '.esj-status-row:has(.esj-status:text-matches("正在下[載载]章")) [role=progressbar]:not([aria-valuenow])');
          return;
        }
        if (grants.has(i)) return respond(route, chapter('<p>獨立正文' + i + '</p>'));
        if (delayGrant === i) { grants.add(i); delayGrant = undefined; }
        return;
      }
      const first = request.postData() === 'stage';
      requests.push((first ? 'prepare' : 'validate') + i);
      if (scope === (first ? 'prepareFailure' : 'validateFailure')) {
        await route.fulfill({ status: 503, body: '' });
        return true;
      }
      if (first) {
        stage = i;
        await new Promise(resolve => setTimeout(resolve, 70));
        await route.fulfill({ contentType: 'text/plain', body: 'synthetic-' + i });
      } else {
        const [token, value] = JSON.parse(request.postData());
        assert.equal(stage, i);
        assert.equal(token, 'synthetic-' + i);
        stage = undefined;
        const ok = value === (i === 3 ? 'blue' : 'green');
        if (ok) {
          if (scope === 'delayed') delayGrant = i;
          else for (const id of scope === 'book' ? [0, 2, 3] : scope === 'group' && i !== 3 ? [0, 2] : [i]) grants.add(id);
        }
        await route.fulfill({ json: ok ? { status: 200, html: '<p>不可採用的提交回應</p>' } :
          { status: 206, msg: i ? '请确认您输入的密码是否正确！' : '請確認您輸入的密碼是否正確!' } });
      }
      return true;
    });
  const input = exportField(page, '#esj-secret');
  async function submit(value, reuse = false) {
    await input.waitFor();
    if (reuse) await exportField(page, '.esj-password input[type=checkbox]').check();
    await input.fill(value);
    await input.press('Enter');
  }
  const submits = () => requests.filter(s => s.startsWith('validate'));
  reset('group');
  const group = download(page, 'txt');
  await submit('wrong');
  await waitFor(page, '#esj-secret[aria-invalid=true]');
  assert.deepEqual(requests.slice(-4), ['frame0', 'prepare0', 'validate0', 'read0']);
  assert.equal(await input.inputValue(), '');
  await submit('green', true);
  await waitFor(page, '.esj-password:has(small:text-matches("合成章 4")) #esj-secret[aria-invalid=true]');
  assert.deepEqual(submits(), ['validate0', 'validate0', 'validate3']);
  assert.ok(!requests.includes('frame2'));
  await submit('blue', true);
  const txt = await readBomTxt(await group);
  assert.match(txt, /合成章 1\s+獨立正文0[\s\S]*合成章 3\s+獨立正文2\s+合成章 4\s+獨立正文3/);
  assert.doesNotMatch(txt, /不可採用/);
  assert.match(await result(page, 'locks'), /2 章/);
  assert.match(await result(page, 'chapters'), /成功 4 章/);

  // Expire server grants between tasks. The previous reuse choice must be gone.
  reset('book');
  const book = download(page, 'txt');
  await input.waitFor();
  assert.deepEqual(submits(), []);
  await submit('green');
  assert.match(await readBomTxt(await book), /獨立正文3/);
  assert.deepEqual(submits(), ['validate0']);
  assert.match(await result(page, 'locks'), /1 章/);

  reset('chapter');
  const individual = download(page, 'txt');
  await submit('green', true);
  await waitFor(page, '#esj-secret[aria-invalid=true]');
  await submit('blue');
  assert.doesNotMatch(await readBomTxt(await individual), /不可採用/);
  assert.deepEqual(submits(), ['validate0', 'validate2', 'validate3', 'validate3']);
  assert.match(await result(page, 'locks'), /3 章/);

  await returnToDownloadSettings(page);
  await exportField(page, '[name=end]').fill('1');
  reset('delayed');
  const delayed = download(page, 'txt');
  await submit('green');
  await waitFor(page, '.esj-password [role=alert]:has-text("仍")');
  assert.equal(await input.getAttribute('aria-invalid'), null);
  await submit('green');
  assert.match(await readBomTxt(await delayed), /獨立正文0/);
  assert.deepEqual(submits(), ['validate0']);
  assert.deepEqual(requests.slice(-3), ['read0', 'frame0', 'read0']);

  // Accelerate only the parent frame watchdog for non-responding site controls.
  await page.evaluate(() => {
    const timeout = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => timeout(fn, ms === 20000 ? 900 : ms, ...args);
  });
  for (const failure of ['prepareFailure', 'validateFailure']) {
    reset(failure);
    await returnToDownloadSettings(page);
    await exportField(page, 'button[value=txt]').click();
    await submit('green');
    await waitFor(page, '[data-visit]');
    assert.match(await exportField(page, '[role=alert]').textContent(), /網路|网络/);
    assert.equal(submits().length, failure === 'prepareFailure' ? 0 : 1);
    assert.equal(requests.at(-1), 'read0');
    await exportField(page, '[data-cancel-download]').click();
    await waitFor(page, '[data-return-download]');
    assert.equal(await page.locator('iframe[src]').count(), 0);
  }
});

test('O59 Authenticated preflight fails closed with synthetic state and reports only aggregate observations', async t => {
  const { preflight, runAuthenticated } = await import('../../scripts/acceptance/authenticated.mjs');
  assert.equal((await runAuthenticated('')).status, 'SKIP');
  for (const invalid of ['bad-json', '{}', '{"origins":[],"cookies":[{"domain":"foreign.invalid"}]}']) {
    assert.equal((await runAuthenticated(invalid)).status, 'AUTH_REQUIRED');
  }
  const { page } = await fixturePage(t, browser);
  const path = '/forum/1796840387/633826.html';
  const urls = ['/my', '/detail/1796840387.html', path];
  const responses = [
    '<a href="/my/exit">fixture-private</a>',
    '<div class="book-detail"><h2>fixture-private</h2></div><div id="chapterList"><a href="' + path + '">fixture-private</a></div>',
    '<link rel="canonical" href="' + path + '">' + chapter('<p>' + 'fixture-private'.repeat(12) + '</p><script>window.executed = true</script>')
  ];
  async function check(status, step, change = {}) {
    const reads = [];
    const report = await preflight(page, async url => {
      const index = reads.length;
      reads.push(url);
      if (index === step && change.network) throw Object.assign(new Error('fixture-private'), change);
      return { status: 200, html: responses[index], ...(index === step ? change : {}) };
    });
    assert.deepEqual(reads, urls.slice(0, step + 1).map(path => 'https://www.esjzone.one' + path));
    assert.equal(report.status, status);
    assert.doesNotMatch(JSON.stringify(report), /fixture-private|https:|633826/);
    return report;
  }
  await check('AUTH_REQUIRED', 0, { html: '<a href="/my/login">登入</a>' });
  await check('AUTH_REQUIRED', 0, { html: responses[0] + '<input name="pwd">' });
  await check('AUTH_REQUIRED', 1, { status: 302, redirect: 'https://www.esjzone.one/my/login' });
  await check('BLOCKED', 0, { challenge: true });
  await check('BLOCKED', 0, { status: 302, redirect: 'https://foreign.invalid/' });
  await check('NETWORK_ERROR', 1, { network: true });
  await check('NETWORK_ERROR', 2, { status: 503 });
  await check('FAIL', 1, { html: responses[1].replace('633826', '1') });
  await check('BLOCKED', 2, { html: simulatedLock });
  await check('FAIL', 2, { html: chapter('<p>短提示</p>') });
  await check('FAIL', 2, { html: responses[2].replace('633826', '1') });
  const { checks } = await check('PASS', 2);
  assert.ok(checks.session.authenticated && checks.detail.target && checks.chapter.identity);
  assert.equal(checks.detail.chapters, 1);
  assert.equal(checks.chapter.paragraphs, 1);
  assert.equal(await page.evaluate(() => window.executed), undefined);
});
