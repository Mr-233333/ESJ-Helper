import { userscriptStorage } from '../platform/userscript-storage.js';
import { activeSiteEncoding, chooseSiteEncoding } from '../site/language.js';
import { collectChapters } from '../site/catalog.js';
import { sleep } from '../platform/request.js';
import { compile, limits } from './protocol.js';
import { panel } from './session.js';
import { SCRIPT_VERSION } from '../updates.js';

const key = 'esj-helper-debug-next';
const setting = 'esj-helper-debug-enabled';
const privateState = userscriptStorage(key);
const preference = userscriptStorage(setting);
const latest = userscriptStorage('esj-helper-debug-report');
const recovery = userscriptStorage('esj-helper-debug-language');
const encodings = { original: '0', simplified: '1', traditional: '2' };
const random = () => crypto.getRandomValues(new Uint32Array(4)).join('-');
const page = () => location.pathname + location.search;
const target = id => '/detail/' + id + '.html';
const locked = (fn, signal) => navigator.locks?.request ? navigator.locks.request(key, { signal }, fn) : fn();
// Capture once at document-start, before the settings router sees the URL.
// A replace navigation keeps the browser's history slot key. A link opened
// in another tab gets a different slot, even if it inherited sessionStorage.
const hopPrefix = '#esj-helper-hop=';
function entryKey() {
  try { return window.navigation?.currentEntry?.key || undefined; }
  catch { return undefined; }
}
function takeHop() {
  if (window.self !== window.top || !location.hash.startsWith(hopPrefix)) return;
  const value = location.hash.slice(hopPrefix.length);
  try { history.replaceState(history.state, '', page()); }
  catch { return false; }
  return /^\d{1,10}(?:-\d{1,10}){3}$/.test(value) ? value : false;
}
const incoming = takeHop();
// Opening settings can push another entry after landing in this document.
const landingEntry = incoming ? entryKey() : undefined;
// A replay within the same document needs cleanup only. Never re-arm it.
window.addEventListener('hashchange', takeHop);
let local = false, memory;
let unlock, away = false;
// A new tab can inherit a copy of sessionStorage. While its owner document
// still exists, a copy must not consume or invalidate that owner's ticket.
function claim(nonce) {
  if (!navigator.locks?.request) return !window.opener;
  return new Promise((resolve, reject) => {
    navigator.locks.request(key + nonce, { ifAvailable: true }, lock => {
      resolve(!!lock);
      if (lock) return new Promise(done => { unlock = done; });
    }).catch(reject);
  });
}
function release() {
  unlock?.();
  unlock = undefined;
}
window.addEventListener('pagehide', () => { away = true; release(); });
window.addEventListener('pageshow', () => { away = false; });

// The public fallback stores only a UI preference. Execution always requires
// a fresh trusted click or a matching one-use ticket in manager storage.
export async function enabled() {
  if (preference) return await preference.read() === true;
  try { return localStorage.getItem(setting) === '1'; } catch { return local; }
}
export async function switchDebug(value) {
  await locked(async () => {
    if (preference) {
      await preference.write(value);
      if (await enabled() !== value) throw Error();
    } else {
      local = value;
      try { localStorage.setItem(setting, value ? '1' : '0'); } catch { /* memory only */ }
    }
    if (!value) {
      memory = undefined;
      try { sessionStorage.removeItem(key); } catch { /* private state is authoritative */ }
      await Promise.all([privateState?.write(''), latest?.write(''), recovery?.write('')]);
    }
  });
}
// The correlation key is private, independent of the authorization nonce,
// and stripped before rendering or saving a file. A panel can outlive a run.
const runs = new WeakMap();
let arrival;
function stored(report, state) {
  if (state?.run) runs.set(report, state.run);
  return JSON.stringify({ ...report, _run: runs.get(report) });
}
function deadline({ state, pending, expires }) {
  if (!pending) return expires;
  const ms = pending.op === 'site.language' ? state.limits.navigationMs : pending.ms;
  return Math.min(expires, state.started + pending.start + ms);
}

