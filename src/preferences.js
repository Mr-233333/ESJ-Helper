import { userscriptStorage } from './platform/userscript-storage.js';

const storageKey = 'esj-helper-preferences';
const appearanceKey = 'esj-helper-appearance';
const earlyStyleKey = 'esj-helper-early-styles';
const earlyStyleMaxAge = 30 * 60 * 1000;

export const downloadConcurrencyTiers = {
  chapterConcurrency: [2, 4, 6],
  imageConcurrency: [1, 3, 4],
};

const appearanceDefaults = {
  appearanceMode: 'site',
  appearanceTransition: false,
  appearanceDepth: 'standard',
  appearanceStart: '19:00',
  appearanceEnd: '06:00',
};

export function validTimes(start, end) {
  const valid = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  return valid(start) && valid(end) && start !== end;
}

export function appearanceFields(data) {
  const { appearanceMode: mode, appearanceDepth: depth, appearanceStart: start = appearanceDefaults.appearanceStart,
    appearanceEnd: end = appearanceDefaults.appearanceEnd } = data;
  const valid = validTimes(start, end);
  return {
    appearanceMode: mode === 'site' || mode === 'system' || mode === 'dark' || (valid && mode === 'clock') ? mode : 'site',
    appearanceTransition: data.appearanceTransition === true,
    appearanceDepth: depth === 'gray' || depth === 'black' ? depth : 'standard',
    appearanceStart: valid ? start : appearanceDefaults.appearanceStart,
    appearanceEnd: valid ? end : appearanceDefaults.appearanceEnd,
  };
}

export const defaultPreferences = Object.freeze({
  ...appearanceDefaults,
  embedSynopsis: true,
  embedContents: true,
  appleBooksToc: false,
  appleBooksFoldPagination: false,
  randomSuffix: false,
  fontMode: 'optimize',
  exportMode: 'default',
  script: 'original',
  engine: 'site',
  idioms: false,
  hideComments: false,
  hideSocialIcons: false,
  blockAds: false,
  readingScope: 'default',
  readingMode: 'auto',
  readingScript: 'simplified',
  readingIdioms: false,
  chapterConcurrency: downloadConcurrencyTiers.chapterConcurrency[1],
  imageConcurrency: downloadConcurrencyTiers.imageConcurrency[1],
});

const sharedStorage = userscriptStorage(storageKey);
const preferenceChanges = new EventTarget();
export const hasSharedPreferenceStorage = Boolean(sharedStorage);
let unsavedPreferences;
let preferenceQueue = Promise.resolve();

function queuePreferenceAction(action) {
  const result = preferenceQueue.then(action);
  preferenceQueue = result.catch(() => {});
  return result;
}

function readConcurrency(value, name) {
  const fallback = defaultPreferences[name];
  if (!Number.isInteger(value) || value < 1 || value > 6) return fallback;
  return downloadConcurrencyTiers[name].reduce((nearest, tier) =>
    Math.abs(tier - value) < Math.abs(nearest - value) ? tier : nearest, fallback);
}

function parsePreferences(value) {
  try {
    const data = JSON.parse(value ?? 'null');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const legacyReading = data.readingScope === undefined && ['auto', 'override'].includes(data.readingMode);
    return {
      ...appearanceFields(data),
      embedSynopsis: data.embedSynopsis !== false,
      embedContents: data.embedContents !== false,
      appleBooksToc: data.appleBooksToc === true,
      appleBooksFoldPagination: data.appleBooksFoldPagination === true,
      randomSuffix: data.randomSuffix === true,
      fontMode: ['keep', 'skip'].includes(data.fontMode) ? data.fontMode : defaultPreferences.fontMode,
      exportMode: ['override', 'auto'].includes(data.exportMode) ? data.exportMode : defaultPreferences.exportMode,
      script: ['simplified', 'traditional'].includes(data.script) ? data.script : defaultPreferences.script,
      engine: data.engine === 'opencc' ? 'opencc' : defaultPreferences.engine,
      idioms: data.idioms === true,
      hideComments: data.hideComments === true,
      hideSocialIcons: data.hideSocialIcons === true,
      blockAds: data.blockAds === true,
      readingScope: legacyReading ? 'chapter' : ['chapter', 'site'].includes(data.readingScope) ? data.readingScope : defaultPreferences.readingScope,
      readingMode: data.readingMode === 'override' ? 'override' : 'auto',
      readingScript: ['simplified', 'traditional'].includes(data.readingScript) ? data.readingScript : defaultPreferences.readingScript,
      readingIdioms: data.readingIdioms === true,
      chapterConcurrency: readConcurrency(data.chapterConcurrency, 'chapterConcurrency'),
      imageConcurrency: readConcurrency(data.imageConcurrency, 'imageConcurrency'),
    };
  } catch { return null; }
}

