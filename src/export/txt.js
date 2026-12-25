import { trace } from '../diagnostics.js';
import { checkAbort } from '../platform/abort.js';
import { createCheckpoint } from '../platform/checkpoint.js';
import { chapterFailure, chapterHeading, fetchChapter } from '../site/chapters.js';
import { detectMappedText } from '../site/mapped-text.js';
import { downloadFile } from '../platform/download.js';
import { runPool } from '../platform/task-pool.js';

// Walk the detached body in reading order. A block ends the current run on
// both entry and exit, including when its parent also has direct text.
const blocks = 'p,div,section,article,aside,header,footer,main,nav,figure,figcaption,hr,blockquote,pre,ol,ul,li,dl,dt,dd,table,tr,td,th,h1,h2,h3,h4,h5,h6';
async function parseText(el, convert, signal) {
  const chunks = [];
  const checkpoint = createCheckpoint(signal);
  let run = '';
  function flush() {
    const text = run.trim();
    if (text) chunks.push(text);
    run = '';
  }
  let node = el.firstChild;
  while (node) {
    const pause = checkpoint();
    if (pause) await pause;
    if (node.nodeType === 3) {
      let value = node.data.replace(/\u00a0/g, ' ');
      if (value.includes('\n') && !node.parentElement.closest('pre')) {
        // Ignore source indentation after a real line break. Between inline
        // elements a formatting newline still separates words.
        if (run.endsWith('\n')) value = value.replace(/^[ \t]*\n[ \t\r\n]*/, '');
        value = value.replace(/[ \t\r\n]+/g, s => s.includes('\n') ? ' ' : s);
      }
      run += value;
    } else if (node.nodeType === 1 && !node.matches('script,style,noscript,template,form,button,textarea,select,[hidden]')) {
      if (node.matches(blocks)) flush();
      if (node.localName === 'br') run += '\n';
      else if (node.localName === 'img') {
        if (['src', 'data-src', 'data-original'].some(name => node.getAttribute(name)?.trim())) run += '[图]';
      } else if (node.firstChild) {
        node = node.firstChild;
        continue;
      }
    }
    while (node !== el && !node.nextSibling) {
      node = node.parentNode;
      if (node.matches(blocks)) flush();
    }
    if (node === el) break;
    node = node.nextSibling;
  }
  flush();
  const text = chunks.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return convert ? convert(text) : text;
}

export async function exportTxt(chapters, book, realCount, pinnedCount, convert, setProgress, runChapterTask, { supplements = [], signal, onHandoff, gate, counts, deliver = downloadFile } = {}) {
  const head = [book.title,
    ...(book.author ? ['作者：' + book.author] : []),
    '共 ' + realCount + ' 章' + (pinnedCount ? '，附录 ' + pinnedCount + ' 个（图片/公告）' : ''),
    '来源：' + (book.source || location.origin + location.pathname), ''.padEnd(40, '=')].join('\n');
  let failedChapters = 0;
  const parts = await runPool(chapters, runChapterTask, async (ch, index) => {
    let parsing = false;
    const title = convert ? convert(ch.title) : ch.title;
    try {
      const chapter = await fetchChapter(ch, signal, gate, index + 1);
      parsing = true;
      const bindings = new Map();
      const state = detectMappedText(chapter, bindings);
      trace(signal, 'binding', state, bindings.size);
      if (state === 'mapped' || (state === 'uncertain' && (bindings.size || bindings.unresolved))) {
        if (counts) counts.fontSkipped++;
        parsing = false;
        trace(signal, 'font', 'fontSkip', index + 1);
        throw new Error('TXT 无法嵌入混淆字体');
      }
      const text = await parseText(chapter, state === 'normal' ? convert : null, signal);
      if (!text) throw new Error('未找到正文');
      trace(signal, 'chapter', state !== 'normal' ? 'protected' : convert ? 'converted' : 'original');
      return chapterHeading(chapter, title, convert) + '\n\n' + text;
    } catch (e) {
      checkAbort(signal);
      failedChapters++;
      trace(signal, 'chapter', false);
      if (parsing) trace(signal, 'request', 'parse', index + 1, false, 1);
      return title + '\n\n[抓取失败: ' + chapterFailure(e, ch.url) + ']';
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
  const links = supplements.filter(item => item.url);
  if (links.length) {
    body.push('\n\n\n站外章节（仅链接，未下载）');
    for (const { title, url } of links) body.push('\n' + (convert ? convert(title) : title) + ' ' + url);
  }
  deliver(book.title + '.txt', new Blob(body, { type: 'text/plain;charset=utf-8' }), { signal, onHandoff });
  return { failedChapters };
}
