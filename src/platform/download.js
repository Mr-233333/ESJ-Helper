import { trace } from '../diagnostics.js';
import { checkAbort } from './abort.js';

export function downloadFile(filename, blob, { signal, onHandoff } = {}) {
  checkAbort(signal);
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  function cleanup() {
    URL.revokeObjectURL(url);
    a.remove();
  }
  try {
    a.href = url;
    a.download = filename.replace(/[\x00-\x1f\\/:*?"<>|]/g, '_');
    document.body.appendChild(a);
    checkAbort(signal);
    // No asynchronous work between locking cancellation and handing off to the browser.
    onHandoff?.(blob.size);
    trace(signal, 'stage', 'handoff');
    try { a.click(); }
    catch (error) { trace(signal, 'click', false); throw error; }
    trace(signal, 'click', true);
  } catch (error) {
    cleanup();
    throw error;
  }
  setTimeout(cleanup, 1000);
}

export function saveDiagnostic(json, kind = 'diagnostics') {
  downloadFile('ESJ-Helper-' + kind + '-' + Date.now() + '.json', new Blob([json], { type: 'application/json' }));
}