function readLocalPreferences() {
  try { return parsePreferences(localStorage.getItem(storageKey)); } catch { return null; }
}

// Only async managers need a mirror-local paint seed. It has no ad-cache TTL.
let lastAppearance, unconfirmedRead = false;
export function readInitialAppearance() {
  if (!sharedStorage) return readLocalPreferences() ?? defaultPreferences;
  try {
    if (sharedStorage.readSync) return parsePreferences(sharedStorage.readSync()) ?? readLocalPreferences() ?? defaultPreferences;
    const seed = JSON.parse(localStorage.getItem(appearanceKey));
    if (seed) return appearanceFields(seed);
  } catch { /* Use native site theme until the first confirmed read. */ }
  return appearanceDefaults;
}

function confirmAppearance(preferences) {
  unconfirmedRead = false;
  lastAppearance = appearanceFields(preferences);
  if (!sharedStorage || sharedStorage.readSync) return;
  try {
    const value = JSON.stringify(lastAppearance);
    if (localStorage.getItem(appearanceKey) !== value) localStorage.setItem(appearanceKey, value);
  } catch { /* Shared storage remains authoritative. */ }
}

function earlyStyles(preferences) {
  return {
    hideComments: preferences.hideComments,
    hideSocialIcons: preferences.hideSocialIcons,
    blockAds: preferences.blockAds === true,
  };
}

export function readEarlyStylePreferences() {
  if (!sharedStorage) return earlyStyles(readLocalPreferences() ?? defaultPreferences);
  try {
    const cached = JSON.parse(localStorage.getItem(earlyStyleKey));
    const now = Date.now();
    if (typeof cached?.hideComments === 'boolean' && typeof cached.hideSocialIcons === 'boolean' &&
        (cached.blockAds === undefined || typeof cached.blockAds === 'boolean') &&
        Number.isFinite(cached.expiresAt) && cached.expiresAt > now && cached.expiresAt <= now + earlyStyleMaxAge) {
      return { ...earlyStyles(cached), expiresAt: cached.expiresAt };
    }
  } catch { /* Early styles can wait for shared storage. */ }
  return earlyStyles(defaultPreferences);
}

function cacheEarlyStyles(preferences) {
  if (!sharedStorage) return;
  try {
    if (preferences?.hideComments || preferences?.hideSocialIcons || preferences?.blockAds) {
      localStorage.setItem(earlyStyleKey, JSON.stringify({ ...earlyStyles(preferences), expiresAt: Date.now() + earlyStyleMaxAge }));
    } else {
      localStorage.removeItem(earlyStyleKey);
    }
  } catch { /* Shared preferences also work without site storage. */ }
}

export function readPreferences() {
  return queuePreferenceAction(async () => {
    if (unsavedPreferences) return unsavedPreferences;
    if (sharedStorage) {
      try {
        const shared = parsePreferences(await sharedStorage.read());
        const legacy = shared ? null : readLocalPreferences();
        // A mirror with no preferences should not claim the shared store before migration.
        if (legacy) await sharedStorage.write(JSON.stringify(legacy));
        const preferences = shared ?? legacy ?? defaultPreferences;
        confirmAppearance(preferences);
        cacheEarlyStyles(preferences);
        return preferences;
      } catch {
        unconfirmedRead = !lastAppearance;
        cacheEarlyStyles();
        return { ...(readLocalPreferences() ?? defaultPreferences), ...(lastAppearance ?? appearanceFields(readInitialAppearance())) };
      }
    }
    return readLocalPreferences() ?? defaultPreferences;
  });
}

export function savePreferences(preferences) {
  preferenceChanges.dispatchEvent(new CustomEvent('early-styles', { detail: earlyStyles(preferences) }));
  preferenceChanges.dispatchEvent(new CustomEvent('change', { detail: preferences }));
  return queuePreferenceAction(async () => {
    try {
      const value = JSON.stringify(preferences);
      // Never promote an unconfirmed paint seed during an unrelated form save.
      if (unconfirmedRead && preferences !== defaultPreferences) throw Error('Shared preferences unavailable');
      if (sharedStorage) await sharedStorage.write(value);
      else localStorage.setItem(storageKey, value);
      unsavedPreferences = undefined;
      confirmAppearance(preferences);
      cacheEarlyStyles(preferences);
      return sharedStorage ? 'shared' : 'local';
    } catch {
      unsavedPreferences = preferences;
      cacheEarlyStyles();
      return 'temporary';
    }
  });
}

export function observePreferenceChanges(apply) {
  preferenceChanges.addEventListener('change', event => apply(event.detail));
}

export function observeEarlyStyleChanges(apply) {
  preferenceChanges.addEventListener('early-styles', event => apply(event.detail));
}
