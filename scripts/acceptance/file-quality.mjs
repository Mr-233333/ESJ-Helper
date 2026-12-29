import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { verifyCover, verifyIllustrations } from './cover.mjs';
import { publicAddress } from './mirrors.mjs';
import { qualityCases } from './cases.mjs';
import { openEpub, readBomTxt } from './download-files.mjs';
import { checkEpubCompliance } from './epubcheck.mjs';
import { sha256File } from './quality-tools.mjs';

// These functions run in the existing Chromium page. Only their in-memory results
// are used for comparisons; no source excerpts are attached to assertion errors.
function bookReference({ html, chapterPaths }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.querySelector('.book-detail h2')?.textContent.trim();
  const author = [...doc.querySelectorAll('ul.book-detail > li')].map(node => node.textContent.trim())
    .find(value => /^作者\s*[:：]/.test(value))?.replace(/^作者\s*[:：]\s*/, '');
  const widgets = [...doc.querySelectorAll('.offcanvas-wrapper section.widget-tags')];
  const tags = widgets.filter(widget =>
    /^[内內]容[标標][签籤簽]$/.test(widget.querySelector(':scope > .widget-title')?.textContent.trim()))
    .flatMap(widget => [...widget.querySelectorAll(':scope > a.tag[href^="/tags/"]')].map(link => link.textContent.trim()));
  const synopsis = doc.querySelector('#details .description')?.outerHTML;
  const catalog = [...doc.querySelectorAll('#chapterList a[href]')];
  const groups = chapterPaths.map(path => {
    const link = catalog.find(item => new URL(item.getAttribute('href'), location.href).pathname === path);
    if (!link) throw new Error('Original detail response lacks a selected catalog link');
    const pathToChapter = [];
    for (let node = link.closest('details'); node && node.closest('#chapterList'); node = node.parentElement.closest('details')) {
      const label = node.querySelector(':scope > summary')?.textContent.trim();
      if (label) pathToChapter.unshift({ label, index: [...doc.querySelectorAll('#chapterList details')].indexOf(node) });
    }
    const markers = [...doc.querySelectorAll('#chapterList details, #chapterList p.non')];
    const marker = markers.findLast(node => node.parentElement.closest('details') === link.closest('details') &&
      node.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING &&
      (node.matches('details') || /[^\s\u200b]/.test(node.textContent)));
    if (marker?.matches('p.non')) pathToChapter.push({ label:marker.textContent.trim(), index:'label' + markers.indexOf(marker) });
    return pathToChapter;
  });
  return { title, author, tags, synopsis, groups };
}

