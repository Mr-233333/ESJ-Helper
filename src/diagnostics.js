import { userscriptStorage } from './platform/userscript-storage.js';
import { nativeBrotli } from './platform/brotli.js';
import { diagnosticState, observeDiagnostics, publishReport } from './diagnostic-store.js';

let active;
const probes = new WeakMap();
export function beginProbe(signal, ...args) {
  const record = recorder(signal, ...args);
  probes.set(signal, record);
  return (result, counts) => {
    const data = record.event('finish', result, counts);
    probes.delete(signal);
    return data;
  };
}
export async function measure(signal, key, work) {
  const start = performance.now();
  try { return await work(); }
  finally { trace(signal, 'duration', key, performance.now() - start); }
}
function stop() { active?.close(); active = undefined; }
observeDiagnostics(() => {
  if (active && active.generation !== diagnosticState().generation) stop();
});

const number = n => Number.isSafeInteger(n) && n >= 0 && n <= 0x7fffffff ? n : 0;
const choice = (value, list) => list.includes(value) ? value : 'unknown';
const http = status => number(status) >= 100 && status <= 599 ? status : undefined;
const script = value => choice(value, ['original', 'simplified', 'traditional']);
const engine = value => choice(value, ['site', 'opencc']);
const stages = ['preparing', 'loadingOriginal', 'detectingPreferences', 'chapterProgress',
  'images', 'cover', 'packing', 'packingProgress', 'writingTxt', 'handoff', 'password'];
const reasons = ['network', 'timeout', 'http', 'http403', 'http429', 'challenge', 'login', 'restricted', 'missing', 'locked',
  'request-error', 'identity', 'parse', 'body', 'range', 'changed', 'truncated', 'budget', 'headers',
  'abort', 'unsupported', 'format', 'decode', 'worker', 'binding', 'cmap', 'face', 'fontSkip',
  'fontParse', 'glyphFallback', 'dependency', 'click', 'export', 'original', 'gm', 'retry'];
const counts = ['unlocked', 'lockSkipped', 'optimized', 'kept', 'fontSkipped', 'invalid'];
const resource = id => typeof id === 'string' && /^(?:img|font|cover)\d{1,9}$/.test(id) ? id : undefined;

export function capabilities() {
  const privateStorage = !!userscriptStorage('esj-helper-debug-next');
  let resume = false;
  try { resume = privateStorage && !!sessionStorage && (!!navigator.locks?.request || !window.opener); } catch { /* denied */ }
  return {
    worker: typeof Worker === 'function', fontFace: typeof FontFace === 'function',
    bitmap: typeof createImageBitmap === 'function', streams: typeof ReadableStream === 'function',
    gmImage: typeof GM_xmlhttpRequest === 'function' || typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function',
    privateStorage, resume,
    webLocks: typeof navigator.locks?.request === 'function',
    wakeLock: typeof navigator.wakeLock?.request === 'function',
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches
  };
}

export function summary(details, stages) {
  const first = details.find(d => d.code !== 'glyphFallback' && d.outcome !== 'success');
  const slowest = Object.entries(stages).sort((a,b) => b[1] - a[1])[0];
  return {
    first: first && { stage:first.stage, code:first.code, outcome:first.outcome },
    timeouts: details.reduce((n,d) => n + (d.history?.filter(c => c === 'TIMEOUT').length || Number(d.code === 'timeout')), 0),
    retries: details.reduce((n,d) => n + (d.stage === 'chapter' || d.stage === 'dependency' ?
      Math.max(0,(d.attempts ?? 1) - 1) : Number(!!d.retried)), 0),
    recovered: details.filter(d => d.outcome === 'recovered').length,
    slowest: slowest && { stage:slowest[0], ms:slowest[1] }
  };
}