export async function lastDebug(previous) {
  if (!latest) return previous ?? memory;
  const report = JSON.parse(await latest.read() || 'null');
  if (previous && (!runs.has(previous) || runs.get(previous) !== report?._run)) return previous;
  if (!report) return;
  if (report._run) runs.set(report, report._run);
  delete report._run;
  if (report.reason === 'sourceTimeout' && arrival && arrival.run === runs.get(report) &&
      report.pending?.index === arrival.index + 1 && arrival.reason !== 'unknown') {
    report.pending.arrival = arrival.reason;
  }
  if (!report.pending || report.reason !== 'interrupted') return report;
  const ticket = JSON.parse(await privateState.read() || 'null');
  report.reason = 'unknown';
  if (!ticket?.state?.run || ticket.state.run !== runs.get(report)) return report;
  const { pending } = report;
  if (pending.stage === 'resumed') report.reason = 'inProgress';
  else if (ticket.pending?.index === pending.index - 1) {
    const seen = arrival?.run === ticket.state.run && arrival.index === ticket.pending.index;
    if (seen) {
      pending.stage = arrival.stage;
      pending.association = arrival.association;
    }
    report.reason = seen ? arrival.reason : 'unobserved';
    if (seen && arrival.unlinked && report.reason !== 'unlinked') pending.unlinked = true;
  }
  if (Date.now() >= deadline(ticket)) {
    report.reason = 'timeout';
    report.summary.timeouts++;
  }
  return report;
}
export function detailId() {
  return location.protocol === 'https:' && /^\/detail\/([1-9]\d{0,11})\.html$/.exec(location.pathname)?.[1];
}

export function pageIssue(plan, index) {
  if (!plan.flags.includes('network')) return;
  const segment = plan.steps.slice(index);
  const first = segment[0];
  if (first?.op === 'site.book' && first.args.id !== detailId()) return;
  if (!detailId()) return 'page';
  const next = segment.findIndex((step, i) => i && step.op === 'site.book');
  const here = next < 0 ? segment : segment.slice(0, next);
  if (here.some(s => s.op === 'site.language') && !['0','1','2'].includes(activeSiteEncoding())) return 'languageError';
  if (here.some(s => s.op === 'panel.open') && !panel) return 'panel';
  if (here.some(s => ['inspect.catalog','select.chapter','sample.language','panel.open'].includes(s.op)) &&
      !collectChapters().chapters.some(ch => ch.url.startsWith(location.origin + '/forum/' + detailId() + '/'))) return 'catalog';
}
export async function preflight({ plan, raw }) {
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return 'dialog';
  const cross = plan.steps.some(({ op, args }) => op === 'site.language' || op === 'site.reload' ||
    (op === 'site.book' && args.id !== detailId()));
  if (plan.flags.includes('network') && (location.protocol !== 'https:' || !crypto.subtle)) return 'page';
  const issue = pageIssue(plan, 0);
  if (issue) return issue;
  if (raw.schemaVersion === 1 || !privateState) return cross ? 'storage' : undefined;
  try {
    const probe = key + '-test';
    sessionStorage.setItem(probe, '1');
    const ok = sessionStorage.getItem(probe);
    sessionStorage.removeItem(probe);
    if (!ok || !await enabled() || (!navigator.locks?.request && window.opener)) throw Error();
    if (cross) {
      const current = JSON.parse(await privateState.read() || 'null');
      if (current?.expires > Date.now()) return 'storage';
      const test = userscriptStorage(probe);
      const value = random();
      await test.write(value);
      if (await test.read() !== value) throw Error();
      await test.write('');
    }
    plan.recovery = true;
  } catch { if (cross) return 'storage'; }
}

