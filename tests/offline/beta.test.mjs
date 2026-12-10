import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { checkEpubCompliance } from '../../scripts/acceptance/epubcheck.mjs';
import { betaOfflineCases } from '../../scripts/acceptance/beta-offline-cases.mjs';
import { readBomTxt } from '../../scripts/acceptance/download-files.mjs';
import { bookPath, download, exportField, fixturePage, launchBrowser, openEpub, openExport,
  settingsHash, showExport } from './browser-fixtures.mjs';

const chapterCount = 192;
const assetCount = 64;
const assetPadding = 's'.repeat(192 * 1024);
const longText = '這是長段落 mixed 日本語。'.repeat(256);
const browsers = new Map();
const measurements = [];
const chapterPath = id => '/forum/9001/' + (1000 + id) + '.html';
const assetPath = id => '/synthetic/' + id + '.svg';

after(async () => {
  await Promise.all([...browsers.values()].map(browser => browser.close()));
  if (process.env.ESJ_BETA_MEASUREMENTS) {
    const { writeFile } = await import('node:fs/promises');
    await writeFile(process.env.ESJ_BETA_MEASUREMENTS, JSON.stringify(measurements));
  }
});

function svg(id) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">' +
    '<title>Synthetic ' + id + '</title><rect width="64" height="64" fill="navy"/><!--' + assetPadding + '--></svg>';
}

function chapter(id) {
  if (id === 1) return '<div class="forum-content my-encrypted-content"><p>雲圖軟體與滑鼠</p></div>';
  const image = (id - 1) % assetCount + 1;
  return '<div class="forum-content"><p>合成正文 ' + id + ' &amp; 混排简體<br/>第二行' +
    '<br/>'.repeat(12) + '<ruby>雲<rp>（</rp><rt>惡</rt><rp>）</rp></ruby>' +
    '<ruby lang="ja">海<rt>うみ</rt></ruby></p><p>' + longText + '</p>' +
    '<p><img src="' + assetPath(image) + '" alt="插圖"/></p></div>';
}

async function stressPage(t, engine, preferences, fault = {}) {
  if (!browsers.has(engine)) browsers.set(engine, await launchBrowser(engine));
  const browser = browsers.get(engine);
  const template = (await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8'))
    .replace(/<div class="book-cover">.*?<\/div>/, '').replace(/<img data-src="\/images\/shared.png"[^>]*>/, '');
  const list = Array.from({ length: chapterCount / 24 }, (_, group) =>
    '<details open><summary>篇 ' + (group + 1) + '</summary>' + Array.from({ length: 24 }, (_, index) => {
      const id = group * 24 + index + 1;
      return '<a href="' + chapterPath(id) + '">章 ' + id + '</a>';
    }).join('') + '</details>').join('');
  const book = template.slice(0, template.indexOf('<div id="chapterList">')) +
    '<div id="chapterList">' + list + '</div>' + template.slice(template.indexOf('  </section>\n  <footer'));
  const counters = () => ({ active: 0, peak: 0, hits: new Map() });
  const tracking = { chapters: counters(), images: counters() };
  let measuring = false;
  const result = await fixturePage(t, browser, { candidate: true, preferences, respond: async (route, url) => {
    const { pathname } = url;
    if (pathname === bookPath) {
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: book });
      return true;
    }
    const chapterId = /^\/forum\/9001\/(\d+)\.html$/.exec(pathname);
    const imageId = /^\/synthetic\/(\d+)\.svg$/.exec(pathname);
    if (!chapterId && !imageId) return false;
    const id = chapterId ? Number(chapterId[1]) - 1000 : Number(imageId[1]);
    const type = chapterId ? 'chapters' : 'images';
    const data = tracking[type];
    const count = (data.hits.get(id) ?? 0) + 1;
    data.hits.set(id, count);
    data.peak = Math.max(data.peak, ++data.active);
    const faultActive = measuring && fault.enabled;
    const timeout = chapterId && faultActive && id === 2 && count === 1;
    try {
      await delay(timeout ? 20_300 : 45);
      await route.fulfill({
        status: imageId && faultActive && id === 4 ? 503 : 200,
        contentType: chapterId ? 'text/html; charset=utf-8' : 'image/svg+xml',
        body: chapterId ? (faultActive && id === 3 ? '<p>Missing body</p>' : chapter(id)) : svg(id),
      });
    } catch (error) {
      if (!timeout) throw error;
    } finally {
      data.active--;
    }
    return true;
  } });
  await openExport(result.page);
  await exportField(result.page, 'option[value=original]:is([data-text=originalTraditional],[data-text=originalSimplified],[data-text=originalMixed],[data-text=originalUnknown])')
    .waitFor({ state: 'attached' });
  return { ...result, browser, tracking, begin() {
    Object.assign(tracking, { chapters: counters(), images: counters() });
    measuring = true;
  }, end() { measuring = false; } };
}

