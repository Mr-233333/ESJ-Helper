import { convertChapterText } from '../../conversion/text.js';
import { stripInvalidXmlCharacters } from './documents.js';

const XML_NAME = /^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u;
const XMLNS = 'http://www.w3.org/2000/xmlns/';
const chapterContainers = 'div,center,blockquote,section,article';
const chapterStartBlocks = 'p,' + chapterContainers;
const chapterStartInline = 'span,b,strong,i,em,u,s,sub,sup,font';

export function chapterHtml(element, trimStart = false, mapped = false, probe, catalog = false) {
  // HTML 解析器会保留 width: 一类属性。先清理非法名称，再按 XML 规则序列化。
  for (const node of element.querySelectorAll('*')) {
    if (!XML_NAME.test(node.localName)) {
      node.replaceWith(...node.childNodes);
      continue;
    }
    for (const attr of Array.from(node.attributes)) {
      if (!XML_NAME.test(attr.localName) || attr.name === 'xmlns' || attr.namespaceURI === XMLNS) {
        node.removeAttributeNode(attr);
      }
    }
  }
  const doc = element.ownerDocument;
  const comments = doc.createTreeWalker(element, NodeFilter.SHOW_COMMENT);
  for (let comment = comments.nextNode(); comment;) {
    const next = comments.nextNode();
    comment.remove();
    comment = next;
  }
  normalizeRuby(element);
  // A separator inside inline markup must also be a phrasing element in XHTML.
  for (const rule of element.querySelectorAll('hr')) {
    if (rule.parentElement.matches('em,strong,b,i,s,span,a,p')) {
      const separator = doc.createElement('span');
      separator.setAttribute('role', 'separator');
      separator.style.cssText = 'display:block;border-top:1px solid';
      rule.replaceWith(separator);
    }
  }
  const start = trimStart && trimChapterStart(element);
  if (!catalog) trimChapterEnd(element);
  probe?.('clean', element, start?.reason, start?.blocked);
  if (!catalog) clearFinalParagraphMargin(element);
  const chapter = doc.createElement('div');
  chapter.className = 'chapter';
  if (mapped) {
    // Both the initial export and image resolution replace the chapter root.
    const source = element.closest('[lang], [xml\\:lang]');
    const lang = source?.lang || source?.getAttribute('xml:lang');
    if (lang) {
      try { Intl.getCanonicalLocales(lang); chapter.lang = lang; } catch { /* Ignore invalid language tags. */ }
    }
    for (const property of ['font-feature-settings', 'font-language-override', 'font-variant']) {
      const value = element.style.getPropertyValue(property);
      if (value) chapter.style.setProperty(property, value);
    }
  }
  while (element.firstChild) chapter.appendChild(element.firstChild);
  return stripInvalidXmlCharacters(new XMLSerializer().serializeToString(chapter));
}

function normalizeRuby(element) {
  function asInline(node) {
    if (!node.hasAttributes()) {
      node.replaceWith(...node.childNodes);
      return;
    }
    const span = node.ownerDocument.createElement('span');
    for (const attr of Array.from(node.attributes)) span.setAttributeNode(node.removeAttributeNode(attr));
    span.append(...node.childNodes);
    node.replaceWith(span);
  }

  // Work from the inside out to keep any complete nested annotations intact.
  for (const ruby of Array.from(element.querySelectorAll('ruby')).reverse()) {
    const readings = [...ruby.querySelectorAll(':scope > rt')];
    if (readings.some(rt => /[^\s\u200b]/u.test(stripInvalidXmlCharacters(rt.textContent)))) continue;
    readings.forEach(rt => rt.remove());
    ruby.querySelectorAll(':scope > rp').forEach(asInline);
    asInline(ruby);
  }
}

// Check the whole blank paragraph before removing even its first break.
// CSSOM alone drops invalid declarations, so fail closed on unknown input.
function layoutOnly(node) {
  for (const { name, value } of node.attributes) {
    if (name === 'class') continue;
    if (name === 'align' && /^(left|center|right|justify)$/i.test(value)) continue;
    if (name !== 'style') return false;
    for (const part of value.split(';')) {
      if (!part.trim()) continue;
      const property = part.split(':', 1)[0].trim().toLowerCase();
      if (!/^(?:(?:margin|padding)(?:-top|-bottom|-left|-right)?|text-align|text-indent|line-height|font-size|font-family|font-weight|font-style|color|white-space|letter-spacing|word-spacing)$/.test(property) ||
          !node.style.getPropertyValue(property)) return false;
    }
  }
  return true;
}

function paragraphBlocker(node) {
  if (node.nodeType === Node.TEXT_NODE) return /[^\s\u200b]/.test(node.data) ? node : null;
  if (node.nodeType !== Node.ELEMENT_NODE || !node.matches('p,br,' + chapterStartInline) || !layoutOnly(node)) return node;
  for (const child of node.childNodes) {
    const blocker = paragraphBlocker(child);
    if (blocker) return blocker;
  }
}

