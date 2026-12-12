import { checkAbort } from '../platform/abort.js';
import { createCheckpoint } from '../platform/checkpoint.js';
import { fetchChapter } from '../site/chapters.js';
import { detectMappedText } from '../site/mapped-text.js';
import { downloadFile } from '../platform/download.js';
import { runPool } from '../platform/task-pool.js';

// 提取纯文本（TXT 用）
async function parseText(el, convert, signal) {
  const chunks = [];
  const checkpoint = createCheckpoint(signal);
  const paragraphs = el.querySelectorAll('p');
  for (const paragraph of paragraphs.length ? paragraphs : [el]) {
    const clone = paragraph.cloneNode(true);
    clone.querySelectorAll('script,style,noscript,template,form,[hidden]').forEach(node => node.remove());
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    clone.querySelectorAll('img').forEach(img => img.replaceWith('[图]'));
    const t = clone.textContent.replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').trim();
    chunks.push(t);
    const pause = checkpoint();
    if (pause) await pause;
  }
  const text = chunks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
  return convert ? convert(text) : text;
}

export async function exportTxt(chapters, book, realCount, pinnedCount, convert, setProgress, runChapterTask, { signal, onHandoff, gate, counts } = {}) {
  const head = [book.title,
    ...(book.author ? ['作者：' + book.author] : []),
    '共 ' + realCount + ' 章' + (pinnedCount ? '，附录 ' + pinnedCount + ' 个（图片/公告）' : ''),
    '来源：' + location.href, ''.padEnd(40, '=')].join('\n');
  let failedChapters = 0;
  const parts = await runPool(chapters, runChapterTask, async (ch) => {
    const title = convert ? convert(ch.title) : ch.title;
    try {
      const chapter = await fetchChapter(ch, signal, gate);
      const bindings = new Map();
      const state = detectMappedText(chapter, bindings);
      if (state === 'mapped' || (state === 'uncertain' && (bindings.size || bindings.unresolved))) {
        if (counts) counts.fontSkipped++;
        throw new Error('TXT 无法嵌入混淆字体');
      }
      const text = await parseText(chapter, state === 'normal' ? convert : null, signal);
      if (!text) throw new Error('未找到正文');
      return title + '\n\n' + text;
    } catch (e) {
      checkAbort(signal);
      failedChapters++;
      return title + '\n\n[抓取失败: ' + (e && e.message) + ' ' + ch.url + ']';
    }
  }, setProgress, signal);
  setProgress(0, 0, 'writingTxt');
  const checkpoint = createCheckpoint(signal);
  await checkpoint(true);
  const body = ['\ufeff' + head + '\n\n'];
  for (const part of parts) {
    if (!part) continue;
    if (body.length > 1) body.push('\n\n\n');
    // Encode each chapter independently instead of first joining the whole book.
    body.push(new Blob([part]));
    const pause = checkpoint();
    if (pause) await pause;
  }
  downloadFile(book.title + '.txt', new Blob(body, { type: 'text/plain;charset=utf-8' }), { signal, onHandoff });
  return { failedChapters };
}
