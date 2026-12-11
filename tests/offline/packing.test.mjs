import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { crc32, inflateRawSync } from 'node:zlib';
import { checkEpubCompliance } from '../../scripts/acceptance/epubcheck.mjs';
import { bookPath, download, exportField, fixturePage, launchBrowser, openExport, origin,
  preferencesKey, settingsHash, showExport, treeRss } from './browser-fixtures.mjs';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

function entries(archive) {
  const end = archive.length - 22;
  assert.equal(archive.readUInt32LE(end), 0x06054b50);
  const count = archive.readUInt16LE(end + 10);
  let position = archive.readUInt32LE(end + 16);
  const directoryStart = position;
  assert.equal(position + archive.readUInt32LE(end + 12), end);
  let offset = 0;
  const members = [];
  for (let i = 0; i < count; i++) {
    assert.equal(archive.readUInt32LE(position), 0x02014b50);
    assert.equal(archive.readUInt32LE(position + 42), offset);
    assert.equal(archive.readUInt32LE(offset), 0x04034b50);
    assert(archive.subarray(offset + 4, offset + 30).equals(archive.subarray(position + 6, position + 32)));
    const nameLength = archive.readUInt16LE(offset + 26);
    assert.equal(archive.readUInt16LE(offset + 28), 0);
    assert.equal(archive.readUInt16LE(position + 34), 0);
    const name = archive.subarray(offset + 30, offset + 30 + nameLength);
    assert(name.equals(archive.subarray(position + 46, position + 46 + nameLength)));
    const path = name.toString();
    const method = archive.readUInt16LE(offset + 8);
    const packedSize = archive.readUInt32LE(offset + 18);
    const start = offset + 30 + nameLength;
    const bytes = archive.subarray(start, start + packedSize);
    assert([0, 8].includes(method));
    const unpacked = method === 8 ? inflateRawSync(bytes) : bytes;
    assert.equal(archive.readUInt32LE(offset + 22), unpacked.length);
    assert.equal(archive.readUInt32LE(offset + 14), crc32(unpacked));
    if (method === 8) assert(packedSize < unpacked.length);
    if (i === 0) {
      assert.equal(path, 'mimetype');
      assert.equal(method, 0);
      assert.equal(unpacked.toString(), 'application/epub+zip');
    }
    members.push({ path, method, sha256: createHash('sha256').update(unpacked).digest('hex') });
    offset = start + packedSize;
    position += 46 + nameLength;
  }
  assert.equal(position, end);
  assert.equal(offset, directoryStart);
  return members;
}

async function zipPage(t) {
  const fflate = await readFile(new URL('./node_modules/fflate/esm/browser.js', import.meta.url));
  const { page } = await fixturePage(t, browser, {
    respond: async (route, url) => {
      if (url.pathname === '/zip-test') {
        await route.fulfill({ contentType: 'text/html', body:
          '<!doctype html><script type="importmap">{"imports":{"fflate":"/zip-test-fflate.js"}}</script>' });
      } else if (url.pathname === '/zip-test-fflate.js') {
        await route.fulfill({ contentType: 'text/javascript', body: fflate });
      } else return false;
      return true;
    }
  });
  await page.goto(origin + '/zip-test');
  return page;
}

const hashes = members => members.map(({ path, sha256 }) => ({ path, sha256 }));

