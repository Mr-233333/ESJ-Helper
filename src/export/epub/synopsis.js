import { prepareContent } from './chapter.js';
import { convertChapterText } from '../../conversion/text.js';
import { stripInvalidXmlCharacters } from './documents.js';

const readingTags = new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/));
const legacyTags = new Map([['center', 'div'], ['font', 'span'], ['strike', 's'], ['tt', 'span']]);
const formattingProperties = `background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/);
const numericAttributes = { img: ['width', 'height'], ol: ['start'], li: ['value'], th: ['rowspan', 'colspan'], td: ['rowspan', 'colspan'] };
const excludedReadingNodes = 'script,style,noscript,template,iframe,object,svg,math,[hidden]';
const excludedDescriptionNodes = `${excludedReadingNodes},applet,audio,canvas,embed,img,picture,source,track,video`;
const paragraphTags = new Set('blockquote div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul'.split(' '));

function resolveUrl(value, protocols) {
  if (!value?.trim()) return;
  try {
    const url = new URL(value, document.baseURI);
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
  for (const property of formattingProperties) {
    const value = source.style.getPropertyValue(property);
    if (value && !/\b(?:url|var)\s*\(/i.test(value)) style.setProperty(property, value);
  }
}

function appendReadingNode(source, parent, excluded) {
  const doc = parent.ownerDocument;
  if (source.nodeType === Node.TEXT_NODE) {
    parent.append(doc.createTextNode(source.data));
    return;
  }
  if (source.nodeType !== Node.ELEMENT_NODE || source.matches(excluded)) return;

  const tag = legacyTags.get(source.localName) ?? source.localName;
  if (!readingTags.has(tag)) {
    for (const child of source.childNodes) appendReadingNode(child, parent, excluded);
    return;
  }

  const node = doc.createElement(tag);
  copyFormatting(source, node);
  for (const attr of ['lang', 'dir']) {
    if (source.hasAttribute(attr)) node.setAttribute(attr, source.getAttribute(attr));
  }
  if (tag === 'a') {
    const href = resolveUrl(source.getAttribute('href'), ['http:', 'https:', 'mailto:']);
    if (href) node.setAttribute('href', href);
  }
  if (tag === 'img') {
    const src = ['data-original', 'data-src', 'src']
      .map(attr => resolveUrl(source.getAttribute(attr), ['http:', 'https:'])).find(Boolean);
    if (!src) return;
    node.setAttribute('src', src);
    node.setAttribute('alt', source.getAttribute('alt') ?? '');
  }
  for (const attr of numericAttributes[tag] ?? []) {
    const value = source.getAttribute(attr);
    if (/^\d+$/.test(value)) node.setAttribute(attr, value);
  }
  for (const child of source.childNodes) appendReadingNode(child, node, excluded);
  parent.append(node);
}

function cleanSynopsis(source, excluded) {
  const doc = document.implementation.createHTMLDocument();
  appendReadingNode(source, doc.body, excluded);
  return doc.body;
}

export function prepareSynopsis(source, imgCounter, imgMap, convert) {
  if (!source) return null;
  const body = cleanSynopsis(source, excludedReadingNodes);
  if (!body.textContent.replace(/[\s\u200b]/g, '') && !body.querySelector('img')) return null;
  return prepareContent(body, imgCounter, imgMap, convert, { preserveImageStyle: true });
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
    const body = cleanSynopsis(source, excludedDescriptionNodes);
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
