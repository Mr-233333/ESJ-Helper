import { openccData } from '../../src/platform/data-sources.js';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Converter } from 'opencc-js';
import { chapterProjections, inspectOnlineQuality } from '../../scripts/acceptance/file-quality.mjs';
import { readBomTxt } from '../../scripts/acceptance/download-files.mjs';
import { checkEpubCompliance } from '../../scripts/acceptance/epubcheck.mjs';
import { after, before, test } from 'node:test';
import { bookPath, download, exportField, fixturePage, golden, launchBrowser, openEpub, openExport, returnToDownloadSettings,
  origin, preferencesKey, settingsHash, showExport } from './browser-fixtures.mjs';
import { bindingSamples, lateCss, fontSamples, mappedProse, numericStyle } from './fixtures/chapter-fonts.mjs';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

const chapterPath = id => `/forum/9001/${id}.html`;
const checkout = (t, options) => fixturePage(t, browser, options);
const timer = page => exportField(page, '[role=timer]');
const profile = page => page.locator('#esj-helper-settings-page');
const opencc = openccData.sources[0];

async function setScript(page, script, engine = 'site', idioms = false) {
  await returnToDownloadSettings(page);
  await exportField(page, '[name=script]').selectOption(script);
  if (script !== 'original') {
    await exportField(page, `[name=engine][value="${engine}"]`).check();
    if (engine === 'opencc') await exportField(page, '[name=idioms]').setChecked(idioms);
  }
}

