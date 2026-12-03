import { getConversionTables } from '../conversion/site.js';
import { chapterTextRuns, convertTextRun } from '../conversion/text.js';

const mappedFont = 'EncryptedFont';
const mappedText = `.my-encrypted-content, [style*="${mappedFont}" i]`;
const excluded = [
  'input', 'textarea', '[contenteditable]:not([contenteditable="false"])', 'noscript',
  '#esj-helper-settings', '#esj-helper-settings-page', '#esj-download-panel', '#esj-download-trigger',
  '.esj-helper-settings-link', '.esj-footer-settings-link', mappedText
].join(',');
const hasChinese = /\p{Script=Han}/u;

export function hasMappedChapter(chapter) {
  if (!chapter) return false;
  if (chapter.closest(mappedText) || chapter.querySelector(mappedText)) return true;
  // Some chapters assign the mapped font only through a stylesheet.
  if (chapter.ownerDocument !== document || !document.fonts) return false;
  return Array.from(document.fonts).some(face => face.family.replace(/['"]/g, '').toLowerCase() === mappedFont.toLowerCase());
}

function pageTextRuns(body, preserveChapter) {
  return chapterTextRuns(body, preserveChapter ? `${excluded}, .forum-content` : excluded);
}

export async function readNativeTextSources(readPage, encoding, preserveChapter) {
  if (encoding !== '1' && encoding !== '2') return;
  const [page, tables] = await Promise.all([readPage(), getConversionTables()]);
  const table = encoding === '1' ? tables.simplified : tables.traditional;
  const sources = new Map();
  for (const nodes of pageTextRuns(page.body, preserveChapter)) {
    const text = nodes.map(node => node.data);
    if (!text.some(value => hasChinese.test(value))) continue;
    const display = text.map(value => Array.from(value, char => table.get(char) ?? char).join(''));
    const key = JSON.stringify(display);
    if (!sources.has(key)) sources.set(key, text);
    else if (JSON.stringify(sources.get(key)) !== JSON.stringify(text)) sources.set(key, null);
  }
  return sources;
}

export function preparePageTextChanges(body, convert, sources, preserveChapter) {
  const changes = [];
  for (const nodes of pageTextRuns(body, preserveChapter)) {
    const text = nodes.map(node => node.data);
    if (!text.some(value => hasChinese.test(value))) continue;
    const original = sources?.get(JSON.stringify(text)) ?? text;
    const values = convertTextRun(original, convert);
    for (const [index, node] of nodes.entries()) {
      if (node.data !== values[index]) changes.push({ node, before: node.data, after: values[index] });
    }
  }
  return changes;
}
