import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';
import { getConversionTables } from './site.js';

function classifyChapterScript(html, tables) {
  const content = new DOMParser().parseFromString(html, 'text/html').querySelector('.forum-content');
  if (!content) return 'originalUnknown';
  content.querySelectorAll('script, style, noscript').forEach(node => node.remove());
  return classifyTextScript(content.textContent, tables);
}

function classifyTextScript(text, tables) {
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

export async function detectTextScript(text) {
  try {
    return classifyTextScript(text, await getConversionTables());
  } catch {
    return 'originalUnknown';
  }
}

const chapterScriptSamples = new Map();

export async function detectOriginalScript(chapters, runChapterTask) {
  try {
    const tables = await getConversionTables();
    const results = await Promise.all(chapters.map(({ url }) => {
      if (new URL(url).origin !== location.origin) return 'originalUnknown';
      if (!chapterScriptSamples.has(url)) {
        const sample = runChapterTask(() => readResponse(url, { credentials: 'same-origin' }, SAMPLE_TIMEOUT, response => response.text()))
          .then(html => classifyChapterScript(html, tables))
          .catch(() => {
            chapterScriptSamples.delete(url);
            return 'originalUnknown';
          });
        chapterScriptSamples.set(url, sample);
      }
      return chapterScriptSamples.get(url);
    }));
    const detected = new Set(results.filter(result => result !== 'originalUnknown'));
    return detected.size > 1 ? 'originalMixed' : detected.values().next().value || 'originalUnknown';
  } catch {
    return 'originalUnknown';
  }
}
