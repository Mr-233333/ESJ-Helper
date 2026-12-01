import { readResponse, SAMPLE_TIMEOUT } from './platform/request.js';

// Replaced at build time with the @version of the installable script.
export const SCRIPT_VERSION = __ESJ_VERSION__;
const RELEASE_META_URL = 'https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js';
const UPDATE_CACHE_KEY = 'esj-helper-release-check';
const UPDATE_CHECK_INTERVAL = 6 * 60 * 60 * 1000;
const UPDATE_RETRY_INTERVAL = 15 * 60 * 1000;

function compareVersions(a, b) {
  const parse = value => {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(value);
    if (!match) throw new Error('Invalid script version');
    const stage = match[4] === 'alpha' ? 0 : match[4] === 'beta' ? 1 : 2;
    return [Number(match[1]), Number(match[2]), Number(match[3]), stage, Number(match[5] ?? 0)];
  };
  const current = parse(a);
  const latest = parse(b);
  const index = current.findIndex((component, i) => component !== latest[i]);
  return index === -1 ? 0 : Math.sign(current[index] - latest[index]);
}

function readUpdateCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(UPDATE_CACHE_KEY));
    if (cached && Number.isFinite(cached.nextCheck)) {
      if (cached.version !== null) compareVersions(SCRIPT_VERSION, cached.version);
      return cached;
    }
  } catch { /* Cache storage or data is unavailable. */ }
  return { version: null, nextCheck: 0 };
}

export function createUpdateChecker() {
  let updateState = readUpdateCache();
  let updateRequest;
  const listeners = new Set();

  function notify() {
    for (const listener of listeners) listener();
  }

  function saveUpdateCheck(version, interval) {
    updateState = { version, nextCheck: Date.now() + interval };
    notify();
    try {
      localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(updateState));
    } catch { /* The in-memory result still applies to this page. */ }
  }

  async function fetchPublishedVersion() {
    const source = await readResponse(RELEASE_META_URL, {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'
    }, SAMPLE_TIMEOUT, response => response.text());
    const version = /^\/\/ @version\s+([^\s]+)\s*$/m.exec(source)?.[1];
    const comparison = compareVersions(SCRIPT_VERSION, version);
    return { version, comparison };
  }

  function checkPublishedVersion() {
    updateRequest ||= fetchPublishedVersion().then(release => {
      saveUpdateCheck(release.version, UPDATE_CHECK_INTERVAL);
      return release;
    }, error => {
      saveUpdateCheck(updateState.version, UPDATE_RETRY_INTERVAL);
      throw error;
    }).finally(() => { updateRequest = undefined; });
    return updateRequest;
  }

  function autoCheckUpdate() {
    const cached = readUpdateCache();
    if (cached.nextCheck > updateState.nextCheck) updateState = cached;
    notify();
    if (!document.hidden && Date.now() >= updateState.nextCheck) checkPublishedVersion().catch(() => {});
  }

  function hasUpdate() {
    return !!updateState.version && compareVersions(SCRIPT_VERSION, updateState.version) < 0;
  }
  return { checkPublishedVersion, autoCheckUpdate, hasUpdate, subscribe: listener => listeners.add(listener) };
}
