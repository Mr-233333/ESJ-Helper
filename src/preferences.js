const storageKey = 'esj-helper-preferences';

export const defaultPreferences = Object.freeze({
  embedSynopsis: true,
  embedContents: true,
  exportMode: 'default',
  script: 'original',
  engine: 'site',
  idioms: false,
});

let unsavedPreferences;

export function readPreferences() {
  if (unsavedPreferences) return unsavedPreferences;
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    return {
      embedSynopsis: data?.embedSynopsis !== false,
      embedContents: data?.embedContents !== false,
      exportMode: ['override', 'auto'].includes(data?.exportMode) ? data.exportMode : defaultPreferences.exportMode,
      script: ['simplified', 'traditional'].includes(data?.script) ? data.script : defaultPreferences.script,
      engine: data?.engine === 'opencc' ? 'opencc' : defaultPreferences.engine,
      idioms: data?.idioms === true,
    };
  } catch {
    return defaultPreferences;
  }
}

export function savePreferences(preferences) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
    unsavedPreferences = undefined;
    return true;
  } catch {
    unsavedPreferences = preferences;
    return false;
  }
}