export function chapterProjections({ chapters, synopsis, beta }) {
  const parser = new DOMParser();
  const inline = 'a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr';
  const literal = 'code,pre,rp,svg,math,[lang|="ja" i],[lang|="ko" i]';
  const kana = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const layout = 'p,blockquote,ol,ul,li,pre,table,tr,td,th,h1,h2,h3,h4,h5,h6,b,strong,i,em,ruby';
  const meaningful = value => /[^\s\u200b]/u.test(value);
  function runProjection(root, discarded = new Set()) {
    const runs = [];
    let buffer = '';
    function flush() {
      if (buffer) runs.push({ value: buffer, literal: false });
      buffer = '';
    }
    function traverse(node) {
      if (discarded.has(node)) return;
      if (node.nodeType === Node.TEXT_NODE) {
        buffer += node.data;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.matches(literal) || (node.localName === 'rt' && kana.test(node.textContent))) {
          flush();
          runs.push({ value: node.textContent, literal: true });
        } else if (node.matches(inline)) {
          for (const child of node.childNodes) traverse(child);
        } else {
          flush();
          for (const child of node.childNodes) traverse(child);
          flush();
        }
      }
    }
    for (const child of root.childNodes) traverse(child);
    flush();
    return runs;
  }
  const projections = chapters.map(({ html, url, source }) => {
    const doc = parser.parseFromString(html, source ? 'text/html' : 'application/xml');
    if (!source && doc.querySelector('parsererror')) throw new Error('Invalid EPUB chapter XHTML');
    const body = doc.querySelector(source ? '.forum-content' : '.chapter');
    if (!body || (source && window.__esjInspectChapter(doc).state !== 'readable')) {
      throw new Error('The expected chapter body was missing');
    }
    // Quality samples cover readable chapters. An unrelated font declaration must not suppress conversion.
    const protection = '.my-encrypted-content, [style*="EncryptedFont" i]';
    const mapped = source && Boolean(body.closest(protection) || body.querySelector(protection));
    let txt;
    if (source) {
      // Independent reference: mark block boundaries on a private clone, then
      // flatten it. Leave the source tree intact for the EPUB checks below.
      const copy = body.cloneNode(true);
      copy.querySelectorAll('script,style,noscript,template,form,button,textarea,select,[hidden]').forEach(node => node.remove());
      const walker = doc.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        node.data = node.data.replace(/\u00a0/g, ' ');
        if (!node.parentElement.closest('pre')) {
          node.data = node.data.replace(/[ \t\r\n]+/g, space => space.includes('\n') ? '\0' : space);
        }
      }
      for (const img of copy.querySelectorAll('img')) {
        img.replaceWith(img.getAttribute('src')?.trim() || img.dataset.src?.trim() || img.dataset.original?.trim() ? '[图]' : '');
      }
      copy.querySelectorAll('br').forEach(node => node.replaceWith('\n'));
      for (const block of copy.querySelectorAll('div,p,section,blockquote,article,aside,header,footer,main,nav,hr,figure,figcaption,pre,ul,ol,li,dl,dt,dd,table,tr,td,th,h1,h2,h3,h4,h5,h6')) {
        block.before('\u0001');
        block.after('\u0001');
      }
      txt = copy.textContent.replace(/\n\0+/g, '\n').replaceAll('\0', ' ')
        .split('\u0001').map(part => part.trim()).filter(Boolean)
        .join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    }
    const hasInjectedMarkup = !source && Boolean(body.querySelector('script,style'));
    body.querySelectorAll('script,style').forEach(node => node.remove());
    // Compare the original prose with its original conversion boundaries. Only
    // annotation markup without a reading is absent from the legal EPUB layout.
    const rubies = [...body.querySelectorAll('ruby')];
    const degraded = new Set(source ? rubies.filter(ruby => ![...ruby.children].some(child =>
      child.localName === 'rt' && meaningful(child.textContent.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/gu, '')))) : []);
    const discarded = new Set([...degraded].flatMap(ruby => [...ruby.querySelectorAll(':scope > rt')]));
    const ordinary = node => degraded.has(node) || (node.localName === 'rp' && degraded.has(node.parentElement));
    const images = [...body.querySelectorAll('img')].flatMap(node => {
      const value = node.getAttribute('src') || (source && (node.getAttribute('data-src') || node.getAttribute('data-original')));
      if (!value) return [];
      try {
        return [source ? new URL(value, url).href : value];
      } catch { return []; }
    });
    const blocks = [...body.querySelectorAll(layout)].filter(node => !degraded.has(node) &&
        (meaningful(node.textContent) || node.querySelector('img')))
      .map(node => {
        const clone = node.cloneNode(true);
        clone.querySelectorAll('br').forEach(tag => tag.replaceWith('\u0001'));
        const lines = clone.textContent.split('\u0001').filter(meaningful).length;
        return [node.localName, lines];
      });
    let structure;
    if (beta) {
      function shapes(node) {
        if (discarded.has(node)) return [];
        const children = [...node.children].flatMap(shapes);
        if (ordinary(node)) return node.hasAttributes() ? [['span', ...children]] : children;
        return [[node.localName, ...children]];
      }
      const annotations = [...body.querySelectorAll('ruby rt')].filter(node => !discarded.has(node)).map(node => {
        const preserve = kana.test(node.textContent) || Boolean(node.closest('[lang|="ja" i],[lang|="ko" i]'));
        return { preserve, runs: preserve ? [{ value: node.textContent, literal: true }] : runProjection(node) };
      });
      const breaks = [];
      const walker = doc.createTreeWalker(body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let hasContent = false;
      let count = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.localName === 'br') count++;
        else if (node.localName === 'img' || node.localName === 'hr' || (node.nodeType === Node.TEXT_NODE && meaningful(node.data))) {
          if (hasContent && count) breaks.push(count);
          count = 0;
          hasContent = true;
        }
      }
      structure = { ruby: rubies.filter(node => !degraded.has(node)).flatMap(shapes), annotations, breaks,
        parentheses: [...body.querySelectorAll('ruby rp')].filter(node => !ordinary(node)).map(node => node.textContent) };
    }
    const preceding = body.previousElementSibling;
    const heading = preceding?.matches('div.entry-navigation') ? preceding.previousElementSibling : preceding;
    return { txt, mapped: Boolean(mapped), hasInjectedMarkup, images, blocks, runs: runProjection(body, discarded), structure,
      title: source ? (heading?.matches('h2:not([hidden])') ? heading.textContent.trim() : undefined) :
        doc.querySelector('h1')?.textContent,
      separators: body.querySelectorAll('hr, [role=separator]').length };
  });
  let description;
  if (synopsis) {
    const root = parser.parseFromString(synopsis, 'text/html').body;
    root.querySelectorAll('script,style,noscript,template,iframe,object,svg,math,[hidden],applet,audio,canvas,embed,img,picture,source,track,video')
      .forEach(node => node.remove());
    root.querySelectorAll('hr').forEach(node => node.replaceWith('\n───\n'));
    root.querySelectorAll('br').forEach(node => node.replaceWith('\n'));
    root.querySelectorAll('blockquote,details,summary,div,dl,figure,figcaption,h1,h2,h3,h4,h5,h6,ol,p,pre,table,ul,li,dt,dd,tr,td,th')
      .forEach(node => {
        node.before(' ');
        node.after(' ');
      });
    description = runProjection(root);
  }
  return { chapters: projections, description };
}