export function languageTarget(state, value) {
  const active = activeSiteEncoding();
  const to = value === 'restore' ? state.original : encodings[value];
  if (!['0','1','2'].includes(active) || !to || (state.applied && state.applied !== active)) throw Error();
  return to;
}
export function navigate(pending) {
  if (pending.op === 'site.book') {
    // Some managers keep the source document alive without pagehide.
    release();
    const url = pending.path + hopPrefix + pending.hop;
    try { history.replaceState(null, '', url); }
    catch { return location.replace(url); }
    location.reload();
  } else if (pending.op === 'site.reload') location.reload();
  else chooseSiteEncoding(pending.language);
}

// Save before dispatch. Pending operations have not advanced the cursor.
// An ordinary checkpoint is never an authorization to start automatically.
export async function checkpoint(state, safe, pending, late, progress) {
  return locked(async () => {
    if (away || !await enabled()) throw Error();
    const existing = JSON.parse(await privateState.read() || 'null');
    if (existing && existing.nonce !== state.nonce && existing.expires > Date.now()) throw Error();
    state.nonce ??= random();
    state.owner ??= state.nonce;
    state.run ??= random();
    if (!unlock && !await claim(state.nonce)) throw Error();
    const { totalMs } = state.limits;
    const navigationMs = pending && pending.op !== 'site.language' ? pending.ms : state.limits.navigationMs;
    const expires = Math.min(state.started + totalMs, pending ? Date.now() + navigationMs + 30000 : Infinity);
    if (pending?.op === 'site.book') {
      pending.hop = random();
      pending.entry = entryKey();
    }
    const ticket = JSON.stringify({ state, safe, pending, late, from: page(), origin: location.origin,
      nonce: state.nonce, version: SCRIPT_VERSION, expires });
    await privateState.write(ticket);
    if (await privateState.read() !== ticket) throw Error();
    if (progress) {
      const json = stored(progress, state);
      await latest.write(json);
      if (await latest.read() !== json) throw Error();
    }
    sessionStorage.setItem(key, state.nonce);
    if (sessionStorage.getItem(key) !== state.nonce) throw Error();
    if (pending?.op === 'site.book') return ticket;
  });
}
export async function complete(state, report, handoff) {
  if (!privateState) { memory = report; return true; }
  try {
    return await locked(async () => {
      const current = await privateState.read();
      // Even an empty slot can mean the destination has already finished.
      if (handoff && (away || handoff !== current || !await enabled())) return false;
      const ticket = JSON.parse(current || 'null');
      if (ticket && ticket.nonce !== state?.nonce && ticket.expires > Date.now()) return false;
      if (state?.nonce) {
        if (ticket?.nonce === state.nonce) await privateState.write('');
        if (sessionStorage.getItem(key) === state.nonce) sessionStorage.removeItem(key);
      }
      if (await enabled()) await latest.write(stored(report, state));
      return true;
    });
  } finally { release(); }
}

// Native ready can precede late catalog or panel mounts. Wait for the
// actual prerequisites outside the lock, then revalidate the entire ticket.
function waitForTargets(plan, index, expires, signal) {
  if (!pageIssue(plan, index)) return;
  return new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (!pageIssue(plan, index)) finish();
    });
    const timer = setTimeout(finish, Math.min(plan.budget.panelMs, expires - Date.now()));
    function finish() {
      observer.disconnect();
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    }
    signal.addEventListener('abort', finish, { once:true });
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class','href'] });
  });
}