function trimChapterStart(container) {
  let blocked;
  let reason = 'end';
  const pendingSpaces = [];

  function clearSpaces() {
    for (const node of pendingSpaces) node.remove();
    pendingSpaces.length = 0;
  }

  function visit(parent) {
    for (let node = parent.firstChild, next; node; node = next) {
      next = node.nextSibling;
      if (node.nodeType === Node.TEXT_NODE) {
        if (!/^[\s\u200b]*$/.test(node.data)) {
          reason = 'text';
          node.data = node.data.replace(/^[ \t\r\n\f\u200b]*[\r\n]/, '');
          return false;
        }
        // Spaces in the first content line may be intentional indentation.
        pendingSpaces.push(node);
        continue;
      }
      if (node.localName === 'p') {
        const blocker = paragraphBlocker(node);
        if (!blocker) {
          clearSpaces();
          node.remove();
          continue;
        }
        if (blocker.hasAttributes?.()) blocked = blocker;
        else if (node.hasAttributes()) blocked = node;
        if (blocked || blocker.nodeType !== Node.TEXT_NODE) {
          reason = blocked ? 'attributes' : 'element';
          return false;
        }
      }
      if (node.nodeType !== Node.ELEMENT_NODE || node.attributes.length) {
        if (node.nodeType === Node.ELEMENT_NODE) blocked = node;
        reason = blocked ? 'attributes' : 'other';
        return false;
      }
      const block = node.matches(chapterStartBlocks);
      if (block || node.matches('hr,pre,table,ul,ol,dl,figure,h1,h2,h3,h4,h5,h6')) clearSpaces();
      if (node.localName === 'br') {
        clearSpaces();
        node.remove();
        continue;
      }
      if (!block && !node.matches(chapterStartInline)) {
        reason = node.localName === 'hr' ? 'hr' : 'element';
        return false;
      }
      if (!visit(node)) return false;
      if (block) clearSpaces();
      if (block || !node.hasChildNodes()) node.remove();
      else pendingSpaces.push(node);
    }
    return true;
  }

  if (visit(container)) clearSpaces();
  return { reason, blocked };
}

// 从章末向前清理空行，遇到正文、图片或分隔线就停止。
function trimChapterEnd(container) {
  while (container.lastChild) {
    const node = container.lastChild;
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.data.replace(/[\s\u200b]+$/, '');
      if (text) {
        node.data = text;
        return;
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      if (!node.matches('br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article')) return;
      trimChapterEnd(node);
      if (node.hasChildNodes()) return;
    } else if (node.nodeType !== Node.COMMENT_NODE) {
      return;
    }
    node.remove();
  }
}

// Only follow the cleaned tail. A trailing image, anchor or bare text ends the search.
export function clearFinalParagraphMargin(container, containers = chapterContainers) {
  let node = container.lastChild;
  while (node?.matches?.(containers)) {
    node = node.lastChild;
    while (node?.nodeType === 3 && !node.data.trim()) node = node.previousSibling;
  }
  if (node?.localName !== 'p' || !/[^\s\u200b]/u.test(stripInvalidXmlCharacters(node.textContent))) return;
  const { style } = node;
  style.setProperty('margin-bottom', '0', style.getPropertyPriority('margin-bottom'));
}

// 提取正文 HTML 并为插图分配包内资源编号。
export function parseChapterContent(body, imgCounter, imgMap, convert, mapped, probe, base) {
  return prepareContent(body, imgCounter, imgMap, convert, { trimStart: true, mapped, probe, base });
}

export function prepareContent(el, imgCounter, imgMap, convert, { preserveImageStyle = false, catalog = false, trimStart = false, mapped = false, probe, base = location.href } = {}) {
  const doc = el.ownerDocument;
  el.querySelectorAll('script,style').forEach(n => n.remove());
  if (convert) convertChapterText(el, convert);
  const images = [];
  el.querySelectorAll('img').forEach(img => {
    const source = img.closest('picture') || img;
    const src = img.getAttribute('data-original') || img.getAttribute('data-src') || img.getAttribute('src');
    if (!src) { source.remove(); return; }
    let abs;
    try { abs = new URL(src, base).href; } catch (e) { source.remove(); return; }
    const id = imgMap[abs] ||= 'img' + ++imgCounter.n;
    images.push({ url: abs, id });
    // 只留下本地 src，避免 srcset、picture 或延迟加载属性覆盖它。
    const illustration = doc.createElement('img');
    illustration.setAttribute('src', 'images/' + id);
    illustration.setAttribute('alt', img.getAttribute('alt') ?? '');
    if (preserveImageStyle) {
      for (const attr of ['style', 'width', 'height']) {
        if (img.hasAttribute(attr)) illustration.setAttribute(attr, img.getAttribute(attr));
      }
    }
    source.replaceWith(illustration);
  });
  return { html: chapterHtml(el, trimStart, mapped, probe, catalog), images };
}
