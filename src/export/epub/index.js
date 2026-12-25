import { trace, linkImage, measure } from '../../diagnostics.js';
import { chapterFonts } from './fonts.js';
import { chapterFailure, chapterHeading, fetchChapter } from '../../site/chapters.js';
import { downloadFile } from '../../platform/download.js';
import { checkAbort } from '../../platform/abort.js';
import { imageBudget, sleep } from '../../platform/request.js';
import { createCheckpoint } from '../../platform/checkpoint.js';
import { createTaskPool, runPool } from '../../platform/task-pool.js';
import { chapterHtml, parseChapterContent } from './chapter.js';
import { prepareDescription, prepareSynopsis } from './synopsis.js';
import { downloadImage, retryImage, prepareChapterImage, loadBookCover, MIME } from './images.js';
import { CONTENTS, SYNOPSIS, NAVIGATION, tocXhtml, COVER_IMAGE, COVER_PAGE, containerXml, chapterXhtml, coverXhtml, opfXml, buildEpubNavigation, needsNcxOnly, ncxXml, escapeXml, stripInvalidXmlCharacters } from './documents.js';
import { ZipWriter, utf8 } from './zip.js';

function resolveImages({ html, images, css }, imageAssets) {
  if (!images?.length) return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const chapter = doc.body.firstElementChild;
  chapter.querySelectorAll('img').forEach(img => {
    const src = img.getAttribute('src') || '';
    if (!src.startsWith('images/')) return;
    const im = imageAssets.get(src.slice('images/'.length));
    if (im) img.setAttribute('src', im.href);
    else img.replaceWith('[图片下载失败]');
  });
  return chapterHtml(chapter, false, Boolean(css));
}