function epubPackage({ sources, packagePath }) {
  const docs = new Map();
  for (const [path, xml] of Object.entries(sources)) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Malformed XML in the EPUB manifest or an XHTML document');
    docs.set(path, doc);
  }
  const opf = docs.get(packagePath);
  const dc = 'http://purl.org/dc/elements/1.1/';
  const values = field => [...opf.getElementsByTagNameNS(dc, field)].map(node => node.textContent);
  const manifest = [...opf.querySelectorAll('manifest > item')].map(node => ({
    id: node.getAttribute('id'), href: node.getAttribute('href'), type: node.getAttribute('media-type'),
    properties: (node.getAttribute('properties') ?? '').split(/\s+/),
  }));
  const entries = new Map(manifest.map(item => [item.id, item]));
  const spineNode = opf.querySelector('spine');
  const spine = [...spineNode.querySelectorAll('itemref')].map(node => node.getAttribute('idref'));
  const nav = manifest.find(item => item.properties.includes('nav'));
  const ncx = entries.get(spineNode.getAttribute('toc'));
  const tree = list => [...list.children].map(li => {
    const [link, child] = li.children;
    return { label: link?.textContent, href: link?.getAttribute('href'), children: child ? tree(child) : [] };
  });
  const navTree = tree(docs.get('OEBPS/' + nav?.href)?.querySelector('nav > ol'));
  function ncxTree(node) {
    return [...node.children].filter(child => child.localName === 'navPoint').map(point => ({
      label: point.querySelector('navLabel > text')?.textContent,
      href: point.querySelector('content')?.getAttribute('src'),
      children: ncxTree(point),
    }));
  }
  const content = entries.get('contents');
  const contents = content && docs.get('OEBPS/' + content.href);
  const contentsTitle = contents?.querySelector('body > h1')?.textContent;
  const contentsLinks = [...contents.querySelectorAll('a[href]')].map(link => {
    const groups = [];
    for (let node = link.closest('details'); node; node = node.parentElement.closest('details')) {
      const summary = node.querySelector(':scope > summary')?.textContent.trim();
      if (summary) groups.unshift(summary);
    }
    const scope = link.closest('details') || contents.querySelector('#chapterList');
    const markers = [...scope.querySelectorAll('p.non, details')].filter(node =>
      node.parentElement.closest('details') === link.closest('details') &&
      (node.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      (node.matches('details') || /[^\s\u200b]/.test(node.textContent)));
    const last = markers.at(-1);
    if (last?.matches('p.non')) groups.push(last.textContent.trim());
    return { label:link.textContent.trim(), href:link.getAttribute('href'), groups };
  });
  const links = [];
  const targets = {};
  for (const [path, doc] of docs) {
    targets[path] = [...doc.querySelectorAll('[id]')].map(node => node.getAttribute('id'));
    if (!path.endsWith('.xhtml')) continue;
    for (const node of doc.querySelectorAll('[src], a[href], link[href], object[data]')) {
      const resource = node.localName !== 'a';
      const href = node.getAttribute('src') ?? node.getAttribute('href') ?? node.getAttribute('data');
      links.push({ path, href, resource });
    }
  }
  return {
    title: values('title'), author: values('creator'), tags: values('subject'), source: values('source'),
    description: values('description'), language: values('language'), coverMeta: opf.querySelector('metadata > meta[name=cover]')?.getAttribute('content'),
    manifest, spine, toc: ncx?.id,
    navTree, ncxTree: ncxTree(docs.get('OEBPS/' + ncx?.href)?.querySelector('navMap')),
    contentsTitle, contentsLinks, links, targets,
  };
}

