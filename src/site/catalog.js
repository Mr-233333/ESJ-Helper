import { checkAbort } from '../platform/abort.js';
import { readOriginalPage } from './original-page.js';

const SITE_HOSTS = new Set(['www.esjzone.one', 'esjzone.one', 'www.esjzone.cc', 'esjzone.cc']);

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
  const chapterList = page.getElementById('chapterList');
  if (!chapterList) return { chapters, extras };
  const sectionPaths = new Map();

  function getSectionPath(details) {
    if (!details || !chapterList.contains(details)) return [];
    if (!sectionPaths.has(details)) {
      const ancestors = getSectionPath(details.parentElement.closest('details'));
      const title = details.querySelector(':scope > summary')?.textContent.trim();
      sectionPaths.set(details, title ? [...ancestors, { title }] : ancestors);
    }
    return sectionPaths.get(details);
  }

  const extraTitle = /^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;
  chapterList.querySelectorAll('a[href*="/forum/"]').forEach((a, position) => {
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch { return; }
    url.hash = '';
    // 目录里的另一站链接改用当前站点，沿用当前页面的登录状态。
    const chapterUrl = SITE_HOSTS.has(url.hostname) && ['https:', 'http:'].includes(url.protocol)
      ? location.origin + url.pathname + url.search
      : url.href;
    const original = originals.get(chapterUrl);
    const title = original?.title || (a.textContent.trim() || a.getAttribute('data-title') || '').trim();
    if (!title) return;
    const sections = original?.sections ?? getSectionPath(a.closest('details'));
    const entry = { title, url: chapterUrl, sections, position };
    const group = extraTitle.test(title) ? extras : chapters;
    group.push(entry);
  });
  return chapters.length ? { chapters, extras } : { chapters: extras, extras: [] };
}

let originalDetail;

function extractOriginalDetail(page) {
  const { chapters, extras } = collectChapters(page);
  if (!(chapters.length || extras.length) || !page.querySelector('.book-detail h2')) return null;
  return { book: getBookInfo(page), chapters: new Map([...chapters, ...extras].map(chapter => [chapter.url, chapter])) };
}

export function rememberOriginalDetail() {
  if (originalDetail) return;
  const detail = extractOriginalDetail(document);
  if (detail) originalDetail = detail;
}

export async function readOriginalDetail(signal) {
  checkAbort(signal);
  if (originalDetail) return originalDetail;
  try {
    const page = await readOriginalPage(signal);
    checkAbort(signal);
    originalDetail ||= extractOriginalDetail(page);
    return originalDetail;
  } catch {
    checkAbort(signal);
    return null;
  }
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
  return { selection, chapterCount: chapters.length, extraCount: extras.length };
}
