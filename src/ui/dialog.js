import { createDialogView } from './dialog-view.js';
import { createElapsedTimer } from './elapsed-time.js';
import { getSettingsUrl } from './settings-navigation.js';
import { translations } from './messages.js';
import { activeSiteEncoding, observeInterfaceLanguage, readInterfaceLanguage } from '../site/language.js';
import { collectChapters, getBookInfo, readOriginalDetail, selectChapters } from '../site/catalog.js';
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
  let catalog;
  let bookInfo;
  let titleDraft;
  let lastPreviewedTitle;
  let previewRequest = 0;
  let detectionRequest = 0;
  let detectionTimer;
  let preferences = defaultPreferences;
  let manualConversion;
  let busy = false;
  let locale;
  let statusMessage = () => '';
  const runChapterTask = createTaskPool(() => preferences.chapterConcurrency);
  const timer = createElapsedTimer(value => {
    if (elapsed.textContent === value) return;
    elapsed.textContent = value;
    elapsed.hidden = !value;
  });

  function confirmLeavingDuringExport(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function text(key, ...values) {
    return translations[key][locale === 'zh-Hans' ? 1 : 0].replace(/\{(\d+)\}/g, (_, index) => values[index]);
  }

  function syncInterface() {
    locale = readInterfaceLanguage();
    if (triggerLabel.textContent !== text('download')) triggerLabel.textContent = text('download');
    trigger.lang = locale;
    if (dialog.lang === locale) return;

    dialog.lang = locale;
    for (const label of dialog.querySelectorAll('[data-text]')) label.textContent = text(label.dataset.text);
    for (const label of dialog.querySelectorAll('[data-aria]')) label.setAttribute('aria-label', text(label.dataset.aria));
    authorInput.placeholder = text(authorInput.dataset.placeholder);
    if (dialog.open) {
      updateRangeHint();
      status.textContent = statusMessage();
    }
  }

  observeInterfaceLanguage(syncInterface);

  function setStatus(render = () => '', error = false) {
    statusMessage = render;
    status.textContent = render();
    status.toggleAttribute('data-error', error);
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

  function detectRangeScript({ start, end }) {
    // 只抽取选区的首章、中间一章和末章。
    const indices = new Set([start - 1, Math.floor((start + end) / 2) - 1, end - 1]);
    return detectOriginalScript(Array.from(indices, index => catalog.chapters[index]), runChapterTask);
  }

  function detectSelectedRange() {
    clearTimeout(detectionTimer);
    const request = ++detectionRequest;
    const range = readRange();
    if (!range) {
      setOriginalLabel('original');
      return;
    }

    setOriginalLabel('originalPending');
    detectionTimer = setTimeout(async () => {
      const result = await detectRangeScript(range);
      if (!dialog.open || request !== detectionRequest) return;
      setOriginalLabel(result);
      if (!busy && applyAutomaticPreferences(result)) void previewTitle();
    }, 250);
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
    enginePanel.hidden = scriptOption.value === 'original';
    idiomsOption.closest('label').hidden = engineOptions.value !== 'opencc';
  }

  function applyConversionOptions({ script, engine, idioms }) {
    const changed = scriptOption.value !== script || engineOptions.value !== engine || idiomsOption.checked !== idioms;
    scriptOption.value = script;
    engineOptions.value = engine;
    idiomsOption.checked = idioms;
    updateEngineControls();
    return changed;
  }

  function applyAutomaticPreferences(result) {
    if (preferences.exportMode !== 'auto' || manualConversion) return false;
    const detectedLanguage = detectedLanguageCodes[result];
    return applyConversionOptions(detectedLanguage && detectedLanguage !== locale ? preferences : defaultPreferences);
  }

  function readSelectedConverter() {
    const engine = engineOptions.value;
    return getConverter(scriptOption.value, engine, idiomsOption.checked,
      text(engine === 'opencc' ? 'noOpenCC' : 'noConverter'));
  }

  trigger.addEventListener('click', async () => {
    const request = ++previewRequest;
    // The actions can arrive before the parser reaches the full chapter list.
    await siteReady;
    if (previewRequest !== request) return;
    syncInterface();
    if (!dialog.open) timer.reset();
    catalog = collectChapters();
    form.reset();
    manualConversion = false;
    applyConversionOptions(defaultPreferences);
    const total = catalog.chapters.length;
    const helperConverted = hasSiteConversion();
    const needsOriginal = total && (helperConverted || activeSiteEncoding() !== '0');
    showBookDetails(getBookInfo(), !needsOriginal);
    fields.disabled = true;
    setStatus(total ? (needsOriginal ? () => text('loadingOriginal') : undefined) : () => text('noChapters'), !total);
    dialog.showModal();
    if (root.activeElement !== dialogTitle) dialogTitle.focus({ preventScroll: true });
    if (!total) return;
    const [saved, original] = await Promise.all([readPreferences(), needsOriginal ? readOriginalDetail() : null]);
    if (!dialog.open || previewRequest !== request) return;
    preferences = saved;
    applyConversionOptions(preferences.exportMode === 'override' ? preferences : defaultPreferences);
    if (needsOriginal) {
      const missing = !original || [...catalog.chapters, ...catalog.extras].some(chapter => !original.chapters.has(chapter.url));
      if (missing && helperConverted) {
        setStatus(() => text('originalRequired'), true);
        return;
      }
      if (original) {
        // 保留当前目录顺序和章节范围，通过链接取回原始的章名及篇章标题。
        catalog = collectChapters(document, original.chapters);
        showBookDetails(original.book);
      }
      setStatus(missing ? () => text('originalUnavailable') : undefined);
    }
    fields.disabled = !catalog.chapters.length;
    if (preferences.exportMode === 'override' && scriptOption.value !== 'original') void previewTitle();
    detectSelectedRange();
  });

  close.addEventListener('click', () => dialog.close());
  moreSettings.href = getSettingsUrl();
  moreSettings.addEventListener('click', event => {
    if (busy) {
      event.preventDefault();
      return;
    }
    if (!event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
  });
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    timer.reset();
    clearTimeout(detectionTimer);
    detectionRequest++;
  });
  for (const input of [from, to]) {
    input.addEventListener('input', () => {
      updateRangeHint();
      detectSelectedRange();
      setStatus();
    });
  }
  for (const input of [titleInput, authorInput]) {
    input.addEventListener('input', () => setStatus());
  }
  async function previewTitle() {
    updateEngineControls();
    const request = ++previewRequest;
    const needsOpenCC = scriptOption.value !== 'original' && engineOptions.value === 'opencc' && !isOpenCCLoaded();
    setStatus(needsOpenCC ? () => text('loadingOpenCC') : undefined);
    try {
      const convert = await readSelectedConverter();
      if (!dialog.open || busy || request !== previewRequest) return;
      if (titleInput.value !== lastPreviewedTitle) titleDraft = titleInput.value;
      titleInput.value = lastPreviewedTitle = convert ? convert(titleDraft) : titleDraft;
      setStatus();
    } catch (error) {
      if (dialog.open && !busy && request === previewRequest) setStatus(() => error.message, true);
    }
  }

  form.addEventListener('change', event => {
    if (['script', 'engine', 'idioms'].includes(event.target.name)) {
      manualConversion = true;
      void previewTitle();
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || fields.disabled || !catalog.chapters.length) return;
    const title = (titleInput.value === lastPreviewedTitle ? titleDraft : titleInput.value).trim();
    if (!title) {
      setStatus(() => text('missingTitle'), true);
      titleInput.focus();
      return;
    }
    const range = readRange();
    if (!range) {
      setStatus(() => text('invalidRange', catalog.chapters.length), true);
      return;
    }

    busy = true;
    timer.start();
    previewRequest++;
    fields.disabled = true;
    close.disabled = true;
    moreSettings.setAttribute('aria-disabled', 'true');
    setStatus(() => text('preparing'));
    window.addEventListener('beforeunload', confirmLeavingDuringExport);
    try {
      let detected;
      if (preferences.exportMode === 'auto' && !manualConversion) {
        setStatus(() => text('detectingPreferences'));
        detected = await detectRangeScript(range);
        setOriginalLabel(detected);
        applyAutomaticPreferences(detected);
        setStatus(() => text('preparing'));
      }
      const script = scriptOption.value;
      const convert = await readSelectedConverter();
      const exportBook = { title: convert ? convert(title) : title, author: authorInput.value.trim(), language: languageCodes[script] };
      const setProgress = (done, total, stage = 'chapterProgress') => setStatus(() => text(stage, done, total));
      const txt = event.submitter?.value === 'txt';
      const { selection, chapterCount, extraCount } = selectChapters(catalog, range, txt ? 'txt' : 'epub');
      const interfaceLanguage = locale;
      const contentsLanguage = !txt && script === 'original'
        ? Promise.resolve(detected ?? detectRangeScript(range)).then(result => detectedLanguageCodes[result] ?? interfaceLanguage)
        : exportBook.language;
      const info = txt
        ? await exportTxt(selection, exportBook, chapterCount, extraCount, convert, setProgress, runChapterTask)
        : await exportEpub(selection, { ...exportBook, source: bookInfo.source }, convert, setProgress, {
          contentsLanguage,
          embedContents: preferences.embedContents,
          compress: preferences.compressEpub,
          synopsis: preferences.embedSynopsis ? bookInfo.synopsis : null,
          descriptionSource: bookInfo.descriptionSource,
          tags: preferences.embedTags ? bookInfo.tags : [],
          runChapterTask,
          imageConcurrency: preferences.imageConcurrency,
        });
      setStatus(() => [
        txt ? text('doneTxt') : text('doneEpub', info.images),
        !txt && text(info.coverStatus),
        info.failedChapters && text('failedChapters', info.failedChapters),
        info.failedImages && text('failedImages', info.failedImages)
      ].filter(Boolean).join(' '));
    } catch (error) {
      setStatus(() => text('exportError', error.message), true);
    } finally {
      timer.stop();
      window.removeEventListener('beforeunload', confirmLeavingDuringExport);
      fields.disabled = false;
      close.disabled = false;
      moreSettings.removeAttribute('aria-disabled');
      busy = false;
    }
  });
}
