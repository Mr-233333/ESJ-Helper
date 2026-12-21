import { trace } from '../../diagnostics.js';
import { brotliData } from '../../platform/data-sources.js';
import { getData, dataStatus, retryTime } from '../../platform/data-cache.js';
import { checkAbort, waitWithSignal } from '../../platform/abort.js';
import { detectMappedText } from '../../site/mapped-text.js';
import { fontDirectory, glyphLookup, limit, requireFont, tag, view } from './font-tables.js';

async function bounded(promise, signal) {
  let timer;
  try {
    return await waitWithSignal(Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('字体检查超时')), 6000);
    })]), signal);
  } finally { clearTimeout(timer); }
}

// Worker blocked or disabled: only read the mapping tables. No glyph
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
  const glyphCount = view(await readTable(tables.get('maxp'), signal)).getUint16(4);
  return { valid: true, glyphCount, cmap: await readTable(tables.get('cmap'), signal) };
}

function verifyText(body, nodes, overrides, current) {
  let missing = 0;
  const used = new Set();
  const walker = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest('style,script,noscript,template')) continue;
    let binding;
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      binding = nodes.get(parent);
      if (binding || parent === body || overrides.has(parent)) break;
    }
    if (!binding) {
      requireFont(!/\p{Co}/u.test(node.data));
      continue;
    }
    const { item, fallback } = binding;
    current(item);
    for (const char of node.data) {
      if (/[\s\p{Cf}]/u.test(char)) continue;
      if (!item.hasGlyph(char.codePointAt(0))) {
        requireFont(fallback && !/\p{C}/u.test(char));
        missing++;
      }
      used.add(item);
    }
  }
  for (const { item } of nodes.values()) requireFont(used.has(item));
  return missing;
}

function fontProcessor(signal, offlineDictionary) {
  let worker, workerUrl, ready;
  function close() {
    worker?.terminate();
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    worker = workerUrl = ready = undefined;
  }

  async function exchange(message, transfer = []) {
    checkAbort(signal);
    try {
      return await bounded(new Promise((resolve, reject) => {
        worker.onerror = event => { event.preventDefault(); reject(new Error('Font worker')); };
        worker.onmessage = event => resolve(event.data);
        worker.postMessage(message, transfer);
      }), signal);
    } finally {
      worker.onerror = worker.onmessage = null;
    }
  }

  async function start(woff2) {
    if (worker && woff2 && !ready) close();
    if (!worker) {
      // Keep the URL alive for WebKit until termination.
      workerUrl = URL.createObjectURL(new Blob([woff2 ? __ESJ_BROTLI__ : '', __ESJ_FONT_WORKER__], { type: 'text/javascript' }));
      worker = new Worker(workerUrl);
    }
    if (!woff2 || ready) return ready;
    const result = await exchange({ probe: true });
    if (result.native) {
      trace(signal, 'dependency', 'brotli', 'native', 0);
      return ready = 'native';
    }
    requireFont(result.native === false);
    const dictionary = (await (offlineDictionary ? offlineDictionary() : getData(brotliData, signal))).slice();
    requireFont((await exchange({ dictionary }, [dictionary.buffer])).valid);
    return ready = offlineDictionary ? 'dictionary' : dataStatus(brotliData);
  }

  return {
    close, start,
    async run(bytes, optimizeFont) {
      const copy = bytes.slice();
      return exchange({ bytes: copy, optimizeFont }, [copy.buffer]);
    }
  };
}

export async function checkFontSupport(signal, offlineDictionary) {
  const processor = fontProcessor(signal, offlineDictionary);
  try { return await processor.start(true); }
  finally { processor.close(); }
}

