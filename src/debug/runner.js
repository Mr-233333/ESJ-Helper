import { capabilities, summary } from '../diagnostics.js';
import { checks, comparisons } from './protocol.js';
import { runCheck } from '../debug-plan.js';
import { budget, charge, panel } from './session.js';
import { checkpoint, complete, replayable, detailId, languageTarget, navigate, markLanguage, reconcileLanguage } from './navigation.js';
import { activeSiteEncoding } from '../site/language.js';
import { chapterAddress } from '../site/chapter-url.js';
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

export function recordRestore(report, status) {
  report.languageRestore = status;
  report.restored = status === 'restored';
  if (status === 'failed') {
    report.reason = 'languageError';
    if (report.result === 'pass' || report.result === 'observed') report.result = 'failed';
  }
}

function matches(test, value, durationMs, requests) {
  if (typeof test === 'string') return value.data?.[test] === true;
  const actual = test.field === 'durationMs' ? durationMs : test.field === 'requests' ? requests : value.data?.[test.field];
  const op = comparisons.find(key => key in test);
  const n = test[op];
  return Number.isFinite(actual) && ({ eq: actual === n, gt: actual > n, gte: actual >= n, lt: actual < n, lte: actual <= n })[op];
}

function outcome(counts) {
  return counts.error ? 'failed' : counts.skipped ? 'partial' :
    counts.pass ? 'pass' : counts.observed ? 'observed' : 'na';
}

export function summarize(report, stopped) {
  const counts = { pass: 0, observed: 0, na: 0, skipped: 0, error: 0 };
  for (const row of report.results) counts[row.status]++;
  report.counts = counts;
  report.result = stopped || outcome(counts);
  report.groups = {};
  report.repeats = {};
  const stages = {};
  let retries = 0, timeouts = 0, recovered = 0;
  for (const row of report.results) {
    const { group, series, durationMs, status, data } = row;
    if (group) {
      const g = report.groups[group] ??= { durationMs:0, pass:0, observed:0, na:0, skipped:0, error:0 };
      g[status]++;
      g.durationMs += durationMs;
    }
    if (series && row.reason !== 'stopped') {
      const r = report.repeats[series] ??= { count:0, minMs:Infinity, maxMs:0, sum:0, pass:0, observed:0 };
      r.count++;
      r.minMs = Math.min(durationMs, r.minMs);
      r.maxMs = Math.max(durationMs, r.maxMs);
      r.sum += durationMs;
      if (status === 'pass' || status === 'observed') r[status]++;
    }
    for (const [key, ms] of Object.entries(data?.stageMs ?? {})) stages[key] = (stages[key] || 0) + ms;
    retries += (row.retries || 0) + (data?.summary?.retries || 0);
    timeouts += (row.timeouts || 0) + (data?.summary?.timeouts || 0);
    recovered += Number(!!row.recovered) + (data?.summary?.recovered || 0);
  }
  for (const g of Object.values(report.groups)) g.result = outcome(g);
  for (const r of Object.values(report.repeats)) {
    r.averageMs = Math.round(r.sum / r.count);
    r.passRate = r.pass / r.count;
    delete r.sum;
  }
  const bad = report.results.find(r => r.firstError || r.data?.summary?.first ||
    r.status === 'error' || (r.status === 'skipped' && r.reason !== 'stopped'));
  report.summary = { ...summary([],stages), retries, timeouts, recovered,
    first: bad ? { index: bad.index, step: bad.step, reason: bad.firstError || bad.data?.summary?.first?.code || bad.reason }
      : report.interruption && { index:report.interruption.index, step:report.interruption.step,
        stage:report.interruption.stage, reason:report.interruption.reason } };
  if (report.interruption?.reason === 'timeout') report.summary.timeouts++;
  report.budget.usedMs = report.elapsedMs;
  report.budget.usedRequests = report.requests;
  return report;
}

function trim(report) {
  const rows = report.interruption ? [...report.results, report.interruption] : report.results;
  const details = rows.flatMap(row => row.data?.details || []);
  const size = () => new Blob([JSON.stringify(report)]).size;
  let excess = details.length + report.results.length - 500;
  // Leave space for the short navigation and recovery status added at handoff.
  const fits = () => excess <= 0 && size() <= 523264;
  for (const failed of [false, true]) {
    if (fits()) break;
    for (const row of rows) {
      const list = row.data?.details;
      if (!list) continue;
      for (let i = list.length - 1; i >= 0; i--) {
        if ((list[i].outcome === 'failed') !== failed) continue;
        if (fits()) return;
        list.splice(i, 1);
        excess--;
        report.dropped++;
      }
    }
  }
}

