import { chapterAddress } from '../../site/chapter-url.js';
import { clearFinalParagraphMargin, prepareContent } from './chapter.js';
import { convertChapterText } from '../../conversion/text.js';
import { stripInvalidXmlCharacters } from './documents.js';

const readingTags = new Set(`a b bdi bdo blockquote br cite code dd del details summary div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/));
const legacyTags = new Map([['center', 'div'], ['font', 'span'], ['strike', 's'], ['tt', 'span']]);
const formattingProperties = `background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-top padding-right padding-bottom padding-left float width height
  max-width max-height list-style-type
  border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius`.split(/\s+/);
for (const side of ['top', 'right', 'bottom', 'left']) {
  for (const part of ['width', 'style', 'color']) formattingProperties.push('border-' + side + '-' + part);
}
const numericAttributes = { img: ['width', 'height'], ol: ['start'], li: ['value'], th: ['rowspan', 'colspan'], td: ['rowspan', 'colspan'] };
const excludedReadingNodes = 'script,style,noscript,template,iframe,object,svg,math,[hidden]';
const excludedDescriptionNodes = `${excludedReadingNodes},applet,audio,canvas,embed,img,picture,source,track,video`;
const paragraphTags = new Set('blockquote details summary div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul'.split(' '));

function resolveUrl(value, protocols) {
  if (!value?.trim()) return;
  try {
    const url = new URL(value, location.href);
    if (protocols.includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Ignore malformed URLs in the source formatting. */ }
}

function copyFormatting(source, target) {
  const style = target.style;
  const align = source.getAttribute('align');
  if (source.localName === 'center') style.textAlign = 'center';
  if (align) style.textAlign = align;
  if (source.localName === 'tt') style.fontFamily = 'monospace';
  if (source.localName === 'font') {
    const size = Number(source.getAttribute('size'));
    if (size >= 1 && size <= 7 && Number.isInteger(size)) style.fontSize = `${[10, 13, 16, 18, 24, 32, 48][size - 1]}px`;
    style.fontFamily = source.getAttribute('face') || '';
    style.color = source.getAttribute('color') || '';
  }
  if (source.matches('img.fr-dib.fr-fic')) {
    style.display = 'block';
    style.marginLeft = style.marginRight = 'auto';
    style.float = 'none';
  }
  if (['block', 'inline', 'inline-block'].includes(source.style.display)) style.display = source.style.display;
  // Only a single CSSOM-parsed gradient with literal stops, never a second image layer.
  const gradient = source.style.backgroundImage;
  if (/^linear-gradient\((?:[^()\\]|rgba?\([\d.,% /]+\))+\)$/i.test(gradient)) style.backgroundImage = gradient;
  for (const property of formattingProperties) {
    const value = source.style.getPropertyValue(property);
    if (value && !/\b(?:url|var)\s*\(/i.test(value)) {
      style.setProperty(property, value, source.style.getPropertyPriority(property));
    }
  }
}

function appendReadingNode(source, parent, excluded, options) {
  const doc = parent.ownerDocument;
  if (source.nodeType === Node.TEXT_NODE) {
    parent.append(doc.createTextNode(source.data));
    return;
  }
  if (source.nodeType !== Node.ELEMENT_NODE || source.matches(excluded)) return;

  const { catalog, links } = options;
  const entry = catalog?.get(source);
  if (catalog && source.matches('p.non a[href], summary a[href]')) {
    parent.append(source.textContent);
    return;
  }
  if (catalog && !entry && (source.matches('details, a[href]') ||
      (source.matches('p.non') && /[^\s\u200b]/.test(source.textContent)))) return;
  const tag = legacyTags.get(source.localName) ?? source.localName;
  if (!readingTags.has(tag)) {
    for (const child of source.childNodes) appendReadingNode(child, parent, excluded, options);
    return;
  }

  const node = doc.createElement(tag);
  copyFormatting(source, node);
  if (tag === 'details' && source.hasAttribute('open')) node.setAttribute('open', 'open');
  if (source.matches('p.non')) node.className = 'non';
  if (source.id && !/\s/.test(source.id) && !options.ids.has(source.id)) {
    options.ids.add(source.id);
    node.id = source.id;
  }
  for (const attr of ['lang', 'dir']) {
    if (source.hasAttribute(attr)) node.setAttribute(attr, source.getAttribute(attr));
  }
  if (tag === 'a') {
    const href = catalog ? entry?.url : resolveUrl(source.getAttribute('href'), ['http:', 'https:', 'mailto:']);
    if (href) node.setAttribute('href', links?.get(chapterAddress(href)) ?? href);
  }
  if (tag === 'img') {
    const src = ['data-original', 'data-src', 'src']
      .map(attr => resolveUrl(source.getAttribute(attr), ['http:', 'https:'])).find(Boolean);
    if (!src) return;
    if (catalog) {
      const link = source.closest('a[href]');
      if (new URL(src).origin !== location.origin || (link && !links.has(catalog.get(link)?.url))) return;
    }
    node.setAttribute('src', src);
    node.setAttribute('alt', source.getAttribute('alt') ?? '');
  }
  for (const attr of numericAttributes[tag] ?? []) {
    const value = source.getAttribute(attr);
    if (/^\d+$/.test(value)) node.setAttribute(attr, value);
  }
  for (const child of source.childNodes) appendReadingNode(child, node, excluded, options);
  if (tag === 'a' && entry) {
    if (!node.textContent.trim()) node.append(entry.title);
    if (!links.has(entry.url)) node.append(options.externalNote);
  }
  if (tag === 'details' && !node.querySelector(':scope > summary')) node.prepend(doc.createElement('summary'));
  parent.append(node);
}

function cleanReading(source, excluded, options = {}) {
  const doc = document.implementation.createHTMLDocument();
  appendReadingNode(source, doc.body, excluded, { ...options, ids: new Set() });
  return doc.body;
}

export function prepareSynopsis(source, imgCounter, imgMap, convert, links) {
  if (!source) return null;
  const body = cleanReading(source, excludedReadingNodes, { links });
  if (!body.textContent.replace(/[\s\u200b]/g, '') && !body.querySelector('img')) return null;
  return prepareContent(body, imgCounter, imgMap, convert, { preserveImageStyle: true });
}

function trimContents(group) {
  const empty = node => {
    if (node.nodeType === 3) return !/[^\s\u200b]/.test(node.data);
    if (!node.matches('br, p') || /[^\s\u200b]/.test(node.textContent) ||
        node.id || node.querySelector('img, hr, a[href], [id]')) return false;
    return ![node, ...node.querySelectorAll('[style]')].some(el =>
      el.style.background || el.style.backgroundImage || el.style.backgroundColor ||
      ['Top','Right','Bottom','Left'].some(side => el.style['border' + side + 'Style'] && el.style['border' + side + 'Style'] !== 'none'));
  };
  while (group.firstChild && empty(group.firstChild)) group.firstChild.remove();
  const summary = group.querySelector(':scope > summary');
  while (summary?.nextSibling && empty(summary.nextSibling)) summary.nextSibling.remove();
  while (group.lastChild && empty(group.lastChild)) group.lastChild.remove();
  clearFinalParagraphMargin(group, 'div, a');
}

export function prepareContents(chapters, supplements, links, traditional, imgCounter, imgMap, convert) {
  const source = chapters[0].node.closest('#chapterList');
  const catalog = new Map();
  for (const item of [...chapters, ...supplements]) {
    catalog.set(item.node, item);
    for (const section of item.sections || []) catalog.set(section.node, section);
    for (let parent = item.node.parentElement; parent && parent !== source; parent = parent.parentElement) {
      if (parent.matches('details')) catalog.set(parent, true);
    }
  }
  const body = cleanReading(source, excludedReadingNodes, { catalog, links,
    externalNote: traditional ? '（僅連結，未下載）' : '（仅链接，未下载）' });
  for (const group of body.querySelectorAll('details')) trimContents(group);
  trimContents(body.firstElementChild);
  return prepareContent(body, imgCounter, imgMap, convert, { preserveImageStyle:true, catalog:true });
}

function descriptionText(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.data;
  const tag = node.localName;
  if (tag === 'br') return '\n';
  if (tag === 'hr') return '\n───\n';
  const text = Array.from(node.childNodes, descriptionText).join('');
  if (paragraphTags.has(tag)) return `\n\n${text}\n\n`;
  if (tag === 'li' || tag === 'dt' || tag === 'dd' || tag === 'tr') return `\n${text}\n`;
  if (tag === 'td' || tag === 'th') return `${text}\t`;
  return text;
}

export function prepareDescription(source, convert) {
  if (!source) return;
  try {
    const body = cleanReading(source, excludedDescriptionNodes);
    if (convert) {
      const texts = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      for (let node = texts.nextNode(); node; node = texts.nextNode()) {
        node.data = stripInvalidXmlCharacters(node.data);
      }
      convertChapterText(body, convert);
    }
    const text = stripInvalidXmlCharacters(descriptionText(body))
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (text.replace(/\u200b/g, '').trim()) return text;
  } catch { /* Optional metadata must not block the export. */ }
}
