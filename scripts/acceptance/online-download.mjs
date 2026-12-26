import { openccData } from '../../src/platform/data-sources.js';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { assertCandidateMount, dialogSelector } from './browser-session.mjs';
import { assertTxtChapterOrder, openEpub, readBomTxt } from './download-files.mjs';
import { accessIssue, downloadChapters, guestBook, mirrorOf, publicAddress } from './mirrors.mjs';

const fixedPaths = new Set(downloadChapters.map(chapter => chapter.path));
const elapsedFormat = /^(?:(\d+)h(\d{2})m(\d{2})|(\d+)m(\d{2})|(\d+))s$/;
export const exportBudgetMs = 60_000;

// Only reuse this page's verified GET responses. Reader navigations stay live.
export async function reuseChapters(page, reference, pending = []) {
  await page.route(/\/forum\/\d+\/\d+\.html(?:[?#].*)?$/, route => {
    const req = route.request();
    const match = reference.chapters.find(ch => ch.html && ch.url === req.url());
    if (req.method() !== 'GET') return route.abort();
    if (match && req.resourceType() === 'fetch') {
      return route.fulfill({ contentType:'text/html; charset=utf-8', body:match.html });
    }
    if (match || pending.some(ch => req.url() === new URL(ch.path, reference.source).href)) return route.continue();
    return route.abort();
  });
}

export async function probeCompanionChapter(page, budget, chapter = downloadChapters[1]) {
  const result = await page.evaluate(async ({ bookTitle, chapter, budget }) => {
    const url = new URL(chapter.path, location.origin);
    const start = performance.now();
    const details = { url: url.href, finalUrl: null, httpStatus: null, expectedContent: false };
    const finish = extra => ({ ...details, ...extra, durationMs: Math.round(performance.now() - start) });
    try {
      const response = await fetch(url, { credentials: 'same-origin', signal: AbortSignal.timeout(budget) });
      const final = new URL(response.url);
      details.httpStatus = response.status;
      details.finalUrl = final.origin + final.pathname;
      if (!response.ok || response.headers.get('cf-mitigated') === 'challenge') {
        return finish({ challenge: response.headers.get('cf-mitigated') === 'challenge', reason: 'Public chapter returned HTTP ' + response.status });
      }
      if (final.protocol !== 'https:' || final.pathname !== chapter.path) {
        return finish({ reason: 'Public chapter redirected to a different page' });
      }
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const { state, body } = window.__esjInspectChapter(doc, { status: response.status, url: final.href });
      if (state !== 'readable') return finish({ code: state, reason: 'Expected public chapter was unavailable (' + state + ')' });
      const titleMatches = doc.title.includes(bookTitle) && new RegExp(chapter.title).test(doc.title);
      const letters = body?.textContent.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
      return titleMatches && letters >= 100
        ? finish({ expectedContent: true, html }) : finish({ reason: 'Expected public chapter title or readable body was unavailable' });
    } catch (error) {
      return finish(error.name === 'TimeoutError' ? { code: 'timeout', reason: 'Public chapter request timed out' }
        : { code: 'request-error', reason: 'Public chapter request failed' });
    }
  }, { bookTitle: guestBook.title, budget,
    chapter: { path: chapter.path, title: chapter.title.source },
  });
  if (result.httpStatus && !result.expectedContent) {
    Object.assign(result, accessIssue(result.httpStatus, new URL(result.finalUrl), result));
  }
  return result;
}

export function observeRelevantRequests(page, records, chapterPaths = fixedPaths) {
  const requests = new Map();
  page.on('request', request => {
    const url = new URL(request.url());
    const from = request.redirectedFrom();
    const previous = from && requests.get(from);
    const fixedChapter = mirrorOf(url.hostname) && chapterPaths.has(url.pathname);
    const opencc = openccData.sources.includes(url.href);
    if (!previous && !fixedChapter && !opencc) return;
    const record = { target: previous?.target ?? (opencc ? 'OpenCC' : url.pathname), url: publicAddress(url) };
    requests.set(request, record);
    records.push(record);
  });
  page.on('response', response => {
    const record = requests.get(response.request());
    if (!record) return;
    const url = new URL(response.url());
    record.httpStatus = response.status();
    // Redirects only indicate a restriction once the final response is known.
    if (record.httpStatus >= 300 && record.httpStatus < 400) return;
    const issue = accessIssue(record.httpStatus, url, { challenge: response.headers()['cf-mitigated'] === 'challenge' });
    if (issue) record.blocked = issue.reason;
  });
  page.on('requestfailed', request => {
    const record = requests.get(request);
    if (!record) return;
    record.finished = true;
    const error = request.failure()?.errorText;
    if (/^net::ERR_(?:TIMED_OUT|CONNECTION_TIMED_OUT|CONNECTION_RESET|NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|PROXY_CONNECTION_FAILED)$/.test(error)) {
      record.blocked = error;
    }
  });
  page.on('requestfinished', request => {
    const record = requests.get(request);
    if (record) record.finished = true;
  });
}

function externalFailure(records, { chaptersFailed, openccError, started, terminal }) {
  const targets = new Map(records.map(record => [record.target, record]));
  for (const record of targets.values()) {
    if (!record.blocked) continue;
    if (record.target === 'OpenCC' ? openccError : chaptersFailed) return record.blocked;
  }
  if (started && !terminal && [...targets.values()].some(record => !record.finished)) {
    return 'A selected chapter or OpenCC request was still pending when the export wait ended';
  }
}

function assertNoHelperErrors(evidence) {
  assert(!evidence.errors.some(error => error.source === 'ESJ Helper' &&
    evidence.acceptedAttempt === error.attempt),
  'Uncaught error from the actual Alpha candidate');
}

export async function readFixedCatalog(page, chapters = downloadChapters) {
  const catalog = await page.locator('#chapterList a[href*="/forum/"]').evaluateAll(links => links
    .map(link => ({ path: link.pathname, title: link.textContent.trim() || link.dataset.title?.trim() }))
    .filter(link => link.title));
  const positions = chapters.map(chapter => catalog.findIndex(entry => entry.path === chapter.path));
  if (!positions.every((position, index) => position >= 0 && (index === 0 || position === positions[index - 1] + 1))) return;
  const titles = positions.map(position => catalog[position].title);
  if (!titles.every(title => catalog.filter(entry => entry.title === title).length === 1)) return;
  return { positions, titles, catalogLength: catalog.length };
}

export async function resumeDownloadSettings(dialog, { requireReturn = false } = {}) {
  const result = dialog.locator('.esj-progress-area[data-expanded]');
  const back = result.locator('[data-return-download]');
  if (requireReturn || await back.isVisible()) await back.click();
  await result.waitFor({ state: 'hidden' });
  await dialog.locator('form:not([data-original-pending]) fieldset:not([disabled])').waitFor();
}

export async function selectRange(dialog, { positions, titles, catalogLength }) {
  await resumeDownloadSettings(dialog);
  const from = dialog.locator('[name=start]');
  const to = dialog.locator('[name=end]');
  const maximum = Number(await to.getAttribute('max'));
  const desired = titles.length === 1 ? '「' + titles[0] + '」' : '「' + titles[0] + '」至「' + titles.at(-1) + '」';
  if (titles.length === 1) assert(maximum > 1, 'A single-entry catalog cannot be selected without exporting the full book');
  // Catalog-only entries can shift the range by the difference between the lists.
  const earliest = Math.max(1, positions[0] + 1 - Math.max(0, catalogLength - maximum));
  for (let start = Math.min(positions[0] + 1, maximum - titles.length + 1); start >= earliest; start--) {
    const end = start + titles.length - 1;
    await from.fill(String(start));
    await to.fill(String(end));
    if ((await dialog.locator('#esj-range-preview').textContent()).trim() === desired) {
      return { start, end, titles };
    }
  }
  throw new Error('No valid range preview matched the selected public chapters');
}

async function configureExport(dialog, { script: mode, engine: engineName, idioms: withIdioms }) {
  await resumeDownloadSettings(dialog);
  const script = dialog.locator('[name=script]');
  await script.selectOption(mode);
  assert.equal(await script.inputValue(), mode, 'Requested export language was not selected');
  if (mode !== 'original') {
    const engine = dialog.locator(`[name=engine][value="${engineName}"]`);
    await engine.check();
    assert(await engine.isChecked(), 'Requested conversion engine was not selected');
    if (engineName === 'opencc') {
      const idioms = dialog.locator('[name=idioms]');
      await idioms.setChecked(withIdioms);
      assert.equal(await idioms.isChecked(), withIdioms, 'Requested regional idioms setting was not selected');
    }
  }
}

function monitorExport(dialog, format) {
  return dialog.evaluate((node, format) => {
    window.__esjExportObserver?.disconnect();
    const status = node.querySelector('.esj-status');
    const timer = node.querySelector('[role=timer]');
    const close = node.querySelector('.esj-close');
    const state = window.__esjExportState = { started: false, reset: false, terminal: false, completed: false, progress: [] };
    let startedAt;

    function update() {
      const busy = close.disabled;
      const message = status.textContent;
      if (busy) {
        startedAt ??= performance.now();
        state.started = true;
        state.reset ||= !timer.hidden && /^(?:0s|00:00)$/.test(timer.textContent);
      }
      if (!state.started) return;
      const steps = /正在下[載载]章[節节](?:（已[處处]理)?\s*(\d+)\s*\/\s*(\d+)/.exec(message);
      if (steps) {
        const entry = steps.slice(1).map(Number);
        const last = state.progress.at(-1);
        if (!last || last[0] !== entry[0] || last[1] !== entry[1]) state.progress.push(entry);
      }
      state.elapsed = timer.hidden ? null : timer.textContent;
      state.completed = new RegExp('^' + format.toUpperCase() + ' 已[匯导]出').test(message);
      const details = node.querySelector('.esj-details[data-expanded]');
      state.chaptersFailed = Boolean(details?.querySelector('[data-result=chapters] .esj-warning'));
      if (!busy) state.completed &&= Boolean(details?.querySelector('[data-result=chapters]') &&
        details.querySelector('[data-result=conversion]') && node.querySelector('.esj-size')?.textContent);
      state.openccError = /(?:無法載入|无法加载) OpenCC/.test(message);
      state.error = status.hasAttribute('data-error');
      const art = details?.querySelector('[data-result=artwork]')?.textContent ?? '';
      state.coverStatus = /封面 1 [張张]/.test(art) ? 'included' :
        /封面失[敗败]/.test(art) ? 'download-failed' :
          details?.dataset.cover === 'coverMissing' ? 'not-offered' : undefined;
      if (!busy) state.durationMs ??= Math.round(performance.now() - startedAt);
      state.terminal = !busy;
    }

    window.__esjExportObserver = new MutationObserver(update);
    window.__esjExportObserver.observe(node, { subtree: true, childList: true, attributes: true, characterData: true });
  }, format);
}

export async function exportFile(page, dialog, format, directory, evidence, deadline, options = {}) {
  const { settings = format === 'txt' ? { script: 'original' } :
    { script: 'simplified', engine: 'opencc', idioms: true },
    expectedTitle = guestBook.title, stem = 'export' } = options;
  const start = performance.now();
  const remaining = () => Math.max(1, Math.floor(Math.min(deadline, start + exportBudgetMs) - performance.now()));
  const requestStart = evidence.requests.length;
  const attempt = { format, mode: settings.script === 'original' ? 'original' :
    [settings.script, settings.engine === 'opencc' ? 'OpenCC' : 'default', settings.idioms ? 'idioms' : null].filter(Boolean).join(' / ') };
  evidence.exports.push(attempt);
  const received = [];
  const onDownload = download => received.push(download);
  page.on('download', onDownload);
  try {
    await configureExport(dialog, settings);
    await monitorExport(dialog, format);
    await dialog.locator('button[value="' + format + '"]').click();
    try {
      await page.waitForFunction(() => window.__esjExportState?.terminal, null,
        { timeout: remaining() });
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
    }
    attempt.ui = await page.evaluate(() => window.__esjExportState);
    const ui = attempt.ui;
    attempt.blocked = externalFailure(evidence.requests.slice(requestStart), ui);
    if (attempt.blocked) return { attempt };
    assert(ui.terminal && ui.completed && !ui.error, format.toUpperCase() + ' did not reach successful completion');
    // The completion message may appear immediately before Chromium emits the event.
    if (!received.length) await page.waitForEvent('download', { timeout: Math.min(2200, remaining()) }).catch(() => {});
    assert.equal(received.length, 1, 'Expected a single actual ' + format.toUpperCase() + ' download');
    const download = received[0];
    assert(await download.failure() === null, 'Chromium could not save the download');
    const path = join(directory, stem + '.' + format);
    await download.saveAs(path);
    attempt.filename = download.suggestedFilename() === expectedTitle.replace(/[\x00-\x1f\\/:*?"<>|]/g, '_') + '.' + format
      ? download.suggestedFilename() : 'unexpected filename';
    attempt.bytes = (await stat(path)).size;
    if (options.settings && ui.chaptersFailed) throw new Error('The candidate reported a chapter download failure');
    return { attempt, path };
  } finally {
    attempt.durationMs = Math.round(performance.now() - start);
    page.off('download', onDownload);
    await page.evaluate(() => window.__esjExportObserver?.disconnect());
  }
}

async function epubSections(page, epub) {
  const files = epub.entries.filter(name => /^OEBPS\/chapter\d+\.xhtml$/.test(name));
  const sections = files.map(name => epub.entry(name).toString());
  return page.evaluate(({ sections, manifest, container }) => {
    const parse = xml => {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error('Invalid XML in the EPUB package or chapter');
      return doc;
    };
    const packageDoc = parse(manifest);
    const rootfile = parse(container).querySelector('rootfile')?.getAttribute('full-path');
    const titles = packageDoc.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'title');
    return {
      title: titles[0]?.textContent,
      rootfile,
      spine: [...packageDoc.querySelectorAll('spine > itemref')].map(node => node.getAttribute('idref')).filter(id => /^chapter\d+$/.test(id)),
      sections: sections.map(xml => {
        const doc = parse(xml);
        const body = doc.querySelector('.chapter')?.textContent ?? '';
        return { title: doc.querySelector('h1')?.textContent, letters: body.match(/[\p{L}\p{N}]/gu)?.length ?? 0,
          failed: body.includes('[抓取失败:') };
      }),
    };
  }, { sections, manifest: epub.xml('package.opf'), container: epub.entry('META-INF/container.xml').toString() });
}

export async function exerciseDownloads(run, page, catalog, reference, target, evidence, directory, deadline, inspectFiles) {
  const dialog = page.locator(dialogSelector);
  const mounted = await run('D01', async () => {
    await assertCandidateMount(page);
    assert.equal(await page.locator('#esj-helper-settings .version').textContent(), 'ESJ Helper V' + target.version);
  });
  let range;
  const selected = await run('D02', mounted && (async () => {
    await page.locator('#esj-download-trigger').click();
    await dialog.locator('fieldset:not([disabled])').waitFor({ timeout: 6000 });
    range = await selectRange(dialog, catalog);
    evidence.selection = { from: range.start, to: range.end, count: range.titles.length, chapters: [...fixedPaths] };
  }));

  const outputs = {};
  for (const [id, format] of [['D03', 'txt'], ['D04', 'epub']]) {
    await run(id, selected && (async () => {
      // A timed-out first export can leave its modal busy. It must not be submitted again.
      if (await dialog.locator('.esj-close').isDisabled()) {
        return { status: 'SKIP', reason: 'Previous export is still running' };
      }
      const result = await exportFile(page, dialog, format, directory, evidence, deadline);
      if (result.attempt.blocked) return { status: 'BLOCKED', reason: result.attempt.blocked };
      outputs[format] = result;
    }));
  }

  await run('D05', outputs.txt && outputs.epub && (() => {
    for (const { attempt } of Object.values(outputs)) {
      const { ui } = attempt;
      assert(ui.started && ui.reset && ui.completed && ui.terminal, 'Expected a busy state, elapsed reset and completion');
      const clock = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)$/.exec(ui.elapsed ?? '');
      const elapsed = elapsedFormat.exec(ui.elapsed ?? '');
      assert(clock || elapsed, 'Final elapsed time was absent or invalid');
      const [, hours = '0', minutes = elapsed?.[4] ?? '0', seconds = elapsed?.[5] ?? elapsed?.[6]] = clock ?? elapsed;
      const displayedSeconds = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
      assert(Math.abs(displayedSeconds - Math.floor(ui.durationMs / 1000)) <= 1,
        'The displayed timer did not match the observed export duration');
      const total = range.titles.length;
      assert(ui.progress.some(([done, count]) => done < count && count === total) &&
        ui.progress.some(([done, count]) => done === total && count === total),
      'Progress did not reach the selected chapter count');
    }
  }));
  await run('D06', () => {
    assertNoHelperErrors(evidence);
    const failed = evidence.exports.find(task => task.ui?.chaptersFailed);
    if (failed?.blocked) return { status: 'BLOCKED', reason: failed.blocked };
    assert(!failed, 'Export reports a failed chapter fetch');
    if (!outputs.txt || !outputs.epub) return { status: 'SKIP', reason: 'Both exports must finish before checking chapter failures' };
  });
  let parsed;
  const formatted = await run('D07', outputs.txt && outputs.epub && (async () => {
    for (const { attempt } of Object.values(outputs)) {
      assert(attempt.filename === guestBook.title + '.' + attempt.format && attempt.bytes > 0,
        'Downloaded file has the wrong filename, extension or size');
    }
    try {
      const txt = await readBomTxt(outputs.txt.path);
      assert(txt.startsWith(guestBook.title + '\n'), 'TXT lacks the expected book title');
      const archive = openEpub(outputs.epub.path);
      const epub = await epubSections(page, archive);
      assert(epub.rootfile === 'OEBPS/package.opf' && epub.title === guestBook.title, 'Invalid EPUB container or package title');
      parsed = { txt, epub, archive };
    } catch {
      assert.fail('Downloaded TXT or EPUB failed the basic format checks');
    }
  }));
  await run('D08', formatted && (() => {
    outputs.txt.attempt.chapterCount = assertTxtChapterOrder(parsed.txt, range.titles);
    const { sections, spine } = parsed.epub;
    const expected = downloadChapters.map(chapter => chapter.simplified);
    assert(sections.length === expected.length && sections.every((chapter, index) => chapter.title === expected[index]) &&
      spine.length === expected.length && spine.every((id, index) => id === 'chapter' + (index + 1)),
    'EPUB has a missing, extra, unconverted or out-of-order chapter');
    assert(sections.every(chapter => chapter.letters >= 100 && !chapter.failed), 'An EPUB chapter is empty or contains a failure placeholder');
    outputs.epub.attempt.chapterCount = sections.length;
  }));
  if (inspectFiles && (outputs.txt || outputs.epub)) {
    await inspectFiles({
      txt: outputs.txt?.path, epub: outputs.epub?.path, selection: evidence.selection, candidate: target,
      page, parsed, reference: { ...reference, titles: range.titles }, coverStatus: outputs.epub?.attempt.ui.coverStatus,
    });
  }
}
