const storageKey = 'esj-helper-preferences';

export const downloadConcurrencyTiers = {
  chapterConcurrency: [2, 4, 6],
  imageConcurrency: [1, 3, 4],
};

export const defaultPreferences = Object.freeze({
  embedSynopsis: true,
  embedContents: true,
  exportMode: 'default',
  script: 'original',
  engine: 'site',
  idioms: false,
  hideComments: false,
  hideSocialIcons: false,
  readingScope: 'default',
  readingMode: 'auto',
  readingScript: 'simplified',
  readingIdioms: false,
  chapterConcurrency: downloadConcurrencyTiers.chapterConcurrency[1],
  imageConcurrency: downloadConcurrencyTiers.imageConcurrency[1],
});

function userscriptStorage() {
  if (typeof GM !== 'undefined' && typeof GM?.getValue === 'function' && typeof GM?.setValue === 'function') {
    return { read: () => GM.getValue(storageKey, null), write: value => GM.setValue(storageKey, value) };
  }
  if (typeof GM_getValue === 'function' && typeof GM_setValue === 'function') {
    return { read: () => GM_getValue(storageKey, null), write: value => GM_setValue(storageKey, value) };
  }
}

const sharedStorage = userscriptStorage();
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
      embedSynopsis: data.embedSynopsis !== false,
      embedContents: data.embedContents !== false,
      exportMode: ['override', 'auto'].includes(data.exportMode) ? data.exportMode : defaultPreferences.exportMode,
      script: ['simplified', 'traditional'].includes(data.script) ? data.script : defaultPreferences.script,
      engine: data.engine === 'opencc' ? 'opencc' : defaultPreferences.engine,
      idioms: data.idioms === true,
      hideComments: data.hideComments === true,
      hideSocialIcons: data.hideSocialIcons === true,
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

export function readPreferences() {
  return queuePreferenceAction(async () => {
    if (unsavedPreferences) return unsavedPreferences;
    if (sharedStorage) {
      try {
        const shared = parsePreferences(await sharedStorage.read());
        if (shared) return shared;
        const legacy = readLocalPreferences();
        // A mirror with no preferences should not claim the shared store before migration.
        if (legacy) await sharedStorage.write(JSON.stringify(legacy));
        return legacy ?? defaultPreferences;
      } catch { /* Keep using site-local preferences if shared storage cannot be reached. */ }
    }
    return readLocalPreferences() ?? defaultPreferences;
  });
}

export function savePreferences(preferences) {
  return queuePreferenceAction(async () => {
    try {
      const value = JSON.stringify(preferences);
      if (sharedStorage) await sharedStorage.write(value);
      else localStorage.setItem(storageKey, value);
      unsavedPreferences = undefined;
      return sharedStorage ? 'shared' : 'local';
    } catch {
      unsavedPreferences = preferences;
      return 'temporary';
    }
  }).then(status => {
    preferenceChanges.dispatchEvent(new Event('change'));
    return status;
  });
}

export function observePreferenceChanges(refresh) {
  preferenceChanges.addEventListener('change', refresh);
}
