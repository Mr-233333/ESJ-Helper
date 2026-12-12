import { classifyTextScript } from '../conversion/detect.js';
import { getOpenCCConverter } from '../conversion/opencc.js';
import { getConversionTables } from '../conversion/site.js';
import { chapterTextRuns, convertChapterText } from '../conversion/text.js';
import { defaultPreferences, observePreferenceChanges, readPreferences } from '../preferences.js';
import { rememberOriginalDetail } from './catalog.js';
import { activeSiteEncoding, observeInterfaceLanguage } from './language.js';
import { inspectChapter } from './chapter-status.js';
import { detectMappedText, observeChapterFonts } from './mapped-text.js';
import { readOriginalPage } from './original-page.js';
import { preparePageTextChanges, readNativeTextSources } from './page-text.js';

const chapterBodySelector = '.offcanvas-wrapper .forum-content';
export const chapterNavigationSelector = '.entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)';

export function chapterBookPath() {
  const bookId = /^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];
  return bookId ? `/detail/${bookId}.html` : undefined;
}

export function isNovelChapterLink(link, bookPath) {
  return Boolean(bookPath && link?.pathname === bookPath &&
    (link.origin === location.origin || (/^https?:$/.test(link.protocol) && /^(?:www\.)?esjzone\.(?:cc|one)$/.test(link.hostname))));
}

function isNovelChapter() {
  const bookPath = chapterBookPath();
  return Boolean(bookPath && [...document.querySelectorAll(`.offcanvas-wrapper ${chapterNavigationSelector}`)]
    .some(link => isNovelChapterLink(link, bookPath)));
}

function prepareTextChanges(body, original, convert) {
  const translated = convert ? original.cloneNode(true) : original;
  if (convert) convertChapterText(translated, convert);
  const liveRuns = chapterTextRuns(body);
  const outputRuns = chapterTextRuns(translated);
  if (liveRuns.length !== outputRuns.length) throw new Error('Chapter text structure changed');

  const changes = [];
  for (const [index, live] of liveRuns.entries()) {
    const output = outputRuns[index];
    if (live.length !== output.length) throw new Error('Chapter text structure changed');
    for (const [offset, node] of live.entries()) {
      const converted = output[offset];
      if (node.parentElement.localName !== converted.parentElement.localName) throw new Error('Chapter text structure changed');
      if (node.data !== converted.data) changes.push({ node, before: node.data, after: converted.data });
    }
  }
  return changes;
}

