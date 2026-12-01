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

function alignConvertedText(before, after) {
  const anchors = [[0, 0]];
  let start = 0;
  let endBefore = before.length, endAfter = after.length;
  while (start < endBefore && start < endAfter && before[start] === after[start]) start++;
  if (start) anchors.push([start, start]);
  while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
    endBefore--;
    endAfter--;
  }

  // 只在词组扩缩且改动范围较小时寻找内部对齐点，避免长段落出现平方级开销。
  const width = endAfter - start + 1, height = endBefore - start + 1;
  if (width > 1 && height > 1 && width * height <= 32768) {
    const common = new Uint16Array(width * height);
    for (let row = height - 2; row >= 0; row--) {
      for (let column = width - 2; column >= 0; column--) {
        const cell = row * width + column;
        common[cell] = before[start + row] === after[start + column]
          ? common[cell + width + 1] + 1
          : Math.max(common[cell + 1], common[cell + width]);
      }
    }
    for (let row = 0, column = 0; row < height - 1 && column < width - 1;) {
      const cell = row * width + column;
      if (before[start + row] === after[start + column]) {
        anchors.push([start + ++row, start + ++column]);
      } else if (common[cell + 1] > common[cell + width]) {
        column++;
      } else {
        row++;
      }
    }
  }
  anchors.push([endBefore, endAfter], [before.length, after.length]);
  return anchors;
}

function convertInlineText(nodes, convert) {
  if (!nodes.length) return;
  if (nodes.length === 1) {
    nodes[0].data = convert(nodes[0].data);
    return;
  }
  const parts = nodes.map(node => Array.from(convert(node.data)));
  const before = parts.flat();
  const after = Array.from(convert(nodes.map(node => node.data).join('')));
  const anchors = before.length === after.length ? [[0, 0], [before.length, after.length]] : alignConvertedText(before, after);
  let inputOffset = 0, outputOffset = 0, anchor = 0;
  for (const [index, node] of nodes.entries()) {
    inputOffset += parts[index].length;
    while (anchor + 1 < anchors.length - 1 && inputOffset >= anchors[anchor + 1][0]) anchor++;
    const [left, leftOut] = anchors[anchor];
    const [right, rightOut] = anchors[anchor + 1];
    const boundary = index === nodes.length - 1 || right === left
      ? rightOut
      : leftOut + Math.round((inputOffset - left) * (rightOut - leftOut) / (right - left));
    node.data = after.slice(outputOffset, boundary).join('');
    outputOffset = boundary;
  }
}

function convertChapterText(element, convert) {
  const inline = 'a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr';
  const excluded = 'code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]';
  const nodes = [];
  function flush() {
    convertInlineText(nodes, convert);
    nodes.length = 0;
  }
  function visit(container) {
    for (const node of container.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        nodes.push(node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.matches(excluded)) {
          flush();
        } else if (node.matches(inline)) {
          visit(node);
        } else {
          flush();
          visit(node);
          flush();
        }
      }
    }
  }
  if (!element.matches(excluded)) visit(element);
  flush();
}

// 提取正文 HTML 并为插图分配包内资源编号。
export function parseHtml(html, imgCounter, imgMap, convert) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const el = doc.querySelector('.forum-content');
  return el ? prepareContent(el, imgCounter, imgMap, convert) : null;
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
