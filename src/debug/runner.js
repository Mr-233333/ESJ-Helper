import { checks } from './protocol.js';
import { runCheck } from '../debug-plan.js';
import { budget, charge, panel } from './session.js';
import { checkpoint, complete, detailId, languageTarget, navigate } from './navigation.js';
import { activeSiteEncoding } from '../site/language.js';
import { collectChapters, readOriginalDetail } from '../site/catalog.js';
import { createTaskPool } from '../platform/task-pool.js';
import { checkAbort, waitWithSignal } from '../platform/abort.js';
import { sleep } from '../platform/request.js';
import { detectOriginalScript } from '../conversion/detect.js';
import { SCRIPT_VERSION } from '../updates.js';
import { analyze, defaults, startExport } from './export.js';

const result = (status, reason, data) => ({ status, reason, data });
const pass = (data, reason) => result('pass', reason, data);
const skip = reason => result('skipped', reason);
const fail = (reason, data) => result('error', reason, data);
const observe = data => result('observed', undefined, data);

export function summarize(report, stopped) {
  const counts = { pass: 0, observed: 0, na: 0, skipped: 0, error: 0 };
  for (const row of report.results) counts[row.status]++;
  report.counts = counts;
  report.result = stopped || (counts.error ? 'failed' : counts.skipped ? 'partial' :
    counts.pass ? 'pass' : counts.observed ? 'observed' : 'na');
  return report;
}

function trim(report) {
  const details = report.results.flatMap(row => row.data?.details || []);
  const size = () => new Blob([JSON.stringify(report)]).size;
  let excess = details.length + report.results.length - 500;
  for (const failed of [false, true]) {
    if (excess <= 0 && size() <= 524288) break;
    for (const row of report.results) {
      const list = row.data?.details;
      if (!list) continue;
      for (let i = list.length - 1; i >= 0; i--) {
        if ((list[i].outcome === 'failed') !== failed) continue;
        if (excess <= 0 && size() <= 524288) return;
        list.splice(i, 1);
        excess--;
        report.dropped++;
      }
    }
  }
}

async function until(ready, signal, ms = 8000) {
  const start = performance.now();
  while (!ready()) {
    if (performance.now() - start >= ms) throw Error('timeout');
    await sleep(25, signal);
  }
}
function locate(chapters, args) {
  if (args.position) return chapters[args.position - 1];
  if (args.match) return chapters.find(ch => /漫[画畫]/.test(ch.title) && /[艺藝][术術]/.test(ch.title));
  const find = id => chapters.find(ch => ch.url.endsWith('/' + id + '.html'));
  return find(args.id) || (args.fallback && find(args.fallback));
}

export function interrupted({ state, issue }) {
  const report = { ...state.report, lastStep: state.lastStep };
  report.reason = issue || 'interrupted';
  report.completed = state.next;
  report.elapsedMs = Math.max(0, Date.now() - state.started);
  return summarize(report, issue ? 'failed' : 'cancelled');
}

