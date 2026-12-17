import { checkAbort, waitWithSignal } from './platform/abort.js';
import { nativeBrotli } from './platform/brotli.js';
import { inspectData } from './platform/data-cache.js';
import { openccData, brotliData } from './platform/data-sources.js';
import { inspectRecord } from './platform/public-store.js';
import { inspectSiteTables } from './conversion/site.js';
import { c2 } from './conversion/s2-cache.js';
import { indexWheel, wheelConverter } from './conversion/wheel.js';
import { checkFontSupport } from './export/epub/fonts.js';
import { inspectChapter } from './site/chapter-status.js';
import { detectMappedText } from './site/mapped-text.js';

export const checks = ['inspect.cache', 'check.conversion', 'inspect.chapter', 'check.font'];

export async function parsePlan(file) {
  if (!file || file.size > 32768) throw Error();
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  const plan = JSON.parse(text);
  // None of the legal keys or string values contains a colon. Count members
  // before trusting JSON.parse's last-wins interpretation of duplicate keys.
  if (plan?.type !== 'esj-helper-debug-plan' || plan.schemaVersion !== 1 ||
      Object.keys(plan).length !== 3 || text.split(':').length !== 4 ||
      !Array.isArray(plan.steps) || !plan.steps.length || plan.steps.length > checks.length ||
      !plan.steps.every(step => checks.includes(step)) || new Set(plan.steps).size !== plan.steps.length) throw Error();
  return plan.steps;
}

export async function inspectCache(signal) {
  const [cc, derived, br, native] = await Promise.all([
    inspectData(openccData, signal), inspectRecord(c2.key, c2, signal), inspectData(brotliData, signal), nativeBrotli()
  ]);
  checkAbort(signal);
  return { cc: cc.status, c2: derived.status, br: br.status, native, site: inspectSiteTables() };
}

async function run(step, signal) {
  if (step === 'inspect.cache') {
    const cache = await inspectCache(signal);
    const issue = ['corrupt', 'expired', 'denied', 'unknown'].find(state => Object.values(cache).includes(state));
    return { status: issue ? 'error' : 'pass', reason: issue || 'inspected', cache };
  }
  if (step === 'inspect.chapter') {
    const { state, body } = inspectChapter(document);
    if (!body) return { status: 'na', reason: 'noChapter' };
    const reason = state === 'readable' ? detectMappedText(body) : state;
    return { status: reason === 'uncertain' || reason === 'missing' ? 'error' : 'pass', reason };
  }
  if (step === 'check.conversion') {
    const { status, bytes } = await inspectData(openccData, signal);
    checkAbort(signal);
    if (!bytes) return unavailable(status);
    const convert = await wheelConverter(indexWheel(bytes))({ from: 'twp', to: 'cn' });
    return convert('軟體與滑鼠') === '软件与鼠标'
      ? { status: 'pass', reason: 'matched' } : { status: 'error', reason: 'mismatch' };
  }
  if (step === 'check.font') {
    let missing;
    try {
      const reason = await checkFontSupport(signal, async () => {
        const { status, bytes } = await inspectData(brotliData, signal);
        if (!bytes) { missing = status; throw Error(); }
        return bytes;
      });
      return { status: 'pass', reason };
    } catch {
      return missing ? unavailable(missing) : { status: 'error', reason: 'worker' };
    }
  }
  throw Error();
}

function unavailable(reason) {
  return { status: reason === 'corrupt' ? 'error' : 'skipped', reason };
}

export async function runCheck(step, signal) {
  checkAbort(signal);
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 5000);
  signal.addEventListener('abort', abort, { once: true });
  try {
    return { step, ...await waitWithSignal(run(step, controller.signal), controller.signal) };
  } catch {
    checkAbort(signal);
    return { step, status: 'error', reason: controller.signal.aborted ? 'timeout' : 'failed' };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