function recorder(signal, version, txt, range, preferences, automatic, selected, selectedEngine, idioms, manual) {
  const started = performance.now();
  const report = {
    schema: 1, version: /^\d+\.\d+\.\d+(?:-(?:alpha|beta)\.\d+)?$/.test(version) ? version : 'unknown', format: txt ? 'txt' : 'epub',
    capabilities: capabilities(),
    range: { start: number(range.start), end: number(range.end) },
    concurrency: { chapters: number(preferences.chapterConcurrency), images: number(preferences.imageConcurrency), peakChapters: 0, peakImages: 0 },
    conversion: { mode: choice(preferences.exportMode, ['default', 'auto', 'override']), automatic: !!automatic,
      preferred: script(preferences.script), engine: engine(preferences.engine), idioms: !!preferences.idioms,
      selected: script(selected), selectedEngine: engine(selectedEngine), selectedIdioms: !!idioms,
      detection: 'notRun', decision: manual ? 'manual' : automatic ? 'pending' : preferences.exportMode === 'override' ? 'override' : 'default',
      path: 'pending', converted: 0, original: 0, protected: 0 },
    fontMode: txt ? undefined : choice(preferences.fontMode, ['optimize', 'keep', 'skip']),
    counts: { chapters: 0, failedChapters: 0, images: 0, failedImages: 0, glyphFallbacks: 0, recovered: 0 },
    activity: { hidden: 0, visible: 0, prompts: 0, reuse: 0, wake: 'unsupported', wakeHeldMs: 0, acquisitions: 0, releases: 0 },
    stageMs: {}, reads: { chapters: [0,0,0,0], images: [0,0,0,0] }, dependencies: {},
    handoff: 'notStarted', dropped: 0, details: []
  };
  const { details, conversion, activity } = report;
  void nativeBrotli().then(value => { report.capabilities.brotli = value; }).catch(() => {});
  let fontSlot, fontInfo;
  let stage, since = started, prior, held;
  const running = { peakChapters: 0, peakImages: 0 };
  function wakeTime() {
    if (held !== undefined) activity.wakeHeldMs += Math.round(performance.now() - held);
    held = undefined;
  }
  function transition(next) {
    if (next === stage) return;
    const now = performance.now();
    if (stage) report.stageMs[stage] = (report.stageMs[stage] || 0) + Math.round(now - since);
    stage = next;
    since = now;
  }
  function detail(kind, code, outcome, fields) {
    const item = { stage: kind, code: choice(code, reasons), outcome, ...fields };
    if (outcome === 'recovered') report.counts.recovered++;
    if (details.length === 500) {
      report.dropped++;
      if (outcome !== 'failed') return;
      const i = details.findIndex(d => d.outcome !== 'failed');
      if (i < 0) return;
      details.splice(i, 1);
    }
    details.push(item);
  }
  function visibility() { trace(signal, 'visibility', document.hidden); }
  document.addEventListener('visibilitychange', visibility);
  const close = () => document.removeEventListener('visibilitychange', visibility);
  signal.addEventListener('abort', close, { once: true });

  return { signal, close, generation: diagnosticState().generation, event(type, a, b, c, d, e, f) {
    switch (type) {
      case 'duration': {
        const key = choice(a, ['coverRead', 'coverDecode', 'coverEncode', 'coverBytes', 'coverWait', 'coverBackoff',
          'imageRead', 'imageDecode', 'imageEncode', 'imagePrepare', 'imageBackoff', 'fontPrepare']);
        const timings = report.timings ??= {};
        timings[key] = (timings[key] || 0) + number(Math.round(b));
        break;
      }
      case 'binding':
        report.binding = { type: choice(a, ['normal', 'mapped', 'uncertain']), families: number(b) };
        break;
      case 'stage': if (!prior) transition(choice(a, stages)); break;
      case 'wait':
        if (a && !prior) { prior = stage; transition('password'); activity.prompts++; }
        if (!a && prior) { transition(prior); prior = undefined; }
        break;
      case 'reuse': activity.reuse++; break;
      case 'visibility': activity[a ? 'hidden' : 'visible']++; break;
      case 'wake':
        activity.wake = choice(a, ['requesting', 'held', 'released', 'denied']);
        if (a === 'held') { activity.acquisitions++; held = performance.now(); }
        if (a === 'released') { activity.releases++; wakeTime(); }
        break;
      case 'beginRead': {
        const key = a === 'chapter' ? 'peakChapters' : 'peakImages';
        report.concurrency[key] = Math.max(report.concurrency[key], ++running[key]);
        break;
      }
      case 'read':
        running[a === 'chapter' ? 'peakChapters' : 'peakImages']--;
        report.reads[a === 'chapter' ? 'chapters' : 'images'][b < 1000 ? 0 : b < 5000 ? 1 : b < 15000 ? 2 : 3]++;
        break;
      case 'detection':
        conversion.detection = choice(a, ['originalSimplified', 'originalTraditional', 'originalMixed', 'originalMapped', 'originalUnknown']);
        if (b) conversion.decision = choice(b, ['languageMatch', 'languageMismatch', 'undetermined']);
        break;
      case 'selection':
        report.range = { start: number(a.start), end: number(a.end), chapters: number(b), extras: number(c) };
        conversion.target = script(d);
        conversion.path = d === 'original' ? 'original' : engine(e);
        conversion.usedIdioms = conversion.path === 'opencc' && !!f;
        break;
      case 'extras': {
        const extra = new Set(b);
        const slots = report.range.extraSlots = [];
        for (let i = 0; i < a.length && slots.length < 128; i++) if (extra.has(a[i])) slots.push(i + 1);
        report.range.omitted = Math.max(0, report.range.extras - slots.length);
        break;
      }
      case 'chapter':
        report.counts.chapters++;
        if (!a) report.counts.failedChapters++;
        else conversion[a === 'protected' ? 'protected' : a === 'converted' ? 'converted' : 'original']++;
        break;
      case 'original':
        detail('loadingOriginal', 'original', a ? 'failed' : 'fallback', { attempts: 1 });
        break;
      case 'access':
        detail('chapter', a, 'failed', { slot: number(b) });
        break;
      case 'request':
        detail('chapter', a, c ? 'recovered' : 'failed', { slot: number(b), attempts: number(d), http: http(e),
          history: d > 1 && Array.isArray(f) ? f.slice(0, 3).map(code => http(code) ? 'HTTP_' + code :
            choice(code, ['OK', 'TIMEOUT', 'NETWORK', 'MISSING', 'IDENTITY'])) : undefined });
        break;
      case 'fontInfo':
        if (probes.has(signal) && resource(b) && number(a)) {
          // Font preparation is serial. Never infer success before attachment finishes.
          if (fontSlot !== a) { fontSlot = a; fontInfo = new Map(); }
          fontInfo.set(b, { fontFormat: ['ttf','otf','woff','woff2'].includes(c) ? c : undefined,
            fontBytes: number(d) || undefined });
        }
        break;
      case 'fontReady':
        if (fontInfo && fontSlot === a) {
          for (const [name, info] of fontInfo) {
            if (info.reported) continue;
            if (details.length < 500) details.push({ stage:'font', slot:a, resource:name, outcome:'success', ...info });
            else report.dropped++;
          }
          fontInfo.clear();
        }
        break;
      case 'font': {
        if (a === 'glyphFallback') report.counts.glyphFallbacks += number(d);
        const info = b === fontSlot && fontInfo?.get(c);
        if (info) info.reported = true;
        detail('font', a, e ? 'fallback' : 'failed', { slot: number(b), resource: resource(c), count: number(d) || undefined, attempts: 1,
          fontFormat:info?.fontFormat, fontBytes:info?.fontBytes });
        break;
      }
      case 'converterFailed': {
        const name = engine(a);
        const attempts = report.dependencies[name]?.attempts || 0;
        if (report.dependencies[name]?.state !== 'failed') detail('dependency', 'dependency', 'failed', { resource: name, attempts });
        report.dependencies[name] = { state: 'failed', attempts };
        conversion.path = 'failed';
        break;
      }
      case 'dependency': {
        const name = choice(a, ['opencc', 'brotli', 'site']);
        const attempts = number(c) + (report.dependencies[name]?.attempts || 0);
        report.dependencies[name] = { state: choice(b, ['cached', 'memory', 'ready', 'failed', 'native', 'fallback', 'loading']), attempts };
        if (b === 'fallback') detail('dependency', 'dependency', 'fallback', { resource: name, attempts });
        if (b === 'failed' || c > 1) detail('dependency', b === 'failed' ? 'dependency' : 'retry',
          b === 'failed' ? 'failed' : 'recovered', { resource: name, attempts: number(c) });
        break;
      }
      case 'image': {
        const cover = !!e;
        if (!cover) report.counts[b ? 'failedImages' : 'images']++;
        const code = b ? b.kind || 'decode' : c.first || (c.manager ? 'gm' : c.ranged ? 'range' : c.retryAt ? 'retry' : null);
        if (code) detail(cover ? 'cover' : 'image', code, b ? 'failed' : c.retryAt || c.first ? 'recovered' : 'fallback', {
          resource: resource(a), attempts: number(64 - c.requests), http: http(b?.status || c.http),
          retried: c.retryAt ? true : undefined, gm: !!c.manager, range: !!c.ranged,
          slots: d?.slots?.slice(0, 48).map(number), omitted: number(d?.omitted) || undefined, synopsis: !!d?.synopsis || undefined
        });
        break;
      }
      case 'cover': report.cover = choice(a, ['coverIncluded', 'coverFailed', 'coverMissing']); break;
      case 'click':
        report.handoff = a ? 'returned' : 'threw';
        if (!a) detail('handoff', 'click', 'failed');
        break;
      case 'finish': {
        wakeTime();
        close();
        report.result = choice(a, ['success', 'partial', 'failed', 'cancelled']);
        report.lastStage = stage;
        report.elapsedMs = Math.round(performance.now() - started);
        transition();
        for (const name of counts) report.counts[name] = number(b[name]);
        if (a === 'failed' && report.handoff !== 'threw') detail(report.lastStage, 'export', 'failed');
        report.summary = summary(details,report.stageMs);
        report.summary.recovered = report.counts.recovered;
        if (probes.has(signal)) return report;
        // Keep the terminal summary even if future schema additions grow.
        let json = JSON.stringify(report);
        while (new Blob([json]).size > 524288 && details.length) {
          const i = details.findIndex(item => item.outcome !== 'failed');
          details.splice(i < 0 ? details.length - 1 : i, 1);
          report.dropped++;
          json = JSON.stringify(report);
        }
        active = undefined;
        if (new Blob([json]).size <= 524288) return publishReport(json);
      }
    }
  } };
}

// All observations are optional. A failed observer must never change the
// download path, including failures during serialization or cancellation.
export function trace(signal, type, ...args) {
  try {
    if (probes.has(signal)) return probes.get(signal).event(type, ...args);
    if (type === 'start') {
      if (diagnosticState().enabled) active = recorder(signal, ...args);
    } else if (active && active.signal === signal) return active.event(type, ...args);
  } catch {
    if (active?.signal === signal) stop();
  }
}

export function linkImage(signal, image, slot) {
  if (!probes.has(signal) && (!active || active.signal !== signal)) return;
  try {
    const refs = image.refs ??= { slots: [], omitted: 0 };
    if (!slot) refs.synopsis = true;
    else if (refs.last !== slot) {
      refs.last = slot;
      if (refs.slots.length < 48) refs.slots.push(number(slot));
      else refs.omitted++;
    }
  } catch { /* optional */ }
}
