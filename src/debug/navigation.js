import { userscriptStorage } from '../platform/userscript-storage.js';
import { activeSiteEncoding, chooseSiteEncoding } from '../site/language.js';
import { collectChapters } from '../site/catalog.js';
import { settingsHash } from '../ui/settings-navigation.js';
import { compile } from './protocol.js';
import { panel } from './session.js';
import { SCRIPT_VERSION } from '../updates.js';

const key = 'esj-helper-debug-next';
const setting = 'esj-helper-debug-enabled';
const privateState = userscriptStorage(key);
const preference = userscriptStorage(setting);
const latest = userscriptStorage('esj-helper-debug-report');
const hash = settingsHash + '-diagnostics';
const encodings = { original: '0', simplified: '1', traditional: '2' };
const random = () => crypto.getRandomValues(new Uint32Array(4)).join('-');
const page = () => location.pathname + location.search;
const target = id => '/detail/' + id + '.html';
const locked = fn => navigator.locks?.request ? navigator.locks.request(key, fn) : fn();
let local = false, memory;
let unlock;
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
window.addEventListener('pagehide', release);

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
      await Promise.all([privateState?.write(''), latest?.write('')]);
    }
  });
}
export async function lastDebug() {
  return latest ? JSON.parse(await latest.read() || 'null') : memory;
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
  if (pending.op === 'site.book') location.replace(pending.path + hash);
  else if (pending.op === 'site.reload') location.reload();
  else chooseSiteEncoding(pending.language);
}

// Save before dispatch. Pending operations have not advanced the cursor.
// An ordinary checkpoint is never an authorization to start automatically.
export async function checkpoint(state, safe, pending) {
  return locked(async () => {
    if (!await enabled()) throw Error();
    const existing = JSON.parse(await privateState.read() || 'null');
    if (existing && existing.nonce !== state.nonce && existing.expires > Date.now()) throw Error();
    state.nonce ??= random();
    if (!unlock && !await claim(state.nonce)) throw Error();
    const ticket = JSON.stringify({ state, safe, pending, from: page(), origin: location.origin,
      nonce: state.nonce, version: SCRIPT_VERSION, expires: pending ? Date.now() + 45000 : state.started + 240000 });
    await privateState.write(ticket);
    if (await privateState.read() !== ticket) throw Error();
    sessionStorage.setItem(key, state.nonce);
    if (sessionStorage.getItem(key) !== state.nonce) throw Error();
  });
}
export async function complete(state, report) {
  if (!privateState) { memory = report; return; }
  release();
  await locked(async () => {
    if (state?.nonce) {
      const ticket = JSON.parse(await privateState.read() || 'null');
      if (ticket?.nonce === state.nonce) await privateState.write('');
      if (sessionStorage.getItem(key) === state.nonce) sessionStorage.removeItem(key);
    }
    if (await enabled()) await latest.write(JSON.stringify(report));
  });
}

export async function resume() {
  if (!privateState) return;
  let nonce;
  try { nonce = sessionStorage.getItem(key); } catch { return; }
  if (!nonce || !await enabled()) return;
  return locked(async () => {
    const ticket = JSON.parse(await privateState.read() || 'null');
    if (ticket?.nonce !== nonce || ticket.origin !== location.origin) return;
    const { state, pending, from, expires, version } = ticket;
    if (!state || state.nonce !== nonce || !await claim(nonce)) return;
    release();
    const plan = compile(state.raw);
    plan.recovery = true;
    const step = plan.steps[state.next];
    const path = pending?.op === 'site.book' ? target(step?.args.id) : from;
    const nav = performance.getEntriesByType('navigation')[0]?.type;
    const language = pending?.finish || step?.args.value === 'restore' ? state.original : encodings[step?.args.value];
    let issue;
    if (version !== SCRIPT_VERSION || Date.now() >= expires || state.started > Date.now() ||
        Date.now() - state.started >= 240000 || state.next !== state.report.results.length ||
        state.report.requests > 96 || !state.report.results.every((r, i) => r.step === plan.steps[i]?.op) ||
        !Number.isInteger(state.next) || state.next > plan.steps.length ||
        path !== page() || location.hash !== hash || (pending && (!detailId() || pending.path !== path ||
        expires > Date.now() + 45000 || pending.index !== state.next ||
        (pending.finish ? pending.op !== 'site.language' : step?.op !== pending.op) ||
        (pending.op === 'site.language' && (!language || pending.language !== language)) ||
        (pending.op === 'site.book' ? nav !== 'navigate' : nav !== 'reload')))) {
      issue = 'navigation';
    } else if ((pending?.language || state.applied) && activeSiteEncoding() !== (pending?.language || state.applied)) {
      issue = 'languageError';
    } else if (!pending && (!ticket.safe || nav !== 'reload')) issue = 'interrupted';
    else if (!pending?.finish) issue = pageIssue(plan, pending ? state.next + 1 : state.next);
    await privateState.write('');
    if (await privateState.read()) throw Error();
    sessionStorage.removeItem(key);
    delete state.nonce;
    return { state, plan, pending, issue, ask: !pending };
  });
}
