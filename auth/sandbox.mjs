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
import { verifyIllustrations } from '../scripts/acceptance/cover.mjs';
import { checkReferences, chapterProjections, assertChapterContent, compareNavigation, epubPackage } from '../scripts/acceptance/file-quality.mjs';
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
function detail({ title, entries, intro }) {
  let html = '', previous = [], section;
  for (const { href, title, path, subsection } of entries) {
    let common = 0;
    while (common < path.length && previous[common]?.index === path[common].index) common++;
    html += '</details>'.repeat(previous.length - common);
    for (const group of path.slice(common)) html += '<details open><summary>' + escape(group.label) + '</summary>';
    if (subsection && (subsection !== section || common !== previous.length)) {
      html += '<p class="non">' + escape(subsection) + '</p>';
    }
    section = subsection;
    html += '<a href="' + href + '">' + escape(title) + '</a>';
    previous = path;
  }
  return '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"></head><body>' +
    '<header class="navbar"><div class="customizer"><div class="customizer-body"><div class="customizer-text-switch">' +
    '<button class="trans active" data-encode="0">原</button></div></div></div></header>' +
    '<div class="offcanvas-wrapper"><div class="book-detail"><h2>' + escape(title) +
    '</h2><div class="sp-buttons"></div></div>' +
    (intro ? '<div id="details"><div class="description">' + intro.html + '</div></div>' : '') +
    '<div id="chapterList">' + html + '</details>'.repeat(previous.length) +
    '</div></div></body></html>';
}

async function drive(browser, script, sample, chapters, images) {
  const permitted = new Map(images.filter(im => im.url === sample.intro?.image || sample.entries.some(e => e.images?.includes(im.url)))
    .map(im => [im.url, im]));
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
      if (permitted.has(address) && request.resourceType() === 'fetch') {
        const image = permitted.get(address);
        return route.fulfill({ body: image.bytes, contentType: image.record.mime,
          headers: { 'access-control-allow-origin': origin } });
      }
      if (resources.has(address)) return route.fulfill({ body: resources.get(address),
        headers: { 'access-control-allow-origin': origin }, contentType: 'application/octet-stream' });
    }
    denied = true;
    await route.abort();
  });
  await page.addInitScript(({ script, font, embedSynopsis }) => {
    localStorage.setItem('esj-helper-preferences', JSON.stringify({ exportMode: 'override', script, fontMode: font,
      engine: 'opencc', idioms: true, embedContents: true, embedSynopsis }));
  }, { script: sample.script, font: sample.font, embedSynopsis: Boolean(sample.intro) });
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
  await dialog.locator('[data-result=chapters]').waitFor({ state: 'attached' });
  const negative = sample.entries.some(e => e.dangling);
  assert.equal(await dialog.locator('.esj-warning').count(), negative ? 2 : 0);
  if (negative) {
    assert.equal(await dialog.locator('[data-result=chapters] .esj-warning').textContent(), '缺失 1 章');
    assert.match(await dialog.locator('[data-result=fonts] .esj-warning').textContent(), /^(字体|字型)不可用 1 章$/);
  }
  return { file, context: page.context() };
}

