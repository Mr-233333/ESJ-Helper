import { chapterAddress, externalAddress, SITE_HOSTS } from './chapter-url.js';
import { checkAbort } from '../platform/abort.js';
import { inspectChapter } from './chapter-status.js';
import { discardOriginalPage, pageContext, readOriginalPage } from './original-page.js';

function getBookTags(page) {
  const tags = new Set();
  for (const widget of page.querySelectorAll('.offcanvas-wrapper section.widget-tags')) {
    const heading = widget.querySelector(':scope > .widget-title')?.textContent.trim();
    if (!/^[内內]容[标標][签籤簽]$/.test(heading)) continue;
    for (const link of widget.querySelectorAll(':scope > a.tag[href^="/tags/"]')) {
      const tag = link.textContent.trim();
      if (tag) tags.add(tag);
    }
  }
  return [...tags];
}

function getBookSource() {
  const url = new URL(location.href);
  if (['https:', 'http:'].includes(url.protocol) && SITE_HOSTS.has(url.hostname) &&
      !url.username && !url.password && /^\/detail\/\d+\.html$/.test(url.pathname)) {
    return url.origin + url.pathname;
  }
}

export function getBookInfo(page = document) {
  const heading = page.querySelector('.book-detail h2')?.textContent.trim();
  const title = heading || (page.title || '')
    .replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i, '')
    .replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i, '')
    .trim() || 'esjzone_novel';

  const authorLabel = /^作者\s*[:：]\s*/;
  const authorRow = Array.from(page.querySelectorAll('ul.book-detail > li'))
    .map(row => row.textContent.replace(/\s+/g, ' ').trim())
    .find(text => authorLabel.test(text));
  const author = authorRow?.replace(authorLabel, '') || '';
  const synopsis = page.querySelector('#details .description')?.cloneNode(true);
  return { title, author, synopsis, tags: getBookTags(page), source: getBookSource() };
}

export function collectChapters(page = document, originals = new Map()) {
  const chapters = [];
  const extras = [];
  const source = page.getElementById('chapterList');
  const supplements = [];
  if (!source) return { chapters, extras, supplements, missing: true };
  // A detached, inert list keeps rich labels and order together, without loading its images.
  const chapterList = document.implementation.createHTMLDocument().importNode(source, true);
  const bookId = location.pathname.match(/^\/detail\/(\d+)\.html$/)?.[1];
  const labels = new Map();
  const restored = new Set();
  const sectionPaths = new Map();

  function getSectionPath(details) {
    if (!details || !chapterList.contains(details)) return [];
    if (!sectionPaths.has(details)) {
      const ancestors = getSectionPath(details.parentElement.closest('details'));
      const node = details.querySelector(':scope > summary');
      const title = node?.textContent.trim();
      sectionPaths.set(details, title ? [...ancestors, { title, node }] : ancestors);
    }
    return sectionPaths.get(details);
  }

  const extraTitle = /^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;
  chapterList.querySelectorAll('details, a[href], p.non').forEach((node, position) => {
    if (node.closest('summary') || node.parentElement.closest('p.non, a')) return;
    const parent = node.parentElement.closest('details');
    if (node.matches('details')) {
      labels.delete(parent);
      return;
    }
    const path = getSectionPath(parent);
    const label = node.textContent.trim();
    if (node.matches('p.non')) {
      if (/[^\s\u200b]/.test(label)) {
        const group = { title: label, node };
        labels.set(parent, group);
        supplements.push(group);
      }
      return;
    }
    const href = node.getAttribute('href');
    const local = chapterAddress(href);
    if (local && bookId && !local.startsWith(location.origin + '/forum/' + bookId + '/')) return;
    const url = local || (node.hasAttribute('data-title') && externalAddress(href));
    if (!url) return;
    const original = originals.get(url);
    const title = original?.title || label || node.getAttribute('data-title')?.trim();
    if (!title) return;
    const sections = labels.has(parent) ? [...path, labels.get(parent)] : path;
    // Restore rich text by chapter identity, never replay the snapshot's old order.
    if (original?.node) {
      node.replaceChildren(...original.node.cloneNode(true).childNodes);
      const headings = original.sections.filter(group => group.node.localName === 'summary');
      for (const [i, group] of sections.entries()) {
        if (restored.has(group)) continue;
        const old = group.node.localName === 'summary' ? headings[i] : original.sections.find(g => g.node.localName === 'p');
        if (!old) continue;
        group.title = old.title;
        group.node.replaceChildren(...old.node.cloneNode(true).childNodes);
        if (group.node.localName === 'summary') group.node.parentElement.open = old.node.parentElement.open;
        restored.add(group);
      }
    }
    const group = !local ? supplements : extraTitle.test(title) ? extras : chapters;
    group.push({ title, url, sections, position, node });
  });
  return chapters.length ? { chapters, extras, supplements } : { chapters: extras, extras: [], supplements };
}