export function chapterFonts(mode, signal, counts) {
  const cache = new Map();
  const resources = [];
  const processor = fontProcessor(signal);
  let queue = Promise.resolve();
  let workerBlocked = false, dictionaryRetry = 0;

  async function process(bytes, woff2) {
    // One failed dictionary download must not fan out to every WOFF2 in a book.
    if (woff2 && Date.now() < dictionaryRetry && dataStatus(brotliData) === 'failed') throw new Error('Dictionary unavailable');
    if (workerBlocked || (!woff2 && mode === 'keep' && (tag(bytes) !== 'wOFF' || globalThis.DecompressionStream))) {
      requireFont(!woff2);
      return checkOriginal(bytes, signal);
    }
    try {
      await processor.start(woff2);
      return await processor.run(bytes, mode === 'optimize');
    } catch (error) {
      processor.close();
      checkAbort(signal);
      // A codec failure or a slow font must not disable the next Worker.
      if (!globalThis.Worker || error.name === 'SecurityError') workerBlocked = true;
      if (woff2) {
        dictionaryRetry = retryTime(brotliData);
        throw error;
      }
      trace(signal, 'font', 'worker', slot, alias, 0, true);
      return checkOriginal(bytes, signal);
    }
  }

  // Font work is serialized per export. Only fixed stage names reach the placeholder.
  let stage, slot, alias, serial = 0, fallbacks = 0;
  const codes = { '字体绑定': 'binding', '字体解析': 'fontParse', Worker: 'worker', 'FontFace 加载': 'face', 'cmap 覆盖': 'cmap' };
  async function extract(source) {
    stage = '字体解析';
    alias = 'font' + ++serial;
    checkAbort(signal);
    const encoded = source.slice(source.indexOf(',') + 1);
    requireFont(encoded.length <= 6 * 1024 * 1024);
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    const cached = cache.get(key);
    if (cached) alias = cached.alias;
    const magic = tag(bytes);
    const format = magic === 'wOF2' ? 'woff2' : magic === 'wOFF' ? 'woff' : magic === 'OTTO' ? 'otf' :
      magic === '\x00\x01\x00\x00' || magic === 'true' ? 'ttf' : undefined;
    trace(signal, 'fontInfo', slot, alias, format, bytes.byteLength);
    if (cached) return cached;
    const ext = format ?? 'ttf';
    if (ext === 'woff2') requireFont(view(bytes).getUint32(16) <= limit);
    else fontDirectory(bytes);
    checkAbort(signal);
    const woff2 = ext === 'woff2';
    // Bound WOFF2's transformed stream before handing it to the renderer.
    stage = 'Worker';
    let reply = woff2 ? await process(bytes, true) : undefined;
    stage = '字体解析';
    if (woff2) requireFont(reply?.valid);
    stage = 'FontFace 加载';
    await bounded(new FontFace('ESJValidation', bytes).load(), signal);
    stage = 'Worker';
    if (!woff2) reply = await process(bytes, false);
    stage = '字体解析';
    requireFont(reply.valid);
    const hasGlyph = glyphLookup(reply.cmap, reply.glyphCount);
    let data = bytes;
    if (reply.result?.length < bytes.length) {
      try {
        fontDirectory(reply.result);
        await bounded(new FontFace('ESJValidation', reply.result).load(), signal);
        data = reply.result;
      } catch { checkAbort(signal); trace(signal, 'font', 'face', slot, alias, 0, true); }
    }
    const id = 'font' + (cache.size + 1);
    const item = { id, alias, hasGlyph, href: 'fonts/' + id + '.' + ext, type: 'font/' + ext, optimized: data !== bytes, data };
    cache.set(key, item);
    return item;
  }

  async function attach(body, bindings) {
    stage = '字体绑定';
    requireFont(!bindings.unresolved);
    const fonts = new Set();
    const nodes = new Map();
    for (const { source, nodes: targets } of bindings.values()) {
      const item = await extract(source);
      fonts.add(item);
      stage = '字体绑定';
      for (const [node, fallback] of targets) {
        requireFont(!nodes.has(node));
        nodes.set(node, { item, fallback });
      }
    }
    requireFont(fonts.size > 0);
    // Stylesheets are removed during serialization. Retain explicit local
    // overrides inside a mapped subtree so they still stop inheritance.
    for (const [node, stack] of bindings.overrides) {
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        if (nodes.has(parent)) {
          requireFont(stack.safe);
          node.style.setProperty('font-family', stack.value, 'important');
          break;
        }
      }
    }
    stage = 'cmap 覆盖';
    const missing = verifyText(body, nodes, bindings.overrides, item => { alias = item.alias; });
    if (missing) trace(signal, 'font', 'glyphFallback', slot, fonts.size === 1 ? alias : undefined, missing, true);
    fallbacks += missing;
    for (const carrier of bindings.carriers ?? []) carrier.remove();
    let css = '';
    for (const [node, { item, fallback }] of nodes) {
      const family = item.id + (fallback ? ', ' + fallback : '');
      if (node === body) css += '.chapter{font-family:' + family + ' !important}';
      else node.style.setProperty('font-family', family, 'important');
    }
    body.querySelectorAll('link[rel~=stylesheet]').forEach(node => node.remove());
    for (const item of fonts) {
      css += '@font-face{font-family:' + item.id + ';src:url("' + item.href + '")}';
      if (!item.used) { resources.push(item); item.used = true; }
    }
    if ([...fonts].every(item => item.optimized)) counts.optimized++;
    else counts.kept++;
    trace(signal, 'fontReady', slot);
    return css;
  }

  return {
    resources,
    close() {
      processor.close();
      if (fallbacks) console.info('[ESJ EPUB] cmap 普通字符回退次数', fallbacks);
      fallbacks = 0;
      // Packaging needs the original resources, but not the cmap readers.
      for (const item of resources) item.hasGlyph = undefined;
      cache.clear();
    },
    async prepare(body, convert, index) {
      const bindings = new Map();
      const state = detectMappedText(body, bindings);
      trace(signal, 'binding', state, bindings.size);
      if (state === 'normal') return { convert };
      if (!bindings.size && !bindings.unresolved) return {}; // marker only
      if (mode === 'skip') {
        trace(signal, 'font', 'fontSkip', index);
        counts.fontSkipped++;
        throw new Error('按设置跳过混淆章节');
      }
      const result = queue.then(async () => {
        slot = index;
        alias = undefined;
        try { return await attach(body, bindings); }
        catch (error) {
          if (!signal?.aborted) trace(signal, 'font', codes[stage], index, alias);
          throw error;
        }
      });
      queue = result.catch(() => {});
      try { return { css: await result }; }
      catch {
        checkAbort(signal);
        counts.invalid++;
        throw new Error('字体不可用（' + stage + '）');
      }
    }
  };
}
