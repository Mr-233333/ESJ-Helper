import { prepareContent } from './chapter.js';

const readingTags = new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/));
const legacyTags = new Map([['center', 'div'], ['font', 'span'], ['strike', 's'], ['tt', 'span']]);
const formattingProperties = `background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/);
const numericAttributes = { img: ['width', 'height'], ol: ['start'], li: ['value'], th: ['rowspan', 'colspan'], td: ['rowspan', 'colspan'] };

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

function appendReadingNode(source, parent) {
  const doc = parent.ownerDocument;
  if (source.nodeType === Node.TEXT_NODE) {
    parent.append(doc.createTextNode(source.data));
    return;
  }
  if (source.nodeType !== Node.ELEMENT_NODE || source.matches('script,style,noscript,template,iframe,object,svg,math,[hidden]')) return;

  const tag = legacyTags.get(source.localName) ?? source.localName;
  if (!readingTags.has(tag)) {
    for (const child of source.childNodes) appendReadingNode(child, parent);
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
  for (const child of source.childNodes) appendReadingNode(child, node);
  parent.append(node);
}

export function prepareSynopsis(source, imgCounter, imgMap, convert) {
  if (!source) return null;
  const doc = document.implementation.createHTMLDocument();
  appendReadingNode(source, doc.body);
  if (!doc.body.textContent.replace(/[\s\u200b]/g, '') && !doc.body.querySelector('img')) return null;
  return prepareContent(doc.body, imgCounter, imgMap, convert, true);
}
