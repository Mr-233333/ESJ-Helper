import { convertChapterText } from '../../conversion/text.js';
import { hasMappedChapter } from '../../site/mapped-text.js';

const XML_NAME = /^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u;
const XMLNS = 'http://www.w3.org/2000/xmlns/';

export function chapterHtml(element) {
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
  // A separator inside inline markup must also be a phrasing element in XHTML.
  for (const rule of element.querySelectorAll('hr')) {
    if (rule.parentElement.matches('em,strong,b,i,s,span,a,p')) {
      const separator = doc.createElement('span');
      separator.setAttribute('role', 'separator');
      separator.style.cssText = 'display:block;border-top:1px solid';
      rule.replaceWith(separator);
    }
  }
  trimChapterEnd(element);
  const chapter = doc.createElement('div');
  chapter.className = 'chapter';
  while (element.firstChild) chapter.appendChild(element.firstChild);
  return new XMLSerializer().serializeToString(chapter)
    .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '');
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

// 提取正文 HTML 并为插图分配包内资源编号。
export function parseHtml(html, imgCounter, imgMap, convert) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const el = doc.querySelector('.forum-content');
  return el ? prepareContent(el, imgCounter, imgMap, convert && !hasMappedChapter(el) ? convert : null) : null;
}

export function prepareContent(el, imgCounter, imgMap, convert, preserveImageStyle = false) {
  const doc = el.ownerDocument;
  el.querySelectorAll('script,style').forEach(n => n.remove());
  if (convert) convertChapterText(el, convert);
  const images = [];
  el.querySelectorAll('img').forEach(img => {
    const source = img.closest('picture') || img;
    const src = img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-original');
    if (!src) { source.remove(); return; }
    let abs;
    try { abs = new URL(src, location.href).href; } catch (e) { source.remove(); return; }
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
  return { html: chapterHtml(el), images };
}