export async function execute({ raw, plan, state, pending }, controller, ui) {
  const { signal } = controller;
  state ??= { raw, started: Date.now(), next: 0, original: activeSiteEncoding(),
    report: { schemaVersion: 2, version: SCRIPT_VERSION, requests: 0, dropped: 0, results: [] } };
  const { report } = state;
  const elapsed = () => Math.max(0, Date.now() - state.started);
  const owner = { signal, report, abort: reason => controller.abort(reason) };
  let timer, leaving = false;
  let opened = false, task, config = state.config ?? defaults, selected, catalog, book, previous, artifact;
  let stopped = state.stopped;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => owner.abort('timeout'), Math.max(0, 240000 - elapsed()));
  };
  async function gate() {
    checkAbort(signal);
    if (!ui.pausing()) return;
    clearTimeout(timer);
    const paused = Date.now();
    try { await waitWithSignal(ui.pause(), signal); }
    finally {
      state.started += Math.max(0, Date.now() - paused);
      arm();
    }
  }
  arm();
  const pool = createTaskPool(() => 3);
  async function directory() {
    if (catalog) return catalog;
    const original = await readOriginalDetail(signal);
    checkAbort(signal);
    if (!original) throw Error();
    book = original.book;
    const entries = collectChapters(document, original.chapters);
    const prefix = location.origin + '/forum/' + detailId() + '/';
    const valid = ch => ch.url.startsWith(prefix) && /^[1-9]\d{0,11}\.html$/.test(ch.url.slice(prefix.length)) &&
      original.chapters.has(ch.url);
    // Do not renumber a directory by removing an untrusted entry.
    return catalog = { ...entries, valid };
  }
  async function finish(cancel) {
    const run = task;
    if (!run) return skip('noTask');
    if (cancel && !run.result) {
      if (run.mode === 'interactive') panel.cancel();
      else run.controller.abort();
    }
    await waitWithSignal(run.done, signal);
    task = undefined;
    const data = run.observed;
    if (!data) return fail('export');
    report.dropped += data.dropped;
    if (cancel) return run.result === 'cancelled' ? pass(data, 'expectedCancel') : fail('tooLate', data);
    if (data.details.some(item => ['login','locked','restricted','challenge','http403','http429'].includes(item.code))) {
      return result('skipped', 'access', data);
    }
    if (run.result === 'failed' || run.result === 'cancelled' || data.counts.failedChapters) return fail('export', data);
    try {
      artifact = await analyze(run, collectChapters().chapters, signal);
      data.artifact = artifact.flags;
      if (!artifact.flags.title || data.regressed) return fail('mismatch', data);
      return run.result === 'partial' ? fail('incomplete', data) : pass(data);
    } catch { return fail('artifact', data); }
  }

  async function action({ op, args, structure }) {
    if (op === 'wait.delay') {
      await sleep(args.ms, signal);
      return pass();
    }
    if (checks.includes(op)) return runCheck(op, signal);
    if (!detailId() && op !== 'site.book') return skip('page');
    switch (op) {
      case 'inspect.catalog': {
        const { chapters, extras } = await directory();
        return observe({ chapters: chapters.length, extras: extras.length });
      }
      case 'panel.open':
        if (!panel) return skip('page');
        panel.open(owner);
        opened = true;
        selected = undefined;
        await until(panel.ready, signal);
        return pass(panel.observe());
      case 'select.chapter': {
        selected = undefined;
        const { chapters, valid } = await directory();
        const entry = locate(chapters, args);
        if (!entry || !valid(entry)) return skip('missingTarget');
        const index = chapters.indexOf(entry);
        const count = args.count ?? 1;
        const range = chapters.slice(index, index + count);
        if (range.length !== count || !range.every(valid)) return skip('missingTarget');
        if (opened) panel.select(range);
        selected = range;
        return pass({ count, fallback: !!args.fallback && entry.url.endsWith('/' + args.fallback + '.html') });
      }
      case 'sample.language': {
        const directoryInfo = await directory();
        const entries = args.scope === 'selected' ? selected ?? [] : directoryInfo.chapters.filter(directoryInfo.valid);
        if (!entries[0]) return skip('missingTarget');
        const stats = {};
        const language = await detectOriginalScript(entries, pool, signal, 3, stats);
        return observe({ ...stats, language, reuse: stats.cached > 0 && stats.requested === 0, mapped: language === 'originalMapped' });
      }
      case 'export.configure':
        state.config = config = { ...defaults, ...args };
        if (opened) panel.configure(config);
        return pass();
      case 'export.start': {
        previous = artifact;
        artifact = undefined;
        if (!selected || task) return skip('missingTarget');
        const mode = args.mode ?? plan.mode;
        if (mode === 'interactive') {
          if (!opened || !panel.ready()) return skip('panel');
          panel.select(selected);
          panel.configure(config);
        }
        task = startExport(mode, args, selected, config, book, structure);
        return pass({ mode, format: args.format });
      }
      case 'export.wait':
        if (!args.stage || args.stage === 'complete') return finish(false);
        if (!task) return skip('noTask');
        await until(() => task.stages.has(args.stage) || task.result, signal, 60000);
        return task.stages.has(args.stage) ? pass({ stage: args.stage }) : fail('stage');
      case 'export.cancel': return finish(true);
      case 'panel.wait':
        if (!opened) return skip('panel');
        await until(() => args.state === 'ready' ? panel.ready() : panel.observe()[args.state], signal, args.ms);
        return pass(panel.observe());
      case 'panel.observe': return opened ? observe(panel.observe()) : skip('panel');
      case 'panel.return':
        if (!opened || !panel.observe().result) return skip('panel');
        panel.back();
        return panel.ready() ? pass() : fail('panel');
      case 'panel.close':
        if (!opened) return skip('panel');
        panel.close(owner);
        opened = false;
        return !panel.observe().open ? pass() : fail('panel');
      case 'artifact.structure': return artifact?.structure ? observe(artifact.structure) : skip('noArtifact');
      case 'artifact.inspect': return artifact ? observe(artifact.flags) : skip('noArtifact');
      case 'artifact.compare':
        if (!artifact || !previous) return skip('noArtifact');
        return observe({ sameTitle: artifact.title === previous.title, sameBody: artifact.body === previous.body,
          sameFonts: !!artifact.fonts && artifact.fonts === previous.fonts });
      case 'site.language':
      case 'site.book':
      case 'site.reload':
        catalog = previous = artifact = selected = undefined;
        return move(op, args);
    }
    throw Error();
  }

  async function move(op, args, finish = false) {
    const from = location.pathname + location.search;
    const path = op === 'site.book' ? '/detail/' + args.id + '.html' : from;
    if (op === 'site.book' && args.id === detailId()) return pass(undefined, 'alreadyThere');
    if (op === 'site.reload' && pending?.op === 'site.language' && pending.index + 1 === state.next) {
      return pass(undefined, 'alreadyReloaded');
    }
    let language;
    if (op === 'site.language') {
      language = languageTarget(state, args.value);
      if (language === activeSiteEncoding()) return pass(undefined, 'alreadyThere');
    }
    if (!plan.recovery) throw Error();
    if (!finish) charge();
    const intent = { op, path, language, finish, index: state.next, start: elapsed() };
    await checkpoint(state, false, intent);
    if (!finish) {
      checkAbort(signal);
      if (ui.pausing()) {
        await checkpoint(state, false);
        await gate();
        await checkpoint(state, false, intent);
        checkAbort(signal);
      }
    }
    if (language && languageTarget(state, args.value) !== language) throw Error();
    navigate(intent);
    if (!language) {
      await until(() => leaving, signal);
      return pass();
    }
    // Native controls can either replace the document or update in place.
    // Keep the verification ticket alive while the native handler settles.
    const guard = finish ? undefined : signal;
    await until(() => leaving || activeSiteEncoding() === language, guard, 3000);
    await sleep(300, guard);
    if (!leaving && activeSiteEncoding() !== language) throw Error();
    state.applied = language;
    return pass();
  }

  function append(op, start, value) {
    const group = plan.steps[state.next].group;
    report.results.push({ step: op, group, index: ++state.next, atMs: start, durationMs: Math.max(0, elapsed() - start), ...value });
    trim(report);
  }
  const hide = () => { leaving = true; controller.abort('cancelled'); };
  window.addEventListener('pagehide', hide);
  try {
    if (plan.flags.includes('network')) budget(owner);
    if (state.applied && !pending && state.applied !== activeSiteEncoding()) {
      report.reason = 'languageError';
      throw Error();
    }
    if (pending) {
      if (pending.language) state.applied = pending.language;
      if (pending.finish) report.restored = true;
      else append(pending.op, pending.start, pass(undefined, 'verified'));
    }
    if (!state.original) state.original = activeSiteEncoding();
    while (!pending?.finish && state.next < plan.steps.length) {
      const step = plan.steps[state.next];
      state.lastStep = step.op;
      ui.update(state.next, step.op);
      // Don't interpose manager I/O between starting a task and cancelling it.
      const collecting = step.op === 'export.wait' && (!step.args.stage || step.args.stage === 'complete');
      if (plan.recovery && (!task || collecting)) {
        // Never replay a submit, a file handoff or an operation relying on
        // a live panel, selection or in-memory artifact after a surprise reload.
        const safe = !opened && !task && !selected && !artifact &&
          (checks.includes(step.op) || step.op === 'wait.delay' || step.op === 'export.configure');
        await waitWithSignal(checkpoint(state, safe), signal);
      }
      await gate();
      checkAbort(signal);
      const start = elapsed();
      let value;
      try {
        value = await waitWithSignal(action(step), signal);
        checkAbort(signal);
        if (step.assert && ['pass','observed'].includes(value.status)) {
          const test = step.assert;
          const ok = typeof test === 'string' ? value.data?.[test] === true : value.data?.[test.field] === test.eq;
          value = ok ? pass(value.data, 'asserted') : fail('assertion', value.data);
        }
      } catch (error) {
        checkAbort(signal);
        value = fail(step.op === 'site.language' ? 'languageError' : step.op.startsWith('site.') ? 'navigation' :
          error?.message === 'timeout' ? 'timeout' : 'action');
      }
      append(step.op, start, value);
      ui.update(state.next, step.op);
      if (step.op === 'panel.open' && value.status !== 'pass') break;
      if (['error', 'skipped'].includes(value.status) && (plan.onError === 'stop' || step.op.startsWith('site.'))) break;
      if (ui.pausing() && state.next < plan.steps.length) {
        if (plan.recovery) await checkpoint(state, false);
        await gate();
      }
    }
  } catch {
    stopped = signal.aborted ? (signal.reason === 'timeout' || signal.reason === 'budget' ? signal.reason : 'cancelled') : 'failed';
    if (!signal.aborted) report.reason ??= 'storage';
  } finally {
    clearTimeout(timer);
    if (task) {
      task.controller.abort();
      await Promise.race([task.done, sleep(500)]);
    }
    if (opened) panel.close(owner);
    if (plan.flags.includes('network')) budget();
    if (!leaving && state.applied && !pending?.finish) {
      state.stopped = stopped;
      try {
        if (state.applied !== state.original) await move('site.language', { value: 'restore' }, true);
        report.restored = activeSiteEncoding() === state.original;
      } catch { report.restored = false; }
    }
    window.removeEventListener('pagehide', hide);
  }
  if (leaving) return;
  report.lastStep = state.lastStep;
  report.completed = state.next;
  while (state.next < plan.steps.length) append(plan.steps[state.next].op, elapsed(), skip('stopped'));
  report.elapsedMs = elapsed();
  if (report.restored === false) { stopped = 'failed'; report.reason = 'languageError'; }
  summarize(report, stopped);
  trim(report);
  try { await complete(state, report); } catch { report.reason = 'storage'; }
  return report;
}