function treeRss() {
  const processes = execFileSync('ps', ['-e', '-o', 'pid=,ppid=,rss='], { encoding: 'utf8' }).trim().split('\n')
    .map(row => row.trim().split(/\s+/).map(Number));
  const owned = new Set([process.pid]);
  for (let size = 0; size !== owned.size;) {
    size = owned.size;
    for (const [pid, parent] of processes) if (owned.has(parent)) owned.add(pid);
  }
  return processes.reduce((total, [pid, , rss]) => total + (owned.has(pid) ? rss * 1024 : 0), 0);
}

async function exportSample(t, id, fixture, from, to, { format = 'epub', convert = false, memory = false } = {}) {
  const { page, tracking } = fixture;
  await exportField(page, '[name=end]').fill(String(to));
  await exportField(page, '[name=start]').fill(String(from));
  await exportField(page, '[name=script]').selectOption(convert ? 'simplified' : 'original');
  if (convert) {
    await exportField(page, '[name=engine][value=opencc]').check();
    await exportField(page, '[name=idioms]').check();
  }
  await exportField(page, 'option[value=original]:not([data-text=originalPending])').waitFor({ state: 'attached' });
  fixture.begin();
  const start = performance.now();
  const baseline = memory ? treeRss() : undefined;
  let peak = baseline;
  const rss = memory ? setInterval(() => { peak = Math.max(peak, treeRss()); }, 120) : null;
  let file;
  try {
    file = await download(page, format, 65_000);
  } finally {
    clearInterval(rss);
    fixture.end();
  }
  const data = { id, format, range: [from, to], exportMs: Math.round(performance.now() - start),
    bytes: (await stat(file)).size, browser: fixture.browser.version(), chapterPeak: tracking.chapters.peak,
    imagePeak: tracking.images.peak, chapterRequests: [...tracking.chapters.hits.values()].reduce((a, b) => a + b, 0),
    imageRequests: [...tracking.images.hits.values()].reduce((a, b) => a + b, 0) };
  if (memory) {
    data.rss = { baseline, peak: Math.max(peak, treeRss()) };
    assert(data.rss.peak - baseline <= 768 * 1024 * 1024, 'Process-tree RSS grew by more than 768 MiB during export');
  }
  measurements.push(data);
  assert.match(await exportField(page, '[role=timer]').textContent(), /^\d+s$/);
  if (format === 'txt') return readBomTxt(file);
  const dir = await mkdtemp(join(tmpdir(), 'esj-beta-epub-'));
  try {
    const path = join(dir, 'sample.epub');
    await copyFile(file, path);
    const entry = {};
    const issue = await checkEpubCompliance(path, entry);
    data.epubcheck = entry.details;
    assert.equal(issue, undefined, JSON.stringify({ ...issue, findings: entry.details.findings }));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  return openEpub(file);
}

function checkChapters(epub, start, count) {
  const names = epub.entries.filter(path => /^OEBPS\/chapter\d+\.xhtml$/.test(path));
  assert.equal(names.length, count);
  for (let i = 0; i < count; i++) {
    const id = start + i;
    const text = epub.xml('chapter' + (i + 1) + '.xhtml');
    assert(text.includes('章 ' + id + '</h1>'), 'Unexpected chapter at position ' + i);
    if (id > 1) assert(text.includes('合成正文 ' + id + ' &amp;'), 'Missing chapter prose ' + id);
  }
}

for (const [engine, bulk, sequence] of [['chromium', 'BO01', 'BO02'], ['webkit', 'BO04', 'BO05']]) {
  test(bulk + ' ' + betaOfflineCases[bulk], async t => {
    const fixture = await stressPage(t, engine, { chapterConcurrency: 6, imageConcurrency: 4 });
    const epub = await exportSample(t, bulk, fixture, 1, chapterCount, { memory: true });
    checkChapters(epub, 1, chapterCount);
    const images = epub.entries.filter(path => /^OEBPS\/images\/img\d+\.svg$/.test(path));
    assert.equal(images.length, assetCount);
    const assetIds = new Set();
    for (const path of images) {
      const value = epub.entry(path).toString();
      const id = Number(/<title>Synthetic (\d+)<\/title>/.exec(value)?.[1]);
      assert.equal(value, svg(id));
      assetIds.add(id);
    }
    assert.equal(assetIds.size, assetCount);
    for (let id = 2; id <= chapterCount; id++) {
      const src = /<img src="(images\/img\d+\.svg)"/.exec(epub.xml('chapter' + id + '.xhtml'))?.[1];
      assert(src && epub.entry('OEBPS/' + src).toString().includes('<title>Synthetic ' + ((id - 1) % assetCount + 1) + '</title>'));
    }
    assert.equal(fixture.tracking.chapters.hits.size, chapterCount);
    assert.deepEqual([...fixture.tracking.images.hits.values()], Array(assetCount).fill(1));
    assert.deepEqual([fixture.tracking.chapters.peak, fixture.tracking.images.peak], [6, 4]);
  });

  test(sequence + ' ' + betaOfflineCases[sequence], async t => {
    const fixture = await stressPage(t, engine, { chapterConcurrency: 2, imageConcurrency: 1 });
    const first = await exportSample(t, sequence, fixture, 1, 6, { convert: true });
    assert.deepEqual([fixture.tracking.chapters.peak, fixture.tracking.images.peak], [2, 1]);
    assert.match(first.xml('chapter1.xhtml'), /雲圖軟體與滑鼠/);
    const complex = first.xml('chapter2.xhtml');
    assert.match(complex, /<ruby>云<rp>（<\/rp><rt>恶<\/rt><rp>）<\/rp><\/ruby>/);
    assert.match(complex, /<rt>うみ<\/rt>/);
    assert(complex.includes('<br />'.repeat(12)) || complex.includes('<br/>'.repeat(12)));
    assert(complex.includes('这是长段落 mixed 日本语。'.repeat(256)));
    await exportField(fixture.page, '.esj-close').click();
    await fixture.page.evaluate(hash => { location.hash = hash; }, settingsHash);
    const settings = fixture.page.locator('#esj-helper-settings-page');
    await settings.locator('[name=chapterConcurrency]').selectOption('4');
    await settings.locator('[name=imageConcurrency]').selectOption('3');
    await fixture.page.evaluate(() => { location.hash = ''; });
    await showExport(fixture.page);
    const second = await exportSample(t, sequence, fixture, 70, 78);
    checkChapters(second, 70, 9);
    assert.deepEqual([fixture.tracking.chapters.peak, fixture.tracking.images.peak], [4, 3]);
    assert.doesNotMatch(second.xml('chapter1.xhtml'), /雲圖軟體與滑鼠|<rt>恶<\/rt>/);
    const txt = await exportSample(t, sequence, fixture, 100, 104, { format: 'txt' });
    assert(txt.includes('合成正文 100 &') && txt.includes('合成正文 104 &') && !txt.includes('合成正文 99 &'));
    assert.equal(fixture.tracking.images.hits.size, 0);
  });
}

test('BO03 ' + betaOfflineCases.BO03, async t => {
  const fault = { enabled: true };
  const fixture = await stressPage(t, 'chromium', {}, fault);
  const epub = await exportSample(t, 'BO03', fixture, 2, 5);
  assert.equal(fixture.tracking.chapters.hits.get(2), 2, 'Timed out chapter should succeed on retry');
  assert.match(epub.xml('chapter1.xhtml'), /合成正文 2/);
  assert.match(epub.xml('chapter2.xhtml'), /\[抓取失败: 未找到正文/);
  assert.match(epub.xml('chapter3.xhtml'), /\[图片下载失败\]/);
  assert.match(epub.xml('chapter4.xhtml'), /合成正文 5/);
  fault.enabled = false;
  const recovered = await exportSample(t, 'BO03', fixture, 2, 5);
  checkChapters(recovered, 2, 4);
  assert(!recovered.entries.filter(path => /chapter\d+\.xhtml$/.test(path)).some(path =>
    /\[抓取失败|\[图片下载失败/.test(recovered.entry(path).toString())));
});