test('O27 ZIP32 methods, resource bytes, CRC, worker fallback and cancellation', async t => {
  const page = await zipPage(t);
  const output = await page.evaluate(async () => {
    const { ZipWriter, utf8 } = await import('/__src/export/epub/zip.js');
    let attempts = 0;
    const payload = utf8.encode('合成內容 abc '.repeat(1024));
    const noise = new Uint8Array(64);
    let state = 271;
    for (let i = 0; i < noise.length; i++) {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      noise[i] = state;
    }
    window.Worker = class {
      constructor() { attempts++; throw new Error('Worker unsupported in fixture'); }
    };
    const generate = async compress => {
      const zip = new ZipWriter();
      zip.add('mimetype', utf8.encode('application/epub+zip'), { compression: 'deflate' });
      for (const extension of ['xhtml', 'html', 'xml', 'opf', 'ncx', 'css', 'txt', 'svg', 'ttf', 'otf',
        'jpg', 'png', 'webp', 'gif', 'woff', 'woff2', 'mp4', 'mp3', 'bin']) zip.add('測試.' + extension, payload);
      zip.add('identified', payload, { type: 'image/svg+xml' });
      zip.add('forced.xml', payload, { compression: 'store' });
      zip.add('random.txt', noise);
      return Array.from(new Uint8Array(await (await zip.generate({ compress })).arrayBuffer()));
    };
    const store = await generate(false);
    const compressed = await generate(true);

    function withText() {
      const zip = new ZipWriter();
      zip.add('mimetype', utf8.encode('application/epub+zip'));
      zip.add('test.txt', payload);
      return zip;
    }
    let terminated = 0;
    window.Worker = class {
      postMessage(message) {
        if (Array.isArray(message)) queueMicrotask(() => this.onmessage({ data: { $e$: ['Synthetic compression error'] } }));
      }
      terminate() { terminated++; }
    };
    const failed = Array.from(new Uint8Array(await (await withText().generate()).arrayBuffer()));
    const failedTerminations = terminated;

    const controller = new AbortController();
    window.Worker = class {
      postMessage(message) { if (Array.isArray(message)) queueMicrotask(() => controller.abort()); }
      terminate() { terminated++; }
    };
    const writer = withText();
    const canceled = await writer.generate({ signal: controller.signal }).then(() => null, error => error.name);

    function rejectsZipLimit(action) {
      try { action(); } catch (error) { return error instanceof RangeError; }
      return false;
    }
    const huge = new Uint8Array(1);
    Object.defineProperty(huge, 'length', { value: 0xffffffff });
    const count = new ZipWriter();
    count.entries.length = 0xfffe;
    const limits = [
      rejectsZipLimit(() => new ZipWriter().add('big', huge)),
      rejectsZipLimit(() => new ZipWriter().add('é'.repeat(32768), payload)),
      rejectsZipLimit(() => count.add('too-many', payload)),
    ];
    const large = new Uint8Array(1);
    Object.defineProperty(large, 'length', { value: 0xffffff80 });
    const over = new ZipWriter();
    over.add('mimetype', utf8.encode('application/epub+zip'));
    over.add('large', large);
    limits.push(await over.generate({ compress: false }).then(() => false, error => error instanceof RangeError));
    return { store, compressed, failed, attempts, canceled, terminated, failedTerminations, limits,
      cleared: writer.entries.length === 0 };
  });

  assert.equal(output.attempts, 1, 'Unavailable Worker should be skipped for later resources');
  assert.equal(output.canceled, 'AbortError');
  assert.equal(output.terminated, output.failedTerminations + 1);
  assert(output.cleared);
  assert(output.limits.every(Boolean));
  const store = entries(Buffer.from(output.store));
  const deflated = entries(Buffer.from(output.compressed));
  assert.deepEqual(hashes(deflated), hashes(store));
  assert(store.every(member => member.method === 0));
  assert.deepEqual(deflated.filter(member => member.method === 8).map(member => member.path), [
    ...['xhtml', 'html', 'xml', 'opf', 'ncx', 'css', 'txt', 'svg', 'ttf', 'otf'].map(ext => '測試.' + ext),
    'identified',
  ]);
  assert(entries(Buffer.from(output.failed)).every(member => member.method === 0));
});

test('O28 EPUB switch persists and resets, candidate progress and timer stay live, both packages preserve bytes', async t => {
  const chapter = (await readFile(new URL('./fixtures/chapter-101.html', import.meta.url), 'utf8'))
    .replace('</div></div></body>', '<p>' + '非現實合成測試。'.repeat(4096) + '</p></div></div></body>');
  const { page } = await fixturePage(t, browser, { candidate: true, preferences: { embedTags: true },
    respond: async (route, url) => {
      if (url.pathname !== '/forum/9001/101.html') return false;
      await route.fulfill({ contentType: 'text/html', body: chapter });
      return true;
    }
  });
  await page.clock.setFixedTime(new Date('2026-01-01T12:00:00Z'));
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.epubWorkerStarts = 0;
    window.epubWorkerResults = 0;
    window.Worker = class extends NativeWorker {
      constructor(...args) {
        super(...args);
        window.epubWorkerStarts++;
      }
      set onmessage(listener) {
        super.onmessage = event => {
          if (event.data instanceof Uint8Array && ++window.epubWorkerResults === 1) {
            // Allow the real timer to tick during a deliberately slow worker.
            setTimeout(() => listener(event), 1200);
          } else listener(event);
        };
      }
    };
  });
  await openExport(page);
  await page.evaluate(() => {
    window.packingStates = [];
    const root = document.querySelector('#esj-download-panel').shadowRoot;
    const status = root.querySelector('.esj-status');
    const timer = root.querySelector('[role=timer]');
    const observer = new MutationObserver(() => {
      if (/打包 EPUB/.test(status.textContent)) window.packingStates.push([status.textContent, timer.textContent]);
    });
    observer.observe(status.parentElement, { subtree: true, childList: true, characterData: true });
  });
  const compressedFile = await download(page, 'epub');
  const compressed = entries(await readFile(compressedFile));
  assert(compressed.some(member => member.method === 8));
  assert.equal(compressed.find(member => member.path === 'OEBPS/images/img1.png').method, 0);
  const evidence = await page.evaluate(() => ({ states: window.packingStates, workers: window.epubWorkerResults }));
  assert(evidence.workers >= 1, 'The built userscript must successfully use the fflate Worker');
  assert(evidence.states.some(([status, timer]) => /0 \/ \d+/.test(status) && timer === '00:00'));
  assert(evidence.states.some(([status, timer]) => /\d+ \/ \d+/.test(status) && timer === '00:01'));
  assert(new Set(evidence.states.map(([status]) => status)).size >= 3);

  const setting = page.locator('#esj-helper-settings-page [name=compressEpub]');
  await exportField(page, '.esj-close').click();
  await page.goto(origin + bookPath + settingsHash);
  await page.locator('[name=compressEpub]:enabled').waitFor();
  assert(await setting.isChecked());
  await setting.uncheck();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.compressEpub === false, preferencesKey);
  await page.reload();
  await page.locator('[name=compressEpub]:enabled').waitFor();
  assert.equal(await setting.isChecked(), false);
  await page.evaluate(() => { location.hash = ''; });
  await showExport(page);
  const plainFile = await download(page, 'epub');
  const plain = entries(await readFile(plainFile));
  assert(plain.every(member => member.method === 0));
  assert.equal(await page.evaluate(() => window.epubWorkerStarts), 0);
  assert.deepEqual(hashes(compressed), hashes(plain));

  const temp = await mkdtemp(join(tmpdir(), 'esj-store-epub-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const sample = join(temp, 'sample.epub');
  await copyFile(plainFile, sample);
  const validation = {};
  assert.equal(await checkEpubCompliance(sample, validation), undefined, JSON.stringify(validation.details));

  await exportField(page, '.esj-close').click();
  await page.goto(origin + bookPath + settingsHash);
  await page.locator('[name=compressEpub]:enabled').waitFor();
  await page.locator('[data-reset-preferences]').click();
  await page.locator('#esj-helper-settings-page dialog button[value=reset]').click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.compressEpub !== false, preferencesKey);
  assert(await setting.isChecked());
});