async function inspectEpub(page, epub) {
  const xml = Object.fromEntries(epub.entries.filter(path => path.endsWith('.xml') ||
    /\.(?:opf|ncx|xhtml)$/.test(path)).map(path => [path, epub.entry(path).toString()]));
  return page.evaluate(sources => {
    const docs = {};
    for (const [path, content] of Object.entries(sources)) {
      const doc = new DOMParser().parseFromString(content, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error(path + ' is not well-formed XML');
      docs[path] = doc;
    }
    const dc = 'http://purl.org/dc/elements/1.1/';
    const opf = docs['OEBPS/package.opf'];
    const values = name => Array.from(opf.getElementsByTagNameNS(dc, name), node => node.textContent);
    const nav = docs['OEBPS/navigation.xhtml'];
    const list = ol => Array.from(ol.children, li => {
      const [a, sublist] = li.children;
      return [a.textContent, a.getAttribute('href'), sublist ? list(sublist) : []];
    });
    const ncx = docs['OEBPS/toc.ncx'];
    const navPoints = parent => Array.from(parent.children).filter(node => node.localName === 'navPoint');
    const points = parent => navPoints(parent).map(node =>
      [node.querySelector('navLabel').textContent, node.querySelector('content').getAttribute('src'), points(node)]);
    const contents = docs['OEBPS/contents.xhtml'];
    return {
      title: values('title')[0],
      description: values('description')[0],
      source: values('source')[0],
      subjects: values('subject'),
      spine: Array.from(opf.querySelectorAll('spine > itemref'), node => node.getAttribute('idref')),
      manifest: Array.from(opf.querySelectorAll('manifest > item'), node => node.getAttribute('href')),
      tree: list(nav.querySelector('nav > ol')),
      contents: contents ? list(contents.querySelector('body > ol')) : null,
      ncx: points(ncx.querySelector('navMap')),
      playOrder: Array.from(ncx.querySelectorAll('navPoint'), node =>
        [node.getAttribute('id'), node.getAttribute('playOrder'), node.querySelector('content').getAttribute('src')]),
      bodyRoot: docs['META-INF/container.xml'].querySelector('rootfile').getAttribute('full-path'),
    };
  }, xml);
}

test('O06 Detect traditional, simplified, mixed, Japanese and mapped original text', async t => {
  const { page } = await checkout(t);
  await page.goto(origin + bookPath);
  const results = await page.evaluate(async () => {
    const { classifyTextScript, detectOriginalScript } = await import('/__src/conversion/detect.js');
    const { getConversionTables } = await import('/__src/conversion/site.js');
    const tables = await getConversionTables();
    const samples = ['雲圖測試軟體', '云图测试软体', '雲圖測試与归桥这', 'あいうえお日本語', '文'];
    const chapters = [101, 120].map(id => ({ url: new URL('/forum/9001/' + id + '.html', location.href).href }));
    return [
      ...samples.map(text => classifyTextScript(text, tables)),
      ...await Promise.all(chapters.map(chapter => detectOriginalScript([chapter], task => task()))),
    ];
  });
  assert.deepEqual(results, ['originalTraditional', 'originalSimplified', 'originalMixed', 'originalUnknown',
    'originalUnknown', 'originalTraditional', 'originalUnknown']);

  const selection = await page.evaluate(async () => {
    const { detectOriginalScript } = await import('/__src/conversion/detect.js');
    const fetch = window.fetch;
    const calls = [];
    const prose = '雲圖測試軟體'.repeat(20);
    const started = Promise.withResolvers();
    const excluded = ['<img src="a">', '<span class="my-encrypted-content">' + prose + '</span>',
      '<div id="oops"><input id="pw"><button>send</button></div>', '雲圖測試'];
    window.fetch = async (url, options) => {
      const index = Number(url.split('/').at(-1));
      calls.push(index);
      if (index === 200) started.resolve();
      if (index === 200) return new Promise((_, reject) =>
        options.signal.addEventListener('abort', () => reject(options.signal.reason)));
      const body = index === 0 || [102, 106, 107].includes(index) ? prose : excluded[index % 4];
      return new Response('<div class="forum-content">' + body + '</div>', { status: index === 4 ? 403 : 200 });
    };
    const detect = (from, count, signal) => detectOriginalScript(Array.from({ length: count },
      (_, i) => ({ url: location.origin + '/test/' + (from + i) })), task => task(), signal);
    try {
      const onePreface = await detect(0, 17);
      const again = await detect(0, 17);
      const supplemented = await detect(100, 9);
      const short = await detect(102, 1);
      const controller = new AbortController();
      const pending = detect(200, 1, controller.signal);
      await started.promise;
      controller.abort();
      const cancelled = await pending.catch(error => error.name);
      return { onePreface, again, supplemented, short, cancelled, calls };
    } finally { window.fetch = fetch; }
  });
  assert.equal(selection.onePreface, 'originalUnknown');
  assert.equal(selection.again, 'originalUnknown');
  assert.equal(selection.supplemented, 'originalTraditional');
  assert.equal(selection.short, 'originalTraditional');
  assert.equal(selection.cancelled, 'AbortError');
  assert.deepEqual(selection.calls.slice(0, 3), [0, 8, 16]);
  const prefaceCalls = selection.calls.filter(id => id < 100);
  assert.equal(prefaceCalls.length, 17);
  assert.equal(new Set(prefaceCalls.slice(0, 9)).size, 9);
  assert.equal(new Set(prefaceCalls.slice(9)).size, 8);
  assert.equal(prefaceCalls.filter(id => id === 0).length, 1);
  assert.equal(new Set(selection.calls.filter(id => id < 100)).size, 9);
  assert.equal(selection.calls.filter(id => id === 102).length, 1);
  const timing = await page.evaluate(async () => {
    const { detectOriginalScript } = await import('/__src/conversion/detect.js');
    const fetch = window.fetch;
    const reads = [], aborted = [];
    const selection = Array.from({ length: 9 }, (_, i) => ({ url: location.origin + '/slow/' + i }));
    const run = (chapters, signal) => detectOriginalScript(chapters, task => task(), signal);
    const start = performance.now();
    window.fetch = async (url, { signal }) => {
      const i = Number(url.split('/').at(-1));
      reads.push(i);
      if (!i) return new Promise((_, reject) => signal.addEventListener('abort', () => {
        aborted.push(i);
        reject(signal.reason);
      }));
      await new Promise(r => setTimeout(r, 40));
      return new Response('<div class="forum-content">' + (i === 4 ? '短' : '雲圖測試軟體'.repeat(20)) + '</div>');
    };
    try {
      const [result, shared] = await Promise.all([run(selection), run([selection[8]])]);
      const elapsed = Math.round(performance.now() - start);
      const before = reads.length;
      const cached = await run([selection[8]]);
      const hit = reads.length === before;
      const timeout = await run([selection[0]]);
      return { result, shared, cached, hit, timeout, elapsed, reads, aborted, total: Math.round(performance.now() - start) };
    } finally { window.fetch = fetch; }
  });
  t.diagnostic(JSON.stringify(timing));
  assert.deepEqual([timing.result, timing.shared, timing.cached], Array(3).fill('originalTraditional'));
  assert.ok(timing.hit && timing.elapsed < 1500 && timing.total >= 5900 && timing.total < 8000);
  assert.equal(timing.timeout, 'originalUnknown');
  assert.deepEqual(timing.aborted, [0, 0]);
  assert.deepEqual(timing.reads.slice(0, 3), [0, 4, 8]);
  assert.equal(timing.reads.filter(i => i === 8).length, 1);
  const cached = await page.evaluate(async ({ template, markerOnly }) => {
    const { detectOriginalScript } = await import('/__src/conversion/detect.js');
    const fetch = window.fetch, now = Date.now;
    const reads = [];
    const body = content => '<div class="forum-content">' + content + '</div>';
    const ordinary = body('雲圖測試軟體'.repeat(20));
    const samples = { 11: ordinary, 12: markerOnly, 13: body('<div id="oops"><input id="pw"><button>送出</button></div>'),
      14: null, 15: '<title>Just a moment...</title>' + template, 16: '<form action="/my/login"><input type="password"></form>' };
    const detect = (...ids) => detectOriginalScript(ids.map(id => ({ url: location.origin + '/mapped/' + id })), task => task());
    window.fetch = async url => {
      const index = Number(url.split('/').at(-1));
      reads.push(index);
      if (samples[index] === null) throw new Error('offline');
      return new Response(samples[index] ?? template);
    };
    try {
      const range = Array.from({ length: 10 }, (_, i) => i + 1);
      const partial = await detect(...range);
      const first = reads.splice(0);
      const all = await detect(...range);
      const single = await detect('1#fragment');
      const repeat = reads.splice(0);
      const mixed = await detect(1, 11);
      const retry = [12, 13, 14, 15, 16];
      const failed = await detect(1, ...retry);
      for (const id of retry) samples[id] = template;
      const recovered = await detect(1, ...retry);
      const retried = reads.splice(0).sort();
      samples[1] = ordinary;
      Date.now = () => now() + 301000;
      const changed = await detect(1);
      history.replaceState({}, '', location.pathname + '?session=2');
      samples[1] = template;
      const isolated = await detect(1);
      return { partial, all, first, single, repeat, mixed, failed, recovered, retried, changed, isolated, reads };
    } finally { window.fetch = fetch; Date.now = now; }
  }, { template: bindingSamples.template, markerOnly: fontSamples.markerOnly });
  assert.equal(cached.partial, 'originalUnknown');
  assert.equal(cached.first.length, 9);
  assert.equal(cached.repeat.length, 1);
  assert.equal(new Set([...cached.first, ...cached.repeat]).size, 10);
  assert.deepEqual([cached.all, cached.single, cached.recovered, cached.isolated], Array(4).fill('originalMapped'));
  assert.equal(cached.mixed, 'originalUnknown');
  assert.equal(cached.failed, 'originalUnknown');
  assert.deepEqual(cached.retried, [11, 12, 12, 13, 13, 14, 14, 15, 15, 16, 16]);
  assert.equal(cached.changed, 'originalTraditional');
  assert.deepEqual(cached.reads, [1, 1]);
  const states = await page.evaluate(async samples => {
    const { detectMappedText } = await import('/__src/site/mapped-text.js');
    const parser = new DOMParser();
    const detect = html => detectMappedText(parser.parseFromString(html, 'text/html').querySelector('.forum-content'));
    const results = Object.fromEntries(Object.entries(samples).map(([name, html]) => [name, detect(html)]));
    // Check the fallback parser used when constructable stylesheets are unavailable.
    const replaceSync = CSSStyleSheet.prototype.replaceSync;
    CSSStyleSheet.prototype.replaceSync = undefined;
    try { results.legacy = detect(samples.woff2); }
    finally { CSSStyleSheet.prototype.replaceSync = replaceSync; }
    return results;
  }, fontSamples);
  assert.deepEqual(states, {
    ttf: 'mapped', woff: 'mapped', woff2: 'mapped', late: 'normal', unrelated: 'normal',
    numericTrueType: 'mapped', corrupted: 'uncertain', remote: 'uncertain', custom: 'normal', numericCustom: 'normal',
    markerOnly: 'uncertain', notranslate: 'normal', legacy: 'mapped'
  });
});

test('O07 Default engine converts both ways and reuses the dictionary after navigation', async t => {
  const { page, requests } = await checkout(t);
  async function convert() {
    return page.evaluate(async () => {
      const { getConverter } = await import('/__src/conversion/converter.js');
      const toSimplified = await getConverter('simplified', 'site', false, 'fixture converter unavailable');
      const toTraditional = await getConverter('traditional', 'site', false, 'fixture converter unavailable');
      return [toSimplified('雲圖與軟體 🧪'), toTraditional('云图与软体 🧪')];
    });
  }
  await page.goto(origin + bookPath);
  assert.deepEqual(await convert(), ['云图与软体 🧪', '雲圖與軟體 🧪']);
  await page.reload();
  assert.deepEqual(await convert(), ['云图与软体 🧪', '雲圖與軟體 🧪']);
  assert.equal(requests.get('/assets/js/chinese_convert.js'), 1);
});

test('O08 Real OpenCC converts both ways and switches regional idioms without a page global', async t => {
  const { page, requests } = await checkout(t);
  await page.goto(origin + bookPath);
  const results = await page.evaluate(async () => {
    window.unsafeWindow = {}; // No access to a page global in an isolated world.
    const { getConverter } = await import('/__src/conversion/converter.js');
    return Promise.all([
      ['traditional', false, '鼠标与软件'],
      ['traditional', true, '鼠标与软件'],
      ['simplified', false, '滑鼠與軟體'],
      ['simplified', true, '滑鼠與軟體'],
    ].map(async ([mode, idioms, input]) => (await getConverter(mode, 'opencc', idioms, 'OpenCC unavailable'))(input)));
  });
  assert.deepEqual(results, ['鼠標與軟件', '滑鼠與軟體', '滑鼠与软体', '鼠标与软件']);
  assert.equal(requests.get(opencc), 1);
});

test('O09 Catalog preserves source order, nested sections and distinct same-name sections', async t => {
  const { page } = await checkout(t);
  await page.goto(origin + bookPath);
  const result = await page.evaluate(async () => {
    const { collectChapters, selectChapters } = await import('/__src/site/catalog.js');
    const catalog = collectChapters();
    const pick = (range, format) => selectChapters(catalog, range, format).selection.map(item => new URL(item.url).pathname);
    return {
      chapters: catalog.chapters.map(item => ({ title: item.title, url: item.url, groups: item.sections.map(group => group.title) })),
      separate: catalog.chapters[0].sections[0] !== catalog.chapters[2].sections[0],
      sameAncestor: catalog.chapters[0].sections[0] === catalog.chapters[1].sections[0],
      full: pick({ start: 1, end: 3 }, 'epub'),
      selected: pick({ start: 2, end: 3 }, 'epub'),
    };
  });
  assert.deepEqual(result, {
    chapters: [
      { title: '第一章：雲端', url: origin + chapterPath(101), groups: ['同名篇'] },
      { title: '第二章：橋樑', url: origin + chapterPath(102), groups: ['同名篇', '內層'] },
      { title: '第三章：歸途', url: origin + chapterPath(103), groups: ['同名篇'] },
    ],
    separate: true, sameAncestor: true, full: [101, 109, 102, 103].map(chapterPath), selected: [102, 103].map(chapterPath),
  });

  const checks = await page.evaluate(async () => {
    const { readOriginalDetail } = await import('/__src/site/catalog.js');
    const fetch = window.fetch;
    const raw = document.documentElement.outerHTML;
    const pages = ['<div id="challenge-form"></div>' + raw, '<form action="/my/login"><input type=password></form>' + raw,
      raw.replace('id="chapterList"', ''), raw.replace('101.html', '123.html'),
      '<link rel="canonical" href="/detail/999.html">' + raw, raw];
    let reads = 0;
    window.fetch = async () => new Response(pages[reads++]);
    try {
      const accepted = [];
      for (let i = 0; i < pages.length + 1; i++) accepted.push(Boolean(await readOriginalDetail()));
      history.pushState({}, '', '/detail/999.html');
      accepted.push(Boolean(await readOriginalDetail()));
      return { reads, accepted };
    } finally { window.fetch = fetch; }
  });
  assert.deepEqual(checks, { reads: 7, accepted: [false, false, false, false, false, true, true, false] });
});

test('O10 TXT candidate download matches the complete golden text and UTF-8 BOM', async t => {
  const { page } = await checkout(t, { candidate: true });
  await openExport(page);
  const text = await readBomTxt(await download(page, 'txt'));
  const html = await Promise.all(['mixed-blocks', 'no-paragraphs'].map(name =>
    readFile(new URL('./fixtures/' + name + '.html.txt', import.meta.url), 'utf8')));
  const { page: mixed } = await checkout(t, { candidate: true, respond: async (route, url) => {
    const index = [chapterPath(101), chapterPath(102)].indexOf(url.pathname);
    if (index < 0) return false;
    await route.fulfill({ contentType: 'text/html; charset=utf-8', body: html[index] });
    return true;
  } });
  await openExport(mixed);
  await exportField(mixed, '[name=end]').fill('2');
  const file = await download(mixed, 'txt');
  const original = await readBomTxt(file);
  const source = origin + bookPath;
  const titles = ['第一章：雲端', '第二章：橋樑'];
  const book = { title: '測試書：雲端地圖', author: '測試作者' };
  const header = [book.title, '作者：' + book.author, '共 2 章', '来源：' + source, '='.repeat(40)].join('\n');
  const bodies = [
    ['開頭文字', '第一段粗體\n第二行[图]圖後文字。', '[图]', '並列文字', '內層文字', '內層段落。',
      '尾部文字', 'A B C\n\n😀字(zi)', 'A\nB C', '末段。', '結尾文字'].join('\n\n'),
    '根文字\n\n第一塊\n換行\n\n[图]\n\n第二塊行內。',
  ];
  const expected = header + '\n\n' + titles.map((title, i) => title + '\n\n' + bodies[i]).join('\n\n\n');
  assert.deepEqual({ text, original }, { text: (await golden('book.txt')).slice(0, -1), original: expected });

  await mixed.evaluate(async () => {
    window.__esjInspectChapter = (await import('/__src/site/chapter-status.js')).inspectChapter;
  });
  const sources = await mixed.evaluate(chapterProjections, {
    chapters: html.map((html, i) => ({ html, source: true, url: origin + chapterPath(101 + i) })),
  });
  assert.deepEqual(sources.chapters.map(ch => ch.txt), bodies);
  const check = (txt, path = file, profile) => inspectOnlineQuality(null, (id, name, run) => run({}), {
    txt: path, profile, parsed: { txt }, selection: { count: 2 }, reference: { source, titles }, prepared: { book, sources },
  });
  await check(original);
  for (const omission of ['尾部文字', '\n\n[图]\n\n']) {
    await assert.rejects(check(original.replace(omission, '')), /TXT differs from the complete/);
  }
  await setScript(mixed, 'simplified', 'opencc', true);
  const convertedFile = await download(mixed, 'txt');
  const converted = await readBomTxt(convertedFile);
  await check(converted, convertedFile, { convert: Converter({ from: 'twp', to: 'cn' }) });
  assert.ok(converted.includes('作者：' + book.author));
  assert.match(converted, /开头文字/);
});

test('O11 EPUB candidate includes a cover, one shared image, synopsis, TOC and expected metadata', async t => {
  const { page, requests } = await checkout(t, { candidate: true });
  await openExport(page, bookPath + '?preview=1#sample');
  const file = await download(page, 'epub');
  if (process.env.ESJ_OFFLINE_QUALITY_EPUB) await copyFile(file, process.env.ESJ_OFFLINE_QUALITY_EPUB);
  const epub = openEpub(file);
  const { contents, ncx, manifest, playOrder, bodyRoot, ...actual } = await inspectEpub(page, epub);
  const expected = JSON.parse(await golden('book-epub.json'));
  assert.deepEqual(actual, expected);
  assert.deepEqual(ncx, expected.tree);
  assert.deepEqual(contents, expected.tree.filter(item => item[1] !== 'contents.xhtml'));
  assert.equal(bodyRoot, 'OEBPS/package.opf');
  for (const href of manifest) assert.ok(epub.entries.includes('OEBPS/' + href), 'Manifest points at missing file: ' + href);
  assert.deepEqual(epub.entries.filter(path => path.startsWith('OEBPS/images/')).sort(),
    ['OEBPS/images/cover.jpg', 'OEBPS/images/img1.png']);
  assert.deepEqual(epub.entry('OEBPS/images/cover.jpg').subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
  assert.match(epub.xml('package.opf'), /properties="cover-image"/);
  assert.match(epub.xml('contents.xhtml'), /list-style-position: inside/);
  assert.match(epub.xml('synopsis.xhtml'), /color: red/);
  assert.match(epub.xml('synopsis.xhtml'), /images\/img1\.png/);
  assert.match(epub.xml('chapter1.xhtml'), /images\/img1\.png/);
  assert.match(epub.xml('chapter3.xhtml'), /images\/img1\.png/);
  assert.match(epub.xml('chapter3.xhtml'), /\[图片下载失败\]外鏈圖後的文字。/);
  assert.equal(requests.get('/images/shared.png'), 1);
  assert.deepEqual(await page.evaluate(() => window.fixtureImageRequests),
    [null, 'bytes=0-4194303', null, 'bytes=0-4194303'].map(range => ({ url: 'https://art.invalid/fail.png', anonymous: true, range })));
  assert.equal(new Set(playOrder.map(point => point[0])).size, playOrder.length);
  for (const href of new Set(playOrder.map(point => point[2]))) {
    assert.equal(new Set(playOrder.filter(point => point[2] === href).map(point => point[1])).size, 1);
  }
});

test('O12 EPUB range starts at the first selected chapter and keeps duplicate section names separate', async t => {
  const { page } = await checkout(t, { candidate: true });
  await openExport(page);
  await exportField(page, '[name=start]').fill('2');
  const epub = openEpub(await download(page, 'epub'));
  const result = await inspectEpub(page, epub);
  const expected = JSON.parse(await golden('selected-navigation.json'));
  assert.deepEqual(result.tree, expected);
  assert.deepEqual(result.ncx, expected);
  assert.match(epub.xml('chapter1.xhtml'), /橋樑前後俱全。/);
  assert.match(epub.xml('chapter2.xhtml'), /這是最後一章。/);
  assert.ok(!epub.entries.includes('OEBPS/chapter3.xhtml'));
});

test('O13 EPUB trims only edge whitespace and preserves indentation, images, rules and styled breaks', async t => {
  const { page } = await checkout(t);
  await page.goto(origin + bookPath);
  const chapters = await page.evaluate(async () => {
    const { parseChapterContent } = await import('/__src/export/epub/chapter.js');
    return Promise.all([101, 102, 103].map(async id => {
      const html = await (await fetch('/forum/9001/' + id + '.html')).text();
      const body = new DOMParser().parseFromString(html, 'text/html').querySelector('.forum-content');
      return parseChapterContent(body, { n: 0 }, {}, null).html;
    }));
  });
  assert.match(chapters[0], /class="chapter"><p>　雲端地圖/);
  assert.match(chapters[0], /<\/p>\s*<p><br \/><\/p><p>還有/);
  assert.match(chapters[1], /class="chapter"><img src="images\/img1"[^>]*\/><hr \/>/);
  assert.match(chapters[1], /<p style="margin-top: 1em"><br \/>橋樑/);
  assert.match(chapters[2], /class="chapter"><hr \/><p>這是最後一章。 😀<\/p><\/div>$/);
});

test('O14 EPUB converts an idiom across bold and italic without removing their markup', async t => {
  const { page } = await checkout(t);
  await page.goto(origin + bookPath);
  const result = await page.evaluate(async () => {
    const { parseChapterContent } = await import('/__src/export/epub/chapter.js');
    const { getOpenCCConverter } = await import('/__src/conversion/opencc.js');
    const convert = await getOpenCCConverter('simplified', true);
    const html = await (await fetch('/forum/9001/101.html')).text();
    const body = new DOMParser().parseFromString(html, 'text/html').querySelector('.forum-content');
    return parseChapterContent(body, { n: 0 }, {}, convert).html;
  });
  assert.match(result, /还有<strong>软<\/strong><em>件<\/em>与鼠标。/);

  const label = '網路漫畫 粉絲藝術';
  const simple = '网路漫画 粉丝艺术';
  const idiomatic = '网络漫画 粉丝艺术';
  const raw = (await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8'))
    .replaceAll('測試書：雲端地圖', label).replace('第三章：歸途', label);
  const simplified = raw.replaceAll(label, simple).replace('trans active', 'trans')
    .replace('trans" data-encode="1', 'trans active" data-encode="1');
  const { page: titles } = await checkout(t, { candidate: true, respond: async (route, url) => {
    if (url.pathname !== bookPath) return false;
    const live = route.request().isNavigationRequest() && url.search === '?simplified';
    await route.fulfill({ contentType: 'text/html; charset=utf-8', body: live ? simplified : raw });
    return true;
  } });
  await titles.emulateMedia({ reducedMotion: 'reduce' });
  for (const [native, script, idioms, expected] of [
    [false, 'original', false, label], [false, 'simplified', false, simple],
    [false, 'simplified', true, idiomatic], [true, 'simplified', true, idiomatic]
  ]) {
    if (script === 'original' || native) {
      await openExport(titles, bookPath + (native ? '?simplified' : ''));
      await exportField(titles, '[name=start]').fill('3');
    }
    if (native) {
      assert.equal(await titles.locator('.book-detail h2').textContent(), simple);
      await exportField(titles, '[name=title]').fill('自訂' + label);
    }
    await setScript(titles, script, 'opencc', idioms);
    const bookTitle = native ? '自订' + expected : expected;
    const txt = await readBomTxt(await download(titles, 'txt'));
    assert.equal(txt.split('\n')[0], bookTitle);
    assert.ok(txt.includes('\n\n' + expected + '\n\n'));
    const epub = openEpub(await download(titles, 'epub'));
    const xml = epub.xml('chapter1.xhtml');
    assert.ok(xml.includes('<title>' + expected + '</title>') && xml.includes('<h1>' + expected + '</h1>'));
    for (const file of ['navigation.xhtml', 'contents.xhtml']) {
      assert.ok(epub.xml(file).includes('href="chapter1.xhtml">' + expected + '</a>'));
    }
    assert.ok(epub.xml('toc.ncx').includes('<navLabel><text>' + expected + '</text></navLabel>'));
    assert.ok(epub.xml('toc.ncx').includes('<docTitle><text>' + bookTitle + '</text></docTitle>'));
    assert.ok(epub.xml('package.opf').includes('<dc:title>' + bookTitle + '</dc:title>'));
  }
});

test('O15 EPUB metadata cleans XML controls, deduplicates converted tags and honors embedding switches', async t => {
  const { page } = await checkout(t, { candidate: true });
  await page.goto(origin + bookPath + '?preview=1#sample');
  await page.evaluate(() => {
    document.querySelector('.description p').append('\u0001 𠮷');
    document.querySelector('.widget-tags .tag').textContent = '冒\u0002險';
  });
  await showExport(page);
  await setScript(page, 'simplified', 'opencc', true);
  const first = await inspectEpub(page, openEpub(await download(page, 'epub')));
  assert.deepEqual(first.subjects, ['冒险', '插图 & 测试']);
  assert.equal(first.source, origin + bookPath);
  assert.equal(first.description, '云端 & 地图 😀 𠮷\n\n第二段\n——\n跨越山岭 <入口> (^_^)');

  await exportField(page, '.esj-close').click();
  await page.evaluate(hash => { location.hash = hash; }, settingsHash);
  for (const name of ['embedSynopsis', 'embedContents']) await profile(page).locator(`[name=${name}]`).uncheck();
  await page.evaluate(() => { location.hash = ''; });
  await showExport(page);
  const second = await inspectEpub(page, openEpub(await download(page, 'epub')));
  assert.deepEqual(second.subjects, ['冒險', '冒险', '插圖 & 測試']);
  assert.equal(second.contents, null);
  assert.ok(!second.spine.includes('synopsis'));
  assert.ok(!second.manifest.includes('synopsis.xhtml'));
  assert.equal(second.description, '雲端 & 地圖 😀 𠮷\n\n第二段\n——\n跨越山嶺 <入口> (^_^)');
});

test('O16 Whole-site conversion leaves original text available for EPUB export', async t => {
  const { page } = await checkout(t, { candidate: true, preferences: {
    readingScope: 'site', readingScript: 'simplified', readingIdioms: true,
  } });
  await page.goto(origin + bookPath);
  await page.waitForFunction(() => document.querySelector('.book-detail h2').textContent === '测试书：云端地图');
  assert.equal(await page.title(), '测试书：云端地图 - ESJ Zone');
  assert.match(await page.locator('.description').textContent(), /云端 & 地图/);
  await showExport(page);
  assert.equal(await exportField(page, '[name=title]').inputValue(), '測試書：雲端地圖');
  const epub = openEpub(await download(page, 'epub'));
  const result = await inspectEpub(page, epub);
  assert.deepEqual(result.subjects, ['冒險', '冒险', '插圖 & 測試']);
  assert.match(result.description, /雲端 & 地圖/);
  assert.match(epub.xml('chapter1.xhtml'), /第一章：雲端/);
  assert.match(epub.xml('chapter1.xhtml'), /還有<strong>軟<\/strong><em>體<\/em>與滑鼠。/);
  const raw = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
  const converted = raw.replace('trans active', 'trans').replace('trans" data-encode="1', 'trans active" data-encode="1')
    .replace('第二章：橋樑', '頁面文字').replace('插圖：附錄', '轉換後的附錄').replaceAll('測試書', '轉換書');
  const release = Promise.withResolvers();
  const { page: slow, requests } = await checkout(t, { candidate: true, preferences: { exportMode: 'auto' },
    respond: async (route, url) => {
      if (url.pathname !== bookPath) return false;
      const navigation = route.request().isNavigationRequest();
      if (!navigation) await release.promise;
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: navigation ? converted : raw });
      return true;
    } });
  await slow.addInitScript(() => {
    const fetch = window.fetch;
    window.fetch = (url, options) => {
      if (String(url).includes('/detail/')) window.detailRead = [document.readyState, options.priority];
      return fetch(url, options);
    };
  });
  await slow.goto(origin + bookPath);
  await slow.waitForFunction(() => window.detailRead);
  assert.deepEqual(await slow.evaluate(() => window.detailRead), ['complete', 'low']);
  assert.ok(![...requests.keys()].some(key => /^\/(forum|images)\//.test(key)));
  await slow.locator('#esj-download-trigger').click();
  const field = selector => exportField(slow, selector);
  await field('form[data-original-pending] [name=title]:enabled').waitFor();
  await field('[name=start]').fill('3');
  await field('[name=end]').fill('3');
  await field('option[data-text=originalUnknown]').waitFor({ state: 'attached' });
  assert.equal(requests.get(chapterPath(102)), 1, 'sample precedes detail response');
  await field('[name=title]').fill('自訂書');
  await field('[name=author]').fill('自訂作者');
  await setScript(slow, 'traditional');
  const file = download(slow, 'txt');
  await field('[data-cancel-download]').waitFor();
  release.resolve();
  const output = await readBomTxt(await file);
  assert.match(output, /^自訂書\n作者：自訂作者\n共 1 章/);
  assert.match(output, /第二章：橋樑/);
  assert.doesNotMatch(output, /頁面文字|第三章/);
  assert.equal(await field('[name=script]').inputValue(), 'traditional');
  assert.equal(requests.get(chapterPath(102)), 2, 'one sample and one export');
  assert.equal(requests.get(bookPath), 2, 'navigation plus one adopted detail request');
  await field('.esj-close').click();
  await showExport(slow);
  assert.equal(await field('[name=title]').inputValue(), '測試書：雲端地圖');
  assert.equal(await field('[name=end]').inputValue(), '3');
  assert.equal(requests.get(bookPath), 2);

  const { page: race } = await checkout(t, { candidate: true, preferences: { exportMode: 'auto' } });
  await race.emulateMedia({ reducedMotion: 'reduce' });
  await race.addInitScript(() => {
    const fetch = window.fetch;
    window.sampling = { calls: [], cancelled: [] };
    window.fetch = (url, options) => {
      if (!String(url).includes('/forum/') || options.credentials !== 'same-origin') return fetch(url, options);
      const id = Number(String(url).match(/(\d+)\.html/)[1]);
      sampling.calls.push(id);
      return new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => { sampling.cancelled.push(id); reject(options.signal.reason); });
        if (id === 101) window.releaseSample = () =>
          resolve(new Response('<div class="forum-content">' + '雲圖測試軟體'.repeat(15) + '</div>'));
      });
    };
  });
  await openExport(race);
  await race.waitForFunction(() => sampling.calls.length === 3);
  await exportField(race, '[name=end]').fill('1');
  await race.waitForFunction(() => sampling.cancelled.length === 2);
  const automatic = download(race, 'txt');
  await exportField(race, '[data-cancel-download]').waitFor();
  await race.evaluate(() => releaseSample());
  assert.match(await readBomTxt(await automatic), /第一章：雲端/);
  assert.deepEqual(await race.evaluate(() => sampling.calls.sort()), [101, 102, 103]);
  await exportField(race, '.esj-close').click();
  await showExport(race);
  await race.waitForFunction(() => sampling.calls.length === 5);
  await exportField(race, '.esj-close').click();
  await race.waitForFunction(() => sampling.cancelled.length === 4);
  assert.deepEqual(await race.evaluate(() => sampling.cancelled.sort()), [102, 102, 103, 103]);
});

