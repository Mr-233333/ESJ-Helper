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
  if (state !== 'readable' || detectMappedText(content) !== 'normal') return 'originalUnknown';
  content.querySelectorAll('script, style, noscript').forEach(node => node.remove());
  return classifyTextScript(content.textContent, tables);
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

export async function detectOriginalScript(chapters, runChapterTask, signal) {
  try {
    const tables = await getConversionTables(signal);
    checkAbort(signal);
    const results = await Promise.all(chapters.map(({ url }) => {
      if (new URL(url).origin !== location.origin) return 'originalUnknown';
      if (!chapterScriptSamples.has(url)) {
        chapterScriptSamples.set(url, shareRead(sampleSignal => runChapterTask(async () => {
          return chapterRead(sampleSignal, () => readResponse(url, { credentials: 'same-origin', signal: sampleSignal }, SAMPLE_TIMEOUT,
            async response => classifyChapterScript(await response.text(), response, tables)));
        }, sampleSignal)));
      }
      return chapterScriptSamples.get(url)(signal).catch(() => {
        checkAbort(signal);
        return 'originalUnknown';
      });
    }));
    const detected = new Set(results.filter(result => result !== 'originalUnknown'));
    return detected.size > 1 ? 'originalMixed' : detected.values().next().value || 'originalUnknown';
  } catch {
    checkAbort(signal);
    return 'originalUnknown';
  }
}
