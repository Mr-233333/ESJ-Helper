// No credentials, host mounts, shared caches or network. Both the candidate
// context and validator die with this container. Never print an exception.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { copyFile, readFile, stat } from 'node:fs/promises';
import { inspectChapter } from '../src/site/chapter-status.js';
import { openccData, brotliData } from '../src/platform/data-sources.js';
import { offlineBytes } from '../scripts/acceptance/test-data.mjs';
import { checkEpubCompliance } from '../scripts/acceptance/epubcheck.mjs';
import { chapterProjections, assertChapterContent, compareNavigation, epubPackage } from '../scripts/acceptance/file-quality.mjs';
import { readBomTxt } from '../scripts/acceptance/download-files.mjs';
import { origin, pathFor } from './plan.mjs';

const require = createRequire(new URL('../tests/offline/package.json', import.meta.url));
const { chromium } = require('playwright');
const { unzipSync } = require('fflate');
const simplify = require('opencc-js').Converter({ from: 'twp', to: 'cn' });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const resources = new Map();
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Reproduce only the approved consecutive range. Rebuild the nesting from
// observed catalog indices. Never mount a site page, script or event attribute.
function detail({ title, entries }) {
  let html = '', previous = [];
  for (const { href, title, path } of entries) {
    let common = 0;
    while (common < path.length && previous[common]?.index === path[common].index) common++;
    html += '</details>'.repeat(previous.length - common);
    for (const group of path.slice(common)) html += '<details open><summary>' + escape(group.label) + '</summary>';
    html += '<a href="' + href + '">' + escape(title) + '</a>';
    previous = path;
  }
  return '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"></head><body>' +
    '<header class="navbar"><div class="customizer"><div class="customizer-body"><div class="customizer-text-switch">' +
    '<button class="trans active" data-encode="0">原</button></div></div></div></header>' +
    '<div class="offcanvas-wrapper"><div class="book-detail"><h2>' + escape(title) +
    '</h2><div class="sp-buttons"></div></div><div id="chapterList">' + html + '</details>'.repeat(previous.length) +
    '</div></div></body></html>';
}

async function drive(browser, script, sample, chapters) {
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block', acceptDownloads: true });
  const selected = new Set(sample.entries.map(e => origin + e.href));
  const reads = new Set();
  let denied = false, count = 0;
  const url = origin + pathFor(sample.book);
  await page.route('**/*', async route => {
    const request = route.request(), address = request.url();
    if (request.method() === 'GET' && ++count <= 100) {
      if (address === url && request.isNavigationRequest() && count === 1) {
        return route.fulfill({ contentType: 'text/html', body: detail(sample) });
      }
      if (request.resourceType() === 'fetch' && selected.has(address)) {
        reads.add(address);
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: chapters[new URL(address).pathname] });
      }
      if (resources.has(address)) return route.fulfill({ body: resources.get(address),
        headers: { 'access-control-allow-origin': origin }, contentType: 'application/octet-stream' });
    }
    denied = true;
    await route.abort();
  });
  await page.addInitScript(({ script, font }) => {
    localStorage.setItem('esj-helper-preferences', JSON.stringify({ exportMode: 'override', script, fontMode: font,
      engine: 'opencc', idioms: true, embedContents: true, embedSynopsis: false }));
  }, sample);
  await page.addInitScript({ content: script });
  page.setDefaultTimeout(10000);
  await page.goto(url);
  await page.locator('#esj-download-trigger').click();
  const dialog = page.locator('#esj-download-dialog');
  await dialog.locator('form:not([data-original-pending]) fieldset:enabled').first().waitFor();
  assert.equal(await dialog.locator('[name=start]').inputValue(), '1');
  assert.equal(await dialog.locator('[name=end]').inputValue(), String(selected.size));
  assert.equal(await dialog.locator('[name=script]').inputValue(), sample.script);
  if (sample.script !== 'original') {
    assert(await dialog.locator('[name=engine][value=opencc]').isChecked());
    assert(await dialog.locator('[name=idioms]').isChecked());
  }
  const pending = page.waitForEvent('download', { timeout: 60000 });
  await dialog.locator('button[value=' + sample.format + ']').click();
  const file = await (await pending).path();
  assert(!denied && (await stat(file)).size < 96 * 1024 ** 2);
  assert.deepEqual(reads, selected);
  assert.equal(await dialog.locator('.esj-warning').count(), 0);
  return { file, context: page.context() };
}

