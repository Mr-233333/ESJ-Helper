import assert from 'node:assert/strict';
import { accessIssue, guestBook, guestHost } from './mirrors.mjs';
import { exportFile, observeRelevantRequests, probeCompanionChapter, readFixedCatalog, resumeDownloadSettings, selectRange } from './online-download.mjs';
import { inspectOnlineQuality, readQualitySources } from './file-quality.mjs';
import { conclusion } from './report-contract.mjs';
import { stableChapters, stableOnlineCases } from './stable-cases.mjs';

const settingsHash = '#esj-helper-settings-view';
const settingsSelector = '#esj-helper-settings-page';
const chapters = stableChapters.map(chapter => chapter.path);
const bookPath = guestBook.detail;

class SiteBlocked extends Error {}

export async function stableJourney(root, context, { page, dialog, reference, directory, deadline, measure, converter }) {
  const checks = [];
  const requests = [];
  const exports = [];
  const probes = [];
  const run = (id, action) => measure(id, stableOnlineCases[id], async entry => {
    try { return await action(entry); }
    catch (error) {
      if (error instanceof SiteBlocked) return { status: 'BLOCKED', reason: error.message };
      throw error;
    }
  }, checks);
  const skip = reason => ({ status: 'SKIP', reason });
  let body;
  let raw;
  const limits = { budget: Math.max(1, Math.min(60_000, Math.floor(deadline - performance.now()))) };
  const preflight = await run('SL01', async entry => {
    assert(await readFixedCatalog(page, stableChapters), 'The six pinned chapters are no longer a contiguous live selection');
    // The same first response already passed BG01 identity and readability checks.
    assert.equal(new URL(reference.chapters[0].url).pathname, chapters[0]);
    raw = reference.chapters;
    for (const chapter of stableChapters.slice(1)) {
      const { html, ...observed } = await probeCompanionChapter(page, limits.budget, chapter);
      probes.push(observed);
      if (!observed.expectedContent || new URL(observed.finalUrl).hostname !== guestHost) {
        throw new SiteBlocked(observed.reason ?? 'The fixed public chapter was unavailable');
      }
      raw.push({ html, url: observed.finalUrl, source: true });
    }
    body = { detail: reference.detail, source: reference.source, chapters: raw };
    const prepared = await readQualitySources(page, body, chapters, true);
    assert(prepared.book.groups[1].length && prepared.book.groups.at(-1).length &&
      prepared.book.groups[1][0].index !== prepared.book.groups.at(-1)[0].index,
    'The EPUB selection no longer spans the two distinct catalog sections');
    assert(prepared.sources.chapters.slice(1).some(chapter => chapter.images.length),
      'The cross-section sample no longer contains a real illustration');
    entry.details = { chapters: chapters.length, probes };
  });

  observeRelevantRequests(page, requests, new Set(chapters));
  async function exportRange(entry, offset, settings) {
    const selectedPaths = chapters.slice(offset);
    const selectedReference = { ...body, chapters: raw.slice(offset) };
    const prepared = await readQualitySources(page, selectedReference, selectedPaths, true);
    const catalog = await readFixedCatalog(page, stableChapters.slice(offset));
    assert(catalog, 'The pinned export range is missing from the dialog catalog');
    const range = await selectRange(dialog, catalog);
    selectedReference.titles = range.titles;
    const cover = await context.trackCover(page, reference.detail, { detailPath: bookPath,
      illustrations: prepared.sources.chapters.flatMap(chapter => chapter.images) });
    const convert = await converter(page, settings);
    const result = await exportFile(page, dialog, settings.format, directory, { requests, exports }, deadline,
      { settings, expectedTitle: convert(prepared.book.title), stem: entry.id });
    entry.details = { range: [range.start, range.end], export: result.attempt, quality: [] };
    if (result.attempt.blocked) throw new SiteBlocked(result.attempt.blocked);
    const quality = entry.details.quality;
    await inspectOnlineQuality(root, (id, name, action) => measure(id, name, action, quality), {
      [settings.format]: result.path, page, prepared, reference: selectedReference, cover,
      selection: { chapters: selectedPaths, count: selectedPaths.length },
      coverStatus: result.attempt.ui.coverStatus,
      profile: { convert, language: settings.script === 'original' ? 'zh' : 'zh-Hans', traditionalContents: false },
    });
    assert(result.attempt.bytes > 0 && result.attempt.filename !== 'unexpected filename', 'Wrong or empty exported file');
    assert(result.attempt.ui.started && result.attempt.ui.reset && result.attempt.ui.terminal &&
      result.attempt.ui.completed && !result.attempt.ui.chaptersFailed &&
      result.attempt.ui.progress.some(([done, total]) => done === total && total === selectedPaths.length),
    'The selected task did not reset, report its own chapter count and finish');
    if (settings.format === 'epub' && conclusion(quality) === 'PASS') {
      assert.equal(quality.find(row => row.id === 'Q03').details.coverStatus, 'included', 'Stable EPUB did not include its real cover');
      assert(quality.find(row => row.id === 'Q04').details.illustrations.length, 'Stable EPUB did not verify a real illustration');
    }
    if (conclusion(quality) === 'PASS') {
      await resumeDownloadSettings(dialog, { requireReturn: true });
      for (const format of ['txt', 'epub']) {
        const button = dialog.locator(`button[value=${format}]`);
        await button.waitFor({ state: 'visible' });
        assert(await button.isEnabled(), `${format.toUpperCase()} did not recover after ${settings.format.toUpperCase()}`);
      }
      assert.equal(await dialog.locator('[name=start]').inputValue(), String(range.start), 'Start chapter was lost on return');
      assert.equal(await dialog.locator('[name=end]').inputValue(), String(range.end), 'End chapter was lost on return');
      assert.equal(await dialog.locator('[name=script]').inputValue(), settings.script, 'Language was lost on return');
      if (settings.engine) assert(await dialog.locator(`[name=engine][value=${settings.engine}]`).isChecked(), 'Conversion engine was lost on return');
      if (settings.engine === 'opencc') {
        assert.equal(await dialog.locator('[name=idioms]').isChecked(), settings.idioms, 'Regional idioms setting was lost on return');
      }
      assert(await dialog.locator('[role=timer]').isHidden(), 'Elapsed timer did not clear on return');
      entry.details.restoredSettings = true;
    }
    return { status: conclusion(quality), reason: quality.filter(row => row.status !== 'PASS')
      .map(row => row.id + ' ' + row.reason).join(' · ') || undefined };
  }

  const first = await run('SL02', entry => preflight.status === 'PASS'
    ? exportRange(entry, 0, { format: 'txt', script: 'original', idioms: false }) : skip('SL01 did not pass'));
  const second = await run('SL03', async entry => {
    if (preflight.status !== 'PASS' || first.status !== 'PASS') return skip('SL01 and SL02 must pass before the second export');
    return exportRange(entry, 1, { format: 'epub', script: 'simplified', engine: 'opencc', idioms: true });
  });

  if (second.status !== 'PASS') {
    await run('SL04', () => skip('The live source and export dialog must be verified first'));
    await run('SL05', () => skip('SL04 did not establish a working reading session'));
  } else {
    await verifyStableReading(page, dialog, raw.slice(1, 3).map(chapter => chapter.html), converter, run);
  }
  return checks;
}