// Never wait for the departing document while holding the shared lock.
// Once the owner lock is available, validate again inside the transaction.
export async function resume(controller, onBusy) {
  if (!privateState) return;
  const { signal } = controller;
  const original = await privateState.read();
  const ticket = JSON.parse(original || 'null');
  if (!ticket?.state || signal.aborted || away) return;
  const { nonce, pending, state } = ticket;
  const observed = { run:state.run, index:pending?.index, stage:'initializing', reason:'unknown' };
  arrival = observed;
  const book = pending?.op === 'site.book';
  if (incoming !== undefined && !book) return;
  function matches() {
    let marker;
    try { marker = sessionStorage.getItem(key); } catch { /* unreadable is not absent */ }
    observed.unlinked = !nonce || marker !== nonce;
    if (ticket.origin !== location.origin) observed.reason = 'originMismatch';
    else if (pending && pending.path !== page()) observed.reason = 'pathMismatch';
    else if (!nonce || state.nonce !== nonce) return false;
    else if (!book) {
      if (!observed.unlinked && (navigator.locks?.request || !window.opener)) return true;
      observed.reason = 'unlinked';
    } else if (incoming !== undefined && (!incoming || incoming !== pending.hop)) {
      observed.reason = 'fragmentMismatch';
    } else if (observed.unlinked && (marker !== null || !incoming)) {
      observed.reason = marker == null ? 'unlinked' : 'markerConflict';
    } else if (pending.entry && pending.entry !== (incoming ? landingEntry : entryKey())) {
      observed.reason = 'ownerMismatch';
    } else if (!navigator.locks?.request || (!pending.entry && (observed.unlinked || window.opener))) {
      observed.reason = 'ownerUnknown';
    } else {
      const association = observed.unlinked ? 'fragment' : 'session';
      if (observed.association && observed.association !== association) {
        observed.reason = 'markerConflict';
        return false;
      }
      observed.association = association;
      return true;
    }
    return false;
  }
  if (!matches()) return;
  const plan = compile(state.raw);
  const end = deadline(ticket);
  const valid = () => !away && !signal.aborted && Date.now() < end && matches();
  if (!valid()) return;
  const timer = setTimeout(() => controller.abort('timeout'), end - Date.now());
  let acquired = false;
  try {
    if (pending) await waitForTargets(plan, state.next + 1, end, signal);
    for (let attempt = 0; valid(); attempt++) {
      if (!await enabled() || !valid()) return;
      if (await claim(nonce)) { acquired = true; break; }
      observed.stage = 'lock';
      observed.reason = 'lockBusy';
      if (!pending || attempt >= 7 || !valid()) return;
      if (!attempt) onBusy();
      await sleep(Math.min(50 * 2 ** attempt, 800, end - Date.now()), signal);
      if (!valid() || await privateState.read() !== original) return;
    }
    if (!acquired || !valid()) return;
    observed.stage = 'verification';
    observed.reason = 'unknown';
    return await locked(async () => {
      if (!await enabled() || await privateState.read() !== original || !valid()) return;
      const parsed = verify(ticket, plan);
      if (book) {
        if (parsed.issue === 'navigation' || !state.run || !state.owner || !pending.hop) {
          observed.reason = 'navigation';
          return;
        }
        pending.association = observed.association;
      }
      if (!valid()) return;
      await privateState.write('');
      if (await privateState.read()) throw Error();
      sessionStorage.removeItem(key);
      delete state.nonce;
      return parsed;
    }, signal);
  } catch (error) {
    if (!signal.aborted) throw error;
  } finally {
    clearTimeout(timer);
    if (acquired) release();
  }
}

// Replay after a native language change is narrower than general recovery
// and independent of the plan's explicit retry permissions.
export function replayable(step) {
  return step?.op === 'inspect.catalog' ||
    (step?.op === 'sample.language' && step.args.scope !== 'selected');
}

