import { chapterRead } from '../site/chapter-network.js';
import { checkAbort, shareRead } from '../platform/abort.js';
import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';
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
  const order = Array.from(indices, index => urls[index]);
  return order.slice(0, 3).concat(order.slice(3).sort((a, b) =>
    Number(chapterScriptSamples.has(b)) - Number(chapterScriptSamples.has(a))));
}

export async function detectOriginalScript(chapters, runChapterTask, signal) {
  checkAbort(signal);
  const urls = [...new Set(chapters.map(ch => ch.url))];
  if (!urls.length) return 'originalUnknown';
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, SAMPLE_TIMEOUT);
  signal?.addEventListener('abort', abort, { once: true });
  const valid = [];
  try {
    const tables = await getConversionTables(controller.signal);
    const order = sampleOrder(urls);
    while (order.length && valid.length < 3 && !controller.signal.aborted) {
      await Promise.all(order.splice(0, 3 - valid.length).map(async url => {
        if (new URL(url).origin !== location.origin) return;
        if (!chapterScriptSamples.has(url)) {
          chapterScriptSamples.set(url, shareRead(sampleSignal => runChapterTask(async () => {
            try {
              return await chapterRead(sampleSignal, () => readResponse(url,
                { credentials: 'same-origin', signal: sampleSignal }, SAMPLE_TIMEOUT,
                async response => classifyChapterScript(await response.text(), response, tables)));
            } catch (error) {
              // Cache inaccessible chapters, but never poison a subsequent range with a canceled read.
              if ([401, 403, 404, 410, 451].includes(error.status)) return null;
              throw error;
            }
          }, sampleSignal)));
        }
        const sample = await chapterScriptSamples.get(url)(controller.signal).catch(() => null);
        if (sample?.length >= (urls.length <= 3 ? 20 : 80) && sample.script !== 'originalUnknown') valid.push(sample.script);
      }));
    }
  } catch { /* Missing tables or a timed-out preview leave the label undecided. */ }
  finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
  checkAbort(signal);
  if (valid.length < Math.min(2, urls.length)) return 'originalUnknown';
  return new Set(valid).size > 1 ? 'originalMixed' : valid[0];
}