export async function verifyStableReading(page, dialog, originals, converter, run) {
  let reader;
  const reading = await run('SL04', async () => {
    await dialog.locator('.esj-close').click();
    const prefs = await openSettings(page);
    await prefs.locator('[aria-controls="esj-reading-panel"]').click();
    await prefs.locator('input[name=readingScope][value=chapter]').check();
    await prefs.locator('input[name=readingMode][value=override]').check();
    await prefs.locator('select[name=readingScript]').selectOption('simplified');
    await prefs.locator('input[name=hideComments]').check();
    await assertSaved(page);
    await page.evaluate(() => { location.hash = ''; });
    await prefs.waitFor({ state: 'hidden' });

    const convert = await converter(page, { script: 'simplified', engine: 'opencc', idioms: false });
    const examples = await page.evaluate(inputs => inputs.map(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return [...doc.querySelectorAll('.forum-content p')].flatMap((p, index) =>
        [...p.childNodes].flatMap((node, position) => node.nodeType === Node.TEXT_NODE &&
          (!node.previousSibling || node.previousSibling.localName === 'br') &&
          (!node.nextSibling || node.nextSibling.localName === 'br') && node.data.trim().length >= 10
          ? [{ index, position, text: node.data }] : []));
    }), originals);
    const sentences = examples.map(alternatives => {
      const sample = alternatives.find(item => convert(item.text) !== item.text);
      assert(sample, 'The reading sample contains no comparable text that changes script');
      return { index: sample.index, position: sample.position, expected: convert(sample.text) };
    });
    reader = {
      chapter: await openFromCatalog(page, chapters[1]),
      sentences,
    };
    return checkReadingHistory(reader, chapters.slice(1, 3));
  });

  await run('SL05', async () => {
    if (reading.status !== 'PASS') return { status: 'SKIP', reason: 'SL04 did not establish a working reading session' };
    const tab = reader.chapter;
    const response = await navigation(() => tab.reload({ waitUntil: 'commit', timeout: 60_000 }), 'Refreshing the chapter');
    checkResponse(response);
    await checkPage(tab, chapters[2]);
    await assertReading(tab, reader.sentences[1]);
    await assertSaved(tab);
    const bookLink = tab.locator('.entry-navigation a.view-all[href="' + bookPath + '"]').first();
    const address = await bookLink.evaluate(link => link.href);
    checkResponse(await navigation(() => tab.goto(address, { waitUntil: 'commit', timeout: 60_000 }), 'Returning to the book'));
    await checkPage(tab, bookPath);
    await assertSaved(tab);
    await (await openSettings(tab)).locator('[name=hideComments]:checked').waitFor();
    assert(await tab.locator(settingsSelector + ' [name=readingScope][value=chapter]').isChecked(), 'Reading scope did not survive returning to the book');
    await tab.evaluate(() => { location.hash = ''; });
    await tab.locator(settingsSelector).waitFor({ state: 'hidden' });
    await tab.locator('#esj-download-trigger').waitFor();
  });
  await reader?.chapter.close();
}