async function verify(page, sample, chapters, file, images, counts) {
  const convert = sample.script === 'original' ? s => s : simplify;
  const ids = sample.entries.map((_, i) => 'chapter' + (i + 1));
  const titles = sample.entries.map(e => convert(e.title));
  const headings = sample.entries.map((e, i) => e.heading && !e.dangling ? convert(e.heading) : titles[i]);
  const raw = sample.entries.map(e => ({ source: true, url: origin + e.href, html: chapters[e.href] }));
  const fonts = await page.evaluate(raw => raw.map(({ html }) => {
    const body = new DOMParser().parseFromString(html, 'text/html').querySelector('.forum-content');
    const bindings = new Map();
    const state = window.detect(body, bindings);
    if (state === 'uncertain') {
      const binding = bindings.get('encryptedfont');
      if (!bindings.unresolved || bindings.size !== 1 || binding?.source !== undefined ||
          binding?.nodes.size !== 1 || bindings.carriers.size !== 0) throw new Error();
      return { body: body.outerHTML, faces: [], missing: true };
    }
    for (const node of bindings.carriers ?? []) node.remove();
    body.querySelectorAll('link,style').forEach(node => node.remove());
    return { body: body.outerHTML, faces: [...bindings.values()].map(({ source, nodes }) => ({
      base64: source.slice(source.indexOf(',') + 1), fallbacks: [...nodes.values()]
    })) };
  }), raw);
  const expected = await page.evaluate(chapterProjections, { chapters: raw.map((ch, i) => ({ ...ch, html: fonts[i].body })) });
  expected.chapters.forEach((ch, i) => {
    ch.mapped = Boolean(fonts[i].faces.length);
    const check = sample.checks[i];
    assert.equal(Boolean(fonts[i].missing), Boolean(sample.entries[i].dangling));
    if (check.text === 'normal' || check.text === 'mapped') assert.equal(ch.mapped, check.text === 'mapped');
    if (check.text === 'inspect') {
      assert.equal(sample.ids[i], '527636');
      counts.inspection = fonts[i].missing ? 'MISSING_SOURCE' : ch.mapped ? 'MAPPED' : 'NORMAL';
    }
    if (fonts[i].missing) assert.equal(check.text, 'inspect');
    assert.deepEqual(ch.images, sample.entries[i].images ?? []);
  });
  if (sample.format === 'txt') {
    const text = await readBomTxt(file);
    const header = [convert(sample.title), '共 ' + ids.length + ' 章', '来源：' + origin + pathFor(sample.book), '='.repeat(40)].join('\n');
    assert.equal(text, header + '\n\n' + expected.chapters.map((ch, i) => headings[i] + '\n\n' + convert(ch.txt)).join('\n\n\n'));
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
  const archive = { entries: Object.keys(zip), entry: path => Buffer.from(zip[path]) };
  checkReferences(archive, pkg, 'absent');
  const success = (_, i) => !fonts[i].missing;
  assertChapterContent({ chapters: expected.chapters.filter(success) }, { chapters: output.chapters.filter(success) }, convert);
  const verified = await verifyIllustrations(page, { bodies: images, readings: [] }, archive,
    expected.chapters, output.chapters, pkg.manifest);
  counts.images += verified.length;
  assert.deepEqual(output.chapters.map(ch => ch.title), headings);
  if (sample.intro) {
    const record = images.find(im => im.url === sample.intro.image);
    assert(record && record.record.mime === 'image/webp' && pkg.spine.includes('synopsis'));
    const href = await page.evaluate(async ({ xml, original, bytes }) => {
      const doc = new DOMParser().parseFromString(xml, 'application/xhtml+xml');
      const source = new DOMParser().parseFromString(original, 'text/html');
      const groups = root => [...root.querySelectorAll('details')].map(d =>
        [d.open, d.querySelector('summary')?.textContent.trim(), d.textContent.replace(/\s/g, '')]);
      if (!source.querySelector('details') || JSON.stringify(groups(source)) !== JSON.stringify(groups(doc)) ||
          doc.querySelectorAll('img').length !== 1 || doc.querySelector('script,iframe,[onerror]')) throw new Error();
      const decoder = new ImageDecoder({ type:'image/webp', data:Uint8Array.fromBase64(bytes) });
      await decoder.tracks.ready;
      const { image } = await decoder.decode({ frameIndex:0 });
      if (decoder.tracks.selectedTrack.frameCount < 2 || !image.displayWidth || !image.displayHeight) throw new Error();
      image.close();
      decoder.close();
      return doc.querySelector('img').getAttribute('src');
    }, { xml:docs['OEBPS/synopsis.xhtml'], original:sample.intro.html, bytes:record.bytes.toString('base64') });
    assert(pkg.manifest.some(item => item.href === href && item.type === 'image/webp'));
    assert(record.bytes.equals(archive.entry('OEBPS/' + href)));
    if (!sample.entries.some(e => e.images?.includes(record.url))) counts.images++;
  }
  // The projected catalog renders each consecutive subsection as one p.non.
  let section;
  const groups = sample.entries.map(({ path, subsection }, i) => {
    const previous = sample.entries[i - 1];
    if (!subsection) return path;
    if (previous?.subsection !== subsection || previous.path.at(-1)?.index !== path.at(-1)?.index) {
      section = { label: subsection, index: 'p' + i };
    }
    return [...path, section];
  });
  compareNavigation(pkg, { groups }, titles, convert, pkg.navTree.find(item => item.href === 'contents.xhtml').label === '目錄');
  const references = new Map();
  for (const [i, { html }] of entries.entries()) {
    if (fonts[i].missing) {
      const ch = output.chapters[i];
      assert.equal(ch.runs.map(run => run.value).join('').trim(),
        '[抓取失败: 字体不可用（字体绑定） ' + raw[i].url + ']');
      assert(!ch.hasInjectedMarkup && !ch.images.length && !/@font-face|decrypt_hack|\son\w+=/i.test(html));
      continue;
    }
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
      if (source.equals(font)) counts.kept++;
      else counts.compressed++;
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
  const { script, digest, chapters, selections, images: inputImages = [] } = JSON.parse(Buffer.concat(chunks));
  assert.equal(sha(script), digest);
  const counts = { inspection: 'NONE', images: 0, kept: 0, compressed: 0 };
  const images = inputImages.map(({ url, mime, payload }) => {
    const bytes = Buffer.from(payload, 'base64');
    return { url, bytes, record: { mime, sha256: sha(bytes) } };
  });
  for (const spec of [openccData, brotliData]) for (const url of spec.sources) resources.set(url, Buffer.from(await offlineBytes(spec)));
  // The sampling classifier reads the table as text. This fixture is never executed.
  resources.set(origin + '/assets/js/chinese_convert.js', await readFile('tests/offline/fixtures/chinese_convert.js'));
  const browser = await chromium.launch({ args: ['--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  try {
    const observer = await browser.newPage({ offline: true, serviceWorkers: 'block' });
    // WebCodecs requires a secure context. Fulfil locally with networking still disabled.
    await observer.route('https://observer.invalid/', route => route.fulfill({ contentType:'text/html', body:'<!doctype html>' }));
    await observer.goto('https://observer.invalid/');
    await observer.evaluate('window.__esjInspectChapter = (' + inspectChapter.toString() + ');');
    const detector = await readFile('src/site/mapped-text.js', 'utf8');
    await observer.addScriptTag({ content: detector.replace(/^export /gm, '') + '\nwindow.detect = detectMappedText;' });
    for (const sample of selections) {
      const { file, context } = await drive(browser, script, sample, chapters, images);
      await verify(observer, sample, chapters, file, images, counts);
      await context.close();
    }
  } finally { await browser.close(); }
  process.stdout.write(JSON.stringify(counts));
}
await main().catch(() => { process.exitCode = 1; });