test('O29 Compare store and deflate packing time, event loop gaps and process RSS', async t => {
  const page = await zipPage(t);
  const profiles = ['text', 'mixed'];
  const evidence = [];
  for (const profile of profiles) {
    for (const compress of [false, true]) {
      const baselineRss = treeRss();
      let peakRss = baselineRss;
      const sampler = setInterval(() => { peakRss = Math.max(peakRss, treeRss()); }, 60);
      try {
        const measured = await page.evaluate(async ({ profile, compress }) => {
          const { ZipWriter, utf8 } = await import('/__src/export/epub/zip.js');
          const writer = new ZipWriter();
          writer.add('mimetype', utf8.encode('application/epub+zip'));
          const text = '合成章節 <ruby>雲<rt>くも</rt></ruby><em>粗體</em><br/>abc😀。'.repeat(1800);
          for (let i = 0; i < 72; i++) writer.add('chap' + i + '.xhtml', utf8.encode('<p>' + i + text + '</p>'));
          if (profile === 'mixed') {
            for (let i = 0; i < 36; i++) {
              const bytes = new Uint8Array(512 * 1024);
              bytes.fill(i);
              writer.add('image' + i + '.png', bytes, { type: 'image/png' });
            }
            writer.add('layout.css', utf8.encode('ruby { font-style: normal }\n'.repeat(1024)));
            writer.add('font.ttf', new Uint8Array(1024 * 1024), { type: 'font/ttf' });
            writer.add('font.woff2', new Uint8Array(1024 * 1024), { type: 'font/woff2' });
          }
          let calls = 0, ticks = 0, gap = 0;
          const start = performance.now();
          let last = start;
          const observe = setInterval(() => {
            const now = performance.now();
            gap = Math.max(gap, now - last);
            last = now;
            ticks++;
          }, 8);
          try {
            const blob = await writer.generate({ compress, onProgress(done, total) {
              if (done === calls && done <= total) calls++;
            } });
            const end = performance.now();
            return { bytes: blob.size, packingMs: Math.round(end - start), ticks, progress: calls,
              maxTimerGapMs: Math.round(Math.max(gap, end - last)) };
          } finally {
            clearInterval(observe);
          }
        }, { profile, compress });
        peakRss = Math.max(peakRss, treeRss());
        assert(measured.ticks >= 1, 'A timer must run before packing finishes');
        assert.equal(measured.progress, profile === 'mixed' ? 113 : 74);
        assert(peakRss - baselineRss <= 768 * 1024 * 1024);
        evidence.push({ profile, mode: compress ? 'smart' : 'store', ...measured, baselineRss, peakRss });
      } finally {
        clearInterval(sampler);
      }
    }
    const [store, smart] = evidence.slice(-2);
    assert(smart.bytes < store.bytes);
  }
  if (process.env.ESJ_OFFLINE_PACKING_REPORT) await writeFile(process.env.ESJ_OFFLINE_PACKING_REPORT, JSON.stringify(evidence));
});