let originalDetail;
let stopPrefetch;

function extractOriginalDetail(page) {
  const source = getBookSource();
  if (!source || !page.querySelector('.book-detail h2')?.textContent.trim() ||
      ['login', 'restricted', 'request-error'].includes(inspectChapter(page).state)) return;
  for (const node of page.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    const declared = node.getAttribute('href') || node.getAttribute('content');
    try { if (declared && new URL(declared, source).pathname !== location.pathname) return; }
    catch { return; }
  }
  const { chapters, extras, supplements } = collectChapters(page);
  const entries = [...chapters, ...extras];
  const prefix = '/forum/' + location.pathname.match(/\d+/)[0] + '/';
  if (!entries.some(ch => ch.url.startsWith(location.origin + prefix)) ||
      entries.length !== [...page.querySelectorAll('#chapterList a[href]')].filter(a => !a.closest('summary, p.non') && chapterAddress(a.getAttribute('href'))?.startsWith(location.origin + prefix)).length) return;
  const book = getBookInfo(page);
  if (page !== document) {
    const live = getBookInfo();
    if ((live.author && !book.author) || (live.synopsis && !book.synopsis) || (live.tags.length && !book.tags.length)) return;
  }
  const originals = new Map(entries.map(ch => [ch.url, ch]));
  for (const item of supplements) if (item.url) originals.set(item.url, item);
  return { key: pageContext(), book, chapters: originals };
}

export function cachedOriginalDetail(catalog) {
  if (!originalDetail || originalDetail.key !== pageContext()) return;
  catalog ||= collectChapters();
  if (catalog.chapters.length && [...catalog.chapters, ...catalog.extras].every(ch => originalDetail.chapters.has(ch.url))) {
    return originalDetail;
  }
}

export function rememberOriginalDetail() {
  if (!cachedOriginalDetail()) originalDetail = extractOriginalDetail(document);
}

export async function readOriginalDetail(signal, background = false, timeout) {
  checkAbort(signal);
  const cached = cachedOriginalDetail();
  if (cached) return cached;
  let page;
  try {
    const pending = readOriginalPage(signal, background ? 'low' : 'auto', timeout);
    // Register the foreground reader before releasing the idle reader.
    if (!background) stopPrefetch?.();
    page = await pending;
    checkAbort(signal);
    originalDetail = extractOriginalDetail(page);
    if (cachedOriginalDetail()) return originalDetail;
    originalDetail = undefined;
    discardOriginalPage(page);
  } catch (error) {
    checkAbort(signal);
    if (page) discardOriginalPage(page);
    if (timeout !== undefined && error?.kind === 'timeout') throw error;
  }
  return null;
}

export function prepareOriginalDetail(isOriginal) {
  if (!getBookSource()) return;
  if (isOriginal) rememberOriginalDetail();
  if (cachedOriginalDetail() || isOriginal) return;
  let idle, timer, controller;
  function stop() {
    window.removeEventListener('load', schedule);
    window.removeEventListener('pagehide', stop);
    document.removeEventListener('visibilitychange', schedule);
    clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback?.(idle);
    controller?.abort();
    stopPrefetch = undefined;
  }
  function schedule() {
    if (document.readyState !== 'complete') return;
    if (document.hidden) {
      if (controller) stop();
      return;
    }
    if (timer !== undefined || idle !== undefined) return;
    if (window.requestIdleCallback) idle = requestIdleCallback(run);
    else timer = setTimeout(run, 300);
  }
  function run() {
    timer = idle = undefined;
    if (document.hidden) return;
    if (controller || cachedOriginalDetail() || navigator.connection?.saveData) return stop();
    controller = new AbortController();
    void readOriginalDetail(controller.signal, true).catch(() => {}).finally(stop);
  }
  stopPrefetch = stop;
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', stop);
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}

export function selectChapters(catalog, range, format) {
  const chapters = catalog.chapters.slice(range.start - 1, range.end);
  const wholeBook = range.start === 1 && range.end === catalog.chapters.length;
  const extras = wholeBook ? catalog.extras : [];
  const selection = [...extras, ...chapters];
  if (format === 'epub' && extras.length && selection.some(chapter => chapter.sections.length)) {
    // 有篇章的 EPUB 按网页顺序放回附录，避免在目录里拆开同一个篇章。
    selection.sort((a, b) => a.position - b.position);
  }
  return { selection, supplements: wholeBook ? catalog.supplements : [], chapterCount: chapters.length, extraCount: extras.length };
}