const normalize = value => value.normalize('NFC').replace(/[\s\u200b]+/gu, ' ').trim();
const validXml = value => value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '');
const projectedText = (runs, convert = value => value) =>
  normalize(runs.map(run => run.literal ? run.value : convert(run.value)).join(''));
const distinct = values => new Set(values).size === values.length;
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function project(page, extract, input, failure) {
  try {
    return await page.evaluate(extract, input);
  } catch {
    // A Playwright exception can include fragments of the input page.
    assert.fail(failure);
  }
}

function compareNavigation(pkg, reference, titles, convert, traditional = false) {
  const groupTrees = [];
  const groupLists = new Map();
  for (const [index, title] of titles.entries()) {
    const href = 'chapter' + (index + 1) + '.xhtml';
    let siblings = groupTrees;
    for (const group of reference.groups[index]) {
      if (!groupLists.has(group.index)) {
        const section = { label: convert(group.label), href, children: [] };
        siblings.push(section);
        groupLists.set(group.index, section.children);
      }
      siblings = groupLists.get(group.index);
    }
    siblings.push({ label: title, href, children: [] });
  }
  const front = pkg.spine.filter(id => !/^chapter\d+$/.test(id)).map(id => {
    const label = { 'cover-page': '封面', synopsis: traditional ? '簡介' : '简介', contents: traditional ? '目錄' : '目录' }[id];
    return { label, href: pkg.manifest.find(item => item.id === id)?.href, children: [] };
  });
  const navigation = [...front, ...groupTrees];
  assert(equal(pkg.navTree, navigation), 'EPUB Nav hierarchy, labels or chapter jumps disagree with the original catalog');
  assert(equal(pkg.ncxTree, navigation), 'EPUB NCX hierarchy or chapter jumps disagree with Nav');
  const embedded = titles.map((label, i) => ({ label, href:'chapter' + (i + 1) + '.xhtml',
    groups:reference.groups[i].map(group => convert(group.label)) }));
  assert(pkg.contentsTitle === (traditional ? '目錄' : '目录') && equal(pkg.contentsLinks, embedded),
    'Embedded contents title, group paths, labels or chapter links disagree with the selected catalog');
}

function checkReferences(archive, pkg, coverStatus) {
  const { manifest, spine } = pkg;
  const ids = manifest.map(item => item.id);
  const hrefs = manifest.map(item => 'OEBPS/' + item.href);
  assert(ids.every(Boolean) && distinct(ids) && distinct(hrefs), 'EPUB manifest contains duplicate resources or missing IDs');
  assert(equal([...hrefs].sort(), archive.entries.filter(name => name.startsWith('OEBPS/') && name !== 'OEBPS/package.opf').sort()),
    'EPUB manifest and archive entries disagree');
  assert(spine.every(id => manifest.find(item => item.id === id)?.type === 'application/xhtml+xml') && distinct(spine),
    'EPUB spine contains an invalid or duplicated reference');
  assert(manifest.filter(item => item.properties.includes('nav')).length === 1 &&
    manifest.find(item => item.id === pkg.toc)?.type === 'application/x-dtbncx+xml', 'EPUB Nav or NCX declaration is invalid');
  const covers = manifest.filter(item => item.properties.includes('cover-image'));
  assert(covers.length === Number(coverStatus === 'included') && spine.includes('cover-page') === Boolean(covers.length),
    'EPUB cover declaration does not match the reported cover and reading order');

  const references = new Set();
  for (const { path, href, resource } of pkg.links) {
    const target = new URL(href, 'https://epub.invalid/' + path);
    if (!resource && target.hostname !== 'epub.invalid') continue;
    const local = decodeURIComponent(target.pathname.slice(1));
    assert(href && target.hostname === 'epub.invalid' && hrefs.includes(local), 'EPUB contains a missing or remote packaged reference');
    assert(!target.hash || pkg.targets[local]?.includes(decodeURIComponent(target.hash.slice(1))),
      'EPUB contains a link to a missing fragment');
    if (resource) references.add(local);
  }
  const images = manifest.filter(item => item.type.startsWith('image/'));
  const hashes = images.map(item => {
    const resource = 'OEBPS/' + item.href;
    assert(references.has(resource), 'EPUB contains an unreferenced image resource');
    return createHash('sha256').update(archive.entry(resource)).digest('hex');
  });
  assert(distinct(hashes), 'EPUB contains binary duplicate image resources');
  return { images: images.length, coverStatus };
}