async function until(ready, signal, ms) {
  const start = performance.now();
  while (!ready()) {
    if (performance.now() - start >= ms) throw Error('timeout');
    await sleep(25, signal);
  }
}
function chapterId(entry) {
  return /^\/forum\/[1-9]\d{0,11}\/([1-9]\d{0,11})\.html$/.exec(new URL(entry.url).pathname)?.[1];
}

function locate(chapters, args) {
  if (args.position) return chapters[args.position - 1];
  if (args.match) return chapters.find(ch => /漫[画畫]/.test(ch.title) && /[艺藝][术術]/.test(ch.title));
  const find = id => chapters.find(ch => chapterId(ch) === id);
  return find(args.id) || (args.fallback && find(args.fallback));
}

export function interrupted({ state, issue, plan, pending }) {
  const report = { ...state.report, lastStep: state.lastStep };
  report.reason = issue || 'interrupted';
  if (pending) report.pending = { index: state.next + 1, step: state.lastStep, stage: 'verification', association: pending.association };
  report.completed = state.next;
  report.elapsedMs = Math.max(0, Date.now() - state.started);
  report.budget ??= { ...plan.budget };
  report.unexecuted = plan.steps.length - state.next;
  summarize(report, 'interrupted');
  trim(report);
  return report;
}

