import { buildEpubNavigation, needsNcxOnly } from '../../src/export/epub/documents.js';
import { openccData } from '../../src/platform/data-sources.js';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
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

const fixture = name => readFile(new URL('fixtures/' + name + '.html', import.meta.url), 'utf8');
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

const foldTail = '<div aria-hidden="true" style="page-break-before: always; break-before: page; margin: 0; padding: 0; border: 0; font-size: 1px; line-height: 1px; visibility: hidden;">&#160;</div>';

async function inspectEpub(page, epub, ncxOnly = false, tails = []) {
  const xml = Object.fromEntries(epub.entries.filter(path => path.endsWith('.xml') ||
    /\.(?:opf|ncx|xhtml)$/.test(path)).map(path => [path, epub.entry(path).toString()]));
  assert.equal(!!xml['OEBPS/navigation.xhtml'], !ncxOnly);
  const expected = tails.map(id => 'OEBPS/' + id + '.xhtml');
  for (const path of expected) assert(xml[path]?.endsWith(foldTail + '\n</body>\n</html>'), path);
  return page.evaluate(({ sources, expected }) => {
    const docs = {};
    for (const [path, content] of Object.entries(sources)) {
      const doc = new DOMParser().parseFromString(content, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error(path + ' is not well-formed XML');
      const markers = doc.querySelectorAll('[style*="page-break-before: always"]');
      if (markers.length !== Number(expected.includes(path)) ||
          (markers.length && !markers[0].matches('body > .chapter + div:last-child'))) throw new Error('Invalid fold tail: ' + path);
      docs[path] = doc;
    }
    const dc = 'http://purl.org/dc/elements/1.1/';
    const opf = docs['OEBPS/package.opf'];
    const flow = opf.querySelectorAll('metadata > meta[property="rendition:flow"]');
    if (flow.length !== 1 || flow[0].textContent !== 'paginated') throw new Error('Unexpected default flow');
    const refs = [...opf.querySelectorAll('spine > itemref')];
    for (const id of ['synopsis', 'contents']) {
      const count = refs.filter(r => r.getAttribute('idref') === id).length;
      if (count !== Number(Boolean(docs['OEBPS/' + id + '.xhtml']))) throw new Error('Unexpected spine entry: ' + id);
    }
    for (const ref of refs) {
      const local = ['synopsis', 'contents'].includes(ref.getAttribute('idref'));
      if (ref.getAttribute('properties') !== (local ? 'rendition:flow-scrolled-doc' : null)) throw new Error('Unexpected local flow');
    }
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
      tree: nav ? list(nav.querySelector('nav > ol')) : null,
      contents: contents ? [...contents.querySelectorAll('a[href]')].map(a =>
        [a.textContent.trim(), a.getAttribute('href')]) : null,
      ncx: points(ncx.querySelector('navMap')),
      playOrder: Array.from(ncx.querySelectorAll('navPoint'), node =>
        [node.getAttribute('id'), node.getAttribute('playOrder'), node.querySelector('content').getAttribute('src')]),
      bodyRoot: docs['META-INF/container.xml'].querySelector('rootfile').getAttribute('full-path'),
    };
  }, { sources:xml, expected });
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
      const index = parseInt(url.split('/').at(-1), 10);
      calls.push(index);
      if (index === 200) started.resolve();
      if (index === 200) return new Promise((_, reject) =>
        options.signal.addEventListener('abort', () => reject(options.signal.reason)));
      const body = index === 0 || [102, 106, 107].includes(index) ? prose : excluded[index % 4];
      return Object.defineProperty(new Response('<div class="forum-content">' + body + '</div>', { status: index === 4 ? 403 : 200 }), 'url', { value:url });
    };
    const detect = (from, count, signal) => detectOriginalScript(Array.from({ length: count },
      (_, i) => ({ url: location.origin + '/forum/111/' + (from + i) + '.html' })), task => task(), signal);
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
    const selection = Array.from({ length: 9 }, (_, i) => ({ url: location.origin + '/forum/112/' + i + '.html' }));
    const run = (chapters, signal) => detectOriginalScript(chapters, task => task(), signal);
    const start = performance.now();
    window.fetch = async (url, { signal }) => {
      const i = parseInt(url.split('/').at(-1), 10);
      reads.push(i);
      if (!i) return new Promise((_, reject) => signal.addEventListener('abort', () => {
        aborted.push(i);
        reject(signal.reason);
      }));
      await new Promise(r => setTimeout(r, 40));
      return Object.defineProperty(new Response('<div class="forum-content">' + (i === 4 ? '短' : '雲圖測試軟體'.repeat(20)) + '</div>'), 'url', { value:url });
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
    const detect = (...ids) => detectOriginalScript(ids.map(id => ({ url: location.origin + '/forum/113/' + (typeof id === 'string' ? id : id + '.html') })), task => task());
    window.fetch = async url => {
      const index = parseInt(url.split('/').at(-1), 10);
      reads.push(index);
      if (samples[index] === null) throw new Error('offline');
      return Object.defineProperty(new Response(samples[index] ?? template), 'url', { value:url });
    };
    try {
      const range = Array.from({ length: 10 }, (_, i) => i + 1);
      const partial = await detect(...range);
      const first = reads.splice(0);
      const all = await detect(...range);
      const single = await detect('1.html#fragment');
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

  const nested = await readFile(new URL('fixtures/catalog-nested.html', import.meta.url), 'utf8');
  const paths = await page.evaluate(async html => {
    const { collectChapters, selectChapters } = await import('/__src/site/catalog.js');
    const parse = source => new DOMParser().parseFromString(source, 'text/html');
    const doc = parse(html.replaceAll('/forum/101/', '/forum/9001/'));
    const catalog = collectChapters(doc);
    const originals = new Map(catalog.chapters.map(c => [c.url, c]));
    const list = doc.querySelector('#chapterList');
    for (const group of list.querySelectorAll('details')) group.open = !group.open;
    const flat = list.lastElementChild;
    flat.textContent = 'changed';
    list.prepend(flat);
    const reversed = collectChapters(doc, originals);
    const selected = selectChapters(reversed, { start:1, end:2 }, 'epub');
    return [catalog.chapters.map(c => c.sections.map(s => s.title)), catalog.supplements.map(s => s.title),
      reversed.chapters.length, selected.selection.map(c => c.title), selected.supplements,
      collectChapters(parse('<title>Forum</title>')).missing, !!collectChapters(parse('<div id="chapterList"></div>')).missing];
  }, nested);
  assert.deepEqual(paths, [[['舊譯'], ['新譯'], ['新譯','第一部','以下是說明文字。'], ['新譯','第一部','明確子組'],
    ['新譯','第一部'], ['新譯'], []], ['以下是說明文字。'], 7, ['無組章','同名章'], [], true, false]);

  const raw = await fixture('detail');
  const heading = await fixture('chapter-title');
  const external = (await fixture('C-external')).split('<div id="chapterList">')[1].split('<p class="non" style=')[0]
    .replace('old-1/', 'old-1/?a=1&amp;b=2');
  const numeric = (await fixture('A-numeric-and-empty')).split('<div id="chapterList">')[1].split('</div>')[0]
    .replaceAll('/forum/100/20', '/forum/9001/10').replace('margin:0.5em 0 1em;', 'margin:0.5em 0 1em!important;')
    .replace('data-title="1 " target=', 'data-title="別名" target=')
    .replace('<p>1 </p>', '<p></p>');
  const rows = numeric.replace('<details>', external + '<details>') + '<a data-title="禁止" href="https://u:p@example.com/">禁止</a>' +
    '<a href="https://example.com/">禁止</a><a data-title="禁止" href="javascript:void(0)">禁止</a>' +
    '<a href="/forum/999/101.html">禁止</a>';
  const { page: reader, requests } = await checkout(t, { candidate:true, preferences:{ embedContents:true, appleBooksFoldPagination:true },
    async respond(route, url) {
      if (url.origin !== origin) return;
      let body;
      if (url.pathname === bookPath) body = raw.replace('&lt;入口&gt;', '&lt;details&gt;').replace(/(<div id="chapterList">)[\s\S]*?(<\/div>)/, '$1' + rows + '$2');
      else if (url.pathname === chapterPath(103)) {
        await route.fulfill({ status:404, body:'missing' });
        return true;
      } else if ([chapterPath(101),chapterPath(102)].includes(url.pathname)) {
        body = url.pathname === chapterPath(101) ? heading :
          '<title>錯誤</title><h2>錯誤</h2><hr><div class="forum-content mt-3"><p>正文</p></div><h2>錯誤</h2>';
      } else return;
      await route.fulfill({ contentType:'text/html;charset=utf-8', body });
      return true;
    } });
  await openExport(reader);
  assert.equal(await exportField(reader,'[name=end]').inputValue(), '3');
  const txt = await readBomTxt(await download(reader,'txt'));
  assert.match(txt,/貧民窟的天使\(2\)\n\n僅供測試的合成內容。\n\n\n1\n\n正文\n\n\n2\n\n\[抓取失败/);
  assert.match(txt,/仅链接，未下载）\n旧译一 https:\/\/example.com\/old-1\/\?a=1&b=2\n旧译二 https:\/\/example.com\/old-2\/$/);
  assert.doesNotMatch(txt,/禁止|錯誤|reference/);
  await setScript(reader,'simplified','opencc');
  const file = await download(reader, 'epub');
  const zip = openEpub(file);
  const contents = zip.xml('contents.xhtml');
  assert.doesNotMatch(contents,/仅链接|僅連結|未下载|未下載/);
  const css = contents.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];
  assert.match(css, /#chapterList \{ line-height: 1\.5; \}/);
  assert.match(css, /#chapterList p \{ color: #777; padding: 6px; margin: 0 0 10px; \}/);
  assert.match(css, /#chapterList p:not\(\.non\) \{ border: 1px solid #e9e9e9; \}/);
  assert.match(css, /#chapterList a \{ text-decoration: none; \}/);
  assert.match(css, /#chapterList > a, #chapterList details > a \{ display: block; \}/);
  assert.ok(css.includes('#chapterList details { margin: 0 0 .8em; padding: 0 0 .65em; border-bottom: 1px solid rgba(120,120,120,.3); }'));
  assert.ok(css.includes('#chapterList summary { margin: 0 0 .6em; }'));
  assert.ok(css.includes('#chapterList details > :last-child { margin-bottom: 0; }'));
  assert.doesNotMatch(contents,/禁止|reference|錯誤|<ol|<li\b|active|target=|cover\.xhtml|synopsis\.xhtml/);
  const parsed = await inspectEpub(reader, zip, false, ['contents']);
  assert.match(zip.xml('synopsis.xhtml'), /&lt;details/);
  assert.deepEqual(parsed.tree, parsed.ncx);
  assert.deepEqual(parsed.tree.slice(3), [['第一卷','chapter1.xhtml',[
    ['1.序章','chapter1.xhtml',[['1','chapter1.xhtml',[]]]],
    ['2.贫民窟的天使','chapter2.xhtml',[['1','chapter2.xhtml',[]],['2','chapter3.xhtml',[]]]]
  ]]]);
  assert.deepEqual(parsed.contents.slice(0,2), [['旧译一','https://example.com/old-1/?a=1&b=2'],['旧译二','https://example.com/old-2/']]);
  assert.deepEqual(parsed.contents.slice(2), [['1','chapter1.xhtml'],['1','chapter2.xhtml'],['2','chapter3.xhtml']]);
  assert.equal(parsed.contents.length, 5);
  assert.deepEqual(parsed.spine.slice(3), ['chapter1','chapter2','chapter3']);
  assert.deepEqual(await reader.evaluate(xml => {
    const doc = new DOMParser().parseFromString(xml,'application/xhtml+xml');
    const groups = [...doc.querySelectorAll('details')];
    const last = groups[1].lastElementChild.querySelector('p').style;
    return [doc.querySelector('h1').textContent, groups.map(d => d.open), doc.querySelectorAll('br').length,
      doc.querySelector('summary span').style.color, [...doc.querySelectorAll('hr')].map(hr => hr.style.backgroundImage.startsWith('linear-gradient(')),
      last.marginTop, last.marginBottom, last.getPropertyPriority('margin-bottom'), last.color];
  }, contents), ['目录',[false,false],0,'rgb(0, 168, 133)',[true,true],'0.5em','0px','important','rgb(204, 102, 0)']);
  for (const name of ['navigation.xhtml','toc.ncx','package.opf']) {
    assert.doesNotMatch(zip.xml(name),/example\.com|旧译|chapter4/);
  }
  assert.match(zip.xml('chapter1.xhtml'), /<title>贫民窟的天使\(2\)<\/title>[\s\S]*<h1>贫民窟的天使\(2\)<\/h1>/);
  assert.match(zip.xml('chapter2.xhtml'), /<h1>1<\/h1>/);
  assert.match(zip.xml('chapter3.xhtml'), /<h1>2<\/h1>[\s\S]*抓取失败/);
  const entry = {};
  const directory = await mkdtemp(join(tmpdir(), 'esj-catalog-'));
  t.after(() => rm(directory, { recursive:true, force:true }));
  const exported = join(directory, 'catalog.epub');
  await copyFile(file, exported);
  const issue = await checkEpubCompliance(exported, entry);
  assert.equal(issue, undefined, JSON.stringify(entry.details));
  await returnToDownloadSettings(reader);
  await exportField(reader,'[name=end]').fill('1');
  assert.doesNotMatch(await readBomTxt(await download(reader,'txt')), /example\.com|仅链接/);
  const partial = openEpub(await download(reader,'epub')).xml('contents.xhtml');
  assert.doesNotMatch(partial, /example\.com|仅链接|贫民窟|chapter2/);
  assert.match(partial, /1\.序章[\s\S]*chapter1.xhtml/);
  assert(![...requests.keys()].some(key => key.includes('example.com') || key.startsWith('/forum/999/')));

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

async function checkRichExport(t) {
  const media = async name => readFile(new URL('fixtures/media/' + name + '.webp', import.meta.url));
  const [still, animated, cover, movingCover] = await Promise.all(['static','animated','static-cover','animated-cover'].map(media));
  assert.equal(animated.toString('latin1').split('ANMF').length - 1, 4);
  const rows = (await fixture('catalog-nested')).split('<div id="chapterList">')[1].split('</div>')[0]
    .replaceAll('/forum/101/', '/forum/9001/').replace('<p>同名章', '<p><span id="簡體" style="color:red">同名章</span>');
  const rich = (await fixture('B-rich-synopsis')).split('<div class="description">')[1].split('</div></div>')[0]
    .replace('/forum/101/', '/forum/9001/').replace('src="https://example.com/test/animated.webp"', 'data-src="/media/animation"')
    .replace('</script>', '</script><hr style="background-image:linear-gradient(red,var(--bad))">' +
      '<hr style="background:linear-gradient(red,blue),url(https://example.com/never-request.png)">' +
      '<p style="display:fixed;padding:var(--bad);position:fixed"><img data-src="/media/still"></p>' +
      '<details open style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid red"><summary>附錄</summary>' +
      '<details><summary>補充</summary><p>末段</p></details></details><p style="margin-bottom:4px">結尾</p>');
  const raw = (await fixture('detail')).replace(/(<div id="chapterList">)[\s\S]*?(<\/div>)/, '$1' + rows + '$2')
    .replace(/(<div class="description">).*?(<\/div>)/, '$1' + rich + '$2');
  // A translated live page has a different chapter order and no original rich labels.
  const live = raw.replace('trans active','trans').replace('trans" data-encode="1','trans active" data-encode="1')
    .replace(/background[^;"]*url\([^)]+\)/g, 'color:red')
    .replaceAll('同名章','已转换').replace('新譯','已转换').replace('以下是說明文字。','已转换');
  let current = movingCover, illustration = still;
  const { page, requests } = await checkout(t, { candidate:true, preferences:{ embedSynopsis:true, embedContents:true, appleBooksFoldPagination:true },
    async respond(route, url) {
      if (url.origin !== origin) return;
      const path = url.pathname;
      let body;
      if (path === bookPath) body = route.request().isNavigationRequest() ? live : raw;
      else if (path.startsWith('/forum/9001/')) {
        const pictures = path === chapterPath(301) ? '<img src="/media/animation"><img src="/media/still">' +
          '<img src="/media/fake.webp"><img src="/media/bad">' : '';
        body = '<h2>章節' + path.slice(-8,-5) + '</h2><div class="forum-content"><p>第一段。</p>' + pictures + '</div>';
      } else {
        const bytes = new Map([['/images/cover.png',current],['/media/animation',animated],['/media/still',illustration],
          ['/media/fake.webp', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNQMHAAIgYIBQAPTgJB4qnmPgAAAABJRU5ErkJggg==','base64')],
          ['/media/bad',Buffer.from('RIFF0000WEBPbroken')] ]).get(path);
        if (!bytes) return;
        await route.fulfill({ contentType:path.endsWith('.webp') ? 'image/webp' : 'application/octet-stream', body:bytes });
        return true;
      }
      await route.fulfill({ contentType:'text/html;charset=utf-8', body });
      return true;
    } });
  await page.goto(origin + bookPath);
  await page.evaluate(() => {
    const list = document.querySelector('#chapterList');
    list.prepend(list.lastElementChild);
  });
  await showExport(page);
  await setScript(page, 'original');
  const file = await download(page, 'epub');
  const zip = openEpub(file);
  const data = await inspectEpub(page, zip, false, ['synopsis','contents']);
  assert.deepEqual(data.tree, data.ncx);
  assert.equal(data.tree[3][0], '無組章');
  assert.deepEqual(data.contents.map(x => x[1]), Array.from({ length:7 }, (_,i) => 'chapter' + (i+1) + '.xhtml'));
  assert.deepEqual(data.tree[5][2][1][2].map(n => n[0]), ['以下是說明文字。','明確子組','退出子組']);
  assert.match(data.description,/可摺疊的正文/);
  assert.doesNotMatch(data.description, /<|void\(0\)|https:|animation/);
  const synopsis = zip.xml('synopsis.xhtml');
  const contents = zip.xml('contents.xhtml');
  assert.doesNotMatch(contents + synopsis, /已转换|onclick|javascript:|<script|url\(|var\(|position:|never-request/);
  assert.match(contents, /id="簡體"[^>]*>同名章/);
  assert.match(zip.xml('chapter2.xhtml'), /<h1>章節301<\/h1>/);
  assert.match(zip.xml('chapter2.xhtml'), /图片下载失败/);
  assert.match(synopsis, /href="chapter3.xhtml"[^>]*>公告章連結/);
  assert.match(synopsis, /href="https:\/\/example.com\/reference"/);
  const formatting = await page.evaluate(([intro,toc]) => {
    const parse = xml => new DOMParser().parseFromString(xml,'application/xhtml+xml');
    const doc = parse(intro);
    const box = doc.querySelector('a').parentElement.parentElement.style;
    const button = doc.querySelector('a[href^="https"]').style;
    const image = doc.querySelector('details img').style;
    const tail = doc.querySelector('details[open]').style;
    if (doc.querySelector('details[open] + p').style.marginBottom !== '0px') throw new Error('Untrimmed synopsis');
    return [[...parse(toc).querySelectorAll('details')].map(d => d.open), [...doc.querySelectorAll('details')].map(d => d.open),
      Boolean(doc.querySelector('details[open] > details:not([open])')),tail.marginBottom,tail.paddingBottom,tail.borderBottomWidth,
      box.padding, box.borderLeftWidth, /^rgba\(57, 133, 121, 0\.06[57]\)$/.test(box.backgroundColor), button.display, button.borderRadius,
      button.padding, image.display, image.marginLeft, image.marginRight, doc.querySelector('hr + p').style.borderTopWidth,
      [...doc.querySelectorAll('hr')].map(hr => hr.style.backgroundImage.startsWith('linear-gradient('))];
  }, [synopsis,contents]);
  assert.deepEqual(formatting, [[false,true,false,false,false],[false,true,false],true,'12px','8px','1px','15px 18px 10px','3px',true,
    'inline-block','20px','5px 16px','block','auto','auto','1px',[true,false,false]]);
  const opf = zip.xml('package.opf');
  assert.match(opf, /id="cover-image" href="images\/cover.webp" media-type="image\/webp" properties="cover-image"/);
  assert.match(opf, /<meta name="cover" content="cover-image"/);
  assert.match(zip.xml('cover.xhtml'), /src="images\/cover.webp"/);
  assert.deepEqual(zip.entry('OEBPS/images/cover.webp'), movingCover);
  for (const [i,bytes] of [animated,still].entries()) {
    const href = 'images/img' + (i+1) + '.webp';
    assert.deepEqual(zip.entry('OEBPS/' + href), bytes);
    assert(opf.includes('href="' + href + '" media-type="image/webp"'));
    for (const xml of [synopsis,zip.xml('chapter2.xhtml')]) assert(xml.includes('src="' + href + '"'));
  }
  assert.match(opf,/href="images\/img\d+.png" media-type="image\/png"/);
  assert.equal(requests.get('/media/animation'), 1);
  assert.equal(requests.get('/media/still'), 1);
  assert.equal(requests.get('/media/bad'), 1);
  const directory = await mkdtemp(join(tmpdir(), 'esj-webp-'));
  t.after(() => rm(directory, { recursive:true, force:true }));
  const exported = join(directory, 'rich.epub');
  await copyFile(file, exported);
  const entry = {};
  const issue = await checkEpubCompliance(exported, entry);
  assert.equal(issue, undefined, JSON.stringify(entry.details));
  current = cover;
  await returnToDownloadSettings(page);
  await exportField(page, '[name=end]').fill('2');
  await setScript(page,'simplified','opencc');
  const second = openEpub(await download(page,'epub'));
  assert.deepEqual(second.entry('OEBPS/images/cover.webp'), cover);
  assert.match(second.xml('contents.xhtml'), /无组章[\s\S]*旧译[\s\S]*id="簡體"/);
  assert.doesNotMatch(second.xml('contents.xhtml'), /已转换|新译|chapter3/);
  assert.match(second.xml('synopsis.xhtml'), /href="https:\/\/www.esjzone.one\/forum\/9001\/302.html"[^>]*>公告章连结/);
  assert.match(second.xml('chapter1.xhtml'), /<h1>章节307<\/h1>/);

  await returnToDownloadSettings(page);
  await setScript(page, 'traditional', 'opencc');
  current = illustration = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 3000;
    canvas.height = 2000;
    return canvas.toDataURL('image/webp').split(',')[1];
  }), 'base64');
  assert.equal(current.toString('ascii', 8, 12), 'WEBP');
  const large = openEpub(await download(page, 'epub'));
  assert.match(large.xml('chapter1.xhtml'), /<h1>章節307<\/h1>/);
  assert.match(large.xml('contents.xhtml'), /無組章/);
  assert.match(large.xml('package.opf'), /id="cover-image" href="images\/cover.jpg" media-type="image\/jpeg"/);
  assert.match(large.xml('package.opf'), /href="images\/img2.png" media-type="image\/png"/);
  const jpg = large.entry('OEBPS/images/cover.jpg');
  const png = large.entry('OEBPS/images/img2.png');
  assert.deepEqual([...jpg.subarray(0,3)], [255,216,255]);
  assert.deepEqual([...png.subarray(0,4)], [137,80,78,71]);
  assert(png.readUInt32BE(16) * png.readUInt32BE(20) <= 5_600_000);
  assert.equal(await page.evaluate(async bytes => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const width = bitmap.width;
    bitmap.close();
    return width;
  }, [...jpg]), 1600);
  assert.equal(requests.get(bookPath), 2);
}

test('O11 EPUB candidate includes a cover, one shared image, synopsis, TOC and expected metadata', async t => {
  const { page, requests } = await checkout(t, { candidate: true, preferences:{appearanceMode:'system'} });
  await openExport(page, bookPath + '?preview=1#sample');
  const file = await download(page, 'epub');
  if (process.env.ESJ_OFFLINE_QUALITY_EPUB) await copyFile(file, process.env.ESJ_OFFLINE_QUALITY_EPUB);
  const epub = openEpub(file);
  const { contents, ncx, manifest, playOrder, bodyRoot, ...actual } = await inspectEpub(page, epub);
  const expected = JSON.parse(await golden('book-epub.json'));
  assert.deepEqual(actual, expected);
  assert.deepEqual(ncx, expected.tree);
  const leaves = tree => tree.flatMap(([label, href, children]) =>
    children.length ? leaves(children) : [[label, href]]);
  assert.deepEqual(contents, leaves(expected.tree.slice(3)));
  assert.equal(bodyRoot, 'OEBPS/package.opf');
  for (const href of manifest) assert.ok(epub.entries.includes('OEBPS/' + href), 'Manifest points at missing file: ' + href);
  assert.deepEqual(epub.entries.filter(path => path.startsWith('OEBPS/images/')).sort(),
    ['OEBPS/images/cover.jpg', 'OEBPS/images/img1.png']);
  assert.deepEqual(epub.entry('OEBPS/images/cover.jpg').subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
  assert.match(epub.xml('package.opf'), /properties="cover-image"/);
  assert.doesNotMatch(epub.xml('contents.xhtml'), /<(?:ol|li)\b|cover\.xhtml|synopsis\.xhtml/);
  assert.equal((epub.xml('contents.xhtml').match(/<details open="open"/g) || []).length, 3);
  assert.match(epub.xml('synopsis.xhtml'), /color: red/);
  assert.match(epub.xml('synopsis.xhtml'), /images\/img1\.png/);
  assert.match(epub.xml('chapter1.xhtml'), /images\/img1\.png/);
  assert.match(epub.xml('chapter3.xhtml'), /images\/img1\.png/);
  assert.match(epub.xml('chapter3.xhtml'), /\[图片下载失败\]外鏈圖後的文字。/);
  // Check the actual ZIP after both image resolution and the image-free path.
  const margins = await page.evaluate(files => files.map(xml => {
    const body = new DOMParser().parseFromString(xml, 'application/xhtml+xml').querySelector('.chapter');
    return [...body.querySelectorAll('p')].map(p => p.style.marginBottom);
  }), [1,2,3,4].map(i => epub.xml('chapter' + i + '.xhtml')));
  for (const values of margins) {
    assert.equal(parseFloat(values.at(-1)), 0);
    assert(values.slice(0,-1).every(value => value === ''));
  }
  assert.equal(requests.get('/images/shared.png'), 1);
  assert.deepEqual(await page.evaluate(() => window.fixtureImageRequests),
    [null, 'bytes=0-4194303', null, 'bytes=0-4194303'].map(range => ({ url: 'https://art.invalid/fail.png', anonymous: true, range })));
  assert.equal(new Set(playOrder.map(point => point[0])).size, playOrder.length);
  for (const href of new Set(playOrder.map(point => point[2]))) {
    assert.equal(new Set(playOrder.filter(point => point[2] === href).map(point => point[1])).size, 1);
  }
  await page.emulateMedia({ colorScheme:'dark' });
  await page.waitForSelector('html[data-esj-managed]');
  const dark = openEpub(await download(page, 'epub'));
  for (const id of ['synopsis','contents','chapter1','chapter2','chapter3','chapter4']) {
    assert.equal(dark.xml(id + '.xhtml'), epub.xml(id + '.xhtml'));
  }
  await checkRichExport(t);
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
  const section = { title:'1' }, inner = { title:'1' }, deep = { title:'2' };
  const risk = (...paths) => needsNcxOnly(buildEpubNavigation(paths.map((sections, i) => ({ sections, href:String(i) }))));
  assert(!risk() && !risk([section],[section],[]) && !risk([section,inner],[]) && !risk([section,inner,deep],[]));
  assert(risk([section,inner],[section,deep]) && risk([section,inner,deep],[section,inner]));
  assert(!risk([section,inner,deep])); // range cut before the return

  const raw = await readFile(new URL('fixtures/detail.html', import.meta.url), 'utf8');
  const sample = raw.replace('<div class="description">','<div class="description"><details><summary>說明</summary>附註</details>')
    .replace('<div id="chapterList">','<div id="chapterList"><details open><summary>外層</summary>')
    .replace('第三章：歸途</a></details>', '第三章：歸途</a></details></details>');
  let baseline, plain;
  for (const [appleBooksToc,randomSuffix] of [[false,false],[false,true],[true,false],[true,true]]) {
    const placeholders = appleBooksToc && randomSuffix;
    const appleBooksFoldPagination = appleBooksToc !== randomSuffix;
    const { page: reader } = await checkout(t, { candidate:true, preferences:{
      appleBooksToc, appleBooksFoldPagination, randomSuffix, embedContents:!randomSuffix, fontMode: placeholders ? 'skip' : 'optimize' },
      init: () => {
        const random = crypto.getRandomValues.bind(crypto);
        window.suffixCalls = 0;
        crypto.getRandomValues = bytes => {
          if (bytes.length !== 3) return random(bytes);
          bytes.set([0,++window.suffixCalls,255]);
          return bytes;
        };
      },
      async respond(route,url) {
        if (placeholders && url.pathname === chapterPath(101)) {
          await route.fulfill({ contentType:'text/html;charset=utf-8', body:fontSamples.ttf });
          return true;
        }
        if (placeholders && url.pathname === chapterPath(102)) {
          await route.fulfill({ status:404, body:'removed' });
          return true;
        }
        if (url.pathname !== bookPath) return;
        await route.fulfill({ contentType:'text/html;charset=utf-8', body:sample });
        return true;
      }
    });
    await openExport(reader);
    const names = [];
    reader.on('download', file => names.push(file.suggestedFilename()));
    const path = await download(reader, 'epub');
    const zip = openEpub(path);
    const tails = appleBooksFoldPagination ? (randomSuffix ? ['synopsis'] : ['synopsis','contents']) : [];
    const data = await inspectEpub(reader, zip, appleBooksToc, tails);
    if (!randomSuffix) {
      const files = ['synopsis','contents','chapter1'].map(id => zip.xml(id + '.xhtml').replace('\n' + foldTail, ''));
      plain ??= files;
      assert.deepEqual(files, plain);
    }
    const opf = zip.xml('package.opf');
    assert.match(opf, /<package [^>]*version="3.0"/);
    assert.match(opf, /<spine toc="ncx">/);
    assert(data.manifest.includes('toc.ncx'));
    assert.equal(data.manifest.includes('navigation.xhtml'), !appleBooksToc);
    assert.equal(opf.includes('properties="nav"'), !appleBooksToc);
    assert.equal(!!data.contents, !randomSuffix);
    assert.deepEqual(data.manifest.toSorted(), zip.entries.filter(p => p.startsWith('OEBPS/') && !p.endsWith('.opf'))
      .map(p => p.slice(6)).toSorted());
    if (!appleBooksToc) assert.deepEqual(data.tree, data.ncx);
    const parent = data.ncx.at(-1);
    assert.equal(parent[1], parent[2][0][1]);
    assert.deepEqual(parent[2].map(x => x[0]), ['同名篇','同名篇']);
    baseline ??= parent;
    assert.deepEqual(parent, baseline);
    if (placeholders) {
      assert.match(zip.xml('chapter1.xhtml'), /按设置跳过混淆章节/);
      assert.match(zip.xml('chapter3.xhtml'), /HTTP 404/);
    }
    assert.match(zip.xml('chapter4.xhtml'), /這是最後一章/);
    const name = '測試書：雲端地圖';
    assert.equal(data.title, name);
    assert.equal(names[0], name + (randomSuffix ? '_0001ff' : '') + '.epub');
    if (appleBooksToc && !randomSuffix) {
      // This opt-in negative control must fail only because EPUB 3 requires a NAV.
      const entry = {};
      const directory = await mkdtemp(join(tmpdir(), 'esj-offline-j1-'));
      t.after(() => rm(directory, { recursive:true, force:true }));
      const file = join(directory, 'J1.epub');
      await copyFile(path, file);
      const issue = await checkEpubCompliance(file, entry);
      const observation = { j1: { ...issue, ...entry.details } };
      t.diagnostic(JSON.stringify(observation));
      if (process.env.ESJ_OFFLINE_QUALITY_EPUB) {
        await writeFile(process.env.ESJ_OFFLINE_QUALITY_EPUB + '.j1.json', JSON.stringify(observation));
      }
      assert.equal(issue?.status, 'FAIL');
      assert.deepEqual(entry.details.counts, { fatal:0, error:1, warning:0 });
      assert.equal(entry.details.findings.length, 1);
      const [finding] = entry.details.findings;
      assert(finding.missingNav && finding.locations[0].path === 'OEBPS/package.opf');
    }
    if (appleBooksToc) {
      await returnToDownloadSettings(reader);
      await exportField(reader, '[name=end]').fill('1');
      const short = openEpub(await download(reader,'epub'));
      assert(short.entries.includes('OEBPS/navigation.xhtml'));
      assert.equal(names[1], name + (randomSuffix ? '_0002ff' : '') + '.epub');
    }
    assert.equal(await reader.evaluate(() => window.suffixCalls), randomSuffix ? names.length : 0);
  }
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
  const tail = await page.evaluate(async xml => {
    const { chapterHtml } = await import('/__src/export/epub/chapter.js');
    const parse = html => new DOMParser().parseFromString(html, 'text/html').body.firstElementChild;
    const direct = parse(xml);
    const nested = parse('<div class="chapter" lang="zh-Hant" style="font-variant:normal">' +
      '<div><p style="margin-bottom:2em">早段</p></div><article><section><blockquote style="margin-bottom:3em">' +
      '<p style="margin:1em 2em .48em 4em !important;line-height:1.6;color:red"><span>末段</span>' +
      '<a href="#note"><strong>註</strong></a><ruby>字<rt>じ</rt></ruby></p></blockquote></section></article><p><br></p></div>');
    const first = chapterHtml(nested, true, true);
    const output = parse(first);
    const p = output.querySelector('blockquote > p');
    const css = p.style;
    const stops = ['尾文', '<img alt="end">', '<hr>', '<a id="note"></a>', '<p><img alt="end"></p>',
      '<table><tbody><tr><td><p>表</p></td></tr></tbody></table>', '<ul><li><p>項</p></li></ul>', '<aside><p>尾</p></aside>'];
    const untouched = stops.every(end => {
      const src = parse('<div class="chapter"><p style="margin-bottom:1em">保留</p>' + end + '</div>');
      const before = src.innerHTML;
      return parse(chapterHtml(src)).innerHTML === before;
    });
    return {
      direct: [direct.className, ...[...direct.childNodes].map(el => el.nodeName), direct.lastChild.textContent,
        parseFloat(direct.lastChild.style.marginBottom)],
      margins: [output.querySelector('p').style.marginBottom, p.parentElement.style.marginBottom,
        css.marginTop, css.marginRight, parseFloat(css.marginBottom), css.marginLeft, css.getPropertyPriority('margin-bottom')],
      inline: [css.lineHeight, css.color, p.querySelector('span').textContent, p.querySelector('a strong').textContent,
        p.querySelector('ruby rt').textContent, output.lang, output.style.fontVariant, output.querySelectorAll('p').length],
      untouched, stable: first === chapterHtml(output, false, true)
    };
  }, chapters[2]);
  assert.deepEqual(tail.direct, ['chapter','HR','P','這是最後一章。 😀',0]);
  assert.deepEqual(tail.margins, ['2em','3em','1em','2em',0,'4em','important']);
  assert.deepEqual(tail.inline, ['1.6','red','末段','註','じ','zh-Hant','normal',2]);
  assert(tail.untouched && tail.stable);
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

  const dirty = '卷\u0001\u000b &amp; &lt;標題&gt; 𠮷😀';
  const detail = (await readFile(new URL('fixtures/detail.html',import.meta.url),'utf8'))
    .replaceAll('同名篇', dirty).replace('第一章：雲端', dirty)
    .replace('data-src="/images/shared.png" alt="metadata-alt">', 'data-src="images/rel.png" alt="metadata-alt"><p style="margin:1em 2em;color:red"><span>簡介末段</span></p>');
  const requested = [];
  const { page: images } = await checkout(t, { candidate:true, async respond(route,url) {
    if (url.pathname.endsWith('/images/rel.png')) {
      requested.push(url.pathname + url.search);
      await route.fulfill({ contentType:'image/png', body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNQMHAAIgYIBQAPTgJB4qnmPgAAAABJRU5ErkJggg==','base64') });
    } else {
      const body = url.pathname === bookPath ? detail : url.pathname === chapterPath(101) ?
        '<div class="forum-content"><p>正文</p><img data-src="images/rel.png?q=2"><img src="/forum/9001/images/rel.png?q=2">' +
        '<img src="' + origin + '/forum/9001/images/rel.png?q=2"></div>' : null;
      if (!body) return;
      await route.fulfill({ contentType:'text/html;charset=utf-8', body });
    }
    return true;
  } });
  await openExport(images);
  await exportField(images, '[name=end]').fill('1');
  for (const name of ['title','author']) await exportField(images,'[name=' + name + ']').fill('卷\u0001\u000b & <標題> 𠮷😀');
  const zip = openEpub(await download(images,'epub'));
  const data = await inspectEpub(images, zip);
  assert.equal(data.title,'卷 & <標題> 𠮷😀');
  assert.equal(data.description, '雲端 & 地圖 😀\n\n第二段\n——\n跨越山嶺 <入口> (^_^)\n\n簡介末段');
  assert.deepEqual(await images.evaluate(([intro, chapter]) => {
    const parse = xml => new DOMParser().parseFromString(xml, 'application/xhtml+xml');
    const last = parse(intro).querySelector('.chapter div > p:last-child');
    return [last.textContent, last.style.marginTop, last.style.marginLeft, parseFloat(last.style.marginBottom),
      last.style.color, parse(chapter).querySelector('.chapter p').style.marginBottom];
  }, [zip.xml('synopsis.xhtml'), zip.xml('chapter1.xhtml')]), ['簡介末段','1em','2em',0,'red','']);
  for (const file of ['package.opf','cover.xhtml','navigation.xhtml','contents.xhtml','toc.ncx','chapter1.xhtml']) {
    assert.match(zip.xml(file), /卷 &amp; &lt;標題&gt; 𠮷😀/);
    assert.doesNotMatch(zip.xml(file), /&amp;amp;|&amp;lt;|[\u0001\u000b]/);
  }
  assert.match(zip.xml('package.opf'), /<dc:creator[^>]*>卷 &amp; &lt;標題&gt; 𠮷😀/);
  assert.deepEqual(requested.sort(), ['/detail/images/rel.png','/forum/9001/images/rel.png?q=2']);
  const sources = file => [...zip.xml(file).matchAll(/src="(images\/img\d+\.png)"/g)].map(m => m[1]);
  const [intro] = sources('synopsis.xhtml');
  const body = sources('chapter1.xhtml');
  assert.equal(body.length,3);
  assert.equal(new Set(body).size,1);
  assert.notEqual(intro,body[0]);
  for (const path of [intro,body[0]]) assert.equal(zip.entry('OEBPS/' + path).toString('ascii',1,4),'PNG');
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
          resolve(Object.defineProperty(new Response('<div class="forum-content">' + '雲圖測試軟體'.repeat(15) + '</div>'), 'url', { value:url }));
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

  const mixed = (await readFile(new URL('fixtures/detail.html', import.meta.url), 'utf8'))
    .replace('/forum/9001/101.html','../forum/9001/101.html?from=test#sample')
    .replace('https://www.esjzone.cc/forum/9001/102.html#note','http://www.esjzone.cc/forum/9001/102.html?from=test#sample')
    .replace('<div id="chapterList">','<div id="chapterList"><a href="https://outside.invalid/forum/9001/2.html">舊譯</a>' +
      '<a href="https://account:pass@esjzone.one/forum/9001/3.html">錯誤</a>');
  // Chromium emits request events even for blocked redirect attempts. Count actual deliveries.
  const deliveries = [];
  const target = createServer((req, res) => { deliveries.push(req.url); res.end('foreign'); });
  await new Promise(resolve => target.listen(0, '127.0.0.1', resolve));
  t.after(() => target.close());
  const external = 'http://127.0.0.1:' + target.address().port + '/forum/9001/2.html';
  const isolated = await launchBrowser('chromium', true);
  t.after(() => isolated.close());
  const { page: safe, requests: hits } = await fixturePage(t, isolated, { candidate:true,
    async respond(route,url) {
      if (url.pathname === bookPath) await route.fulfill({ contentType:'text/html;charset=utf-8', body:mixed });
      else if (url.pathname === chapterPath(101)) await route.fulfill({ status:302, headers:{ location:external } });
      else if (url.pathname === failed) {
        assert.equal(url.search,'?from=test');
        await route.fulfill({ status:404, body:'removed' });
      } else if (url.pathname === chapterPath(104)) {
        await route.fulfill({ status:200, contentType:'text/html', body:'<div class="forum-content"><div id="oops">removed</div></div>' });
      } else return;
      return true;
    },
    init: () => {
      const timer = window.setTimeout;
      window.setTimeout = (fn, ms, ...args) => timer(fn, [1500,3000].includes(ms) ? 1 : ms, ...args);
    }
  });

  // Only the loopback counter may bypass the synthetic fixture router.
  const loopback = new URL(external).origin;
  await safe.route(loopback + '/**', route => route.continue());
  await safe.context().setOffline(false);
  await safe.context().grantPermissions(['local-network-access'], { origin });
  safe.on('requestfailed', request => {
    if (request.url() === loopback + '/probe') t.diagnostic(request.failure().errorText);
  });
  await openExport(safe, bookPath + '?from=test#sample');
  await safe.evaluate(host => fetch(host + '/probe', { mode:'no-cors', credentials:'omit' }).then(() => true), loopback);
  const observed = await safe.evaluate(async external => {
    const { collectChapters, readOriginalDetail } = await import('/__src/site/catalog.js');
    const { fetchChapter } = await import('/__src/site/chapters.js');
    const { detectOriginalScript } = await import('/__src/conversion/detect.js');
    const { chapters, extras } = collectChapters();
    const directory = await readOriginalDetail();
    const state = await fetchChapter({ url:'/forum/9001/104.html' }).catch(e => e.state);
    const sample = await detectOriginalScript([{ url:external }, chapters[0]], task => task());
    return [chapters.map(ch => ch.url), extras.length, directory.chapters.size, state, sample];
  },external);
  assert.deepEqual(observed, [[101,102,103].map(id => origin + chapterPath(id) + (id === 103 ? '' : '?from=test')),
    1,4,'restricted','originalUnknown']);
  assert.equal(hits.get(chapterPath(104)),1);
  const txt = await readBomTxt(await download(safe,'txt'));
  const file = openEpub(await download(safe,'epub'));
  const failure = file.xml('chapter3.xhtml');
  for (const output of [txt, failure, file.xml('chapter1.xhtml')]) {
    assert.doesNotMatch(output,/from=test|#sample|outside\.invalid|account:pass|舊譯/);
  }
  assert(txt.includes('来源：' + origin + bookPath));
  for (const output of [txt,failure]) assert(output.includes('HTTP 404 ' + origin + failed + ']'));
  assert.match(file.xml('chapter4.xhtml'), /這是最後一章/);
  assert.match(file.xml('chapter1.xhtml'), /抓取失败/);
  assert.deepEqual(deliveries,['/probe']);
  assert(!hits.has(external));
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

async function appearanceReplay(t) {
  const html = (await fixture('appearance')).replace('<head>', `<head><script>
    queueMicrotask(() => { window.beforeBody = [!!document.body, getComputedStyle(document.documentElement).backgroundColor]; });
    </script>`);
  async function respond(route,url) {
    if (url.origin !== origin) return;
    if (url.pathname === '/assets/img/user-cover-img.jpg') {
      await route.fulfill({ status:204 });
      return true;
    }
    if (url.pathname !== bookPath) return;
    await route.fulfill({ contentType:'text/html;charset=utf-8', body:html });
    return true;
  }
  const { page } = await checkout(t, { candidate:true, duplicate:true, clock:true, hasTouch:true,
    init: () => {
      window.PageRevealEvent = undefined;
      localStorage.setItem('esj-helper-appearance', JSON.stringify({ appearanceMode:'dark', appearanceDepth:'gray', appearanceTransition:true,
        appearanceStart:'19:00', appearanceEnd:'06:00' }));
      window.pref = new Promise(resolve => { window.confirmTheme = resolve; });
      window.GM = { getValue:key => key === 'esj-helper-preferences' ? window.pref : null, setValue() {} };
      window.GM_getValue = () => '{"appearanceMode":"site"}';
      window.GM_setValue = () => {};
    },
    respond,
  });
  await page.setViewportSize({ width:390, height:844 });
  await page.goto(origin + bookPath);
  const css = (selector, key = 'color') => page.locator(selector).first().evaluate((el,k) => getComputedStyle(el)[k], key);
  const bg = selector => css(selector, 'backgroundColor');
  const colors = page.locator('.customizer-color-switch');
  const rich = () => page.locator('#chapterList').innerHTML();
  const original = await rich();
  const swatches = await colors.locator('a').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).backgroundColor));
  assert.deepEqual(swatches, ['rgb(255, 255, 255)', 'rgb(24, 26, 27)', 'rgb(60, 60, 60)', 'rgb(172, 214, 255)',
    'rgb(179, 217, 217)', 'rgb(218, 177, 213)', 'rgb(208, 208, 208)']);
  assert.equal(await css('.customizer-color-switch','opacity'), '0.42');
  assert.equal(await css('.customizer-color-switch','filter'), 'none');
  await page.evaluate(() => document.body.classList.add('offcanvas-open'));
  assert.equal(await css('.site-backdrop','opacity'), '0.2');
  assert.deepEqual(await page.evaluate(() => beforeBody), [false,'rgb(54, 57, 60)']);
  assert.equal(await page.locator('#esj-appearance').count(), 1);
  assert.equal(await page.locator('style#esj-appearance-transition').count(), 0);
  await page.clock.fastForward(31 * 60000);
  assert.equal(await bg('body'), 'rgb(54, 57, 60)');
  assert.equal(await colors.getAttribute('aria-disabled'), 'true');
  assert.match(await page.locator('.esj-managed-note').evaluate(el => el.shadowRoot.textContent), /已由外觀選項接管/);
  assert.equal(await colors.locator('a').evaluateAll(nodes => nodes.some(a => { a.focus(); return a.matches(':focus'); })), false);
  await page.evaluate(() => confirmTheme(JSON.stringify({ appearanceMode:'dark', appearanceDepth:'standard' })));
  await page.waitForSelector('html[data-esj-dark=standard]');
  assert.equal(await bg('.offcanvas-wrapper'), 'rgb(24, 26, 27)');
  assert.equal(await bg('.site-backdrop'), 'rgb(24, 26, 27)');
  for (const selector of ['.widget-title h3','.card-title>a','.user-data h4']) {
    assert.equal(await css(selector), 'rgb(225, 229, 232)', selector);
  }
  for (const selector of ['#HoverTreeScroll .linktit','.widget-title .text-right>a','.card-ep>a']) {
    assert.equal(await css(selector), 'rgb(136, 204, 235)', selector);
  }
  assert.equal(await css('.user-data span'), 'rgb(178, 188, 197)');
  assert.equal(await css('.avatar-photo','borderTopColor'), 'rgb(70, 78, 84)');
  assert.equal(await css('.avatar-photo','filter'), 'none');
  assert.match(await css('.user-cover','backgroundImage'), /^repeating-linear-gradient/);
  const cover = page.locator('.user-cover');
  const stock = await cover.getAttribute('style');
  await cover.evaluate(el => { el.style.backgroundImage = 'linear-gradient(red, blue)'; });
  assert.match(await css('.user-cover','backgroundImage'), /^linear-gradient/);
  await cover.evaluate((el,style) => el.setAttribute('style',style), stock);
  assert.equal(await bg('.bootstrap-tagsinput'), 'rgb(41, 45, 47)');
  assert.equal(await css('.bootstrap-tagsinput','borderTopColor'), 'rgb(70, 81, 90)');
  assert.equal(await bg('.bootstrap-tagsinput input'), 'rgba(0, 0, 0, 0)');
  await page.locator('#blocked').fill('測試項');
  assert.equal(await page.locator('#blocked').inputValue(), '測試項');
  assert.equal(await css('.bootstrap-tagsinput','borderTopColor'), 'rgb(136, 204, 235)');
  for (const selector of ['.second-toolbar','.fr-element','.fr-dropdown-content']) {
    assert.equal(await bg(selector), 'rgb(36, 39, 40)', selector);
  }
  assert.equal(await css('.fr-separator','backgroundColor'), 'rgb(70, 78, 84)');
  assert.equal(await css('.form-edit hr','borderTopColor'), 'rgb(70, 78, 84)');
  assert.equal(await css('.nav-tabs .nav-link.active','borderBottomColor'), 'rgb(36, 72, 90)');
  assert.equal(await bg('.btn-sort'), 'rgb(41, 45, 47)');
  assert.equal(await css('.btn-prev','borderTopColor'), 'rgb(70, 81, 90)');
  assert.equal(await css('.btn-next'), 'rgb(178, 188, 197)');
  assert.equal(await bg('.description .card'), 'rgb(85, 57, 130)');
  assert.equal(await css('.description .card a'), 'rgb(255, 208, 128)');
  assert.equal(await css('.forum-content blockquote h3'), 'rgb(255, 208, 128)');
  assert.equal(await bg('.fr-toolbar'), 'rgb(36, 39, 40)');
  assert.equal(await css('.fr-element b'), 'rgb(251, 160, 38)');
  assert.equal(await bg('.fr-color-set span'), 'rgb(147, 101, 184)');
  assert.equal(await css('.btn-danger:disabled'), 'rgb(178, 188, 197)');
  assert.equal(await css('.book-detail .btn-danger'), 'rgb(255, 175, 185)');
  for (const key of ['.btn-send','.btn-modify']) assert.equal(await css(key), 'rgb(136, 204, 235)');
  assert.equal(await css('input[type=submit]'), 'rgb(159, 220, 189)');
  assert.equal(await bg('#esj-download-trigger'), 'rgba(0, 0, 0, 0)');
  assert.equal(await css('#esj-download-trigger'), 'rgb(159, 220, 189)');
  assert.equal(await css('#esj-download-trigger','borderTopColor'), 'rgb(159, 220, 189)');
  assert.equal(await bg('#chapterList .active'), 'rgb(36, 72, 90)');
  const palette = {
    gray: ['61, 66, 70', '72, 77, 81', '242, 244, 245', '204, 214, 223', '166, 221, 247', '99, 107, 114', '228, 243, 251', '166, 223, 194'],
    standard: ['36, 39, 40', '41, 45, 47', '225, 229, 232', '178, 188, 197', '136, 204, 235', '70, 78, 84', '227, 243, 251', '159, 220, 189'],
    black: ['17, 20, 23', '26, 30, 33', '225, 229, 232', '170, 182, 191', '136, 204, 235', '52, 61, 69', '225, 243, 254', '156, 220, 191'],
  };
  async function verifyDynamicColors(depth, nativeTable = 'rgba(0, 0, 0, 0)') {
    const [panel,control,text,,link,edge] = (palette[depth] ?? []).map(value => 'rgb(' + value + ')');
    const mask = await page.locator('#create-book-loading').evaluate(template => {
      const overlay = template.content.firstElementChild.cloneNode(true);
      document.body.append(overlay);
      const frame = getComputedStyle(overlay);
      const box = getComputedStyle(overlay.querySelector('.mloading-bar'));
      const label = getComputedStyle(overlay.querySelector('.mloading-text'));
      const icon = getComputedStyle(overlay.querySelector('.mloading-icon'));
      const first = [frame.backgroundColor,box.backgroundColor,box.color,label.color,frame.display,frame.position,frame.zIndex,icon.display];
      overlay.classList.remove('mloading-mask');
      const unmasked = frame.backgroundColor;
      overlay.classList.remove('active');
      const closed = frame.display;
      overlay.remove();
      return [...first,unmasked,closed];
    });
    const nativeLabel = 'rgb(153, 153, 153)';
    assert.deepEqual(mask, [depth ? 'rgba(0, 0, 0, 0.62)' : 'rgba(233, 233, 232, 0.75)', panel ?? 'rgb(255, 255, 255)',
      text ?? nativeLabel,text ?? nativeLabel,'block','fixed','1600','inline','rgba(233, 233, 232, 0)','none'], 'mLoading on insertion and close');

    await page.locator('#create-book-form').evaluate(template => {
      setTimeout(() => document.body.append(template.content.cloneNode(true)), 20);
    });
    await page.clock.fastForward(20);
    const wells = await page.locator('#createBook #detail').evaluate(detail => {
      const group = detail.querySelector('.form-group-row');
      group.after(group.cloneNode(true));
      return [...detail.querySelectorAll('.well')].map(well => {
        const style = getComputedStyle(well);
        return [style.backgroundColor,style.borderTopColor,style.borderRadius,style.padding,
          ...[...well.querySelectorAll('input')].map(input => getComputedStyle(input).backgroundColor)];
      });
    });
    const well = [panel ?? 'rgb(245, 245, 245)',edge ?? 'rgb(221, 230, 233)','15px','10px 19px',
      control ?? 'rgb(255, 255, 255)',control ?? 'rgb(255, 255, 255)'];
    assert.deepEqual(wells, [well,well], 'initial and added link groups');
    await page.locator('#createBook').evaluate(el => el.remove());

    const loading = page.locator('.fixed-table-loading');
    assert.equal(await loading.textContent(), 'Loading, please wait...');
    assert(await loading.isVisible());
    assert.deepEqual(await Promise.all([
      bg('.fixed-table-container'),bg('.fixed-table-loading'),bg('.fixed-table-pagination'),bg('#dataTable tbody'),
    ]), [panel ?? 'rgb(255, 255, 255)',panel ?? 'rgb(255, 255, 255)',panel ?? nativeTable,panel ?? nativeTable],
      'Bootstrap Table container, loading, pagination and tbody surfaces');
    if (depth) {
      assert.equal(await css('.fixed-table-loading'), text);
      assert.equal(await css('.fixed-table-pagination'), text);
      assert.equal(await css('.fixed-table-container','borderTopColor'), edge);
    }
    await loading.evaluate(el => { el.style.display = 'none'; });
    assert(await loading.isHidden());
    assert(await page.locator('.no-records-found').isVisible());
    assert(await page.locator('.fixed-table-pagination').isHidden());
    assert.equal(await css('.fixed-table-body','overflowX'), 'auto');
    await loading.evaluate(el => { el.style.display = 'block'; });

    assert.equal(await css('a[href="#board-title"]'), link ?? 'rgb(13, 169, 239)');
    assert.equal(await css('a[href="#board-color"]'), 'rgb(149, 96, 50)');
  }
  async function verifyPanels(panel, emptyCell = panel, ink) {
    // Replay both the site's frame and the archived wrapper with the same native ID.
    const frames = await page.locator('#details').evaluate((frame,checkInk) => {
      const read = () => [getComputedStyle(frame).backgroundColor,
        ...(checkInk ? [getComputedStyle(frame.querySelector('.description>p')).color] : [])];
      const plain = read();
      const archive = document.createElement('div');
      archive.className = 'description';
      frame.before(archive);
      archive.append(frame);
      const wrapped = read();
      archive.before(frame);
      archive.remove();
      return [...plain,...wrapped];
    },Boolean(ink));
    const synopsis = ink ? [panel,ink,panel,ink] : [panel,panel];
    assert.deepEqual([...frames, await bg('#member-tables'), await bg('#member-tables th'), await bg('#member-tables td[colspan]')],
      [...synopsis,emptyCell,emptyCell,emptyCell], 'synopsis frames and explicit white table surfaces');
  }
  async function verifyReadingColors(depth) {
    const [panel,control,text,muted,link,edge,selected,success] = palette[depth].map(value => 'rgb(' + value + ')');
    await verifyPanels(panel,panel,text);
    for (const [selector,property,expected] of [
      ['#details .description>p','color',text], ['.author-announcement p','color',text],
      ['#member-tables th','color',text], ['#member-tables td[colspan]','color',text],
      ['#member-tables td[colspan]','borderTopColor',edge], ['#member-tables .table-striped thead th','backgroundColor',panel],
      ['#member-tables .table-striped tbody tr:first-child','backgroundColor',control],
      ['#member-tables .table-striped tbody tr:nth-child(2) td','backgroundColor','rgba(0, 0, 0, 0)'],
      ['#member-tables .table-success td','backgroundColor','rgb(195, 230, 203)'],
      ['#member-tables .table-success td','color','rgb(55, 66, 80)'],
      ['#chapterList a[href="#test"]>p','color',text], ['#chapterList a[href$="/101.html"]','color',text],
      ['#chapterList li>a','color',text], ['#chapterList a[href="#extra"]>p','color',text],
      ['#chapterList .active','color',selected], ['.comment-text','color',text],
      ['.reply-quote','backgroundColor',control], ['.reply-quote blockquote','backgroundColor',control],
      ['.reply-quote p','color',text], ['.forum-content p','color',text],
      ['section.container h2','color',text], ['#reply','color',text],
      ['.page-title','borderBottomColor',edge], ['.card-img-tiles','borderBottomColor',edge],
      ['.form-edit .fr-newline','backgroundColor',edge], ['.commentEditor .fr-newline','backgroundColor',edge],
      ['.description>p a','color',link], ['.reply-quote a','color',link], ['.forum-content p a','color',link],
      ['.single-post-meta a','color',link], ['.col-xl-9 .sp-buttons a.m-l-5','color',link],
    ]) assert.equal(await css(selector,property), expected, selector + ' ' + property);
    assert.equal(await page.locator('.reply-quote p').first().evaluate(el => getComputedStyle(el,'::before').color), muted);
    assert.equal(await css('a[href="#test"]>p','fontSize'), '19px');
    assert.equal(await css('a[href="#authored"]>p'), 'rgb(255, 208, 128)');
    assert.equal(await css('.comment-text span'), 'rgb(0, 168, 133)');
    assert.equal(await bg('.forum-content blockquote'), 'rgb(62, 83, 35)');
    assert.equal(await css('.card-img-tiles img','filter'), 'none');
    assert.equal(await css('.card-img-tiles img','height'), '60px');
    assert.equal(await css('#esj-download-trigger'), success);
    assert.equal(await css('#esj-download-trigger','borderTopColor'), success);
    assert.equal(await bg('#details table'), 'rgb(85, 57, 130)');
    assert.equal(await css('#details table td'), 'rgb(255, 208, 128)');
  }
  await verifyPanels('rgb(36, 39, 40)', 'rgb(36, 39, 40)', 'rgb(225, 229, 232)');
  const oldTranslation = page.locator('#details details');
  await oldTranslation.locator('summary').tap();
  assert(await oldTranslation.evaluate(el => el.open));
  assert.equal(await bg('#details'), 'rgb(36, 39, 40)');
  assert.equal(await bg('a[href="#author-button"]'), 'rgb(33, 109, 100)');
  assert.equal(await css('a[href="#author-button"]'), 'rgb(255, 255, 255)');
  assert.equal(await bg('.author-announcement'), 'rgba(57, 133, 121, 0.067)');
  assert.equal(await css('.author-announcement a'), 'rgb(33, 109, 100)');
  assert.equal(await css('.author-note'), 'rgb(149, 96, 50)');
  assert.equal(await css('.author-note','fontSize'), '14px');
  assert.equal(await oldTranslation.locator('img').getAttribute('src'), '/images/cover.png');
  await oldTranslation.locator('summary').tap();
  assert(!(await oldTranslation.evaluate(el => el.open)));
  assert.equal(await css('#member-tables','overflowX'), 'auto');
  assert.equal(await page.locator('#member-tables td[colspan]').getAttribute('colspan'), '2');
  const groups = page.locator('#chapterList details');
  const firstGroup = groups.nth(0), secondGroup = groups.nth(1);
  const summary = secondGroup.locator('summary');
  assert.equal(await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches), false);
  await page.locator('a[href="#sidebar"]').tap();
  assert.match(page.url(), /#sidebar$/);
  assert.equal(await css('a[href="#sidebar"]'), 'rgb(225, 229, 232)');
  assert.equal(await css('.offcanvas-menu li.active a span'), 'rgb(136, 204, 235)');
  await firstGroup.locator('summary').tap();
  await summary.tap();
  assert.equal(await firstGroup.evaluate(el => el.open), false);
  assert.equal(await secondGroup.evaluate(el => el.open), true);
  assert.equal(await css('#chapterList details:nth-of-type(2)>summary'), 'rgb(225, 229, 232)');
  // Some mobile engines retain :hover after tapping. Exercise that pseudo-state
  // on the coarse pointer context as well as the real taps above.
  await summary.hover();
  assert(await summary.evaluate(el => el.matches(':hover')));
  assert.equal(await css('#chapterList details:nth-of-type(2)>summary'), 'rgb(225, 229, 232)');
  await page.locator('a[href="#extra"]>p').hover();
  assert.equal(await bg('a[href="#extra"]>p'), 'rgba(0, 0, 0, 0)');
  await summary.tap();
  await firstGroup.locator('summary').tap();
  assert.equal(await rich(), original);
  const set = async (appearanceMode, appearanceDepth = 'black') => {
    await page.evaluate(p => {
      window.pref = JSON.stringify(p);
      document.dispatchEvent(new Event('visibilitychange'));
    }, { appearanceMode, appearanceDepth });
    await page.waitForSelector(appearanceMode === 'site' ? 'html:not([data-esj-managed])' : 'html[data-esj-managed][data-esj-dark=' + appearanceDepth + ']');
  };
  for (const [mode,depth] of [['dark','gray'],['dark','standard'],['dark','black'],['site']]) {
    await set(mode,depth);
    const expected = { gray:'rgb(54, 57, 60)', standard:'rgb(24, 26, 27)', black:'rgb(7, 8, 9)' };
    if (depth) {
      assert.equal(await bg('body'), expected[depth]);
      assert.equal(await bg('.site-backdrop'), expected[depth]);
      await verifyReadingColors(depth);
    }
    await verifyDynamicColors(depth);
    assert.equal(await css('summary span'), 'rgb(0, 168, 133)');
    assert.equal(await css('summary span','fontSize'), '18px');
    assert.equal(await bg('p.non'), 'rgb(85, 57, 130)');
    assert.match(await css('#chapterList hr','backgroundImage'), /linear-gradient/);
    assert.equal(await rich(), original);
  }
  assert.equal(await colors.getAttribute('aria-disabled'), 'false');
  assert.equal(await css('.customizer-color-switch','opacity'), '1');
  assert.deepEqual(await colors.locator('a').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).backgroundColor)), swatches);
  assert.equal(await bg('.site-backdrop'), 'rgb(255, 255, 255)');
  assert.equal(await bg('body'), 'rgb(255, 255, 255)');
  assert.equal(await bg('#esj-download-trigger'), 'rgb(79, 117, 93)');
  await verifyPanels('rgb(245, 245, 245)', 'rgb(255, 255, 255)');
  assert.equal(await bg('#member-tables .table-striped tbody tr:first-child'), 'rgb(245, 245, 245)');
  assert.equal(await bg('.reply-quote'), 'rgb(236, 236, 236)');
  assert.equal(await css('.page-title','borderBottomColor'), 'rgb(225, 231, 236)');
  // Cross a minute boundary without waiting for real time. A hidden tab
  // reconciles with local wall time when it becomes visible again.
  await page.clock.setSystemTime(new Date(await page.evaluate(() => +new Date(2026,0,1,18,59,50))));
  await page.evaluate(() => {
    window.pref = JSON.stringify({ appearanceMode:'clock' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.locator('html').getAttribute('data-esj-dark'), null);
  await page.clock.fastForward(11000);
  assert.equal(await page.locator('html').getAttribute('data-esj-dark'), 'standard');
  const hide = value => page.evaluate(value => {
    Object.defineProperty(document,'hidden',{ configurable:true, value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, value);
  await hide(true);
  await page.clock.fastForward(11 * 3600000);
  assert.equal(await page.locator('html').getAttribute('data-esj-dark'), 'standard');
  await hide(false);
  await page.waitForSelector('html:not([data-esj-dark])');
  await set('site');
  const setID = (selector, id) => page.locator(selector).evaluate((el,id) => { el.id = id; }, id);
  await setID('header.navbar','mycolor-1');
  await page.waitForSelector('html[data-esj-dark=standard]');
  await setID('.offcanvas-wrapper','mycolor-1');
  assert.equal(await bg('#esj-download-trigger'), 'rgba(0, 0, 0, 0)');
  assert.equal(await css('#esj-download-trigger','borderTopColor'), 'rgb(159, 220, 189)');
  await verifyDynamicColors(undefined,'rgb(24, 26, 27)');
  await setID('.offcanvas-wrapper','mycolor-0');
  await page.waitForSelector('html:not([data-esj-dark])');
  await setID('.offcanvas-wrapper','mycolor-6');
  await page.waitForSelector('html[data-esj-dark=standard]');
  await verifyDynamicColors(undefined,'rgb(60, 60, 60)');
  assert.equal(await bg('body'), 'rgb(255, 255, 255)');
  assert.equal(await css('.comment-text'), 'rgb(34, 34, 34)');
  assert.equal(await colors.getAttribute('aria-disabled'), 'false');
  await page.emulateMedia({ colorScheme:'dark' });
  assert.equal(await bg('body'), 'rgb(255, 255, 255)');
  await page.locator('#chapterList a[href="#test"]').tap();
  assert.match(page.url(), /#test$/);
  await showExport(page);
  assert.equal(await bg('#esj-download-dialog'), 'rgb(36, 39, 40)');
  await set('dark');
  assert.equal(await bg('#esj-download-dialog'), 'rgb(17, 20, 23)');
  assert.equal(await bg('#esj-download-panel .esj-epub'), 'rgb(60, 102, 77)');
  for (const preset of ['mycolor-1','mycolor-6']) {
    await setID('.offcanvas-wrapper',preset);
    await verifyReadingColors('black');
    await verifyDynamicColors('black');
    assert.equal(await css('#HoverTreeScroll .linktit'), 'rgb(136, 204, 235)');
    assert.equal(await css('.widget-title h3'), 'rgb(225, 229, 232)');
    assert.equal(await css('.btn-prev','borderTopColor'), 'rgb(61, 72, 82)');
    assert.equal(await css('summary span'), 'rgb(0, 168, 133)');
    assert.equal(await page.locator('.offcanvas-wrapper').getAttribute('id'), preset);
  }

  const { page: desktop } = await checkout(t, { candidate:true, preferences:{appearanceMode:'dark'}, respond });
  await desktop.goto(origin + bookPath);
  assert(await desktop.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches));
  const menuLink = desktop.locator('a[href="#sidebar"]');
  await menuLink.hover();
  assert.equal(await menuLink.evaluate(el => getComputedStyle(el).color), 'rgb(136, 204, 235)');
  const chapter = desktop.locator('a[href="#test"]>p');
  await chapter.hover();
  assert.deepEqual(await chapter.evaluate(el => [getComputedStyle(el).color,getComputedStyle(el).backgroundColor]),
    ['rgb(136, 204, 235)','rgb(45, 53, 59)']);
  const heading = desktop.locator('#chapterList summary').last();
  await desktop.keyboard.press('Tab');
  for (const target of [menuLink,heading]) {
    await target.focus();
    assert.deepEqual(await target.evaluate(el => [el.matches(':focus-visible'),getComputedStyle(el).outlineStyle]),
      [true,'solid']);
  }
  const record = desktop.locator('#member-tables .table-striped tbody tr').first();
  await record.hover();
  assert.equal(await record.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(45, 53, 59)');

  // Simulate a populated plugin response and expose its existing pagination.
  await desktop.locator('.bootstrap-table').evaluate(plugin => {
    plugin.querySelector('.fixed-table-loading').style.display = 'none';
    plugin.querySelector('#dataTable tbody').innerHTML = '<tr><td>第 1 筆</td><td>10</td></tr>' +
      '<tr class="table-success"><td>已處理</td><td>20</td></tr>';
    plugin.querySelector('.fixed-table-pagination').style.display = 'block';
  });
  const pagination = desktop.locator('.fixed-table-pagination');
  assert(await pagination.isVisible());
  const paint = locator => locator.evaluate(el => [getComputedStyle(el).backgroundColor,getComputedStyle(el).color]);
  assert.deepEqual(await paint(pagination), ['rgb(36, 39, 40)','rgb(225, 229, 232)']);
  assert.deepEqual(await paint(pagination.locator('.page-number:not(.active) a')), ['rgb(36, 39, 40)','rgb(225, 229, 232)']);
  assert.deepEqual(await paint(pagination.locator('.active a')), ['rgb(36, 72, 90)','rgb(227, 243, 251)']);
  assert.deepEqual(await paint(pagination.locator('.disabled a')), ['rgb(36, 39, 40)','rgb(178, 188, 197)']);
  await pagination.locator('a[href="#record-2"]').click();
  assert.match(desktop.url(), /#record-2$/);
  const populated = desktop.locator('#dataTable tbody tr').first();
  await populated.locator('td').first().hover();
  assert.equal(await populated.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(45, 53, 59)');
  assert.deepEqual(await paint(desktop.locator('#dataTable .table-success td').first()), ['rgb(195, 230, 203)','rgb(225, 229, 232)']);
  const title = desktop.locator('a[href="#board-title"]');
  await title.hover();
  assert.equal(await title.evaluate(el => getComputedStyle(el).color), 'rgb(136, 204, 235)');
  await desktop.keyboard.press('Tab');
  await title.focus();
  assert.deepEqual(await title.evaluate(el => [el.matches(':focus-visible'),getComputedStyle(el).color]), [true,'rgb(136, 204, 235)']);
  assert.equal(await desktop.locator('a[href="#board-action"]').evaluate(el => getComputedStyle(el).color), 'rgb(255, 175, 185)');
}

test('O22 Double initialization mounts one set of controls and the settings route restores page content', async t => {
  await appearanceReplay(t);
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
  const { page } = await checkout(t, { candidate: true, preferences:{ appleBooksFoldPagination:true } });
  await page.goto(origin + bookPath);
  await page.evaluate(() => {
    document.querySelector('#details').remove();
    const list = document.querySelector('#chapterList');
    list.prepend(list.querySelector('a')); // The selected chapter is outside all remaining folds.
    document.querySelectorAll('.widget-tags').forEach(node => node.remove());
  });
  await showExport(page);
  await exportField(page, '[name=end]').fill('1');
  const epub = openEpub(await download(page, 'epub'));
  const result = await inspectEpub(page, epub);
  assert.deepEqual(result.subjects, []);
  assert.equal(result.description, undefined);
  assert.ok(!result.spine.includes('synopsis'));
  assert.doesNotMatch(epub.xml('contents.xhtml'), /<details\b|page-break-before/);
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
      // The Ruby sample is also the chapter's final paragraph.
      original.setAttribute('style', 'margin-bottom: 0px;');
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
