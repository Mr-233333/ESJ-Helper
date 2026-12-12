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
  if (!payload || payload.length > 6 * 1024 * 1024) return;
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

// Only literal CSS or a CSS data URL is meaningful in a detached response.
// Never evaluate handlers, reconstruct expressions or load referenced URLs.
const carrierSelector = 'img#decrypt_hack, img.decrypt_hack, img[src*="decrypt_hack"], #decrypt_hack img';
const decodedSheets = new WeakMap();
function sheetText(node, href) {
  const cached = decodedSheets.get(node);
  if (cached?.href === href) return cached.source;
  const source = embeddedCss(href);
  decodedSheets.set(node, { href, source });
  return source;
}

function carrierCss(node) {
  for (const attr of node.attributes) {
    const value = attr.value.trim();
    if (/^data:text\/css[;,]/i.test(value)) return sheetText(node, value);
    if (attr.name === 'data-css' && /^(?:@font-face\b|[.#])/i.test(value)) return value;
    if (!/^on(?:error|load)$/.test(attr.name)) continue;
    const literal = /(?:^|;)\s*(?:\w+\.)*(?:href|textContent|innerHTML|cssText)\s*=\s*(?:"([^"\\]*)"|'([^'\\]*)')\s*(?:;|$)/gi;
    for (const match of value.matchAll(literal)) {
      const css = match[1] ?? match[2];
      if (/^data:text\/css[;,]/i.test(css)) return sheetText(node, css);
      if (/@font-face\b/i.test(css)) return css;
    }
    if (/data:text\/css|@font-face\b|EncryptedFont/i.test(value)) return '';
  }
}

export function detectMappedText(chapter, bindings) {
  if (!chapter) return 'normal';
  const owner = chapter.ownerDocument;
  const marked = Boolean(chapter.closest(marker) || chapter.querySelector(marker));
  const inline = '[style*="EncryptedFont" i]';
  const hints = marked || chapter.closest(inline) || chapter.querySelector(inline);
  const sources = [];
  const carriers = new Set();
  let unresolved = false;
  for (const node of owner.querySelectorAll(styles + ', ' + carrierSelector)) {
    if (node.localName === 'img') {
      const source = carrierCss(node);
      if (source === undefined) continue;
      if (!source) unresolved ||= chapter.contains(node);
      else if (/@font-face\b|font(?:-family)?\s*:/i.test(source)) {
        sources.push({ source, isDataCss: true, carrier: chapter.contains(node) ? node : null });
      }
    } else {
      const isDataCss = node.localName === 'link';
      const source = isDataCss ? sheetText(node, node.getAttribute('href')) : node.textContent;
      sources.push({ source, isDataCss });
    }
  }
  if (!hints && !unresolved && !sources.some(({ source, isDataCss }) =>
    /@font-face\b|EncryptedFont/i.test(source) || (isDataCss && /font(?:-family)?\s*:/i.test(source)))) return 'normal';

  const faces = new Map();
  const rules = [];
  const numericSheets = new Set();
  for (const { source, isDataCss, carrier } of sources) {
    visitFontRules(source, owner, (selector, value, src) => {
      const family = familyName(value);
      if (!family || !selector) return;
      if (carrier && (family === encryptedFamily || numericFamily.test(family))) carriers.add(carrier);
      if (isDataCss && numericFamily.test(family)) numericSheets.add(family);
      if (selector === '@font-face') {
        if (family !== encryptedFamily && !numericFamily.test(family)) return;
        if (!faces.has(family)) faces.set(family, []);
        faces.get(family).push(src);
      } else {
        rules.push({ selector, family });
      }
    });
  }

  const related = family => family === encryptedFamily || numericSheets.has(family) ||
    (marked && numericFamily.test(family));
  const bound = new Map();
  const targets = new Map();
  function bind(family, node) {
    if (node.matches('style,script,link') || !/[^\s\u200b]/u.test(node.textContent)) return;
    if (targets.has(node) && targets.get(node) !== family) unresolved = true;
    targets.set(node, family);
    if (!bound.has(family)) bound.set(family, new Set());
    bound.get(family).add(node);
  }
  for (const { selector, family } of rules) {
    if (!related(family)) continue;
    try {
      if (chapter.closest(selector)) bind(family, chapter);
      for (const node of chapter.querySelectorAll(selector)) bind(family, node);
    } catch { /* Unsupported selector. Never apply it to the entire chapter. */ }
  }
  if (faces.size || hints || numericSheets.size) {
    for (let node = chapter; node; node = node.parentElement) {
      const family = familyName(node.style?.fontFamily);
      if (!family || family === 'inherit' || family === 'unset') continue;
      if (related(family)) bind(family, chapter);
      break;
    }
    for (const node of chapter.querySelectorAll('[style]')) {
      const family = familyName(node.style?.fontFamily);
      if (family && related(family)) bind(family, node);
    }
    // Site stylesheets can bind the rendered text even without an inline rule.
    if (!bound.size && [...faces.keys()].some(related) && chapter.isConnected && owner.defaultView) {
      const walker = owner.createTreeWalker(chapter, 4);
      const seen = new Set();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (seen.has(parent) || parent.matches('style,script') || !node.data.trim()) continue;
        seen.add(parent);
        const family = familyName(owner.defaultView.getComputedStyle(parent).fontFamily);
        if (family && related(family)) bind(family, parent);
      }
    }
  }

  if (!bound.size) {
    unresolved ||= carriers.size > 0 || (marked && (faces.has(encryptedFamily) || numericSheets.size > 0)) ||
      ((marked || faces.has(encryptedFamily) || numericSheets.size > 0) && /\p{Co}/u.test(chapter.textContent));
  }
  for (const [family, nodes] of bound) {
    const urls = new Set();
    for (const src of faces.get(family) ?? []) {
      let found = false;
      for (const [, url] of (src ?? '').matchAll(/url\(\s*['"]?([^'"()]+?)['"]?\s*\)/gi)) {
        found = true;
        urls.add(url);
      }
      if (!found) unresolved = true;
    }
    const [source] = urls;
    if (urls.size !== 1 || !fontFormat(source)) unresolved = true;
    bindings?.set(family, { nodes, source });
  }
  if (bindings) {
    bindings.unresolved = unresolved;
    bindings.carriers = carriers;
  }
  if (unresolved) return 'uncertain';
  return bound.size ? 'mapped' : marked ? 'uncertain' : 'normal';
}

export function observeChapterFonts(chapter, refresh) {
  const sheetNodes = 'style, link[rel~="stylesheet" i]';
  const sheetOptions = { childList: true, characterData: true, subtree: true, attributes: true,
    attributeFilter: ['href', 'rel', 'media', 'disabled'] };
  const observer = new MutationObserver(records => {
    let sheetAdded = false;
    for (const { target, addedNodes } of records) {
      if (!addedNodes.length) continue;
      for (const node of addedNodes) {
        if (node.nodeType !== 1) continue;
        for (const sheet of node.matches(sheetNodes) ? [node] : node.querySelectorAll(sheetNodes)) {
          if (!document.head?.contains(sheet)) observer.observe(sheet, sheetOptions);
          sheetAdded = true;
        }
      }
    }
    if (sheetAdded || records.some(({ type, target, addedNodes, removedNodes }) => {
      const element = target.nodeType === 1 ? target : target.parentElement;
      if (element?.matches(sheetNodes)) return true;
      if (type === 'characterData') return false;
      if (!chapter.ownerDocument.head?.contains(element) && type === 'attributes') return true;
      if (chapter.contains(target) && addedNodes.length) return true;
      return [...removedNodes].some(node => node.nodeType === 1 &&
        (node.matches(sheetNodes) || node.querySelector(sheetNodes)));
    })) refresh();
  });
  const document = chapter.ownerDocument;
  if (document.head) observer.observe(document.head, sheetOptions);
  // Observe text mutations only on stylesheets, not every converted paragraph.
  for (const sheet of chapter.querySelectorAll(sheetNodes)) observer.observe(sheet, sheetOptions);
  observer.observe(chapter, { childList: true, subtree: true, attributes: true,
    attributeFilter: ['style', 'class', 'id', 'href', 'rel', 'src', 'onerror', 'onload', 'data-css'] });
  for (let ancestor = chapter.parentElement; ancestor; ancestor = ancestor.parentElement) {
    observer.observe(ancestor, { childList: true, attributes: true, attributeFilter: ['class', 'style', 'id'] });
    for (const node of ancestor.children) {
      if (node.matches(sheetNodes)) observer.observe(node, sheetOptions);
    }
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