function verify(ticket, plan) {
  const { state, pending, late, from, expires, version } = ticket;
  plan.recovery = true;
  const { totalMs, maxRequests } = state.limits = plan.budget;
  const step = plan.steps[state.next];
  const path = pending?.op === 'site.book' ? target(step?.args.id) : from;
  const nav = performance.getEntriesByType('navigation')[0]?.type;
  const navigationMs = pending && pending.op !== 'site.language' ? step?.ms : plan.budget.navigationMs;
  const encoding = item => item?.args.value === 'restore' ? state.original : encodings[item?.args.value];
  const language = encoding(step);
  const change = plan.steps[late?.index];
  const expected = encoding(change);
  const delayed = !pending && late && ticket.safe && nav === 'reload' && detailId() &&
    change?.op === 'site.language' && state.report.results[late.index]?.status === 'pass' &&
    expected && late.language === expected && state.applied === expected &&
    Number.isInteger(late.index) && late.index < state.next && replayable(step) &&
    Number.isInteger(late.start) && late.start >= 0 && late.start <= Date.now() - state.started &&
    Number.isInteger(late.before) && late.before >= 0 && late.before <= state.report.requests &&
    late.until >= Date.now() && late.until <= Date.now() + change.ms &&
    plan.steps.slice(late.index + 1, state.next + 1).every(replayable);
  let issue;
  if (version !== SCRIPT_VERSION || state.started > Date.now() ||
      Date.now() - state.started >= totalMs || state.next !== state.report.results.length ||
      state.report.requests > maxRequests || !state.report.results.every((r, i) => r.step === plan.steps[i]?.op) ||
      !Number.isInteger(state.next) || state.next > plan.steps.length ||
      path !== page() || (pending && (!detailId() || pending.path !== path ||
      expires > Date.now() + navigationMs + 30000 || pending.index !== state.next ||
      step?.op !== pending.op || step.ms !== pending.ms ||
      (pending.op === 'site.language' && (!language || pending.language !== language)) ||
      (nav !== 'reload' && !(pending.op === 'site.book' && nav === 'navigate'))))) {
    issue = 'navigation';
  } else if ((pending?.language || state.applied) && activeSiteEncoding() !== (pending?.language || state.applied)) {
    issue = 'languageError';
  } else if (!pending && (!ticket.safe || nav !== 'reload' || (late && !delayed))) issue = 'interrupted';
  else issue = pageIssue(plan, pending ? state.next + 1 : state.next);
  return { state, plan, pending, issue, ask: !pending && !delayed, delayed: delayed ? late : undefined };
}

// This record cannot dispatch a plan. A restoring marker is written before
// clicking, so a reload can verify the result but cannot click a second time.
export async function markLanguage(state, applied) {
  const restoring = applied === state.original;
  const marker = JSON.stringify({ origin: location.origin, owner: state.owner, original: state.original,
    applied: restoring ? state.applied : applied, restoring });
  await recovery.write(marker);
  if (await recovery.read() !== marker) throw Error();
}

export async function reconcileLanguage(state, returning = false) {
  if (!recovery || (!state && incoming !== undefined)) return;
  const record = JSON.parse(await recovery.read() || 'null');
  if (!record || record.origin !== location.origin || (state && state.owner !== record.owner)) return;
  if (!state) {
    const ticket = JSON.parse(await privateState.read() || 'null');
    // Between pagehide and resume the owner lock can legitimately be
    // free. A different tab may not retire the task or change its language.
    if (ticket) {
      if (ticket.expires > Date.now() || !await claim(ticket.nonce)) return;
      release();
    }
  }
  const active = activeSiteEncoding();
  if (!['0','1','2'].includes(active)) return { status: 'failed', returning: record.returning };
  let status;
  if (active === record.original) status = 'restored';
  else if (active !== record.applied) status = 'userChanged';
  else if (record.restoring) status = 'failed';
  else {
    const next = JSON.stringify({ ...record, restoring: true, returning, prompt: state?.raw?.onFinish === 'prompt' });
    await recovery.write(next);
    if (await recovery.read() !== next) return { status: 'failed' };
    try {
      if (activeSiteEncoding() !== record.applied) status = 'userChanged';
      else {
        chooseSiteEncoding(record.original);
        const end = Date.now() + (state?.limits?.languageMs ?? limits.languageMs[0]);
        while (activeSiteEncoding() !== record.original && Date.now() < end) await sleep(40);
        await sleep(1000);
        status = activeSiteEncoding() === record.original ? 'restored' : 'failed';
      }
    } catch { status = 'failed'; }
  }
  const current = JSON.parse(await recovery.read() || 'null');
  if (current?.owner === record.owner) await recovery.write('');
  return { status, returning: record.returning, prompt: record.prompt };
}