test('O17 Reading protects mappings and unusable font resources produce explicit export gaps', async t => {
  const mapped = chapterPath(120);
  const late = chapterPath(121);
  const { page, requests } = await checkout(t, { candidate: true,
    preferences: { readingScope: 'site', readingScript: 'simplified', readingIdioms: true },
    respond: async (route, url) => {
      if (url.pathname === late) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: fontSamples.late }).then(() => true);
      if (url.pathname === mapped && url.searchParams.has('font')) {
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: fontSamples[url.searchParams.get('font')] }).then(() => true);
      }
      if (url.pathname === bookPath && url.searchParams.has('fonts')) {
        const detail = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
        const body = detail.replace(chapterPath(102), mapped + '?font=woff2')
          .replace(chapterPath(103), mapped + '?font=corrupted');
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body }).then(() => true);
      }
      return false;
    },
  });
  await page.goto(origin + mapped);
  await page.waitForFunction(() => document.title === '测试混淆页 - ESJ Zone');
  assert.equal(await page.locator('.entry-navigation').innerText(), '目录');
  assert.equal(await page.locator('.my-encrypted-content').innerText(), mappedProse);

  await page.goto(origin + late);
  await page.waitForFunction(() => document.querySelector('.glyphs').textContent === '云图软件与鼠标');
  await page.evaluate(link => document.head.insertAdjacentHTML('beforeend', link), numericStyle);
  await page.waitForFunction(text => document.querySelector('.glyphs').textContent === text, mappedProse);
  assert.equal(await page.locator('.entry-navigation').innerText(), '目录');

  await openExport(page, bookPath + '?fonts=1');
  await exportField(page, '[name=start]').fill('2');
  await setScript(page, 'simplified', 'opencc', true);
  const txt = await readFile(await download(page, 'txt'), 'utf8');
  assert.equal(txt.split('TXT 无法嵌入混淆字体').length - 1, 2);
  assert.doesNotMatch(txt, /雲圖軟體|云图软件/);
  const epub = openEpub(await download(page, 'epub'));
  for (const file of ['chapter1.xhtml', 'chapter2.xhtml']) {
    assert.match(epub.xml(file), /字体不可用/);
    assert.doesNotMatch(epub.xml(file), /雲圖軟體|云图软件/);
    assert.doesNotMatch(epub.xml(file), /@font-face|data:font/);
  }
  assert.ok(!epub.entries.some(file => /\.(?:ttf|woff2?)$/.test(file)));
  assert.ok(![...requests.keys()].some(url => url.startsWith('https://fonts.invalid')));
});