async function openSettings(page) {
  await page.evaluate(hash => { location.hash = hash; }, settingsHash);
  const settings = page.locator(settingsSelector);
  await settings.locator('[aria-controls="esj-blocking-panel"]:enabled').click();
  await settings.locator('[name=hideComments]:enabled').waitFor();
  return settings;
}

async function assertSaved(page) {
  await page.waitForFunction(async () => {
    const value = JSON.parse(await window.GM.getValue('esj-helper-preferences', 'null'));
    return value?.hideComments && value.readingScope === 'chapter' && value.readingMode === 'override' &&
      value.readingScript === 'simplified';
  });
}

async function navigation(action, phase = 'Loading the public chapter') {
  try { return await action(); }
  catch (error) {
    if (error.name === 'TimeoutError' || /net::ERR_(?:TIMED_OUT|CONNECTION_TIMED_OUT|CONNECTION_RESET|NAME_NOT_RESOLVED)/.test(error.message)) {
      throw new SiteBlocked(phase + ' timed out or failed to connect');
    }
    throw error;
  }
}

function checkResponse(response) {
  if (!response) return;
  const issue = accessIssue(response.status(), new URL(response.url()), { challenge: response.headers()['cf-mitigated'] === 'challenge' });
  if (issue) throw new SiteBlocked(issue.reason);
}

async function checkPage(page, path) {
  await navigation(() => page.waitForLoadState('domcontentloaded', { timeout: 60_000 }));
  const url = new URL(page.url());
  const issue = accessIssue(200, url, { title: await page.title() });
  if (issue) throw new SiteBlocked(issue.reason);
  assert(url.hostname === guestHost && url.pathname === path, 'Site did not navigate to the selected reading page');
}

async function openFromCatalog(book, path) {
  const link = book.locator('#chapterList a[href$="' + path + '"]').first();
  await link.evaluate(node => {
    for (let parent = node.closest('details'); parent; parent = parent.parentElement.closest('details')) parent.open = true;
  });
  await link.scrollIntoViewIfNeeded();
  const [tab] = await navigation(() => Promise.all([book.waitForEvent('popup', { timeout: 60_000 }), link.click()]));
  await checkPage(tab, path);
  return tab;
}

async function follow(page, link, path) {
  await link.waitFor({ state: 'visible' });
  const [response] = await navigation(() => Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60_000 }), link.click(),
  ]));
  checkResponse(response);
  await checkPage(page, path);
}

async function assertReading(tab, sentence) {
  await tab.locator('.forum-content').waitFor({ state: 'visible' });
  const state = await tab.evaluate(() => window.__esjInspectChapter(document).state);
  if (state !== 'readable') throw new SiteBlocked('Public reading text was unavailable (' + state + ')');
  const targets = '.offcanvas-wrapper :is(#reply, .commentEditor, .comments-section):not(.forum-content *)';
  assert(await tab.locator(targets).count(), 'The reading sample no longer exposes comments or a reply form');
  await tab.locator('html.esj-hide-novel-comments .offcanvas-wrapper.esj-novel-comments').waitFor({ state: 'attached' });
  await tab.waitForFunction(selector => [...document.querySelectorAll(selector)]
    .every(node => getComputedStyle(node).display === 'none'), targets);
  await tab.waitForFunction(({ index, position, expected }) =>
    document.querySelectorAll('.forum-content p')[index]?.childNodes[position]?.data === expected, sentence, { timeout: 12_000 });
}

async function checkReadingHistory({ chapter, sentences }, [first, second]) {
  await assertReading(chapter, sentences[0]);
  await follow(chapter, chapter.locator('.entry-navigation a.btn-next[href$="' + second + '"]:visible').first(), second);
  await assertReading(chapter, sentences[1]);
  checkResponse(await navigation(() => chapter.goBack({ waitUntil: 'domcontentloaded', timeout: 60_000 })));
  await checkPage(chapter, first);
  await assertReading(chapter, sentences[0]);
  checkResponse(await navigation(() => chapter.goForward({ waitUntil: 'domcontentloaded', timeout: 60_000 })));
  await checkPage(chapter, second);
  await assertReading(chapter, sentences[1]);
}
