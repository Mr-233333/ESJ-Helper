export function userscriptStorage(key) {
  if (typeof GM !== 'undefined' && typeof GM?.getValue === 'function' && typeof GM?.setValue === 'function') {
    return { read: () => GM.getValue(key, null), write: value => GM.setValue(key, value) };
  }
  if (typeof GM_getValue === 'function' && typeof GM_setValue === 'function') {
    const read = () => GM_getValue(key, null);
    return { read, readSync: read, write: value => GM_setValue(key, value) };
  }
}
