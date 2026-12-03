import { classifyTextScript } from '../conversion/detect.js';
import { getOpenCCConverter, loadOpenCC } from '../conversion/opencc.js';
import { getConversionTables } from '../conversion/site.js';
import { chapterTextRuns, convertChapterText } from '../conversion/text.js';
import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';
import { defaultPreferences, observePreferenceChanges, readPreferences } from '../preferences.js';
import { activeSiteEncoding, observeInterfaceLanguage } from './language.js';
import { hasMappedChapter, preparePageTextChanges, readNativeTextSources } from './page-text.js';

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

async function fetchOriginalPage() {
  const url = new URL(location.pathname + location.search, location.origin);
  return readResponse(url, { credentials: 'same-origin' }, SAMPLE_TIMEOUT, async response => {
    if (response.url && new URL(response.url).pathname !== url.pathname) throw new Error('Unexpected page URL');
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  });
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
  let originalPage;
  let originalBody;
  let readingKey;
  let revision = 0;
  let changes = [];
  let titleKey;
  let titleTask;

  function restoreText() {
    for (const { node, before, after } of changes) {
      if (node.data === after) node.data = before;
    }
    changes = [];
  }

  function getOriginalPage() {
    originalPage ||= fetchOriginalPage().catch(error => {
      originalPage = undefined;
      throw error;
    });
    return originalPage;
  }

  function getOriginalBody() {
    originalBody ||= activeSiteEncoding() === '0'
      ? Promise.resolve(body.cloneNode(true))
      : getOriginalPage().then(page => {
        const original = page.querySelector(chapterBodySelector);
        if (!original || original.querySelector('#oops')) throw new Error('Original chapter unavailable');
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
    const task = titleTask = getOpenCCConverter(readingScript, readingIdioms);
    task.then(convert => {
      if (task === titleTask) pageTitle.setConverter(convert);
    }, () => {
      if (task !== titleTask) return;
      titleKey = titleTask = undefined;
      pageTitle.setConverter(undefined);
    });
  }

  function prewarmChapter() {
    if (siteReady || !chapterConfirmed || preferences.readingScope !== 'chapter' || preferences.readingMode !== 'override') return;
    const chapter = document.querySelector(chapterBodySelector);
    if (chapter && !chapter.querySelector('#oops') && !hasMappedChapter(chapter)) void loadOpenCC().catch(() => {});
  }

  async function updateReading() {
    const { readingScope, readingMode, readingScript, readingIdioms } = preferences;
    const encoding = activeSiteEncoding();
    const mapped = readingScope !== 'default' && hasMappedChapter(body);
    const key = `${readingScope}:${readingMode}:${readingScript}:${encoding}:${readingIdioms}:${mapped}`;
    if (readingKey === key) return;
    readingKey = key;
    const request = ++revision;
    restoreText();
    if (readingScope === 'default' || (readingScope === 'chapter' && (!body?.isConnected || mapped))) return;

    try {
      if (readingScope === 'site') {
        const [convert, sources] = await Promise.all([
          titleTask ?? getOpenCCConverter(readingScript, readingIdioms),
          readNativeTextSources(getOriginalPage, encoding, mapped).catch(() => undefined)
        ]);
        if (request !== revision) return;
        changes = preparePageTextChanges(document.body, convert, sources, mapped || hasMappedChapter(body));
      } else {
        const chapter = body;
        let original, convert;
        if (readingMode === 'auto') {
          let tables;
          [original, tables] = await Promise.all([getOriginalBody(), getConversionTables().catch(() => undefined)]);
          if (request !== revision || !tables || hasMappedChapter(original) || hasMappedChapter(chapter)) return;
          const detected = classifyTextScript(original.textContent, tables);
          if (detected !== 'originalSimplified' && detected !== 'originalTraditional') return;
          const originalScript = detected === 'originalSimplified' ? 'simplified' : 'traditional';
          if (originalScript !== readingScript) convert = await getOpenCCConverter(readingScript, readingIdioms);
        } else {
          [original, convert] = await Promise.all([getOriginalBody(), getOpenCCConverter(readingScript, readingIdioms)]);
        }
        if (request !== revision || !chapter.isConnected || hasMappedChapter(original) || hasMappedChapter(chapter)) return;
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
    const nextBody = chapter?.querySelector('#oops') ? null : chapter;
    if (nextBody !== body) {
      body = nextBody;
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
    if (preferences.readingScope === 'site') {
      titleKey = titleTask = undefined;
      pageTitle.setConverter(undefined);
    }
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
  window.addEventListener('pageshow', event => {
    if (event.persisted) void refreshPreferences();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refreshPreferences();
  });
  void refreshPreferences(initialPreferences);
  return {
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
