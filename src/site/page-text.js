import { getConversionTables } from '../conversion/site.js';
import { chapterTextRuns, convertTextRun } from '../conversion/text.js';
import { inspectChapter } from './chapter-status.js';
import { detectMappedText, mappedTextSelector } from './mapped-text.js';
import { readOriginalPage } from './original-page.js';

const excluded = [
  'input', 'textarea', '[contenteditable]:not([contenteditable="false"])', 'noscript',
  '#esj-helper-settings', '#esj-helper-settings-page', '#esj-download-panel', '#esj-download-trigger',
  '.esj-helper-settings-link', '.esj-footer-settings-link', mappedTextSelector
].join(',');
const hasChinese = /\p{Script=Han}/u;

function pageTextRuns(body, preserveChapter) {
  return chapterTextRuns(body, preserveChapter ? `${excluded}, .forum-content` : excluded);
}

export async function readNativeTextSources(encoding, preserveChapter) {
  const [page, tables] = await Promise.all([readOriginalPage(), getConversionTables()]);
  const { body, state } = inspectChapter(page);
  preserveChapter ||= Boolean(body && (state !== 'readable' || detectMappedText(body) !== 'normal'));
  const candidates = encoding === '1' ? [tables.simplified] : encoding === '2' ? [tables.traditional] : Object.values(tables);
  const sources = new Map();
  for (const nodes of pageTextRuns(page.body, preserveChapter)) {
    const text = nodes.map(node => node.data);
    if (!text.some(value => hasChinese.test(value))) continue;
    const original = JSON.stringify(text);
    const displays = candidates.map(table => text.map(value => Array.from(value, char => table.get(char) ?? char).join('')));
    // Native conversion skips some subtrees. Index both forms, preserving only unambiguous matches.
    for (const key of [original, ...displays.map(display => JSON.stringify(display))]) {
      if (!sources.has(key)) sources.set(key, text);
      else if (JSON.stringify(sources.get(key)) !== original) sources.set(key, null);
    }
  }
  return { sources, preserveChapter };
}

export function preparePageTextChanges(body, convert, sources, preserveChapter, liveIsOriginal) {
  const changes = [];
  for (const nodes of pageTextRuns(body, preserveChapter)) {
    const text = nodes.map(node => node.data);
    if (!text.some(value => hasChinese.test(value))) continue;
    const original = liveIsOriginal ? text : sources?.get(JSON.stringify(text));
    if (!original) continue;
    const values = convertTextRun(original, convert);
    for (const [index, node] of nodes.entries()) {
      if (node.data !== values[index]) changes.push({ node, before: node.data, after: values[index] });
    }
  }
  return changes;
}
