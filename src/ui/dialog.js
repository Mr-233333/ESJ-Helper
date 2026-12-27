import { connectPanel } from '../debug/session.js';
import { readyForDiagnostics, currentReport, observeDiagnostics, refreshDiagnostics } from '../diagnostic-store.js';
import { saveDiagnostic } from '../platform/download.js';
import { trace } from '../diagnostics.js';
import { SCRIPT_VERSION } from '../updates.js';
import { keepScreenAwake } from '../platform/wake-lock.js';
import { exportBusy } from '../platform/data-idle.js';
import { createDownloadMotion } from './download-motion.js';
import { passwordPanel, renderDetails } from './download-details.js';
import { createPasswordGate } from '../site/password.js';
import { createDownloadProgress } from './download-progress.js';
import { createDownloadTips } from './download-tips.js';
import { checkAbort } from '../platform/abort.js';
import { createDialogView, setExpanded } from './dialog-view.js';
import { createElapsedTimer, formatClock } from './elapsed-time.js';
import { getSettingsUrl } from './settings-navigation.js';
import { translations } from './messages.js';
import { activeSiteEncoding, observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { cachedOriginalDetail, collectChapters, getBookInfo, readOriginalDetail, selectChapters } from '../site/catalog.js';
import { getConverter } from '../conversion/converter.js';
import { isOpenCCLoaded } from '../conversion/opencc.js';
import { detectOriginalScript } from '../conversion/detect.js';
import { defaultPreferences, readPreferences } from '../preferences.js';
import { createTaskPool } from '../platform/task-pool.js';
import { exportTxt } from '../export/txt.js';
import { exportEpub } from '../export/epub/index.js';

const languageCodes = { original: 'zh', simplified: 'zh-Hans', traditional: 'zh-Hant' };
const detectedLanguageCodes = { originalSimplified: 'zh-Hans', originalTraditional: 'zh-Hant' };

export function mountDownloadDialog(actions, siteReady, hasSiteConversion) {
  const {
    trigger, triggerLabel, root, dialog, dialogTitle, form, fields, close, moreSettings,
    titleInput, authorInput, rangeHint, rangePreview, status, elapsed, from, to,
    scriptOption, engineOptions, enginePanel, idiomsOption, originalOption
  } = createDialogView(actions);
  void refreshDiagnostics();
  let automation, pendingRun;
  let catalog;
  let bookInfo;
  let titleDraft;
  let lastPreviewedTitle;
  let previewRequest = 0;
  let detectionRequest = 0;
  let detectionTimer;
  let preferences = defaultPreferences;
  let manualConversion;
  let task;
  let session;
  let rangeDetection;
  let originalPending;
  let originalBlocked;
  let originalNotice;
  let helperConverted;
  const beginMotion = createDownloadMotion(dialog);
  const options = form.querySelector('.esj-options');
  const details = dialog.querySelector('.esj-details');
  let outcome;
  const progressArea = dialog.querySelector('.esj-progress-area');
  const track = dialog.querySelector('.esj-progress-track');
  const progressMotion = createDownloadProgress(track.firstElementChild);
  const trackMotion = track.closest('.esj-track-motion');
  const tipMotion = dialog.querySelector('.esj-tip-motion');
  const cancelDownload = dialog.querySelector('[data-cancel-download]');
  const saveReport = dialog.querySelector('[data-save-report]');
  let ticket;
  function bindReport(report) {
    ticket = report;
    saveReport.hidden = !currentReport(ticket);
  }
  observeDiagnostics(() => { if (!currentReport(ticket)) bindReport(); });
  saveReport.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const json = currentReport(ticket);
    if (!json) return bindReport();
    try { saveDiagnostic(json); } catch { /* Leave the report available for another attempt. */ }
  });
  const returnDownload = dialog.querySelector('[data-return-download]');
  const tip = dialog.querySelector('.esj-tip');
  const tips = createDownloadTips(tip, () => locale);
  let locale;
  let statusMessage = () => '';
  const runChapterTask = createTaskPool(() => task?.config?.chapterConcurrency ?? preferences.chapterConcurrency);
  const timer = createElapsedTimer(value => {
    if (elapsed.textContent === value) return;
    elapsed.textContent = value;
    elapsed.hidden = elapsed.parentElement.hidden = !value;
  }, formatClock);

  function confirmLeavingDuringExport(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function text(key, ...values) {
    return translations[key][locale === 'zh-Hans' ? 1 : 0].replace(/\{(\d+)\}/g, (_, index) => values[index]);
  }

  function syncInterface() {
    locale = automation?.language ?? readInterfaceLanguage();
    if (triggerLabel.textContent !== text('download')) triggerLabel.textContent = text('download');
    trigger.lang = locale;
    if (dialog.lang === locale) return;

    dialog.lang = locale;
    for (const label of dialog.querySelectorAll('[data-text]')) label.textContent = text(label.dataset.text);
    for (const label of dialog.querySelectorAll('[data-aria]')) label.setAttribute('aria-label', text(label.dataset.aria));
    authorInput.placeholder = text(authorInput.dataset.placeholder);
    tips.render();
    if (outcome) renderDetails(details, text, outcome);
    if (dialog.open) {
      updateRangeHint();
      status.textContent = statusMessage();
    }
  }

  observeInterfaceLanguage(syncInterface);

  function setStatus(render = () => '', error = false) {
    statusMessage = render;
    const message = render();
    const update = () => {
      status.textContent = message;
      status.toggleAttribute('data-error', error);
    };
    if (status.textContent === message) status.toggleAttribute('data-error', error);
    else if (!task && dialog.open && !outcome) beginMotion.change(status.parentElement, update, status);
    else update();
  }

  function readRange() {
    const start = from.valueAsNumber;
    const end = to.valueAsNumber;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || start > end || end > catalog.chapters.length) {
      return null;
    }
    return { start, end };
  }

  function updateRangeHint() {
    const total = catalog.chapters.length;
    const range = readRange();
    const wholeBook = range?.start === 1 && range.end === total;
    const extra = wholeBook && catalog.extras.length ? text('extras', catalog.extras.length) : '';
    rangeHint.textContent = text('range', total) + extra;
    rangePreview.textContent = '';
    if (!range) return;
    const first = catalog.chapters[range.start - 1].title;
    const last = catalog.chapters[range.end - 1].title;
    rangePreview.textContent = range.start === range.end ? `「${first}」` : `「${first}」至「${last}」`;
  }

  function setOriginalLabel(key) {
    originalOption.dataset.text = key;
    originalOption.textContent = text(key);
  }

  function rangeKey({ start, end }) {
    return catalog.chapters.slice(start - 1, end).map(ch => ch.url).join('\n');
  }

  function detectRangeScript(range) {
    const key = rangeKey(range);
    if (rangeDetection?.key === key) return rangeDetection.promise;
    const previous = rangeDetection;
    const controller = new AbortController();
    const slots = originalPending ? 2 : 3;
    const promise = detectOriginalScript(catalog.chapters.slice(range.start - 1, range.end),
      runChapterTask, controller.signal, slots);
    const round = rangeDetection = { key, controller, promise };
    promise.then(result => { round.result = result; round.complete = true; }, () => {});
    // Let the next range attach to overlapping reads before releasing its predecessor.
    if (previous) setTimeout(() => previous.controller.abort(), 0);
    return promise;
  }

  function detectSelectedRange() {
    if (automation) return;
    const range = readRange();
    if (!range) {
      stopRangeDetection();
      setOriginalLabel('original');
      return;
    }
    if (rangeDetection?.key === rangeKey(range)) return;
    stopRangeDetection(false);
    const request = detectionRequest;
    setOriginalLabel('originalPending');
    const preview = async () => {
      try {
        const result = await detectRangeScript(range);
        if (!dialog.open || request !== detectionRequest || task || originalBlocked) return;
        setOriginalLabel(result);
        if (applyAutomaticPreferences(result) && !originalPending) void previewTitle();
      } catch (error) {
        if (error.name !== 'AbortError') throw error;
      }
    };
    if (rangeDetection) void preview();
    else detectionTimer = setTimeout(preview, 100);
  }

  function stopRangeDetection(abort = true, keepPreview = false) {
    clearTimeout(detectionTimer);
    detectionRequest++;
    if (abort && !(keepPreview && rangeDetection?.complete)) {
      rangeDetection?.controller.abort();
      rangeDetection = undefined;
    }
  }

  function showBookDetails(book, hasOriginalText = true) {
    const total = catalog.chapters.length;
    from.max = to.max = String(total || 1);
    from.value = total ? '1' : '';
    to.value = total ? String(total) : '';
    fields.disabled = !total;
    titleInput.value = titleDraft = lastPreviewedTitle = book.title;
    authorInput.value = book.author;
    bookInfo = { ...book, tags: hasOriginalText ? book.tags : [], descriptionSource: hasOriginalText ? book.synopsis : undefined };
    updateRangeHint();
  }

  function updateEngineControls() {
    const showEngine = scriptOption.value !== 'original';
    const idiomsPanel = idiomsOption.closest('.esj-idioms-motion');
    const showIdioms = showEngine && engineOptions.value === 'opencc';
    if ((!showEngine && enginePanel.contains(root.activeElement)) ||
        (!showIdioms && idiomsPanel.contains(root.activeElement))) scriptOption.focus();
    const update = () => {
      setExpanded(enginePanel, showEngine);
      setExpanded(idiomsPanel, showIdioms);
    };
    const toggle = showEngine !== enginePanel.hasAttribute('data-expanded');
    if (toggle || showIdioms !== idiomsPanel.hasAttribute('data-expanded')) {
      beginMotion.change(toggle ? enginePanel : idiomsPanel, update);
    }
    for (const radio of engineOptions) radio.disabled = !showEngine || radio.value === 'fanhuaji';
    idiomsOption.disabled = !showIdioms;
  }

  function applyConversionOptions({ script, engine, idioms }) {
    const changed = scriptOption.value !== script || engineOptions.value !== engine || idiomsOption.checked !== idioms;
    scriptOption.value = script;
    engineOptions.value = engine;
    idiomsOption.checked = idioms;
    updateEngineControls();
    return changed;
  }

  function applyAutomaticPreferences(result, signal) {
    if (preferences.exportMode !== 'auto' || manualConversion) return false;
    const detectedLanguage = detectedLanguageCodes[result];
    const apply = detectedLanguage && detectedLanguage !== locale;
    if (signal) trace(signal, 'detection', result, !detectedLanguage ? 'undetermined' : apply ? 'languageMismatch' : 'languageMatch');
    return applyConversionOptions(apply ? preferences : defaultPreferences);
  }

  function readSelectedConverter(signal) {
    const engine = engineOptions.value;
    return getConverter(scriptOption.value, engine, idiomsOption.checked,
      text(engine === 'opencc' ? 'noOpenCC' : 'noConverter'), signal);
  }

  function applyOriginalDetail(original) {
    originalPending = false;
    form.removeAttribute('data-original-pending');
    const missing = !original || [...catalog.chapters, ...catalog.extras].some(chapter => !original.chapters.has(chapter.url));
    originalBlocked = missing && (helperConverted || hasSiteConversion());
    if (!missing) {
      const previous = bookInfo;
      const range = readRange();
      const old = catalog.chapters;
      catalog = collectChapters(document, original.chapters);
      const total = catalog.chapters.length;
      from.max = to.max = String(total || 1);
      if (range && total) {
        const whole = range.start === 1 && range.end === old.length;
        const index = n => catalog.chapters.findIndex(ch => ch.url === old[n - 1].url) + 1;
        from.value = String(whole ? 1 : index(range.start) || Math.min(total, range.start));
        to.value = String(whole ? total : index(range.end) || Math.min(total, range.end));
      }
      if (titleDraft === previous.title && titleInput.value === lastPreviewedTitle) {
        titleInput.value = titleDraft = lastPreviewedTitle = original.book.title;
      }
      if (authorInput.value === previous.author) authorInput.value = original.book.author;
      bookInfo = { ...original.book, descriptionSource: original.book.synopsis };
      if (task) updateRangeHint();
      else beginMotion.change(rangeHint.parentElement, updateRangeHint);
    }
    originalNotice = originalBlocked ? 'originalRequired' : missing ? 'originalUnavailable' : undefined;
    return originalNotice;
  }

  trigger.addEventListener('click', async () => {
    if (dialog.open) return;
    const request = ++previewRequest;
    // The trigger mounts early, but opening still waits for the full chapter list.
    if (!automation) void refreshDiagnostics();
    await siteReady;
    if (previewRequest !== request || dialog.open) return;
    syncInterface();
    timer.reset();
    showSettings();
    session?.abort();
    stopRangeDetection();
    session = new AbortController();
    const opening = session;
    catalog = collectChapters();
    helperConverted = hasSiteConversion();
    // Native original pages can still receive late metadata and catalog updates.
    const needsOriginal = helperConverted || activeSiteEncoding() !== '0';
    const snapshot = needsOriginal && cachedOriginalDetail(catalog);
    if (snapshot) catalog = collectChapters(document, snapshot.chapters);
    form.reset();
    manualConversion = false;
    applyConversionOptions(defaultPreferences);
    const total = catalog.chapters.length;
    originalPending = Boolean(total && !snapshot && needsOriginal);
    originalBlocked = false;
    originalNotice = undefined;
    form.toggleAttribute('data-original-pending', originalPending);
    showBookDetails(snapshot?.book ?? getBookInfo(), !originalPending);
    fields.disabled = true;
    const empty = catalog.missing ? 'noChapters' : catalog.supplements.some(item => item.url) ? 'externalOnly' : 'emptyCatalog';
    setStatus(total ? (originalPending ? () => text('loadingOriginal') : undefined) : () => text(empty), !total);
    dialog.toggleAttribute('data-probe', !!automation);
    // A non-modal show() still runs native autofocus, displacing the debug overlay.
    if (automation) dialog.open = true;
    else {
      dialog.showModal();
      if (root.activeElement !== dialogTitle) dialogTitle.focus({ preventScroll: true });
    }
    if (!total) return;
    const original = originalPending ? readOriginalDetail(opening.signal).catch(() => null) : null;
    const saved = await readPreferences();
    if (!dialog.open || opening.signal.aborted) return;
    preferences = automation ? { ...saved, exportMode: 'default' } : saved;
    applyConversionOptions(preferences.exportMode === 'override' ? preferences : defaultPreferences);
    fields.disabled = false;
    detectSelectedRange();
    if (original) {
      const detail = await original;
      if (!dialog.open || opening.signal.aborted || task || !originalPending) return;
      const before = readRange();
      const key = before && rangeKey(before);
      const message = applyOriginalDetail(detail);
      fields.disabled = originalBlocked;
      if (message || scriptOption.value === 'original') restorePreviewStatus();
      if (originalBlocked) return stopRangeDetection();
      const after = readRange();
      if (key !== (after && rangeKey(after))) detectSelectedRange();
    }
    if (scriptOption.value !== 'original' && !originalBlocked) void previewTitle();
  });

  close.addEventListener('click', () => dialog.close());
  moreSettings.href = getSettingsUrl();
  moreSettings.addEventListener('click', event => {
    if (task) {
      event.preventDefault();
      return;
    }
    if (!event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
  });
  dialog.addEventListener('cancel', event => { if (task) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    cancelCurrentTask();
    session?.abort();
    session = undefined;
    previewRequest++;
    stopRangeDetection();
    timer.reset();
  });
  for (const input of [from, to]) {
    input.addEventListener('input', () => {
      updateRangeHint();
      detectSelectedRange();
      restorePreviewStatus();
    });
  }
  for (const input of [titleInput, authorInput]) {
    input.addEventListener('input', restorePreviewStatus);
  }
  function restorePreviewStatus() {
    const key = originalPending ? 'loadingOriginal' : originalNotice;
    setStatus(key ? () => text(key) : undefined, originalBlocked);
  }

  async function previewTitle() {
    updateEngineControls();
    const request = ++previewRequest;
    const needsOpenCC = scriptOption.value !== 'original' && engineOptions.value === 'opencc' && !isOpenCCLoaded();
    if (needsOpenCC && !originalNotice) setStatus(() => text('loadingOpenCC'));
    else restorePreviewStatus();
    try {
      const convert = await readSelectedConverter(automation?.signal);
      if (!dialog.open || task || request !== previewRequest) return;
      if (titleInput.value !== lastPreviewedTitle) titleDraft = titleInput.value;
      titleInput.value = lastPreviewedTitle = convert ? convert(titleDraft) : titleDraft;
      restorePreviewStatus();
    } catch (error) {
      if (dialog.open && !task && request === previewRequest) setStatus(() => error.message, true);
    }
  }

  form.addEventListener('change', event => {
    if (['script', 'engine', 'idioms'].includes(event.target.name)) {
      manualConversion = true;
      if (originalPending) updateEngineControls();
      else void previewTitle();
    }
  });

  let stage;
  let progressFrame;
  let latestProgress;
  function applyProgress() {
    progressFrame = undefined;
    if (!latestProgress) return;
    const { done, total, name } = latestProgress;
    if (task?.waiting) {
      setStatus(() => text(task.waiting, done, total));
      progressMotion.update(0, 0, 'waitingPassword');
      track.removeAttribute('aria-valuemax');
      track.removeAttribute('aria-valuenow');
      return;
    }
    setStatus(() => text(name, done, total));
    progressMotion.update(done, total, name);
    if (total) {
      track.setAttribute('aria-valuemax', total);
      track.setAttribute('aria-valuenow', done);
    } else {
      track.removeAttribute('aria-valuemax');
      track.removeAttribute('aria-valuenow');
    }
  }

  function clearProgressFrame() {
    cancelAnimationFrame(progressFrame);
    progressFrame = latestProgress = undefined;
  }

  function syncProgressMotion() {
    cancelAnimationFrame(progressFrame);
    applyProgress();
    progressMotion.sync();
  }

  function showSettings() {
    bindReport();
    outcome = undefined;
    status.parentElement.removeAttribute('data-result-state');
    setExpanded(details, false);
    dialog.querySelector('.esj-size').textContent = '';
    setExpanded(options, true);
    setExpanded(progressArea, false);
    moreSettings.removeAttribute('tabindex');
    setStatus();
  }

  returnDownload.addEventListener('click', () => {
    if (task || !progressArea.hasAttribute('data-expanded')) return;
    const end = beginMotion();
    fields.disabled = originalBlocked;
    timer.reset();
    showSettings();
    end();
    (fields.disabled ? dialogTitle : form.querySelector('button[value="txt"]')).focus({ preventScroll: true });
  });

  function cancelCurrentTask() {
    if (!task || task.delivered || task.controller.signal.aborted) return;
    const secret = dialog.querySelector('#esj-secret');
    if (secret) { secret.value = ''; secret.remove(); }
    const end = beginMotion();
    clearProgressFrame();
    cancelDownload.disabled = true;
    progressMotion.stop();
    tips.stop();
    setExpanded(tipMotion, false);
    setStatus(() => text('cancellingDownload'));
    stopRangeDetection();
    task.controller.abort();
    end();
  }

  cancelDownload.addEventListener('click', cancelCurrentTask);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (task || fields.disabled || !catalog.chapters.length) return;
    const probe = pendingRun;
    if (automation && !probe) return;
    const titleBefore = titleInput.value;
    const titleWasDefault = titleBefore === lastPreviewedTitle && titleDraft === bookInfo.title;
    const title = (titleBefore === lastPreviewedTitle ? titleDraft : titleBefore).trim();
    if (!title) {
      setStatus(() => text('missingTitle'), true);
      titleInput.focus();
      return;
    }
    let range = readRange();
    if (!range) {
      setStatus(() => text('invalidRange', catalog.chapters.length), true);
      return;
    }

    const current = { config: probe?.config, controller: probe?.controller ?? new AbortController(), delivered: false };
    task = current;
    exportBusy(true, scriptOption.value !== 'original' && engineOptions.value === 'opencc');
    const { signal } = current.controller;
    const txt = event.submitter?.value === 'txt';
    const interfaceLanguage = locale;
    const useAutomatic = preferences.exportMode === 'auto' && !manualConversion;
    const counts = { unlocked: 0, lockSkipped: 0, optimized: 0, kept: 0, fontSkipped: 0, invalid: 0 };
    let terminal = 'failed';
    if (probe) probe.begin(signal, preferences);
    else if (await readyForDiagnostics() && !signal.aborted) {
      trace(signal, 'start', SCRIPT_VERSION, txt, range, preferences, useAutomatic, scriptOption.value, engineOptions.value, idiomsOption.checked, manualConversion);
    }
    if (signal.aborted) {
      task = undefined;
      exportBusy(false);
      return;
    }
    if (!useAutomatic && rangeDetection?.result && rangeDetection.key === rangeKey(range)) trace(signal, 'detection', rangeDetection.result);
    keepScreenAwake(signal);
    const setProgress = (done, total, name = 'chapterProgress') => {
      if (task !== current || signal.aborted || current.delivered) return;
      const newStage = stage !== name;
      if (newStage) trace(signal, 'stage', name);
      probe?.progress(done, total, name);
      stage = name;
      latestProgress = { done, total, name };
      if (newStage || document.hidden || (total && done === total)) {
        cancelAnimationFrame(progressFrame);
        applyProgress();
      } else if (progressFrame === undefined) {
        progressFrame = requestAnimationFrame(applyProgress);
      }
    };
    const onHandoff = size => {
      current.size = size;
      current.delivered = true;
      cancelDownload.disabled = true;
    };

    const entered = beginMotion();
    timer.start();
    previewRequest++;
    const needsDetection = useAutomatic || (!txt && scriptOption.value === 'original');
    stopRangeDetection(!needsDetection, true);
    if (needsDetection) void detectRangeScript(range).catch(() => {});
    close.disabled = fields.disabled = true;
    moreSettings.setAttribute('tabindex', '-1');
    cancelDownload.disabled = cancelDownload.hidden = false;
    returnDownload.parentElement.hidden = returnDownload.hidden = true;
    setExpanded(options, false);
    setExpanded(progressArea, true);
    setExpanded(trackMotion, true);
    setExpanded(tipMotion, true);
    cancelDownload.focus({ preventScroll: true });
    progressMotion.start();
    stage = undefined;
    tips.start();
    setProgress(0, 0, 'preparing');
    entered();
    document.addEventListener('visibilitychange', syncProgressMotion);
    window.addEventListener('beforeunload', confirmLeavingDuringExport);
    window.addEventListener('pagehide', cancelCurrentTask);

    let finishMotion;
    try {
      if (originalPending) {
        setProgress(0, 0, 'loadingOriginal');
        // Adopt the preview request before releasing that preview's reader.
        const pending = readOriginalDetail(signal);
        session?.abort();
        const detail = await pending;
        checkAbort(signal);
        const message = applyOriginalDetail(detail);
        if (message) trace(signal, 'original', originalBlocked);
        if (originalBlocked) {
          setStatus(() => text(message), true);
          return;
        }
        range = readRange();
        if (!range) throw new Error(text('invalidRange', catalog.chapters.length));
      }
      let detected;
      if (useAutomatic) {
        setProgress(0, 0, 'detectingPreferences');
        detected = await detectRangeScript(range);
        checkAbort(signal);
        setOriginalLabel(detected);
        applyAutomaticPreferences(detected, signal);
      }
      setProgress(0, 0, 'preparing');
      const script = scriptOption.value;
      const { selection, chapterCount, extraCount, supplements } = selectChapters(catalog, range, txt ? 'txt' : 'epub');
      if (probe && (selection.length !== probe.entries.length || selection.some((ch, i) => ch.url !== probe.entries[i].url) ||
          script !== probe.config.script || engineOptions.value !== probe.config.engine ||
          idiomsOption.checked !== probe.config.idioms)) throw Error();
      trace(signal, 'selection', range, chapterCount, extraCount, script, engineOptions.value, idiomsOption.checked);
      if (extraCount) trace(signal, 'extras', selection, catalog.extras);
      const convert = await readSelectedConverter(signal);
      checkAbort(signal);
      if (probe) probe.convert = convert;
      const originalTitle = titleWasDefault ? titleDraft.trim() : title;
      const exportBook = { source: bookInfo.source, title: convert ? convert(originalTitle) : originalTitle, author: authorInput.value.trim(), language: languageCodes[script] };
      const contentsLanguage = !txt && script === 'original'
        ? Promise.resolve(detected ?? detectRangeScript(range)).then(result => {
          trace(signal, 'detection', result);
          return detectedLanguageCodes[result] ?? interfaceLanguage;
        })
        : exportBook.language;
      if (typeof contentsLanguage !== 'string') void contentsLanguage.catch(() => {});
      const panel = passwordPanel(dialog, signal, text, ch => catalog.chapters.indexOf(ch) + 1 || selection.indexOf(ch) + 1, beginMotion);
      const gate = probe ? undefined : createPasswordGate(signal, panel.prompt, waiting => {
        if (signal.aborted) return;
        current.waiting = waiting;
        if (!waiting) panel.hide();
        cancelAnimationFrame(progressFrame);
        applyProgress();
      }, counts);
      const info = txt
        ? await exportTxt(selection, exportBook, chapterCount, extraCount, convert, setProgress, runChapterTask, { supplements, signal, onHandoff, gate, counts, deliver: probe?.deliver })
        : await exportEpub(selection, exportBook, convert, setProgress, {
          contentsLanguage, supplements,
          embedContents: preferences.embedContents,
          appleBooksToc: preferences.appleBooksToc,
          appleBooksFoldPagination: preferences.appleBooksFoldPagination,
          randomSuffix: preferences.randomSuffix,
          synopsis: preferences.embedSynopsis ? bookInfo.synopsis : null,
          descriptionSource: bookInfo.descriptionSource,
          tags: bookInfo.tags,
          runChapterTask,
          imageConcurrency: probe?.config.imageConcurrency ?? preferences.imageConcurrency,
          signal, onHandoff, gate, counts, deliver: probe?.deliver, structure: probe?.structure, fontMode: probe?.config.font ?? preferences.fontMode
        });
      checkAbort(signal);
      finishMotion = beginMotion();
      outcome = { ...info, counts, total: selection.length, script, engine: engineOptions.value,
        idioms: idiomsOption.checked, size: current.size };
      const incomplete = info.failedChapters || info.failedImages || info.coverStatus === 'coverFailed';
      terminal = incomplete ? 'partial' : 'success';
      status.parentElement.dataset.resultState = incomplete ? 'partial' : 'complete';
      status.parentElement.querySelector('path').setAttribute('d', incomplete
        ? 'M9 1.5 17 16H1ZM9 7v4m0 2v.3' : 'M16.5 9a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M5.5 9l2.5 2.5 4.5-5');
      setStatus(() => text(incomplete ? 'incomplete' : 'done', txt ? 'TXT' : 'EPUB'));
      renderDetails(details, text, outcome);
    } catch (error) {
      finishMotion ??= beginMotion();
      if (signal.aborted) setStatus(() => text('cancelledDownload'));
      else setStatus(() => text('exportError', error.message), true);
    } finally {
      finishMotion ??= beginMotion();
      stopRangeDetection(true, true);
      if (originalOption.dataset.text === 'originalPending') setOriginalLabel('original');
      const result = signal.aborted ? 'cancelled' : terminal;
      if (probe) probe.finish(result, counts);
      else bindReport(trace(signal, 'finish', result, counts));
      current.controller.abort();
      clearProgressFrame();
      tips.stop();
      progressMotion.stop();
      setExpanded(trackMotion, false);
      setExpanded(tipMotion, false);
      cancelDownload.hidden = true;
      returnDownload.parentElement.hidden = returnDownload.hidden = close.disabled = false;
      window.removeEventListener('beforeunload', confirmLeavingDuringExport);
      window.removeEventListener('pagehide', cancelCurrentTask);
      document.removeEventListener('visibilitychange', syncProgressMotion);
      timer.stop();
      task = undefined;
      exportBusy(false);
      finishMotion();
      returnDownload.focus({ preventScroll: true });
    }
  });

  // The driver can only operate the already mounted controls. A probe is
  // consumed by one synchronous submit, never by a later user download.
  connectPanel({
    open(owner) {
      if (dialog.open || task) throw Error();
      automation = owner;
      trigger.click();
    },
    ready: () => dialog.open && !fields.disabled && !originalPending && !originalBlocked && !task,
    select(entries) {
      const index = catalog.chapters.findIndex(ch => ch.url === entries[0].url);
      if (index < 0 || (catalog.chapters.length === entries.length && catalog.extras.length)) throw Error();
      from.value = String(index + 1);
      to.value = String(index + entries.length);
      to.dispatchEvent(new Event('input', { bubbles: true }));
      if (readRange()?.start !== index + 1 || readRange()?.end !== index + entries.length) throw Error();
    },
    configure(config) {
      dialog.toggleAttribute('data-reduced', config.animation === 'reduced');
      scriptOption.value = config.script;
      engineOptions.value = config.engine;
      idiomsOption.checked = config.idioms;
      scriptOption.dispatchEvent(new Event('change', { bubbles: true }));
    },
    start(run) {
      pendingRun = run;
      try { form.querySelector('button[value=' + run.format + ']').click(); }
      finally { pendingRun = undefined; }
      if (task?.controller !== run.controller) throw Error();
    },
    observe() {
      return { open: dialog.open, ready: dialog.open && !fields.disabled && !task,
        result: dialog.open && !returnDownload.hidden && !task && progressArea.hasAttribute('data-expanded'),
        busy: !!task, cancel: !cancelDownload.hidden && !cancelDownload.disabled,
        progress: track.hasAttribute('aria-valuenow'), tip: tipMotion.hasAttribute('data-expanded'),
        reducedMotion: dialog.hasAttribute('data-reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches,
        animations: tipMotion.getAnimations?.({ subtree: true }).length ?? 0 };
    },
    cancel() { cancelDownload.click(); },
    back() { returnDownload.click(); },
    close(owner) {
      if (automation !== owner) return;
      dialog.removeAttribute('data-reduced');
      automation = undefined;
      syncInterface();
      previewRequest++;
      cancelCurrentTask();
      session?.abort();
      stopRangeDetection();
      if (dialog.open) dialog.close();
    }
  });
}
