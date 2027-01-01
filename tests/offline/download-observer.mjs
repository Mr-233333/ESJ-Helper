// Test-only, bounded diagnostics for O48's synthetic downloads. No report
// bodies, filenames, URLs, or storage contents are emitted.
export async function observedDownload(page, control, scenario, options) {
  // A capture listener observes the real button and Blob anchor clicks
  // without replacing click(), changing trust, or altering the app.
  const watching = await page.evaluate(() => {
    window.o48DownloadObservation?.stop.abort();
    const stop = new AbortController();
    const events = [];
    window.o48DownloadObservation = { stop, events };
    window.addEventListener('click', event => {
      const target = event.composedPath().find(node => node instanceof Element &&
        node.matches('[data-save-report], [data-report], [data-debug-save], button[value="txt"], button[value="epub"], a[download]'));
      if (!target || events.length >= 8) return;
      const kind = target.matches('a[download]') ? 'anchor' :
        target.hasAttribute('data-save-report') ? 'result-report' :
        target.hasAttribute('data-report') ? 'settings-report' :
        target.hasAttribute('data-debug-save') ? 'debug-report' : 'export';
      events.push({ kind, trusted: event.isTrusted, blob: kind === 'anchor' && target.href.startsWith('blob:') });
    }, { capture: true, signal: stop.signal });
    return true;
  }).catch(() => false);
  const downloads = [];
  const onDownload = file => {
    if (downloads.length >= 8) return;
    // Only report the file type; a filtered event can be distinguished
    // from no event without retaining the filename.
    const extension = /\.(json|txt|epub)$/i.exec(file.suggestedFilename())?.[1]?.toLowerCase();
    downloads.push(extension ?? 'other');
  };
  page.on('download', onDownload);
  const started = performance.now();
  let phase = 'click', clickMs;
  try {
    const event = page.waitForEvent('download', options);
    // Keep the same event deadline, but handle its rejection immediately
    // while the real click is still pending.
    void event.catch(() => {});
    await control.click();
    clickMs = Math.round(performance.now() - started);
    phase = 'download';
    return await event;
  } catch (error) {
    const elapsedMs = Math.round(performance.now() - started);
    const state = await page.evaluate(() => {
      const root = document.querySelector('#esj-download-panel')?.shadowRoot;
      const save = root?.querySelector('[data-save-report]');
      const back = root?.querySelector('[data-return-download]');
      const settings = document.querySelector('[data-report]');
      const debug = document.querySelector('[data-debug-save]');
      const flag = key => { try { return Boolean(localStorage.getItem(key)); } catch { return null; } };
      return {
        events: window.o48DownloadObservation?.events,
        saveHidden: save?.hidden, backHidden: back?.hidden,
        settingsDisabled: settings?.disabled, debugDisabled: debug?.disabled,
        localConsent: flag('esj-helper-diagnostic-consent'),
        revoked: flag('esj-helper-diagnostic-consent-revoked'),
        retriesRemaining: window.retryCase?.length,
        storageReads: window.o48StorageReads?.slice(-6).map(entry => ({
          kind: entry.kind, ageMs: Math.round(performance.now() - entry.start), elapsedMs: entry.elapsedMs,
          present: entry.present, failed: entry.failed
        }))
      };
    }).catch(() => null);
    const observation = { phase, clickMs, elapsedMs,
      watching, downloads, state };
    throw new Error('O48 ' + scenario + ': ' + error.message.split('\n')[0] +
      '; observation=' + JSON.stringify(observation));
  } finally {
    page.off('download', onDownload);
  }
}