test('O18 An unavailable OpenCC CDN leaves original and default exports usable and can recover', async t => {
  const failures = [opencc];
  const { page, requests } = await checkout(t, { candidate: true, failures });
  await openExport(page);
  await setScript(page, 'simplified', 'opencc');
  await exportField(page, '.esj-status[data-error]').waitFor();
  await exportField(page, 'button[value=txt]').click();
  await exportField(page, '.esj-status[data-error]').waitFor();
  assert.match(await exportField(page, '.esj-status').textContent(), /OpenCC/);
  assert.match(await timer(page).textContent(), /^00:0\d$/);
  await setScript(page, 'original');
  assert.match(await readFile(await download(page, 'txt'), 'utf8'), /雲端地圖 & 測試/);
  await setScript(page, 'simplified', 'site');
  assert.match(await readFile(await download(page, 'txt'), 'utf8'), /云端地图 & 测试/);
  failures.length = 0;
  await setScript(page, 'simplified', 'opencc', true);
  assert.match(await readFile(await download(page, 'txt'), 'utf8'), /还有软件与鼠标/);
  assert.ok(requests.get(opencc) >= 2);
});

test('O19 A failed chapter becomes a placeholder and later EPUB chapters still download', async t => {
  const failed = chapterPath(102);
  const { page, requests } = await checkout(t, { candidate: true, failures: [failed] });
  await openExport(page);
  await exportField(page, '[name=start]').fill('2');
  await setScript(page, 'simplified', 'site');
  const epub = openEpub(await download(page, 'epub'));
  assert.match(epub.xml('chapter1.xhtml'), /\[抓取失败: HTTP 503 https:\/\/esjzone\.one\/forum\/9001\/102\.html\]/);
  assert.match(epub.xml('chapter2.xhtml'), /这是最后一章/);
  assert.match(await exportField(page, '[data-result=chapters] .esj-warning').textContent(), /缺失 1 章/);
  assert.ok(requests.get(failed) >= 3);
});