export function assertChapterContent(expected, actual, convert) {
  assert(actual.chapters.length === expected.chapters.length, 'EPUB lacks the expected chapter count');
  const sourceImages = new Map();
  for (const [index, chapter] of expected.chapters.entries()) {
    const output = actual.chapters[index];
    const actualText = projectedText(output.runs);
    const expectedText = projectedText(chapter.runs, chapter.mapped ? undefined : convert);
    assert(actualText && !actualText.includes('\ufffd') && !actualText.includes('[抓取失败:') &&
      actualText === validXml(expectedText), 'EPUB chapter ' + (index + 1) + ' text is incomplete, duplicated, garbled or incorrectly converted');
    assert(!output.hasInjectedMarkup && equal(output.blocks, chapter.blocks) && output.separators === chapter.separators,
      'EPUB chapter ' + (index + 1) + ' lost paragraph, line-break or formatting structure');
    assert(output.images.length === chapter.images.length, 'EPUB chapter ' + (index + 1) + ' lost or gained an illustration');
    for (const [position, image] of chapter.images.entries()) {
      const href = output.images[position];
      assert(!sourceImages.has(image) || sourceImages.get(image) === href, 'A shared source illustration was packaged twice');
      sourceImages.set(image, href);
    }
  }
}

export async function readQualitySources(page, reference, chapterPaths, beta = false) {
  const book = await project(page, bookReference, { html: reference.detail, chapterPaths },
    'Unable to read the original book metadata or catalog from the preflight response');
  const sources = await project(page, chapterProjections, { chapters: reference.chapters, synopsis: book.synopsis, beta },
    'Unable to derive the expected chapter text and layout from the preflight responses');
  return { book, sources };
}

function checkRubyAndBreaks(source, output, convert) {
  const [before, after] = [source.structure, output.structure];
  assert(equal(before.ruby, after.ruby) && equal(before.parentheses, after.parentheses),
    'EPUB lost or changed the Ruby, RT or RP markup');
  assert(equal(before.breaks, after.breaks), 'EPUB changed an internal line break sequence');
  const expected = before.annotations.map(({ runs }) => validXml(projectedText(runs, source.mapped ? undefined : convert)));
  assert(equal(expected, after.annotations.map(({ runs }) => projectedText(runs))),
    'EPUB changed protected Japanese readings or incorrectly converted Chinese ruby');
  return { ruby: before.ruby.length, annotations: before.annotations.length, rp: before.parentheses.length,
    protected: before.annotations.filter(item => item.preserve).length,
    changed: expected.filter((value, index) => value !== projectedText(before.annotations[index].runs)).length,
    breakRuns: before.breaks.length };
}

