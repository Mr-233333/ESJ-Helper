import { fetchRaw } from '../site/chapters.js';
import { hasMappedChapter } from '../site/mapped-text.js';
import { downloadFile } from '../platform/download.js';
import { runPool } from '../platform/task-pool.js';

// 提取纯文本（TXT 用）
function parseText(html, convert) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const el = doc.querySelector('.forum-content');
  if (!el) return null;
  const chunks = [];
  el.querySelectorAll('p').forEach(p => {
    const clone = p.cloneNode(true);
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    clone.querySelectorAll('img').forEach(img => img.replaceWith('[图]'));
    const t = clone.textContent.replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').trim();
    chunks.push(t);
  });
  const text = chunks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
  return convert && !hasMappedChapter(el) ? convert(text) : text;
}

export async function exportTxt(chapters, book, realCount, pinnedCount, convert, setProgress, runChapterTask) {
  const head = [book.title,
    ...(book.author ? ['作者：' + book.author] : []),
    '共 ' + realCount + ' 章' + (pinnedCount ? '，附录 ' + pinnedCount + ' 个（图片/公告）' : ''),
    '来源：' + location.href, ''.padEnd(40, '=')].join('\n');
  let failedChapters = 0;
  const parts = await runPool(chapters, runChapterTask, async (ch) => {
    const title = convert ? convert(ch.title) : ch.title;
    try {
      const html = await fetchRaw(ch);
      const text = parseText(html, convert);
      if (text === null) throw new Error('未找到正文');
      return title + '\n\n' + text;
    } catch (e) {
      failedChapters++;
      return title + '\n\n[抓取失败: ' + (e && e.message) + ' ' + ch.url + ']';
    }
  }, setProgress);
  const body = parts.filter(Boolean).join('\n\n\n');
  downloadFile(book.title + '.txt', new Blob(['\ufeff' + head + '\n\n' + body], { type: 'text/plain;charset=utf-8' }));
  return { failedChapters };
}