test('O20 Invalid ranges cannot start a download or its timer, and completed time clears on close', async t => {
  const gate = Promise.withResolvers();
  const { page } = await checkout(t, { candidate: true, clock: true, holds: new Map([[chapterPath(101), gate.promise]]) });
  await openExport(page);
  await exportField(page, '[name=start]').fill('3');
  await exportField(page, '[name=end]').fill('1');
  await exportField(page, 'button[value=txt]').click();
  await exportField(page, '.esj-status[data-error]').waitFor();
  assert.equal(await timer(page).isHidden(), true);
  await exportField(page, '[name=start]').fill('1');
  const pending = download(page, 'txt');
  // The browser cannot dispatch the download until this chapter is released.
  try {
    await exportField(page, '[role=timer]:not([hidden])').waitFor();
    assert.equal(await timer(page).textContent(), '00:00');
    await page.clock.runFor(2100);
    assert.match(await timer(page).textContent(), /^00:0[2-9]$/);
  } finally {
    gate.resolve();
    await pending;
  }
  const txt = await readFile(await pending, 'utf8');
  assert.match(txt, /共 1 章/);
  assert.ok(!txt.includes('第二章'));
  assert.match(await timer(page).textContent(), /^00:0[2-9]$/);
  const stopped = await timer(page).textContent();
  await page.clock.runFor(2000);
  assert.equal(await timer(page).textContent(), stopped);
  await exportField(page, '.esj-close').click();
  await exportField(page, '[role=timer][hidden]').waitFor({ state: 'attached' });
  assert.equal(await timer(page).textContent(), '');
  await showExport(page);
  assert.equal(await timer(page).isHidden(), true);
});