export async function inspectOnlineQuality(root, check, files) {
  const { page, reference, selection, coverStatus, profile } = files;
  const compliance = files.epub && check('Q05', qualityCases.Q05, entry => checkEpubCompliance(files.epub, entry));
  try {
    let prepared = files.prepared;
    const prepare = async () => prepared ??= await readQualitySources(page, reference, selection.chapters, Boolean(profile));
    let convert = profile?.convert;
    if (files.txt) await check('Q02', qualityCases.Q02, async entry => {
      entry.details = { sha256: await sha256File(files.txt) };
      const { book, sources } = await prepare();
      const actual = files.parsed?.txt ?? await readBomTxt(files.txt);
      const header = [convert ? convert(book.title) : book.title, ...(book.author ? ['作者：' + book.author] : []),
        '共 ' + selection.count + ' 章', '来源：' + reference.source, '='.repeat(40)].join('\n');
      const expected = header + '\n\n' + sources.chapters.map((chapter, index) =>
        (convert ? convert(chapter.title || reference.titles[index]) : chapter.title || reference.titles[index]) + '\n\n' +
        (convert && !chapter.mapped ? convert(chapter.txt) : chapter.txt)).join('\n\n\n');
      assert(!actual.includes('\ufffd') && !actual.includes('[抓取失败:'), 'TXT contains a replacement character or a fetch-failure placeholder');
      assert(actual.normalize('NFC') === expected.normalize('NFC'), 'TXT differs from the complete original chapter bodies, chapter order, headers or image placeholders');
      if (profile) Object.assign(entry.details, { lines: actual.split('\n').length,
        imagePlaceholders: (actual.match(/\[图\]/g) ?? []).length });
    });

    if (!files.epub) return;
    let archive;
    let pkg;
    await check('Q03', qualityCases.Q03, async entry => {
      const { book, sources } = await prepare();
      if (!profile) {
        const OpenCC = createRequire(join(root, 'tests/offline/package.json'))('opencc-js');
        convert = OpenCC.Converter({ from: 'twp', to: 'cn' });
      }
      let xmlDocuments;
      try {
        archive = files.parsed?.archive ?? openEpub(files.epub);
        xmlDocuments = Object.fromEntries(archive.entries.filter(path => /^OEBPS\/.*\.(?:xhtml|opf|ncx)$/.test(path))
          .map(path => [path, new TextDecoder('utf-8', { fatal: true }).decode(archive.entry(path))]));
      } catch {
        assert.fail('EPUB archive entries could not be read as UTF-8 documents');
      }
      pkg = await project(page, epubPackage, { sources: xmlDocuments, packagePath: 'OEBPS/package.opf' },
        'Malformed or missing EPUB package, navigation or XHTML XML');
      const expectedTags = [...new Set(book.tags.map(validXml).map(convert).map(validXml).map(tag => tag.trim()).filter(Boolean))];
      const wantedDescription = projectedText(sources.description ?? [], value => convert(validXml(value)));
      const expectedMetadata = {
        title: [convert(book.title)], author: book.author ? [book.author] : [], language: [profile?.language ?? 'zh-Hans'],
        source: [reference.source], tags: expectedTags, description: wantedDescription ? [wantedDescription] : [],
      };
      const mismatched = Object.keys(expectedMetadata).filter(field => !equal(
        field === 'description' ? pkg[field].map(normalize) : pkg[field], expectedMetadata[field]));
      assert(!mismatched.length, 'EPUB OPF metadata differs from the original detail: ' + mismatched.join(', '));
      assert(pkg.spine.includes('contents') && pkg.spine.includes('synopsis') === Boolean(book.synopsis),
        'EPUB reading order does not contain the expected contents or synopsis');
      if (profile) {
        const chapterFiles = archive.entries.filter(path => /^OEBPS\/chapter\d+\.xhtml$/.test(path));
        const ordered = reference.titles.map((_, index) => 'chapter' + (index + 1));
        assert(equal(chapterFiles.sort(), ordered.map(id => 'OEBPS/' + id + '.xhtml').sort()) &&
          equal(pkg.spine.filter(id => /^chapter\d+$/.test(id)), ordered), 'EPUB contains missing, extra, or reordered chapters');
      }
      const traditional = typeof profile?.traditionalContents === 'function'
        ? await profile.traditionalContents() : profile?.traditionalContents;
      compareNavigation(pkg, book, reference.titles.map(convert), convert, traditional);
      entry.details = checkReferences(archive, pkg, coverStatus);
      return verifyCover(page, files.cover, archive, pkg, coverStatus, entry.details);
    });

    await check('Q04', qualityCases.Q04, async entry => {
      const { sources } = await prepare();
      assert(archive && convert, 'EPUB chapter comparison requires an open archive and the expected converter');
      const actual = await project(page, chapterProjections, { chapters: reference.chapters.map((_, index) => ({
        html: archive.xml('chapter' + (index + 1) + '.xhtml'), source: false,
      })), beta: Boolean(profile) }, 'Unable to read the exported chapter XHTML for content comparison');
      if (profile && sources.chapters.some((chapter, index) => actual.chapters[index].images.length < chapter.images.length)) {
        await Promise.all(files.cover.readings);
        const unavailable = sources.chapters.flatMap(chapter => chapter.images).find(url =>
          !files.cover.bodies.some(image => image.url === url) &&
          files.cover.evidence.requests.some(request => request.url === publicAddress(url) && request.external));
        if (unavailable) return { status: 'BLOCKED', reason: 'A public chapter illustration could not be retrieved', details: { url: publicAddress(unavailable) } };
      }
      assertChapterContent(sources, actual, convert);
      assert(equal(actual.chapters.map(chapter => chapter.title),
        sources.chapters.map((chapter, i) => convert(chapter.title || reference.titles[i]))),
        'EPUB chapter heading differs from the selected source chapter');
      if (profile) {
        entry.details = {
          chapters: sources.chapters.map((chapter, index) => checkRubyAndBreaks(chapter, actual.chapters[index], convert)),
          illustrations: await verifyIllustrations(page, files.cover, archive, sources.chapters, actual.chapters, pkg.manifest),
        };
      }
    });
  } finally {
    await compliance;
  }
}
