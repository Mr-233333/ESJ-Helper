import { userscriptStorage } from './platform/userscript-storage.js';

// Consent has its own generation. An unrelated preferences save or a delayed
// report must never restore permission. Only the generation may use site storage.
const key = 'esj-helper-diagnostic-consent';
const consent = userscriptStorage(key) ?? {
  read: () => localStorage.getItem(key),
  write: value => value ? localStorage.setItem(key, value) : localStorage.removeItem(key)
};
const store = userscriptStorage('esj-helper-last-report');
// A local denial can only revoke. It never authorizes capture or contains a report.
const denial = key + '-revoked';
let revokeError, reading;
function denialState() {
  try { return localStorage.getItem(denial); } catch { return null; }
}
function markDenied(reason) {
  try {
    if (reason) localStorage.setItem(denial, reason);
    else localStorage.removeItem(denial);
  } catch { /* Keep the in-page stop even when both stores fail. */ }
}
const day = 86400000;
const listeners = new Set();
let generation = '', local = false, memory = !store, latest, timer, channel;
let initialized = false, away = false, revision = 0, queue = Promise.resolve(), pending;

function serialize(work) {
  const run = () => store && navigator.locks?.request ? navigator.locks.request(key, work) : work();
  return queue = queue.then(run, run);
}
function notify() {
  for (const fn of listeners) {
    try { fn(); } catch { /* Observers cannot interrupt revocation or export. */ }
  }
}
export function observeDiagnostics(fn) { listeners.add(fn); }
function announce() {
  try { channel?.postMessage(null); } catch { /* Recheck on focus. */ }
}
function reset(value) {
  generation = value;
  latest = pending = undefined;
  clearTimeout(timer);
  memory = !store || local;
  notify();
}
export function currentReport(ticket) {
  return ticket && ticket.generation === generation && validTime(ticket.at) ? ticket.json : undefined;
}
function validTime(at) {
  const age = Date.now() - at;
  return Number.isSafeInteger(at) && age >= 0 && age < day;
}
function remember(ticket) {
  latest = ticket;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (latest !== ticket) return;
    latest = undefined;
    notify();
    void refreshDiagnostics();
  }, Math.max(0, ticket.at + day - Date.now()));
  notify();
}
export function diagnosticState() {
  return { enabled: !!generation, generation, local, memory, revokeError, latest: currentReport(latest) };
}

function init() {
  if (initialized) return;
  initialized = true;
  const sync = () => { void refreshDiagnostics(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  try {
    channel = new BroadcastChannel(key);
    channel.onmessage = sync;
  } catch { /* Storage events and page activation still work. */ }
  window.addEventListener('storage', event => {
    if (event.key === denial && event.newValue) {
      revision++;
      revokeError = event.newValue === 'cleanup' ? 'cleanup' : 'revoke';
      reset('');
    } else if (event.key === key || event.key === denial || !event.key) sync();
  });
  window.addEventListener('focus', sync);
  window.addEventListener('pagehide', () => {
    away = true;
    revision++;
    reset('');
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) { away = false; local = false; sync(); }
  });
}

async function readConsent() {
  const value = await consent.read();
  return typeof value === 'string' && /^d\d+-\d+$/.test(value) ? value : '';
}
export function refreshDiagnostics() {
  init();
  if (reading) return reading;
  reading = readState().finally(() => { reading = undefined; });
  return reading;
}

// Start reading before the dialog opens. A stalled manager cannot hold the
// export indefinitely, and a late read must not retroactively start a trace.
export async function readyForDiagnostics() {
  if (!reading) return !!generation;
  let timer;
  try {
    return await Promise.race([reading.then(() => !!generation),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), 1800); })]);
  } finally { clearTimeout(timer); }
}

async function readState() {
  if (away) return;
  const denied = denialState();
  if (denied) {
    revokeError = denied === 'cleanup' ? 'cleanup' : 'revoke';
    reset('');
    return;
  }
  if (local) return;
  if (revokeError) { revokeError = undefined; notify(); }
  const rev = revision;
  try {
    await serialize(async () => {
      const value = await readConsent();
      if (rev !== revision) return;
      if (generation !== value) reset(value);
      if (!value || !store) return;
      try {
        const raw = await store.read();
        if (rev !== revision || pending) return;
        const ticket = raw && JSON.parse(raw);
        if (!ticket || ticket.generation !== value || !validTime(ticket.at)) {
          if (!memory && latest) reset(value);
          if (raw) await store.write('');
          return;
        }
        if (latest && latest.at >= ticket.at) return;
        if (typeof ticket.json !== 'string' || new Blob([ticket.json]).size > 524288) return;
        const data = JSON.parse(ticket.json);
        if (data.schema !== 1 || !Array.isArray(data.details) || data.details.length > 500 ||
            !['epub', 'txt'].includes(data.format) || !data.counts) return;
        memory = false;
        remember(ticket);
      } catch { memory = true; notify(); }
    });
  } catch {
    if (rev === revision) { local = true; reset(''); }
  }
}

export async function switchDiagnostics(enabled) {
  init();
  const rev = ++revision;
  const value = enabled ? 'd' + Date.now() + '-' + Math.floor(Math.random() * 1e12) : '';
  local = false;
  revokeError = enabled ? undefined : 'revoking';
  if (!enabled) markDenied('revoke');
  reset(value);
  if (!enabled) {
    try {
      await serialize(async () => {
        let failure;
        try {
          await consent.write('');
          if (await readConsent()) throw Error();
        } catch { failure = 'revoke'; }
        if (store) {
          try {
            await store.write('');
            if (await store.read()) throw Error();
          } catch { failure ||= 'cleanup'; }
        }
        if (rev === revision) {
          revokeError = failure;
          markDenied(failure);
          announce();
        }
      });
    } catch { if (rev === revision) revokeError = 'revoke'; }
    notify();
    return;
  }
  try {
    await serialize(async () => {
      await consent.write(value);
      if (await readConsent() !== value) throw Error();
      markDenied();
      announce();
      if (store) {
        try { await store.write(''); }
        catch { if (rev === revision) memory = true; }
      }
    });
  } catch {
    if (rev === revision) local = memory = true;
  }
  notify();
}

export function publishReport(json) {
  if (!generation || away) return;
  const ticket = { generation, at: Date.now(), json };
  remember(ticket);
  if (store && !local) {
    pending = ticket;
    void serialize(async () => {
      if (latest !== ticket) return;
      const value = await readConsent();
      if (latest !== ticket) return;
      if (denialState() || value !== ticket.generation) return reset('');
      const raw = JSON.stringify(ticket);
      // Retire the previous result even if the next write exceeds quota.
      const previous = await store.read();
      if (previous && JSON.parse(previous).at > ticket.at) {
        void refreshDiagnostics();
        return;
      }
      if (!currentReport(ticket)) return;
      await store.write('');
      if (!currentReport(ticket)) return;
      await store.write(raw);
      if (await store.read() !== raw) throw Error();
      if (latest === ticket) { memory = false; notify(); announce(); }
    }).catch(() => {
      if (latest === ticket) { memory = true; notify(); announce(); }
    }).finally(() => { if (pending === ticket) pending = undefined; });
  }
  return ticket;
}