export async function exportEpub(chapters, book, convert, setProgress, {
  contentsLanguage, supplements = [], embedContents, appleBooksToc, randomSuffix, synopsis, descriptionSource, tags = [], runChapterTask, imageConcurrency, signal, onHandoff, gate, structure, deliver = downloadFile, counts = {}, fontMode = 'optimize'
}) {
  const fonts = chapterFonts(fontMode, signal, counts);
  const runImageTask = createTaskPool(() => imageConcurrency);
  const coverPromise = runImageTask(() => loadBookCover(signal), signal);
  // Cover requests start alongside chapters. Attach a rejection handler even if
  // cancellation happens before the cover stage.
  void coverPromise.catch(() => {});
  try {
    return await writeEpub();
  } finally {
    fonts.close();
    await coverPromise.catch(() => {});
  }

  async function writeEpub() {
    const imgCounter = { n: 0 };
    const imgMap = {};   // url -> id
    const introduction = prepareSynopsis(synopsis, imgCounter, imgMap, convert);
    const allImages = [...(introduction?.images ?? [])]; // {url, id}
    let failedChapters = 0;

    // 1) 抓取所有章节正文 HTML（单章失败不中断，标记占位）
    const episodes = await runPool(chapters, runChapterTask, async (ch, index) => {
      let parsing = false;
      const title = convert ? convert(ch.title) : ch.title;
      try {
        const chapter = await fetchChapter(ch, signal, gate, index + 1);
        const probe = index === 0 ? structure : undefined;
        probe?.('source', chapter);
        const prepared = await measure(signal, 'fontPrepare', () => fonts.prepare(chapter, convert, index + 1));
        parsing = true;
        const parsed = parseChapterContent(chapter, imgCounter, imgMap, prepared.convert, Boolean(prepared.css), probe, ch.url);
        parsed.images.forEach(im => { im.slot = index + 1; allImages.push(im); });
        trace(signal, 'chapter', !('convert' in prepared) ? 'protected' : prepared.convert ? 'converted' : 'original');
        return { title, heading: chapterHeading(chapter, title, convert), ...parsed, css: prepared.css };
      } catch (e) {
        checkAbort(signal);
        failedChapters++;
        trace(signal, 'chapter', false);
        if (parsing) trace(signal, 'request', 'parse', index + 1, false, 1);
        return { title,
                 html: '<div class="chapter"><p>[抓取失败: ' + escapeXml(chapterFailure(e, ch.url)) + ']</p></div>' };
      }
    }, setProgress, signal);

    fonts.close();
    // 2) 下载所有插图（去重）
    const uniqueImages = [];
    const seen = new Map();
    for (const im of allImages) {
      if (!seen.has(im.url)) { seen.set(im.url, im); uniqueImages.push(im); }
      linkImage(signal, seen.get(im.url), im.slot);
    }
    const pending = [];
    let completed = 0;
    function progress() {
      if (uniqueImages.length) setProgress(completed, uniqueImages.length, 'images');
    }
    async function load(im, retry) {
      const budget = im.budget ??= imageBudget();
      try {
        const image = await measure(signal, 'imageRead', () => downloadImage(im.url, signal, budget));
        const { blob, extension } = await measure(signal, 'imagePrepare', () => prepareChapterImage(image, im.url, signal));
        im.asset = { id: im.id, href: 'images/' + im.id + '.' + extension,
          type: MIME[extension], data: new Uint8Array(await blob.arrayBuffer()) };
        trace(signal, 'image', im.id, null, budget, im.refs);
      } catch (error) {
        checkAbort(signal);
        if (!retry && retryImage(error, budget)) {
          pending.push(im);
          return;
        }
        trace(signal, 'image', im.id, error, budget, im.refs);
      }
      checkAbort(signal);
      completed++;
      progress();
    }
    progress();
    await runPool(uniqueImages, runImageTask, im => load(im, false), () => {}, signal);
    if (pending.length) {
      // Back off outside the shared cover/illustration pool. Only final
      // outcomes advance progress and the original asset order is preserved.
      const recover = createTaskPool(() => Math.min(2, imageConcurrency));
      pending.sort((a, b) => a.budget.retryAt - b.budget.retryAt);
      await runPool(pending, recover, async im => {
        const delay = im.budget.retryAt - Date.now();
        if (delay > 0) await measure(signal, 'imageBackoff', () => sleep(delay, signal));
        await runImageTask(() => load(im, true), signal);
      }, () => {}, signal);
    }
    const imgItems = uniqueImages.map(im => im.asset).filter(Boolean);
    const imageAssets = new Map(imgItems.map(im => [im.id, im]));

    setProgress(0, 0, 'cover');
    const cover = await measure(signal, 'coverWait', () => coverPromise);
    trace(signal, 'cover', cover.status);
    setProgress(0, 0, 'packing');
    const checkpoint = createCheckpoint(signal);
    await checkpoint(true);

    // 3) 组装 zip
    const zip = new ZipWriter();
    zip.add('mimetype', utf8.encode('application/epub+zip'));
    zip.add('META-INF/container.xml', utf8.encode(containerXml()));
    const uid = 'esj-' + Date.now();

    if (cover.data) {
      zip.add('OEBPS/' + COVER_IMAGE.href, cover.data, { type: COVER_IMAGE.type });
      zip.add('OEBPS/' + COVER_PAGE.href, utf8.encode(coverXhtml(book.title)));
    }

    for (const font of fonts.resources) {
      zip.add('OEBPS/' + font.href, font.data, { type: font.type });
      delete font.data;
    }
    // 图片
    imgItems.forEach(im => zip.add('OEBPS/' + im.href, im.data, { type: im.type }));
    imgItems.forEach(im => { delete im.data; });

    // 章节
    const chapterItems = [];
    for (const [i, ep] of episodes.entries()) {
      const fname = 'chapter' + (i + 1) + '.xhtml';
      zip.add('OEBPS/' + fname, utf8.encode(chapterXhtml(ep.heading ?? ep.title, resolveImages(ep, imageAssets), ep.css)));
      chapterItems.push({ id: 'chapter' + (i + 1), href: fname, title: ep.title, sections: chapters[i].sections, position: chapters[i].position });
      episodes[i] = null;
      const pause = checkpoint();
      if (pause) await pause;
    }

    const documents = cover.data ? [COVER_PAGE] : [];
    const traditional = (await contentsLanguage) === 'zh-Hant';
    const contentsTitle = traditional ? '目錄' : '目录';
    if (introduction) {
      const title = traditional ? '簡介' : '简介';
      documents.push({ ...SYNOPSIS, title });
      zip.add('OEBPS/' + SYNOPSIS.href, utf8.encode(chapterXhtml(title, resolveImages(introduction, imageAssets))));
    }
    if (embedContents) documents.push({ ...CONTENTS, title: contentsTitle });
    documents.push(...chapterItems);
    const resources = (cover.data ? [COVER_IMAGE] : []).concat(imgItems, fonts.resources);
    const navigation = buildEpubNavigation(documents, convert);
    // 侧栏导航单独存档，「目录」入口指向阅读顺序中的普通页面。
    if (embedContents) {
      let contents = navigation;
      if (supplements.length) {
        // Insert annotations only on the contents page. Keep appendix and spine order intact.
        const items = [];
        let next = 0;
        for (const item of supplements) {
          while (next < chapterItems.length && chapterItems[next].position < item.position) items.push(chapterItems[next++]);
          items.push({ ...item, title: convert ? convert(item.title) : item.title });
        }
        contents = buildEpubNavigation([...documents.slice(0, -chapterItems.length), ...items, ...chapterItems.slice(next)], convert);
      }
      zip.add('OEBPS/' + CONTENTS.href, utf8.encode(tocXhtml(contents, contentsTitle, book.language)));
    }
    const ncxOnly = appleBooksToc === true && needsNcxOnly(navigation);
    if (!ncxOnly) zip.add('OEBPS/' + NAVIGATION.href, utf8.encode(tocXhtml(navigation, contentsTitle, book.language, { navigationDocument: true })));
    zip.add('OEBPS/toc.ncx', utf8.encode(ncxXml(uid, book.title, navigation)));
    const originalTags = new Set(tags.map(tag => stripInvalidXmlCharacters(tag).trim()));
    const subjects = new Set();
    for (const tag of originalTags) {
      if (!tag) continue;
      const subject = convert ? stripInvalidXmlCharacters(convert(tag)).trim() : tag;
      if (subject) subjects.add(subject);
    }
    const description = prepareDescription(descriptionSource, convert);
    zip.add('OEBPS/package.opf', utf8.encode(opfXml(uid, { ...book, subjects: [...subjects], description }, documents, resources, Boolean(cover.data), ncxOnly)));

    const blob = await zip.generate({ compress: true, signal, onProgress: (done, total) => setProgress(done, total, 'packingProgress') });
    checkAbort(signal);
    const suffix = randomSuffix ? '_' + Array.from(crypto.getRandomValues(new Uint8Array(3)),
      byte => byte.toString(16).padStart(2, '0')).join('') : '';
    deliver(book.title + suffix + '.epub', blob, { signal, onHandoff });
    return { images: imgItems.length, coverStatus: cover.status, failedChapters, failedImages: uniqueImages.length - imgItems.length };
  }
}