test('O21 Settings save through reload, and reset can be canceled or confirmed', async t => {
  const { page } = await checkout(t, { candidate: true });
  await page.goto(origin + bookPath + settingsHash);
  assert.equal(await profile(page).locator('[name=embedTags],[name=compressEpub]').count(), 0);
  const contents = profile(page).locator('[name=embedContents]');
  const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), preferencesKey);
  assert.equal(await contents.isChecked(), true);
  await contents.uncheck();
  await profile(page).locator('[name=chapterConcurrency]').selectOption('6');
  assert.equal((await stored()).chapterConcurrency, 6);
  await page.reload();
  await profile(page).locator('[name=embedContents]:enabled').waitFor();
  assert.equal(await contents.isChecked(), false);
  await profile(page).locator('[data-reset-preferences]').click();
  await profile(page).locator('dialog button[value=cancel]').click();
  assert.equal((await stored()).embedContents, false);
  await profile(page).locator('[data-reset-preferences]').click();
  await profile(page).locator('dialog button[value=reset]').click();
  assert.equal((await stored()).embedContents, true);
  assert.equal((await stored()).chapterConcurrency, 4);
  assert.equal(await contents.isChecked(), true);
});

test('O22 Double initialization mounts one set of controls and the settings route restores page content', async t => {
  const { page } = await checkout(t, { candidate: true, duplicate: true });
  await page.goto(origin + bookPath + settingsHash);
  await profile(page).waitFor();
  assert.equal(await page.locator('#book').isHidden(), true);
  assert.equal(await profile(page).count(), 1);
  assert.equal(await page.locator('#esj-download-trigger').count(), 1);
  assert.equal(await page.locator('#esj-helper-settings').count(), 1);
  assert.equal(await page.locator('#esj-helper-ui-typography').count(), 1);
  await page.evaluate(() => { location.hash = ''; });
  await page.locator('#book').waitFor();
  assert.equal(await profile(page).isHidden(), true);
  await showExport(page);
  assert.equal(await exportField(page, 'dialog[open]').count(), 1);
  assert.equal(await page.locator('#esj-download-panel').count(), 1);
});

