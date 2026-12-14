import { chapterRead } from '../site/chapter-network.js';
import { checkAbort, shareRead } from '../platform/abort.js';
import { readResponse, SAMPLE_TIMEOUT, sleep } from '../platform/request.js';
import { inspectChapter } from '../site/chapter-status.js';
import { detectMappedText } from '../site/mapped-text.js';
import { getConversionTables } from './site.js';

function classifyChapterScript(html, response, tables) {
  const { state, body: content } = inspectChapter(new DOMParser().parseFromString(html, 'text/html'), {
    url: response.url, challenge: response.headers.get('cf-mitigated') === 'challenge'
  });
  if (state !== 'readable' || detectMappedText(content) !== 'normal') return null;
  content.querySelectorAll('script, style, noscript, template, [hidden], form, button').forEach(node => node.remove());
  const text = content.textContent.slice(0, 6000);
  return { script: classifyTextScript(text, tables), length: text.match(/\p{Script=Han}/gu)?.length ?? 0 };
}

export function classifyTextScript(text, tables) {
  const sample = text.slice(0, 6000);
  const kana = sample.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length || 0;
  if (kana >= 5 && kana * 4 >= (sample.match(/\p{Script=Han}/gu)?.length || 0)) return 'originalUnknown';

  let simplified = 0;
  let traditional = 0;
  for (const char of new Set(sample)) {
    const toSimplified = tables.simplified.get(char) || char;
    const toTraditional = tables.traditional.get(char) || char;
    if (toSimplified === char && toTraditional !== char) simplified++;
    if (toTraditional === char && toSimplified !== char) traditional++;
  }
  const majority = Math.max(simplified, traditional);
  const minority = Math.min(simplified, traditional);
  if (minority >= 3 && minority * 4 >= majority) return 'originalMixed';
  if (majority < 3 || majority < minority * 3) return 'originalUnknown';
  return simplified > traditional ? 'originalSimplified' : 'originalTraditional';
}

const chapterScriptSamples = new Map();

const pendingSamples = new Map();

function readSample(url, runChapterTask, tables, signal) {
  let read = pendingSamples.get(url);
  if (!read) {
    const remove = () => {
      if (pendingSamples.get(url) === read) pendingSamples.delete(url);
    };
    read = shareRead(sampleSignal => runChapterTask(() => chapterRead(sampleSignal, () =>
      readResponse(url, { credentials: 'same-origin', signal: sampleSignal }, SAMPLE_TIMEOUT, async response => {
        if (response.url && new URL(response.url).pathname !== new URL(url).pathname) return null;
        return classifyChapterScript(await response.text(), response, tables);
      })), sampleSignal).finally(remove), remove);
    pendingSamples.set(url, read);
  }
  return read(signal);
}

function sampleOrder(urls) {
  const last = urls.length - 1;
  const indices = new Set([0, Math.floor(last / 2), last]);
  // Bisect the largest remaining gap, without scanning the entire book again.
  while (indices.size < Math.min(9, urls.length)) {
    let start = 0, width = 0, previous = 0;
    for (const index of [...indices].sort((a, b) => a - b)) {
      if (index - previous > width) { start = previous; width = index - previous; }
      previous = index;
    }
    indices.add(start + Math.floor(width / 2));
  }
  return Array.from(indices, index => urls[index]);
}

export async function detectOriginalScript(chapters, runChapterTask, signal, slots = 3) {
  checkAbort(signal);
  const urls = [...new Set(chapters.map(ch => ch.url))].filter(url => new URL(url).origin === location.origin);
  if (!urls.length) return 'originalUnknown';
  const minimum = urls.length <= 3 ? 20 : 80;
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, SAMPLE_TIMEOUT);
  signal?.addEventListener('abort', abort, { once: true });
  const valid = [];
  try {
    const order = sampleOrder(urls).filter(url => {
      const sample = chapterScriptSamples.get(url);
      if (!sample || sample.length < minimum) return true;
      if (valid.length < 3) valid.push(sample.script);
      return false;
    });
    if (valid.length < 3 && order.length) {
      const tables = await getConversionTables(controller.signal);
      let active = 0;
      async function worker() {
        while (order.length && !controller.signal.aborted) {
          const url = order.shift();
          active++;
          const sample = await readSample(url, runChapterTask, tables, controller.signal).catch(() => null);
          active--;
          if (controller.signal.aborted) break;
          if (!sample || sample.length < minimum || sample.script === 'originalUnknown') continue;
          chapterScriptSamples.set(url, sample);
          valid.push(sample.script);
          if (valid.length === 3) return abort();
          // Give healthy initial reads a chance to finish before hedging a slow one.
          if (order.length && valid.length + active >= 3) await sleep(120, controller.signal);
        }
      }
      await Promise.all(Array.from({ length: Math.min(slots, order.length, 3 - valid.length) }, worker));
    }
  } catch { /* Missing tables or the end of the shared deadline. */ }
  finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
    abort();
  }
  checkAbort(signal);
  if (valid.length < Math.min(2, urls.length)) return 'originalUnknown';
  return new Set(valid).size > 1 ? 'originalMixed' : valid[0];
}
