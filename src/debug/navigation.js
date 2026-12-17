import { userscriptStorage } from '../platform/userscript-storage.js';
import { activeSiteEncoding, chooseSiteEncoding } from '../site/language.js';
import { checkAbort } from '../platform/abort.js';
import { settingsHash } from '../ui/settings-navigation.js';
import { compile } from './protocol.js';
import { SCRIPT_VERSION } from '../updates.js';

const key = 'esj-helper-debug-next';
const privateState = userscriptStorage(key);
const hash = settingsHash + '-diagnostics';
const encodings = { original: '0', simplified: '1', traditional: '2' };

export function detailId() {
  return location.protocol === 'https:' && /^\/detail\/([1-9]\d{0,11})\.html$/.exec(location.pathname)?.[1];
}
export function changeLanguage(state, value) {
  const active = activeSiteEncoding();
  if (!['0', '1', '2'].includes(active) || (state.applied && state.applied !== active)) throw Error();
  const target = value === 'restore' ? state.original : encodings[value];
  if (!target) throw Error();
  if (target !== active) chooseSiteEncoding(target);
  state.applied = target;
}
export function restore(state) {
  if (!state.applied || state.applied === state.original) return true;
  try {
    changeLanguage(state, 'restore');
    return true;
  } catch { return false; }
}

function target(step, from) {
  if (step.op === 'site.book') return '/detail/' + step.args.id + '.html';
  if (step.op === 'site.reload') return from;
  throw Error();
}

// The page holds only a correlation nonce. It cannot supply instructions,
// permission, a cursor or a destination. Consume the private ticket once.
export async function depart(state, signal) {
  if (!privateState || !detailId() || location.search || location.hash !== hash) throw Error();
  const from = location.pathname;
  const path = target(compile(state.raw).steps[state.next - 1], from);
  const nonce = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const ticket = { state, nonce, from, path, version: SCRIPT_VERSION, origin: location.origin, expires: Date.now() + 45000 };
  const raw = JSON.stringify(ticket);
  await privateState.write(raw);
  try {
    if (await privateState.read() !== raw) throw Error();
    checkAbort(signal);
    sessionStorage.setItem(key, nonce);
    if (sessionStorage.getItem(key) !== nonce) throw Error();
    if (path === from) location.reload();
    else location.replace(path + hash);
  } catch (error) {
    sessionStorage.removeItem(key);
    if (await privateState.read() === raw) await privateState.write('');
    throw error;
  }
}

export async function resume() {
  if (!privateState) return;
  const nonce = sessionStorage.getItem(key);
  if (!nonce) return;
  sessionStorage.removeItem(key);
  const consume = async () => {
    const ticket = JSON.parse(await privateState.read());
    if (ticket?.nonce !== nonce) return;
    await privateState.write('');
    if (await privateState.read()) return;
    const { state, from, path, origin, expires, version } = ticket;
    const plan = compile(state.raw);
    if (origin !== location.origin || version !== SCRIPT_VERSION || !detailId() || location.search ||
        path !== location.pathname || location.hash !== hash || Date.now() >= expires ||
        expires > Date.now() + 45000 || state.started > Date.now() || Date.now() - state.started >= 240000 ||
        !Number.isInteger(state.next) || state.next !== state.report.results.length ||
        target(plan.steps[state.next - 1], from) !== path || state.report.requests > 96 ||
        !state.report.results.every((item, i) => item.step === plan.steps[i].op)) return;
    return { state, plan };
  };
  return navigator.locks?.request ? navigator.locks.request(key, consume) : consume();
}