test('O23 Settings route clears the temporary mask if initialization cannot mount', async t => {
  const { page } = await checkout(t, { candidate: true, clock: true, empty: true });
  await page.goto(origin + bookPath + settingsHash);
  assert.equal(await page.locator('html.esj-helper-settings-open').count(), 1);
  assert.equal(await profile(page).count(), 0);
  await page.clock.fastForward(4100);
  assert.equal(await page.locator('html.esj-helper-settings-open').count(), 0);
  assert.equal(await page.locator('#native').innerText(), '原有內容');
});

test('O24 An EPUB with no synopsis or tags omits the optional metadata and still exports', async t => {
  const { page } = await checkout(t, { candidate: true });
  await page.goto(origin + bookPath);
  await page.evaluate(() => {
    document.querySelector('#details').remove();
    document.querySelectorAll('.widget-tags').forEach(node => node.remove());
  });
  await showExport(page);
  await exportField(page, '[name=end]').fill('1');
  const epub = openEpub(await download(page, 'epub'));
  const result = await inspectEpub(page, epub);
  assert.deepEqual(result.subjects, []);
  assert.equal(result.description, undefined);
  assert.ok(!result.spine.includes('synopsis'));
  assert.match(epub.xml('chapter1.xhtml'), /雲端地圖 &amp; 測試/);
});

test('O25 Chinese ruby annotations convert both ways while Japanese readings and ruby markup stay intact', async t => {
  const { page } = await checkout(t, { candidate: true });
  await page.goto(origin + chapterPath(125));
  const sample = await page.locator('#ruby-sample').evaluate(node => node.outerHTML);
  await openExport(page, bookPath + '?ruby=1');
  await exportField(page, '[name=end]').fill('1');

  const cases = [
    { script: 'original', base: '雲', first: ['惡', '滑鼠'], last: '恶，鼠标' },
    { script: 'simplified', engine: 'site', base: '云', first: ['恶', '滑鼠'], last: '恶，鼠标' },
    { script: 'traditional', engine: 'site', base: '雲', first: ['惡', '滑鼠'], last: '惡，鼠标' },
    { script: 'simplified', engine: 'opencc', base: '云', first: ['恶', '滑鼠'], last: '恶，鼠标' },
    { script: 'traditional', engine: 'opencc', base: '雲', first: ['惡', '滑鼠'], last: '惡，鼠標' },
    { script: 'simplified', engine: 'opencc', idioms: true, base: '云', first: ['恶', '鼠标'], last: '恶，鼠标' },
    { script: 'traditional', engine: 'opencc', idioms: true, base: '雲', first: ['惡', '滑鼠'], last: '惡，滑鼠' },
  ];
  const outputs = [];
  for (const { script, engine, idioms, base, first, last } of cases) {
    await setScript(page, script, engine, idioms);
    const chapter = openEpub(await download(page, 'epub')).xml('chapter1.xhtml');
    const result = await page.evaluate(({ chapter, sample, base, first, last }) => {
      const parser = new DOMParser();
      const original = parser.parseFromString(sample, 'text/html').querySelector('#ruby-sample');
      original.firstChild.data = base;
      const annotations = original.querySelectorAll('rt');
      annotations[0].querySelector('strong').textContent = first[0];
      annotations[0].lastChild.data = '，' + first[1];
      annotations[6].textContent = last;
      const doc = parser.parseFromString(chapter, 'application/xhtml+xml');
      if (doc.querySelector('parsererror')) throw new Error('Ruby chapter is not well-formed XHTML');
      const actual = document.importNode(doc.querySelector('#ruby-sample'), true);
      return { actual: actual.outerHTML, expected: original.outerHTML };
    }, { chapter, sample, base, first, last });
    outputs.push({ ...result, name: [script, engine, idioms ? 'idioms' : null].filter(Boolean).join('/') });
  }

  // Collect every mode before asserting so a regression identifies all affected paths.
  const differences = outputs.filter(({ actual, expected }) => actual !== expected)
    .map(({ name, actual, expected }) => ({ name, actual, expected }));
  assert.deepEqual(differences, [], 'Ruby text or markup differed from the expected EPUB chapter');
});

