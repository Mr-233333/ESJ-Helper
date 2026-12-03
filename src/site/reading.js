import { detectTextScript } from '../conversion/detect.js';
import { getOpenCCConverter } from '../conversion/opencc.js';
import { chapterTextRuns, convertChapterText } from '../conversion/text.js';
import { readResponse, SAMPLE_TIMEOUT } from '../platform/request.js';
import { defaultPreferences, observePreferenceChanges, readPreferences } from '../preferences.js';
import { activeSiteEncoding, observeInterfaceLanguage } from './language.js';
import { preparePageTextChanges, readNativeTextSources } from './page-text.js';

const chapterBodySelector = '.offcanvas-wrapper .forum-content';
const socialShortcut = '.discord, .qq, a[href*="discord.gg/"], a[href*="discord.com/invite/"], a[href*="qq.com/"], a[href^="mqqapi:"]';

export function markSocialShortcuts(toolbar) {
  for (const item of toolbar.children) {
    if (item.matches(socialShortcut) || item.querySelector(':scope > a')?.matches(socialShortcut)) {
      item.classList.add('esj-community-shortcut');
    }
  }
}

function isNovelChapter() {
  const bookId = /^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];
  const book = document.querySelector('.offcanvas-wrapper .entry-navigation a.view-all[href]');
  return Boolean(bookId && book?.pathname === `/detail/${bookId}.html`);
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

export function mountOnlineReading(pageTitle, setReadingScope) {
  const css = document.createElement('style');
  css.textContent = `
    body.esj-hide-novel-comments > .offcanvas-wrapper :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ),
    body.esj-hide-community-shortcuts .navbar .toolbar .esj-community-shortcut {
      display: none !important;
    }
  `;
  document.head.append(css);

  let preferences = defaultPreferences;
  let body;
  let originalPage;
  let originalBody;
  let readingKey;
  let revision = 0;
  let changes = [];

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

  async function updateReading() {
    const { readingScope, readingMode, readingScript, readingIdioms } = preferences;
    const encoding = activeSiteEncoding();
    const key = `${readingScope}:${readingMode}:${readingScript}:${encoding}:${readingIdioms}`;
    if (readingKey === key) return;
    readingKey = key;
    const request = ++revision;
    restoreText();
    if (readingScope !== 'site') pageTitle.setConverter(undefined);
    if (readingScope === 'default' || (readingScope === 'chapter' && !body?.isConnected)) return;

    try {
      if (readingScope === 'site') {
        const [convert, sources] = await Promise.all([
          getOpenCCConverter(readingScript, readingIdioms),
          readNativeTextSources(getOriginalPage, encoding).catch(() => undefined)
        ]);
        if (request !== revision) return;
        changes = preparePageTextChanges(document.body, convert, sources);
        pageTitle.setConverter(convert);
      } else {
        const chapter = body;
        const original = await getOriginalBody();
        if (request !== revision) return;
        let needsConversion = true;
        if (readingMode === 'auto') {
          const detected = await detectTextScript(original.textContent);
          if (request !== revision || !['originalSimplified', 'originalTraditional'].includes(detected)) return;
          const originalScript = detected === 'originalSimplified' ? 'simplified' : 'traditional';
          needsConversion = originalScript !== readingScript;
        }
        const convert = needsConversion ? await getOpenCCConverter(readingScript, readingIdioms) : null;
        if (request !== revision || !chapter.isConnected) return;
        changes = prepareTextChanges(chapter, original, convert);
      }
      for (const { node, after } of changes) node.data = after;
    } catch (error) {
      if (request !== revision) return;
      readingKey = undefined;
      pageTitle.setConverter(undefined);
      console.warn('ESJ Helper: online reading conversion unavailable', error);
    }
  }

  async function refreshPreferences() {
    preferences = await readPreferences();
    setReadingScope?.(preferences.readingScope);
    document.body.classList.toggle('esj-hide-community-shortcuts', preferences.hideSocialIcons);
    refreshStructure();
  }

  function refreshStructure() {
    const isChapter = isNovelChapter();
    const chapter = isChapter ? document.querySelector(chapterBodySelector) : null;
    const nextBody = chapter?.querySelector('#oops') ? null : chapter;
    if (nextBody !== body) {
      body = nextBody;
      originalBody = undefined;
      readingKey = undefined;
    }
    const hasNovelComments = isChapter || Boolean(document.querySelector('.offcanvas-wrapper .book-detail'));
    document.body.classList.toggle('esj-hide-novel-comments', hasNovelComments && preferences.hideComments);
    void updateReading();
  }

  // 先还原助手改过的文字，让原生齿轮处理页面。
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.customizer-text-switch > .trans[data-encode]') || preferences.readingScope === 'default') return;
    revision++;
    readingKey = undefined;
    restoreText();
    setTimeout(updateReading, 0);
  }, true);
  observeInterfaceLanguage(updateReading);
  observePreferenceChanges(refreshPreferences);
  window.addEventListener('pageshow', refreshPreferences);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refreshPreferences();
  });
  void refreshPreferences();
  return refreshStructure;
}
