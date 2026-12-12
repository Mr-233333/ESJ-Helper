import { checkAbort, waitWithSignal } from '../../platform/abort.js';
import { detectMappedText } from '../../site/mapped-text.js';
import { embeddingRights, fontDirectory, glyphLookup, limit, requireFont, tag, view } from './font-tables.js';

async function bounded(promise, signal) {
  let timer;
  try {
    return await waitWithSignal(Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('字体检查超时')), 6000);
    })]), signal);
  } finally { clearTimeout(timer); }
}

// Worker blocked or disabled: only read the rights and mapping tables. No glyph
// rewriting or Brotli decode on the UI thread.
async function readTable(record, signal) {
  if (record.length === record.bytes.length) return record.bytes;
  const reader = new Blob([record.bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const output = new Uint8Array(record.length);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await bounded(reader.read(), signal);
      if (done) break;
      output.set(value, length);
      length += value.length;
    }
    requireFont(length === record.length);
    return output;
  } finally { void reader.cancel().catch(() => {}); }
}

async function checkOriginal(bytes, signal) {
  const tables = fontDirectory(bytes);
  requireFont(tables.get('OS/2').length <= 4096 && tables.get('maxp').length <= 4096);
  embeddingRights(await readTable(tables.get('OS/2'), signal));
  const glyphCount = view(await readTable(tables.get('maxp'), signal)).getUint16(4);
  return { valid: true, glyphCount, cmap: await readTable(tables.get('cmap'), signal) };
}

function verifyText(body, nodes) {
  const used = new Set();
  const walker = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest('style,script,noscript,template')) continue;
    let item;
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      item = nodes.get(parent);
      if (item || parent === body || parent.style?.fontFamily) break;
    }
    if (!item) {
      requireFont(!/\p{Co}/u.test(node.data));
      continue;
    }
    for (const char of node.data) {
      if (/[\s\p{Cf}]/u.test(char)) continue;
      requireFont(item.hasGlyph(char.codePointAt(0)));
      used.add(item);
    }
  }
  for (const item of nodes.values()) requireFont(used.has(item));
}

export function chapterFonts(mode, signal, counts) {
  const cache = new Map();
  const resources = [];
  let queue = Promise.resolve();
  let worker, workerUrl, brotli = false;
  let workerBlocked = false;
  function close() {
    worker?.terminate();
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    worker = workerUrl = undefined;
  }

  async function process(bytes, woff2) {
    if (workerBlocked || (!woff2 && mode === 'keep' && (tag(bytes) !== 'wOFF' || globalThis.DecompressionStream))) {
      requireFont(!woff2);
      return checkOriginal(bytes, signal);
    }
    if (woff2 && !brotli) { close(); brotli = true; }
    try {
      if (!worker) {
        // WebKit can resolve a blob URL after the constructor returns.
        workerUrl = URL.createObjectURL(new Blob([brotli ? __ESJ_BROTLI__ : '', __ESJ_FONT_WORKER__], { type: 'text/javascript' }));
        worker = new Worker(workerUrl);
      }
      return await bounded(new Promise((resolve, reject) => {
        worker.onerror = event => { event.preventDefault(); reject(new Error()); };
        worker.onmessage = event => resolve(event.data);
        const copy = bytes.slice();
        worker.postMessage({ bytes: copy, optimizeFont: mode === 'optimize' }, [copy.buffer]);
      }), signal);
    } catch {
      close();
      workerBlocked = true;
      checkAbort(signal);
      requireFont(!woff2);
      return checkOriginal(bytes, signal);
    }
  }

  async function extract(source) {
    checkAbort(signal);
    const encoded = source.slice(source.indexOf(',') + 1);
    requireFont(encoded.length <= 6 * 1024 * 1024);
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    if (cache.has(key)) return cache.get(key);
    const magic = tag(bytes);
    const ext = magic === 'wOF2' ? 'woff2' : magic === 'wOFF' ? 'woff' : magic === 'OTTO' ? 'otf' : 'ttf';
    if (ext === 'woff2') requireFont(view(bytes).getUint32(16) <= limit);
    else fontDirectory(bytes);
    checkAbort(signal);
    const woff2 = ext === 'woff2';
    // Bound WOFF2's transformed stream before handing it to the renderer.
    let reply = woff2 ? await process(bytes, true) : undefined;
    if (woff2) requireFont(reply?.valid);
    await bounded(new FontFace('ESJValidation', bytes).load(), signal);
    if (!woff2) reply = await process(bytes, false);
    requireFont(reply.valid);
    const hasGlyph = glyphLookup(reply.cmap, reply.glyphCount);
    let data = bytes;
    if (reply?.result) {
      try {
        fontDirectory(reply.result);
        await bounded(new FontFace('ESJValidation', reply.result).load(), signal);
        data = reply.result;
      } catch { checkAbort(signal); }
    }
    const id = 'font' + (cache.size + 1);
    const item = { id, hasGlyph, href: 'fonts/' + id + '.' + ext, type: 'font/' + ext, optimized: data !== bytes, data };
    cache.set(key, item);
    return item;
  }

  async function attach(body, bindings) {
    const fonts = new Set();
    const nodes = new Map();
    for (const { sources, nodes: targets } of bindings.values()) {
      // Multiple distinct variants of the same family cannot safely be
      // collapsed into one mapping without resolving the full CSS cascade.
      requireFont(new Set(sources).size === 1);
      const item = await extract(sources[0]);
      fonts.add(item);
      for (const node of targets) {
        requireFont(!nodes.has(node) || nodes.get(node) === item);
        nodes.set(node, item);
      }
    }
    requireFont(fonts.size > 0);
    verifyText(body, nodes);
    let css = '';
    for (const [node, item] of nodes) {
      if (node === body) css += '.chapter{font-family:' + item.id + ' !important}';
      else node.style.setProperty('font-family', item.id, 'important');
    }
    body.querySelectorAll('link[rel~=stylesheet]').forEach(node => node.remove());
    for (const item of fonts) {
      css += '@font-face{font-family:' + item.id + ';src:url("' + item.href + '")}';
      if (!item.used) { resources.push(item); item.used = true; }
    }
    if ([...fonts].every(item => item.optimized)) counts.optimized++;
    else counts.kept++;
    return css;
  }

  return {
    resources,
    close() {
      close();
      // Packaging needs the original resources, but not the cmap readers.
      for (const item of resources) item.hasGlyph = undefined;
      cache.clear();
    },
    async prepare(body, convert) {
      const bindings = new Map();
      const state = detectMappedText(body, bindings);
      if (state === 'normal') return { convert };
      if (!bindings.size && !bindings.unresolved) return {}; // marker only
      if (mode === 'skip') {
        counts.fontSkipped++;
        throw new Error('按设置跳过混淆章节');
      }
      const result = queue.then(() => attach(body, bindings));
      queue = result.catch(() => {});
      try { return { css: await result }; }
      catch {
        checkAbort(signal);
        counts.invalid++;
        throw new Error('字体不可用或不允许嵌入');
      }
    }
  };
}