export function mountOnlineReading(pageTitle, setReadingScope, initialPreferences) {
  let preferences = defaultPreferences;
  let preferencesRevision = 0;
  let siteReady = false;
  let chapterConfirmed = false;
  let body;
  let readable = false;
  let stopFontWatch;
  let originalBody;
  let readingKey;
  let revision = 0;
  let changes = [];
  let titleKey;
  let titleTask;
  let warm;

  function converter() {
    const { readingScript, readingIdioms } = preferences;
    const key = readingScript + ':' + readingIdioms;
    if (warm?.key !== key) {
      const controller = new AbortController();
      const task = getOpenCCConverter(readingScript, readingIdioms, controller.signal);
      warm?.controller.abort();
      warm = { key, controller, task };
      task.catch(() => { if (warm?.task === task) warm = undefined; });
    }
    return warm.task;
  }

  function stopWarming() {
    warm?.controller.abort();
    warm = undefined;
  }

  function restoreText() {
    for (const { node, before, after } of changes) {
      if (node.data === after) node.data = before;
    }
    changes = [];
  }

  function getOriginalBody() {
    originalBody ||= activeSiteEncoding() === '0'
      ? Promise.resolve(body.cloneNode(true))
      : readOriginalPage().then(page => {
        const { state, body: original } = inspectChapter(page);
        if (state !== 'readable') throw new Error('Original chapter unavailable');
        return original;
      }).catch(error => {
        originalBody = undefined;
        throw error;
      });
    return originalBody;
  }

  function updateTitle() {
    const { readingScope, readingScript, readingIdioms } = preferences;
    if (readingScope !== 'site') {
      titleKey = titleTask = undefined;
      pageTitle.setConverter(undefined);
      return;
    }
    const key = `${readingScript}:${readingIdioms}`;
    if (titleKey === key) return;
    titleKey = key;
    const task = titleTask = converter();
    task.then(convert => {
      if (task === titleTask) pageTitle.setConverter(convert);
    }, () => {
      if (task !== titleTask) return;
      titleKey = titleTask = undefined;
      pageTitle.setConverter(undefined);
    });
  }

  function prewarmChapter() {
    if (siteReady || !chapterConfirmed || preferences.readingScope !== 'chapter') return;
    const { state, body: chapter } = inspectChapter(document);
    if (state === 'readable' && detectMappedText(chapter) === 'normal') void converter();
  }

  async function updateReading() {
    const { readingScope, readingMode, readingScript, readingIdioms } = preferences;
    const encoding = activeSiteEncoding();
    const protectedBody = readingScope !== 'default' && Boolean(body && (!readable || detectMappedText(body) !== 'normal'));
    const key = `${readingScope}:${readingMode}:${readingScript}:${encoding}:${readingIdioms}:${protectedBody}`;
    if (readingKey === key) return;
    readingKey = key;
    const request = ++revision;
    restoreText();
    if (readingScope === 'default' || (readingScope === 'chapter' && (!body?.isConnected || protectedBody))) return;

    try {
      if (readingScope === 'site') {
        const liveIsOriginal = encoding === '0';
        const [convert, original] = await Promise.all([
          titleTask ?? converter(),
          liveIsOriginal ? undefined : readNativeTextSources(encoding, protectedBody)
        ]);
        if (request !== revision) return;
        changes = preparePageTextChanges(document.body, convert, original?.sources,
          protectedBody || original?.preserveChapter || detectMappedText(body) !== 'normal', liveIsOriginal);
        if (liveIsOriginal && changes.length && location.pathname.startsWith('/detail/')) rememberOriginalDetail();
      } else {
        const chapter = body;
        let original, convert;
        if (readingMode === 'auto') {
          const ready = converter();
          let tables;
          [original, tables] = await Promise.all([getOriginalBody(), getConversionTables().catch(() => undefined)]);
          if (request !== revision || !tables || detectMappedText(original) !== 'normal' || detectMappedText(chapter) !== 'normal') return;
          const detected = classifyTextScript(original.textContent, tables);
          if (detected !== 'originalSimplified' && detected !== 'originalTraditional') return;
          const originalScript = detected === 'originalSimplified' ? 'simplified' : 'traditional';
          if (originalScript !== readingScript) convert = await ready;
        } else {
          [original, convert] = await Promise.all([getOriginalBody(), converter()]);
        }
        if (request !== revision || !chapter.isConnected || detectMappedText(original) !== 'normal' || detectMappedText(chapter) !== 'normal') return;
        changes = prepareTextChanges(chapter, original, convert);
      }
      for (const { node, after } of changes) node.data = after;
    } catch (error) {
      if (request !== revision) return;
      readingKey = undefined;
      console.warn('ESJ Helper: online reading conversion unavailable', error);
    }
  }

  function applyPreferences(next) {
    if (next.readingScope === 'default' || next.readingScript !== preferences.readingScript ||
        next.readingIdioms !== preferences.readingIdioms || next.readingScope !== preferences.readingScope) stopWarming();
    preferences = next;
    setReadingScope?.(preferences.readingScope);
    updateTitle();
    refreshStructure();
  }

  async function refreshPreferences(result = readPreferences()) {
    const request = ++preferencesRevision;
    const next = await result;
    if (request === preferencesRevision) applyPreferences(next);
  }

  function refreshStructure() {
    if (!siteReady) {
      prewarmChapter();
      return;
    }
    const isChapter = preferences.readingScope === 'site' ||
      (preferences.readingScope === 'chapter' && (chapterConfirmed || isNovelChapter()));
    const chapter = isChapter ? document.querySelector(chapterBodySelector) : null;
    const nextReadable = Boolean(chapter && inspectChapter(document).state === 'readable');
    if (chapter !== body || nextReadable !== readable) {
      if (chapter !== body) {
        stopFontWatch?.();
        stopFontWatch = chapter && observeChapterFonts(chapter, refreshStructure);
      }
      body = chapter;
      readable = nextReadable;
      originalBody = undefined;
      readingKey = undefined;
    }
    void updateReading();
  }

  // 先还原助手改过的文字，让原生齿轮处理页面。
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.customizer-text-switch > .trans[data-encode]') || preferences.readingScope === 'default') return;
    revision++;
    readingKey = undefined;
    restoreText();
    setTimeout(() => {
      updateTitle();
      refreshStructure();
    }, 0);
  }, true);
  observeInterfaceLanguage(refreshStructure);
  observePreferenceChanges(next => {
    preferencesRevision++;
    applyPreferences(next);
  });
  window.addEventListener('pagehide', () => {
    stopWarming();
    revision++;
    readingKey = titleTask = titleKey = undefined;
  });
  window.addEventListener('online', () => {
    updateTitle();
    refreshStructure();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) void refreshPreferences();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refreshPreferences();
  });
  void refreshPreferences(initialPreferences);
  return {
    hasSiteConversion: () => preferences.readingScope === 'site' && changes.length > 0,
    confirmChapter() {
      chapterConfirmed = true;
      refreshStructure();
    },
    refreshStructure,
    start() {
      siteReady = true;
      refreshStructure();
    }
  };
}