test('O26 Incomplete ruby in the EPUB chapter and synopsis stays readable and passes EPUBCheck', async t => {
  const { page } = await checkout(t, { candidate: true });
  await openExport(page, bookPath + '?ruby-epub=1');
  await exportField(page, '[name=end]').fill('1');
  await setScript(page, 'simplified', 'opencc');
  const directory = await mkdtemp(join(tmpdir(), 'esj-offline-ruby-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'sample.epub');
  await copyFile(await download(page, 'epub'), file);
  const validation = {};
  const issue = await checkEpubCompliance(file, validation);
  assert.equal(issue, undefined, JSON.stringify({ ...issue, findings: validation.details.findings }));
  assert.deepEqual(validation.details.counts, { fatal: 0, error: 0, warning: 0 });

  const epub = openEpub(file);
  const result = await page.evaluate(({ chapter, synopsis }) => {
    const parser = new DOMParser();
    return [chapter, synopsis].map(xml => {
      const doc = parser.parseFromString(xml, 'application/xhtml+xml');
      const paragraph = doc.querySelector('.chapter p');
      return {
        text: paragraph.textContent.replace(/[\s\u200b]+/gu, ''),
        breaks: paragraph.querySelectorAll('br').length,
        styled: paragraph.querySelector('span[style]').style.color,
        emphasis: paragraph.querySelector('em')?.textContent,
        readings: [...paragraph.querySelectorAll('ruby')].map(ruby => [ruby.getAttribute('lang'),
          [...ruby.children].map(child => [child.localName, child.textContent])]),
      };
    });
  }, { chapter: epub.xml('chapter1.xhtml'), synopsis: epub.xml('synopsis.xhtml') });
  assert.deepEqual(result, [
    { text: '甲彩色乙换行丙空（）丁缺恶（恶）戊海（うみ）', breaks: 1, styled: 'red', emphasis: '彩色',
      readings: [[null, [['rt', ' '], ['rp', '（'], ['rt', '恶'], ['rp', '）']]], ['ja', [['rp', '（'], ['rt', 'うみ'], ['rp', '）']]]] },
    { text: '简空（）行介云（云）', breaks: 1, styled: 'blue', emphasis: undefined,
      readings: [[null, [['rp', '（'], ['rt', '云'], ['rp', '）']]]] },
  ]);
});


test('O33 Chapter access distinguishes password locks, login, restrictions, empty pages and request errors', async t => {
  const locked = await readFile(new URL('./fixtures/chapter-access.html', import.meta.url), 'utf8');
  const lockPath = chapterPath(102);
  const { page, requests } = await checkout(t, { candidate: true, respond: async (route, url) =>
    url.pathname === lockPath && route.fulfill({ contentType: 'text/html; charset=utf-8', body: locked }).then(() => true)
  });
  await openExport(page);
  const states = await page.evaluate(async passwordPage => {
    const { inspectChapter } = await import('/__src/site/chapter-status.js');
    const parser = new DOMParser();
    const chapter = contents => '<div class="forum-content">' + contents + '</div>';
    const inspect = (html, response) => inspectChapter(parser.parseFromString(html, 'text/html'), response).state;
    return [
      inspect(passwordPage, { status: 200 }),
      inspect(chapter('<p>正常正文</p><input id="pw" type="text"><button>送出</button>')),
      inspect(chapter('<img data-src="/images/shared.png">')),
      inspect(chapter('<p>登入畫面</p>'), { status: 200, url: 'https://esjzone.one/my/login' }),
      inspect('<form action="/my/login"><input type="password"></form>'),
      inspect(chapter('<div id="oops"><a href="/my/login">請先登入</a></div>')),
      inspect(chapter('<div id="oops">沒有權限</div>')),
      inspect(chapter('<p>混入錯誤頁面的文字</p>'), { status: 403 }),
      inspect('<title>Just a moment...</title>' + chapter('<p>非正文</p>')),
      inspect('<title>502 Bad Gateway</title>' + chapter('<p>非正文</p>')),
      inspect('request failed', { status: 503 }),
      inspect(chapter('<p>　<br></p><script>不是正文</script><style>p {}</style><form>不是正文</form>')),
      inspect('<p>沒有正文容器</p>')
    ];
  }, locked);
  assert.deepEqual(states, ['locked', 'readable', 'readable', 'login', 'login', 'login', 'restricted', 'restricted',
    'restricted', 'request-error', 'request-error', 'missing', 'missing']);

  await exportField(page, '[name=start]').fill('2');
  await exportField(page, 'option[value=original]:not([data-text=originalPending])').waitFor({ state: 'attached' });
  const samples = requests.get(lockPath) ?? 0;
  async function skipLock(format) {
    const file = download(page, format);
    await exportField(page, '[data-skip]').click();
    return file;
  }
  const txt = await readBomTxt(await skipLock('txt'));
  assert.match(txt, /\[抓取失败: 章节需要密码 /);
  assert.match(txt, /這是最後一章/);
  assert.doesNotMatch(txt, /輸入本章密碼/);
  const epub = openEpub(await skipLock('epub'));
  assert.match(epub.xml('chapter1.xhtml'), /\[抓取失败: 章节需要密码 /);
  assert.doesNotMatch(epub.xml('chapter1.xhtml'), /輸入本章密碼|<input/);
  assert.match(epub.xml('chapter2.xhtml'), /這是最後一章/);
  assert.match(await exportField(page, '[data-result=chapters] .esj-warning').textContent(), /缺失 1 章/);
  assert.equal(requests.get(lockPath) - samples, 2);
});

test('O53 Static font carriers, ambiguous bindings and late body styles protect reading', async t => {
  const { page } = await checkout(t, { candidate: true,
    preferences: { readingScope: 'site', readingScript: 'simplified', readingIdioms: true },
    respond: async (route, url) => {
      if (url.pathname !== chapterPath(121)) return false;
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: fontSamples.late });
      return true;
    } });
  await page.goto(origin + chapterPath(121));
  const states = await page.evaluate(async samples => {
    const { detectMappedText } = await import('/__src/site/mapped-text.js');
    const parser = new DOMParser();
    const states = {};
    for (const [key, sample] of Object.entries(samples)) {
      const body = parser.parseFromString(sample, 'text/html').querySelector('.forum-content');
      states[key] = detectMappedText(body);
    }
    return { ...states, executed: Boolean(window.carrierRan) };
  }, bindingSamples);
  assert.deepEqual(states, { template: 'mapped', alerts: 'mapped', startOnly: 'mapped', endOnly: 'mapped',
    noAlerts: 'mapped', dynamic: 'uncertain', extra: 'uncertain', wrongParent: 'uncertain', substitution: 'uncertain',
    joined: 'uncertain', damagedAlerts: 'uncertain', conflictAlerts: 'uncertain', plain: 'normal', interpolation: 'uncertain', concatenation: 'uncertain',
    expressionTemplate: 'uncertain', damagedTemplate: 'uncertain', conflictTemplate: 'uncertain', carrier: 'mapped', sibling: 'mapped', raw: 'mapped', missing: 'uncertain', broken: 'uncertain', conflict: 'uncertain',
    ordinary: 'normal', privateUse: 'normal', expression: 'uncertain', ttf: 'mapped', woff: 'mapped',
    woff2: 'mapped', executed: false });
  const expectBody = text => page.waitForFunction(value => document.querySelector('.glyphs').textContent === value, text);
  await expectBody('云图软件与鼠标');
  await page.evaluate(css => {
    const style = document.createElement('style');
    style.id = 'late-font';
    style.textContent = css;
    document.body.append(style);
  }, lateCss.replaceAll('86420', 'EncryptedFont'));
  await expectBody(mappedProse);
  await page.evaluate(() => document.getElementById('late-font').firstChild.data = '/* removed */');
  await expectBody('云图软件与鼠标');
  assert.equal(await page.locator('.entry-navigation').innerText(), '目录');
});
