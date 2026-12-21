import { structureProbe } from './structure.js';
import { unzipSync } from 'fflate';
import { beginProbe, trace } from '../diagnostics.js';
import { SCRIPT_VERSION } from '../updates.js';
import { getConverter } from '../conversion/converter.js';
import { exportEpub } from '../export/epub/index.js';
import { exportTxt } from '../export/txt.js';
import { downloadFile } from '../platform/download.js';
import { createTaskPool } from '../platform/task-pool.js';
import { keepScreenAwake } from '../platform/wake-lock.js';
import { checkAbort } from '../platform/abort.js';
import { defaultPreferences } from '../preferences.js';
import { panel } from './session.js';

export const defaults = { script: 'original', engine: 'site', idioms: false, font: 'optimize' };
export function startExport(mode, args, { entries, snapshot }, config, book, inspect) {
  const { format } = args;
  const controller = new AbortController();
  const { signal } = controller;
  const stages = new Set();
  let resolve, end, previous, tip;
  const started = performance.now();
  const progress = {};
  const run = {
    snapshot, entries, entry: entries[0], structure: inspect ? structureProbe() : undefined, config, format, controller, stages, mode, keep: args.keep,
    done: new Promise(finish => { resolve = finish; }),
    begin(signal, prefs) {
      end = beginProbe(signal, SCRIPT_VERSION, format === 'txt', { start: 1, end: entries.length },
        { ...prefs, ...config, fontMode: config.font }, false, config.script, config.engine, config.idioms, true);
    },
    progress(done, total, name = 'chapterProgress') {
      if (previous?.name === name && previous.done > done) run.regressed = true;
      previous = { name, done };
      stages.add(name);
      const sample = progress[name] ??= { firstMs: Math.round(performance.now() - started), updates: 0 };
      sample.updates++;
      sample.done = done;
      sample.total = total;
      if (mode === 'interactive' && !tip) tip = panel.observe();
    },
    deliver(filename, blob, { onHandoff }) {
      checkAbort(signal);
      run.blob = blob;
      onHandoff?.(blob.size);
    },
    finish(result, counts) {
      try {
        const data = end(result, counts);
        run.result = result;
        run.observed = { ...snapshot, mode, format, result, font: config.font, script: config.script, engine: config.engine,
          animation: config.animation ?? 'system', summary: data.summary, elapsedMs: data.elapsedMs,
          idioms: config.idioms, bytes: run.blob?.size || 0, progress, regressed: !!run.regressed, ui: tip,
          binding: data.binding, counts: data.counts, dependencies: data.dependencies, cover: data.cover,
          concurrency: data.concurrency, timings: data.timings, stageMs: data.stageMs, activity: data.activity,
          reads: data.reads, details: data.details, dropped: data.dropped };
      } finally { resolve(); }
    }
  };
  if (mode === 'interactive') panel.start(run);
  else void direct(run, book);
  return run;
}

async function direct(run, book) {
  const { entries, format, config, controller, deliver } = run;
  const { signal } = controller;
  const counts = { optimized: 0, kept: 0, fontSkipped: 0, invalid: 0 };
  const runChapterTask = createTaskPool(() => config.chapterConcurrency ?? 1);
  const progress = (done, total, stage = 'chapterProgress') => {
    trace(signal, 'stage', stage);
    run.progress(done, total, stage);
  };
  let result = 'failed';
  try {
    run.begin(signal, { ...defaultPreferences, chapterConcurrency: 1, imageConcurrency: 1 });
    keepScreenAwake(signal);
    progress(0, 0, 'preparing');
    const convert = run.convert = await getConverter(config.script, config.engine, config.idioms, '', signal);
    const info = { ...book, title: convert ? convert(book.title) : book.title,
      language: config.script === 'original' ? 'zh' : config.script === 'simplified' ? 'zh-Hans' : 'zh-Hant' };
    const options = { signal, counts, deliver, structure: run.structure, runChapterTask, fontMode: config.font,
      imageConcurrency: config.imageConcurrency ?? 1, contentsLanguage: info.language, embedContents: true, tags: book.tags };
    const outcome = format === 'txt'
      ? await exportTxt(entries, info, entries.length, 0, convert, progress, runChapterTask, options)
      : await exportEpub(entries, info, convert, progress, options);
    result = outcome.failedChapters || outcome.failedImages || outcome.coverStatus === 'coverFailed' ? 'partial' : 'success';
  } catch { /* Never copy exception text into the report. */ }
  finally {
    run.finish(signal.aborted ? 'cancelled' : result, counts);
    controller.abort();
  }
}

// Inspect the completed file. Only flags and counts leave this document.
async function digest(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).join('.');
}
export async function analyze(run, live, signal) {
  if (!run.blob || run.blob.size > 64 * 1024 * 1024) throw Error();
  let title, body, structure, fonts = [], bound = false;
  const bytes = new Uint8Array(await run.blob.arrayBuffer());
  checkAbort(signal);
  const decode = data => new TextDecoder('utf-8', { fatal: true }).decode(data);
  if (run.format === 'txt') {
    const text = decode(bytes);
    const divider = '\n' + '='.repeat(40) + '\n\n';
    const start = text.indexOf(divider) + divider.length;
    const split = text.indexOf('\n\n', start);
    if (start < divider.length || split <= start) throw Error();
    title = text.slice(start, split);
    body = text.slice(split + 2);
  } else {
    const files = unzipSync(bytes, { filter: file => /^OEBPS\/(?:chapter1\.xhtml|fonts\/font\d+\.\w+)$/.test(file.name) });
    const doc = new DOMParser().parseFromString(decode(files['OEBPS/chapter1.xhtml']), 'application/xhtml+xml');
    if (doc.querySelector('parsererror')) throw Error();
    title = doc.querySelector('h1').textContent;
    if (title !== doc.querySelector('title').textContent) throw Error();
    const chapter = doc.querySelector('.chapter');
    body = chapter.textContent;
    structure = run.structure?.('xhtml', chapter);
    const css = doc.querySelector('style').textContent;
    const styles = css + [...doc.querySelectorAll('[style]')].map(node => node.getAttribute('style')).join('');
    const names = Object.keys(files).filter(name => name.startsWith('OEBPS/fonts/'));
    fonts = await Promise.all(names.map(name => digest(files[name])));
    bound = !!names.length && names.every(name => files[name].length && css.includes(name.slice(6)) &&
      new RegExp('font-family:\\s*' + name.split('/').pop().split('.')[0] + '\\b').test(styles.replace(/@font-face\s*\{[^}]*\}/g, '')));
  }
  const original = run.entry.title;
  const expected = run.convert ? run.convert(original) : original;
  const page = live.find(ch => ch.url === run.entry.url)?.title;
  const result = { title, structure, body: await digest(new TextEncoder().encode(body)), fonts: fonts.join('|'),
    flags: { title: title === expected, originalDiffers: title !== original, pageDiffers: page === undefined ? undefined : title !== page,
      pageChanged: page === undefined ? undefined : page !== original, bound, fonts: fonts.length,
      normal: run.observed.binding?.type === 'normal' } };
  checkAbort(signal);
  if (run.keep) {
    downloadFile('ESJ-Helper-test-' + Date.now() + '.' + run.format, run.blob, { signal });
    result.flags.saveAttempted = true;
  }
  return result;
}
