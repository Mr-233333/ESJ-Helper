const encryptedFamily = 'encryptedfont';
const marker = '.my-encrypted-content';
export const mappedTextSelector = `${marker}, [style*="EncryptedFont" i]`;
const styles = 'style, link[rel~="stylesheet" i][href^="data:text/css" i]';
const numericFamily = /^\d+$/;
const familyName = value => value?.split(',')[0].trim().replace(/^['"]|['"]$/g, '').toLowerCase();

function embeddedCss(href) {
  const comma = href.indexOf(',');
  if (comma < 0) return '';
  try {
    const payload = decodeURIComponent(href.slice(comma + 1));
    return /;base64$/i.test(href.slice(0, comma))
      ? new TextDecoder().decode(Uint8Array.from(atob(payload), char => char.charCodeAt(0))) : payload;
  } catch { return ''; }
}

function fontFormat(url) {
  const payload = /^data:[^,]*;base64,([\s\S]+)$/i.exec(url)?.[1];
  if (!payload) return;
  const data = payload.replace(/\s/g, '');
  if (data.length < 16 || data.length % 4 || !/^[\w+/]+={0,2}$/.test(data) || data.includes('_')) return;
  const length = data.length / 4 * 3 - (data.endsWith('==') ? 2 : Number(data.endsWith('=')));
  // Read the header only. WOFF and WOFF2 table data remain compressed.
  const bytes = atob(data.slice(0, 88));
  const tag = bytes.slice(0, 4);
  const number = (offset, count) => {
    let value = 0;
    for (let i = offset; i < offset + count; i++) value = value * 256 + bytes.charCodeAt(i);
    return value;
  };
  const sfnt = tag === 'wOFF' || tag === 'wOF2' ? bytes.slice(4, 8) : tag;
  if (sfnt !== '\0\x01\0\0' && sfnt !== 'OTTO' && sfnt !== 'true') return;
  if (tag === 'wOFF' || tag === 'wOF2') {
    const tables = number(12, 2);
    if (number(8, 4) !== length || !tables || number(14, 2) !== 0 ||
        number(16, 4) < 12 + tables * 16) return;
    if (tag === 'wOFF') {
      const offset = number(48, 4);
      const compressed = number(52, 4);
      return offset >= 44 + tables * 20 && compressed > 0 && compressed <= number(56, 4) &&
        offset + compressed <= length ? 'woff' : undefined;
    }
    const compressed = number(20, 4);
    if (length > 48 + tables && compressed > 0 && compressed <= length - 48 - tables) {
      return sfnt === 'OTTO' ? 'woff2-cff' : 'woff2';
    }
    return;
  }
  const tables = number(4, 2);
  const directoryEnd = 12 + tables * 16;
  if (!tables || length <= directoryEnd) return;
  for (let i = 0; i < Math.min(tables, 3); i++) {
    const offset = number(20 + 16 * i, 4);
    const size = number(24 + 16 * i, 4);
    if (offset >= directoryEnd && size > 0 && offset + size <= length) return 'sfnt';
  }
}

function visitFontRules(source, owner, visit) {
  if (!/@font-face\b|\bfont(?:-family)?\s*:/i.test(source)) return;
  if (typeof CSSStyleSheet === 'function' && typeof CSSStyleSheet.prototype.replaceSync === 'function') {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(source);
      function scan(rules) {
        for (const rule of rules) {
          if (rule.style) visit(rule.type === 5 ? '@font-face' : rule.selectorText, rule.style.fontFamily, rule.style.getPropertyValue('src'));
          else if (rule.cssRules && (!rule.media || !owner.defaultView || owner.defaultView.matchMedia(rule.media.mediaText).matches)) {
            scan(rule.cssRules);
          }
        }
      }
      scan(sheet.cssRules);
      return;
    } catch { /* Older browsers can use the simple rules used by the site. */ }
  }
  const style = owner.createElement('span').style;
  for (const [, selector, declaration] of source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
    style.cssText = declaration;
    visit(selector.trim(), style.fontFamily, /\bsrc\s*:\s*([^;]+(?:;base64,[^;]+)?)/i.exec(declaration)?.[1]);
  }
}

function bindsChapter(chapter, selector) {
  try {
    return Boolean(chapter.closest(selector) || [...chapter.querySelectorAll(selector)].some(node =>
      !node.matches('style,script,link') && /[^\s\u200b]/u.test(node.textContent)));
  } catch { return false; }
}

function relatedFont(family, faces, marked) {
  return family === encryptedFamily || (marked && faces.has(family)) ||
    (numericFamily.test(family) && faces.get(family)?.some(face => face.isDataCss));
}

export function detectMappedText(chapter, bindings) {
  if (!chapter) return 'normal';
  const owner = chapter.ownerDocument;
  const marked = Boolean(chapter.closest(marker) || chapter.querySelector(marker));
  const inline = '[style*="EncryptedFont" i]';
  const hints = marked || chapter.closest(inline) || chapter.querySelector(inline);
  const sources = [...owner.querySelectorAll(styles)].map(node => {
    const isDataCss = node.localName === 'link';
    return { isDataCss, source: isDataCss ? embeddedCss(node.getAttribute('href')) : node.textContent };
  });
  if (!hints && !sources.some(({ source }) => /@font-face\b|EncryptedFont/i.test(source))) return 'normal';

  const faces = new Map();
  const rules = [];
  for (const { source, isDataCss } of sources) {
    visitFontRules(source, owner, (selector, value, src) => {
      const family = familyName(value);
      if (!family || !selector) return;
      if (selector === '@font-face') {
        if (family !== encryptedFamily && !numericFamily.test(family) && !marked) return;
        if (!faces.has(family)) faces.set(family, []);
        faces.get(family).push({ src, isDataCss });
      } else {
        rules.push({ selector, family });
      }
    });
  }
  const bound = new Set();
  function bind(family, node) {
    bound.add(family);
    if (!bindings) return;
    let item = bindings.get(family);
    if (!item) bindings.set(family, item = { nodes: new Set(), sources: [] });
    item.nodes.add(chapter.contains(node) ? node : chapter);
  }
  for (const { selector, family } of rules) {
    if (relatedFont(family, faces, marked) && bindsChapter(chapter, selector)) {
      if (!bindings) bound.add(family);
      else {
        if (chapter.closest(selector)) bind(family, chapter);
        for (const node of chapter.querySelectorAll(selector)) {
          if (!node.matches('style,script,link') && node.textContent.trim()) bind(family, node);
        }
      }
    }
  }
  if (faces.size || hints) {
    const candidates = [chapter, ...chapter.querySelectorAll('[style]')];
    for (let node = chapter.parentElement; node; node = node.parentElement) candidates.push(node);
    for (const node of candidates) {
      const family = familyName(node.style?.fontFamily);
      if (family && relatedFont(family, faces, marked) && !node.matches('style,script') && /[^\s\u200b]/u.test(node.textContent)) {
        bind(family, node);
      }
    }
    // Rendered pages can bind the face through rules in an already loaded site stylesheet.
    // Ordinary pages never need computed style or a scan of the text nodes.
    if (!bound.size && faces.size && chapter.isConnected && owner.defaultView) {
      const view = owner.defaultView;
      const walker = owner.createTreeWalker(chapter, 4);
      const seen = new Set();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (seen.has(parent) || parent.matches('style,script') || !node.data.trim()) continue;
        seen.add(parent);
        const family = familyName(view.getComputedStyle(parent).fontFamily);
        if (family && relatedFont(family, faces, marked)) bind(family, parent);
      }
    }
  }
  // A harmless marker alone is insufficient. Private-use text or a
  // disconnected mapping declaration plus the marker needs a safe gap.
  if (bindings && !bound.size && marked) {
    bindings.unresolved = /\p{Co}/u.test(chapter.textContent) || faces.has(encryptedFamily) ||
      [...faces.keys()].some(family => numericFamily.test(family) && relatedFont(family, faces, false));
  }
  let mapped = false;
  let uncertain = marked;
  for (const family of bound) {
    if (family === encryptedFamily) uncertain = true;
    for (const { src, isDataCss } of faces.get(family) ?? []) {
      let usable = false;
      for (const [, url] of (src ?? '').matchAll(/url\(\s*['"]?([^'"()]+?)['"]?\s*\)/gi)) {
        const format = fontFormat(url);
        if (format && (marked || family === encryptedFamily || (isDataCss && format === 'woff2-cff'))) {
          if (!bindings) return 'mapped';
          mapped = true;
        }
        if (format && bindings) bindings.get(family).sources.push(url);
        if (isDataCss && format === 'woff2') uncertain = true;
        usable ||= Boolean(format);
      }
      if (!usable && isDataCss) uncertain = true;
    }
  }
  return mapped ? 'mapped' : uncertain ? 'uncertain' : 'normal';
}

export function observeChapterFonts(chapter, refresh) {
  const sheetNodes = 'style, link[rel~="stylesheet" i]';
  const observer = new MutationObserver(records => {
    if (records.some(({ type, target, addedNodes, removedNodes }) => {
      const element = target.nodeType === 1 ? target : target.parentElement;
      if (element?.matches(sheetNodes)) return true;
      if (!chapter.ownerDocument.head?.contains(element) && type === 'attributes') return true;
      return [...addedNodes, ...removedNodes].some(node => node.nodeType === 1 &&
        (chapter.contains(node) || node.matches(sheetNodes) || node.querySelector(sheetNodes)));
    })) refresh();
  });
  const document = chapter.ownerDocument;
  if (document.head) observer.observe(document.head, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href', 'rel', 'media', 'disabled']
  });
  observer.observe(chapter, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'href', 'rel'] });
  for (let ancestor = chapter.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
    observer.observe(ancestor, { attributes: true, attributeFilter: ['class', 'style'] });
  }
  function onLoad(event) {
    if (event.target.matches?.(sheetNodes)) refresh();
  }
  document.addEventListener('load', onLoad, true);
  return () => {
    observer.disconnect();
    document.removeEventListener('load', onLoad, true);
  };
}