async function verify(page, sample, chapters, file) {
  const convert = sample.script === 'original' ? s => s : simplify;
  const ids = sample.entries.map((_, i) => 'chapter' + (i + 1));
  const titles = sample.entries.map(e => convert(e.title));
  const raw = sample.entries.map(e => ({ source: true, url: origin + e.href, html: chapters[e.href] }));
  const fonts = await page.evaluate(raw => raw.map(({ html }) => {
    const body = new DOMParser().parseFromString(html, 'text/html').querySelector('.forum-content');
    const bindings = new Map();
    const state = window.detect(body, bindings);
    if (state === 'uncertain') throw new Error();
    for (const node of bindings.carriers ?? []) node.remove();
    body.querySelectorAll('link,style').forEach(node => node.remove());
    return { body: body.outerHTML, faces: [...bindings.values()].map(({ source, nodes }) => ({
      base64: source.slice(source.indexOf(',') + 1), fallbacks: [...nodes.values()]
    })) };
  }), raw);
  const expected = await page.evaluate(chapterProjections, { chapters: raw.map((ch, i) => ({ ...ch, html: fonts[i].body })) });
  expected.chapters.forEach((ch, i) => {
    ch.mapped = Boolean(fonts[i].faces.length);
    if (sample.kind !== 'auto') assert.equal(ch.mapped, sample.kind === 'mapped');
  });
  if (sample.format === 'txt') {
    const text = await readBomTxt(file);
    const header = [convert(sample.title), '共 ' + ids.length + ' 章', '来源：' + origin + pathFor(sample.book), '='.repeat(40)].join('\n');
    assert.equal(text, header + '\n\n' + expected.chapters.map((ch, i) => titles[i] + '\n\n' + convert(ch.txt)).join('\n\n\n'));
    return;
  }
  let bytes = 0;
  const seen = new Set();
  const zip = unzipSync(await readFile(file), { filter: item => {
    assert(!seen.has(item.name) && /^[a-zA-Z0-9._/-]+$/.test(item.name) && !item.name.includes('..'));
    seen.add(item.name);
    assert(seen.size < 512 && (bytes += item.originalSize) < 160 * 1024 ** 2);
    return true;
  } });
  const docs = Object.fromEntries(Object.entries(zip).filter(([key]) => /\.(opf|ncx|xhtml)$/.test(key))
    .map(([key, data]) => [key, new TextDecoder('utf8', { fatal: true }).decode(data)]));
  const pkg = await page.evaluate(epubPackage, { sources: docs, packagePath: 'OEBPS/package.opf' });
  assert.deepEqual(pkg.spine.filter(id => /^chapter/.test(id)), ids);
  assert.deepEqual(pkg.source, [origin + pathFor(sample.book)]);
  const entries = ids.map(id => ({ html: docs['OEBPS/' + id + '.xhtml'] }));
  const output = await page.evaluate(chapterProjections, { chapters: entries, beta: true });
  assertChapterContent(expected, output, convert);
  assert.deepEqual(output.chapters.map(ch => ch.title), titles);
  compareNavigation(pkg, { groups: sample.entries.map(e => e.path) }, titles, convert, pkg.navTree[0].label === '目錄');
  const references = new Map();
  for (const [i, { html }] of entries.entries()) {
    assert(!/decrypt_hack|\son\w+=|@import|<link\b|抓取失败|图片下载失败/i.test(html));
    const rules = [...html.matchAll(/@font-face\{font-family:(font\d+);src:url\("(fonts\/font\d+\.\w+)"\)/g)];
    assert.equal(rules.length, fonts[i].faces.length);
    for (const [j, [, name, href]] of rules.entries()) {
      const font = zip['OEBPS/' + href];
      assert(font && pkg.manifest.some(row => row.href === href && row.type.startsWith('font/')));
      const { base64, fallbacks } = fonts[i].faces[j];
      const source = Buffer.from(base64, 'base64');
      assert.equal(references.get(sha(source)) ?? href, href);
      references.set(sha(source), href);
      if (sample.font === 'keep') assert(source.equals(font));
      else assert(font.length < source.length || source.equals(font));
      for (const fallback of fallbacks) assert(html.replaceAll('&quot;', '"').includes(name + (fallback ? ', ' + fallback : '') + ' !important'));
      assert(await page.evaluate(async data => (await new FontFace('verify', data).load()).status === 'loaded', font));
    }
  }
  assert.equal(references.size, pkg.manifest.filter(x => x.type.startsWith('font/')).length);
  const report = {};
  // Playwright's temporary path is a UUID. EPUBCheck requires the extension.
  await copyFile(file, '/tmp/check.epub');
  assert.equal(await checkEpubCompliance('/tmp/check.epub', report), undefined);
  assert.deepEqual(report.details.counts, { fatal: 0, error: 0, warning: 0 });
}

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const { script, digest, chapters, selections } = JSON.parse(Buffer.concat(chunks));
  assert.equal(sha(script), digest);
  for (const spec of [openccData, brotliData]) for (const url of spec.sources) resources.set(url, Buffer.from(await offlineBytes(spec)));
  // The sampling classifier reads the table as text. This fixture is never executed.
  resources.set(origin + '/assets/js/chinese_convert.js', await readFile('tests/offline/fixtures/chinese_convert.js'));
  const browser = await chromium.launch({ args: ['--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  try {
    const observer = await browser.newPage({ offline: true, serviceWorkers: 'block' });
    await observer.evaluate('window.__esjInspectChapter = (' + inspectChapter.toString() + ');');
    const detector = await readFile('src/site/mapped-text.js', 'utf8');
    await observer.addScriptTag({ content: detector.replace(/^export /gm, '') + '\nwindow.detect = detectMappedText;' });
    for (const sample of selections) {
      const { file, context } = await drive(browser, script, sample, chapters);
      await verify(observer, sample, chapters, file);
      await context.close();
    }
  } finally { await browser.close(); }
  process.stdout.write('VERIFIED');
}
await main().catch(() => { process.exitCode = 1; });