export async function execute({ raw, plan, state, pending, delayed, uiLanguage }, controller, ui) {
  const { signal } = controller;
  state ??= { raw, uiLanguage, started: Date.now(), next: 0, original: activeSiteEncoding(),
    report: { schemaVersion: 2, version: SCRIPT_VERSION, requests: 0, dropped: 0, results: [] } };
  const { report } = state;
  const limits = state.limits = plan.budget;
  report.budget ??= { ...limits };
  report.capabilities ??= { ...capabilities(), resume: !!plan.recovery };
  if (delayed) report.delayedReload = true;
  let paused, late, handoff;
  const elapsed = () => Math.max(0, (paused ?? Date.now()) - state.started);
  const owner = { signal, report, language: state.uiLanguage, maxRequests: limits.maxRequests, abort: reason => controller.abort(reason) };
  let timer, leaving = false;
  let opened = false, task, config = state.config ?? defaults, selected, catalog, book, previous, artifact;
  let stopped;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => owner.abort('timeout'), Math.max(0, limits.totalMs - elapsed()));
  };
  ui.onPause(idle => {
    if (idle) { clearTimeout(timer); paused = Date.now(); }
    else {
      state.started += Math.max(0, Date.now() - paused);
      paused = undefined;
      arm();
    }
  });
  async function gate() {
    checkAbort(signal);
    if (ui.pausing()) await waitWithSignal(ui.pause(), signal);
    if (elapsed() >= limits.totalMs) owner.abort('timeout');
    checkAbort(signal);
  }
  arm();
  const pool = createTaskPool(() => 3);
  async function directory(signal, ms) {
    if (catalog) return catalog;
    const original = await readOriginalDetail(signal, false, ms);
    checkAbort(signal);
    if (!original) throw Error();
    book = original.book;
    const entries = collectChapters(document, original.chapters);
    const bookId = detailId();
    const prefix = location.origin + '/forum/' + bookId + '/';
    const valid = ch => bookId && bookId === detailId() && ch.url.startsWith(prefix) &&
      chapterAddress(ch.url) === ch.url && chapterId(ch) && original.chapters.has(ch.url);
    // Do not renumber a directory by removing an untrusted entry.
    return catalog = { ...entries, valid };
  }
  async function finish(cancel, signal) {
    const run = task;
    if (!run) return skip('noTask');
    if (cancel && !run.result) {
      if (run.mode === 'interactive') panel.cancel();
      else run.controller.abort();
    }
    await waitWithSignal(Promise.race([run.done, run.deadline]), signal);
    if (run.timedOut && !run.result) return fail('timeout', await cancelTask());
    checkAbort(signal);
    task = undefined;
    const data = run.observed;
    if (run.timedOut) return fail('timeout', data ?? run.snapshot);
    if (!data) return fail('export', run.snapshot);
    report.dropped += data.dropped;
    if (cancel) return run.result === 'cancelled' ? pass(data, 'expectedCancel') : fail('tooLate', data);
    if (data.details.some(item => ['login','locked','restricted','challenge','http403','http429'].includes(item.code))) {
      return result('skipped', 'access', data);
    }
    if (run.result === 'failed' || run.result === 'cancelled' || data.counts.failedChapters) return fail('export', data);
    try {
      await waitWithSignal(gate(), signal);
      checkAbort(signal);
      artifact = await analyze(run, collectChapters().chapters, signal);
      data.artifact = artifact.flags;
      if (!artifact.flags.title || data.regressed) return fail('mismatch', data);
      return run.result === 'partial' ? fail('incomplete', data) : pass(data);
    } catch { return fail('artifact', data); }
  }

  async function action({ op, args, structure, ms }, signal) {
    if (op === 'wait.delay') {
      await sleep(args.ms, signal);
      return pass();
    }
    if (checks.includes(op)) return runCheck(op, signal);
    if (!detailId() && op !== 'site.book') return skip('page');
    switch (op) {
      case 'inspect.catalog': {
        const { chapters, extras } = await directory(signal, ms);
        return observe({ chapters: chapters.length, extras: extras.length });
      }
      case 'panel.open':
        if (!panel) return skip('page');
        panel.open(owner);
        opened = true;
        selected = undefined;
        await until(panel.ready, signal, ms);
        return pass(panel.observe());
      case 'select.chapter': {
        selected = undefined;
        const { chapters, valid } = await directory(signal, ms);
        const entry = locate(chapters, args);
        if (!entry || !valid(entry)) return skip('missingTarget');
        const index = chapters.indexOf(entry);
        const count = args.count ?? 1;
        const range = chapters.slice(index, index + count);
        if (range.length !== count || !range.every(valid)) return skip('missingTarget');
        if (opened) panel.select(range);
        // Directory positions exclude appendices. Never serialize entries or plan inputs.
        const snapshot = { bookId: detailId(), selected: range.map((ch, offset) => ({
          chapterId: chapterId(ch), position: index + offset + 1
        })) };
        selected = { entries: range, snapshot };
        return pass({ ...snapshot, count, fallback: !!args.fallback && chapterId(entry) === args.fallback });
      }
      case 'sample.language': {
        const directoryInfo = await directory(signal, ms);
        const entries = args.scope === 'selected' ? selected?.entries ?? [] : directoryInfo.chapters.filter(directoryInfo.valid);
        if (!entries[0]) return skip('missingTarget');
        const stats = {};
        const language = await detectOriginalScript(entries, pool, signal, 3, stats, ms);
        return observe({ ...stats, language, reuse: stats.cached > 0 && stats.requested === 0, mapped: language === 'originalMapped' });
      }
      case 'export.configure':
        state.config = config = { ...defaults, ...args };
        if (opened) panel.configure(config);
        return pass();
      case 'export.start': {
        previous = artifact;
        artifact = undefined;
        if (!selected || task || selected.snapshot.bookId !== detailId() || !selected.entries.every(catalog.valid)) return skip('missingTarget');
        const mode = args.mode ?? plan.mode;
        if (mode === 'interactive') {
          if (!opened || !panel.ready()) return skip('panel');
          panel.select(selected.entries);
          panel.configure(config);
        }
        task = startExport(mode, args, selected, config, book, structure);
        const run = task;
        run.deadline = new Promise(resolve => {
          const timer = setTimeout(() => {
            run.timedOut = true;
            run.controller.abort();
            resolve();
          }, ms);
          run.done.then(() => clearTimeout(timer));
        });
        return pass({ ...run.snapshot, mode, format: args.format });
      }
      case 'export.wait':
        if (!args.stage || args.stage === 'complete') return finish(false, signal);
        if (!task) return skip('noTask');
        await until(() => task.stages.has(args.stage) || task.result || task.timedOut, signal, ms);
        if (task.timedOut) return finish(false, signal);
        return task.stages.has(args.stage) ? pass({ ...task.snapshot, stage: args.stage }) : fail('stage', task.snapshot);
      case 'export.cancel': return finish(true, signal);
      case 'panel.wait':
        if (!opened) return skip('panel');
        await until(() => args.state === 'ready' ? panel.ready() : panel.observe()[args.state], signal, ms);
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
        return move(op, args, ms);
    }
    throw Error();
  }

  // Only report fields cross into the exportable record. Never copy the
  // navigation intent, manager ticket or the plan to this snapshot.
  function progress(stage) {
    const snapshot = interrupted({ state, plan });
    snapshot.pending = { index: state.next + 1, step: state.lastStep, stage };
    return snapshot;
  }

  async function move(op, args, ms) {
    const path = op === 'site.book' ? '/detail/' + args.id + '.html' : location.pathname + location.search;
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
    charge();
    const intent = { op, path, language, index: state.next, start: elapsed(), ms };
    const saved = await checkpoint(state, false, intent, undefined, progress('navigation'));
    if (language) await markLanguage(state, language);
    await gate();
    if (language && languageTarget(state, args.value) !== language) throw Error();
    handoff = saved;
    navigate(intent);
    if (handoff) {
      // Dispatch is terminal for this document. No polling and no further
      // steps, even when the manager never sends pagehide.
      await sleep(Math.max(0, intent.start + ms - elapsed()), signal);
      throw Error('timeout');
    }
    if (!language) {
      await until(() => leaving, signal, ms);
      return pass();
    }
    // Native handlers can update the button immediately, then reload later.
    const untilMs = state.started + intent.start + ms;
    await until(() => leaving || activeSiteEncoding() === language, signal, ms);
    await sleep(Math.max(0, Math.min(1000, untilMs - Date.now())), signal);
    if (activeSiteEncoding() !== language) throw Error();
    state.applied = language;
    late = { language, index: state.next, until: untilMs };
    return pass();
  }

  async function attempt(step, spent) {
    const { op, ms } = step;
    if (!ms || op.startsWith('site.') || op === 'export.start') return action(step, signal);
    const remaining = Math.min(ms - spent, limits.totalMs - elapsed());
    if (remaining <= 0) return fail('timeout');
    const local = new AbortController();
    const abort = () => local.abort();
    signal.addEventListener('abort', abort, { once:true });
    const timeout = setTimeout(abort, remaining);
    try {
      return await waitWithSignal(action({ ...step, ms:remaining }, local.signal), local.signal);
    } catch (error) {
      checkAbort(signal);
      if (local.signal.aborted || error?.kind === 'timeout') return fail('timeout');
      throw error;
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
    }
  }

  async function cancelTask() {
    if (!task) return;
    const run = task;
    run.controller.abort();
    await Promise.race([run.done, sleep(1000)]);
    if (!run.result) owner.abort('isolation');
    task = undefined;
    return run.observed ?? run.snapshot;
  }

  function append(op, start, value) {
    const { group, series, assert } = plan.steps[state.next];
    const durationMs = Math.max(0, elapsed() - start);
    if (assert && ['pass','observed'].includes(value.status)) {
      const ok = matches(assert, value, durationMs, value.requests);
      value.status = ok ? 'pass' : 'error';
      value.reason = ok ? 'asserted' : 'assertion';
    }
    report.results.push({ step: op, group, series, index: ++state.next, atMs: start, durationMs, ...value });
    trim(report);
    return value;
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
      const verified = append(pending.op, pending.start, { ...pass(undefined, 'verified'), requests:1, association:pending.association });
      if (verified.status === 'error' && plan.onError === 'stop') stopped = 'failed';
    }
    if (!state.original) state.original = activeSiteEncoding();
    while (!stopped && state.next < plan.steps.length) {
      const step = plan.steps[state.next];
      state.lastStep = step.op;
      ui.update(state.next, step.op);
      // Don't interpose manager I/O between starting a task and cancelling it.
      const collecting = step.op === 'export.wait' && (!step.args.stage || step.args.stage === 'complete');
      if (plan.recovery && (!task || collecting)) {
        // Never replay a submit, a file handoff or an operation relying on
        // a live panel, selection or in-memory artifact after a surprise reload.
        const standalone = !opened && !task && !selected && !artifact;
        if (late && (!standalone || !replayable(step) || Date.now() > late.until)) late = undefined;
        if (late) late = { ...late, start: elapsed(), before: report.requests };
        const safe = standalone && (!!late || step.readOnly || step.op === 'wait.delay');
        const resumed = pending && state.next === pending.index + 1;
        await waitWithSignal(checkpoint(state, safe, undefined, late, resumed ? progress('resumed') : undefined), signal);
      }
      await gate();
      checkAbort(signal);
      const stepStart = delayed?.start ?? late?.start ?? elapsed();
      const before = delayed?.before ?? report.requests;
      let spent = delayed ? elapsed() - stepStart : 0;
      delayed = undefined;
      let value, retries = 0, firstError, timeouts = 0;
      for (;;) {
        try {
          // Only the native reload window needs a durable request count.
          // Record each charge before dispatch, including concurrent samples.
          if (late) owner.beforeRead = () => checkpoint(state, true, undefined, late).catch(() => {
            report.reason = 'storage';
            owner.abort('isolation');
          });
          value = await waitWithSignal(attempt(step, spent), signal);
          checkAbort(signal);
        } catch (error) {
          checkAbort(signal);
          value = fail(error?.message === 'timeout' ? 'timeout' : step.op === 'site.language' ? 'languageError' :
            step.op.startsWith('site.') ? 'navigation' : 'action');
        } finally { owner.beforeRead = undefined; }
        if (value.reason === 'timeout') timeouts++;
        if (value.status !== 'error' || retries >= step.retry) break;
        firstError ??= value.reason;
        if (late) {
          late = undefined;
          await checkpoint(state, true);
        }
        await gate();
        spent = 0;
        retries++;
      }
      if (handoff) {
        report.reason = value.reason === 'timeout' ? 'sourceTimeout' : 'navigation';
        break;
      }
      if (value.reason === 'timeout') {
        value.stage = step.args.stage || step.op;
        if (task) value.data = await cancelTask();
        if (step.op === 'panel.open' && opened) { panel.close(owner); opened = false; }
      }
      await gate();
      const requests = report.requests - before;
      if (retries) Object.assign(value, { retries, firstError, recovered: ['observed','pass'].includes(value.status) });
      if (timeouts) value.timeouts = timeouts;
      if (value.cache) report.capabilities.brotli = value.cache.native;
      if (step.op === 'check.font' && ['native','dictionary'].includes(value.reason)) report.capabilities.brotli = value.reason === 'native';
      value = append(step.op, stepStart, { ...value, requests });
      ui.update(state.next, step.op);
      if (['error','skipped'].includes(value.status) && (plan.onError === 'stop' || (step.op.startsWith('site.') && value.reason !== 'assertion'))) break;
    }
  } catch {
    if (signal.aborted && state.next < plan.steps.length) {
      report.interruption = { step: state.lastStep, index: state.next + 1,
        reason: ['timeout','budget','isolation'].includes(signal.reason) ? signal.reason : 'cancelled' };
    }
    stopped = !signal.aborted || signal.reason === 'isolation' ? 'failed' :
      signal.reason === 'timeout' || signal.reason === 'budget' ? signal.reason : 'cancelled';
    if (!signal.aborted) report.reason ??= 'storage';
  } finally {
    clearTimeout(timer);
    ui.onPause(undefined);
    if (task) {
      const cancelled = await cancelTask();
      if (report.interruption && cancelled) {
        report.interruption.data = cancelled;
        report.interruption.stage = Object.keys(cancelled.progress ?? {}).pop();
      }
    }
    if (opened) panel.close(owner);
    if (plan.flags.includes('network')) budget();
    window.removeEventListener('pagehide', hide);
  }
  if (leaving) return;
  if (handoff) {
    if (stopped === 'timeout') report.reason = 'sourceTimeout';
    report.pending = { index: state.next + 1, step: 'site.book', stage: 'handoff' };
    stopped = 'interrupted';
  }
  report.lastStep = state.lastStep;
  report.completed = state.next;
  report.unexecuted = plan.steps.length - state.next;
  if (!handoff) while (state.next < plan.steps.length) append(plan.steps[state.next].op, elapsed(), skip('stopped'));
  report.elapsedMs = elapsed();
  summarize(report, stopped);
  trim(report);
  try {
    if (report.reason === 'sourceTimeout' && !report.interruption) report.summary.timeouts++;
    if (!await complete(state, report, handoff) && handoff) return;
  } catch {
    report.reason = 'storage';
    if (handoff) return report;
  }
  if (state.owner && plan.flags.includes('language')) {
    try {
      const outcome = await reconcileLanguage(state, true);
      if (outcome) recordRestore(report, outcome.status);
      else report.languageRestore = 'unchanged';
    } catch { recordRestore(report, 'failed'); }
    try { await complete(null, report); } catch { report.reason ??= 'storage'; }
  }
  return report;
}
