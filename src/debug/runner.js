import { checks } from './protocol.js';
import { runCheck } from '../debug-plan.js';
import { budget, charge, panel } from './session.js';
import { changeLanguage, depart, detailId, restore } from './navigation.js';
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
    if (performance.now() - start >= ms) throw Error();
    await sleep(25, signal);
  }
}
function locate(chapters, args) {
  if (args.position) return chapters[args.position - 1];
  if (args.match) return chapters.find(ch => /漫[画畫]/.test(ch.title) && /[艺藝][术術]/.test(ch.title));
  const find = id => chapters.find(ch => ch.url.endsWith('/' + id + '.html'));
  return find(args.id) || (args.fallback && find(args.fallback));
}

export async function execute({ raw, plan, state }, controller, update) {
  const { signal } = controller;
  state ??= { raw, started: Date.now(), next: 0, original: activeSiteEncoding(),
    report: { schemaVersion: 2, version: SCRIPT_VERSION, requests: 0, dropped: 0, results: [] } };
  const { report } = state;
  const elapsed = () => Math.max(0, Date.now() - state.started);
  const owner = { signal, report, abort: reason => controller.abort(reason) };
  const timer = setTimeout(() => owner.abort('timeout'), Math.max(0, 240000 - elapsed()));
  let opened = false, navigating = false, task, config = defaults, selected, catalog, book, previous, artifact, stopped;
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

  async function action({ op, args }) {
    if (checks.includes(op)) return runCheck(op, signal);
    if (!detailId()) return skip('page');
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
        if (opened) panel.select(entry);
        selected = entry;
        return pass({ fallback: !!args.fallback && entry.url.endsWith('/' + args.fallback + '.html') });
      }
      case 'sample.language': {
        const directoryInfo = await directory();
        const entries = args.scope === 'selected' ? [selected] : directoryInfo.chapters.filter(directoryInfo.valid);
        if (!entries[0]) return skip('missingTarget');
        const stats = {};
        const language = await detectOriginalScript(entries, pool, signal, 3, stats);
        return observe({ ...stats, language, reuse: stats.cached > 0 && stats.requested === 0, mapped: language === 'originalMapped' });
      }
      case 'export.configure':
        config = { ...defaults, ...args };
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
        task = startExport(mode, args, selected, config, book);
        return pass({ mode, format: args.format });
      }
      case 'export.wait':
        if (!args.stage || args.stage === 'complete') return finish(false);
        if (!task) return skip('noTask');
        await until(() => task.stages.has(args.stage) || task.result, signal, 60000);
        return task.stages.has(args.stage) ? pass({ stage: args.stage }) : fail('stage');
      case 'export.cancel': return finish(true);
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
      case 'artifact.inspect': return artifact ? observe(artifact.flags) : skip('noArtifact');
      case 'artifact.compare':
        if (!artifact || !previous) return skip('noArtifact');
        return observe({ sameTitle: artifact.title === previous.title, sameBody: artifact.body === previous.body,
          sameFonts: !!artifact.fonts && artifact.fonts === previous.fonts });
      case 'site.language':
        changeLanguage(state, args.value);
        await until(() => activeSiteEncoding() === state.applied, signal, 3000);
        catalog = previous = artifact = selected = undefined;
        return pass();
      case 'site.book':
      case 'site.reload':
        charge();
        return pass();
    }
    throw Error();
  }
  function append(op, start, value) {
    report.results.push({ step: op, index: ++state.next, atMs: start, durationMs: elapsed() - start, ...value });
    trim(report);
  }
  const leaving = () => {
    if (!navigating) {
      controller.abort('cancelled');
      if (state.applied) restore(state);
    }
  };
  window.addEventListener('pagehide', leaving);
  try {
    if (plan.flags.includes('network')) budget(owner);
    if (plan.flags.includes('language') && !state.original) throw Error();
    if (state.next) {
      await until(() => document.readyState !== 'loading' && panel, signal);
      checkAbort(signal);
      if (state.applied && state.applied !== activeSiteEncoding()) throw Error();
    }
    while (state.next < plan.steps.length) {
      checkAbort(signal);
      const step = plan.steps[state.next];
      const start = elapsed();
      update(state.next + 1, plan.steps.length);
      let value;
      try {
        value = await waitWithSignal(action(step), signal);
        checkAbort(signal);
        if (step.assert && ['pass','observed'].includes(value.status)) {
          value = value.data?.[step.assert] === true ? pass(value.data, 'asserted') : fail('assertion', value.data);
        }
      } catch {
        checkAbort(signal);
        value = fail('action');
      }
      append(step.op, start, value);
      if (step.op === 'panel.open' && value.status !== 'pass') break;
      if (step.op === 'site.book' || step.op === 'site.reload') {
        try {
          if (value.status !== 'pass') throw Error();
          await waitWithSignal(depart(state, signal), signal);
          navigating = true;
          return;
        } catch {
          Object.assign(value, fail('navigation'));
          Object.assign(report.results[report.results.length - 1], value);
          break;
        }
      }
      if (['error', 'skipped'].includes(value.status) && (plan.onError === 'stop' || step.op.startsWith('site.'))) break;
    }
  } catch {
    stopped = signal.aborted ? (signal.reason === 'timeout' || signal.reason === 'budget' ? signal.reason : 'cancelled') : 'failed';
  } finally {
    window.removeEventListener('pagehide', leaving);
    clearTimeout(timer);
    if (task) {
      task.controller.abort();
      await Promise.race([task.done, sleep(500)]);
    }
    if (opened) panel.close(owner);
    if (plan.flags.includes('network')) budget();
    if (!navigating && state.applied) {
      report.restored = restore(state) && activeSiteEncoding() === state.original;
    }
  }
  while (state.next < plan.steps.length) append(plan.steps[state.next].op, elapsed(), skip('stopped'));
  report.elapsedMs = elapsed();
  if (report.restored === false) stopped = 'failed';
  summarize(report, stopped);
  trim(report);
  return report;
}
