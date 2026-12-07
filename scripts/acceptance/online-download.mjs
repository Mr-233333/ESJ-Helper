import assert from 'node:assert/strict';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertCandidateMount, collectErrors, dialogSelector, openCandidateBrowser, openPublicPage } from './browser-session.mjs';
import { downloadCases, missingCases } from './cases.mjs';
import { assertTxtChapterOrder, openEpub, readBomTxt } from './download-files.mjs';
import { accessIssue, downloadChapters, guestBook, mirrorOf, publicAddress, withGuestMirror } from './mirrors.mjs';

const keys = ['detail', ...downloadChapters.map((_, index) => 'chapter' + (index + 1))];
const fixedPaths = new Set(downloadChapters.map(chapter => chapter.path));
const elapsedFormat = /^(?:(\d+)h(\d{2})m(\d{2})|(\d+)m(\d{2})|(\d+))s$/;

async function probeChapters(page) {
  return page.evaluate(({ bookTitle, chapters }) => Promise.all(chapters.map(async chapter => {
    const url = new URL(chapter.path, location.origin);
    const start = performance.now();
    const details = { url: url.href, finalUrl: null, httpStatus: null, expectedContent: false };
    const finish = extra => ({ ...details, ...extra, durationMs: Math.round(performance.now() - start) });
    try {
      const response = await fetch(url, { credentials: 'same-origin', signal: AbortSignal.timeout(8_000) });
      const final = new URL(response.url);
      details.httpStatus = response.status;
      details.finalUrl = final.origin + final.pathname;
      if (!response.ok || response.headers.get('cf-mitigated') === 'challenge') {
        return finish({ reason: 'Public chapter returned HTTP ' + response.status });
      }
      if (final.protocol !== 'https:' || final.pathname !== chapter.path) {
        return finish({ reason: 'Public chapter redirected to a different page' });
      }
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const body = doc.querySelector('.forum-content');
      const titleMatches = doc.title.includes(bookTitle) && new RegExp(chapter.title).test(doc.title);
      const letters = body?.textContent.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
      return titleMatches && !body?.querySelector('#oops') && letters >= 100
        ? finish({ expectedContent: true, html }) : finish({ reason: 'Expected public chapter title or readable body was unavailable' });
    } catch (error) {
      return finish({ reason: error.name === 'TimeoutError' ? 'Public chapter request timed out' : 'Public chapter request failed' });
    }
  })), {
    bookTitle: guestBook.title,
    chapters: downloadChapters.map(chapter => ({ path: chapter.path, title: chapter.title.source })),
  });
}

function observeRelevantRequests(page, records) {
  const requests = new Map();
  page.on('request', request => {
    const url = new URL(request.url());
    const from = request.redirectedFrom();
    const previous = from && requests.get(from);
    const fixedChapter = mirrorOf(url.hostname) && fixedPaths.has(url.pathname);
    const opencc = url.hostname === 'cdn.jsdelivr.net' && /^\/npm\/opencc-js@[^/]+\/dist\/umd\/full\.js$/.test(url.pathname);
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
    evidence.attempts.some(attempt => attempt.mirror === error.mirror && attempt.detail.expectedContent)),
  'Uncaught error from the actual Alpha candidate');
}

async function readFixedCatalog(page) {
  const catalog = await page.locator('#chapterList a[href*="/forum/"]').evaluateAll(links => links
    .map(link => ({ path: link.pathname, title: link.textContent.trim() || link.dataset.title?.trim() }))
    .filter(link => link.title));
  const positions = downloadChapters.map(chapter => catalog.findIndex(entry => entry.path === chapter.path));
  if (!positions.every((position, index) => position >= 0 && (index === 0 || position === positions[index - 1] + 1))) return;
  const titles = positions.map(position => catalog[position].title);
  if (!titles.every(title => catalog.filter(entry => entry.title === title).length === 1)) return;
  return { positions, titles, catalogLength: catalog.length };
}

async function selectRange(dialog, { positions, titles, catalogLength }) {
  const from = dialog.locator('[name=start]');
  const to = dialog.locator('[name=end]');
  const maximum = Number(await to.getAttribute('max'));
  const desired = '「' + titles.join('」至「') + '」';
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
  throw new Error('No valid range preview matched the two linked public chapters');
}

async function configureExport(dialog, format) {
  const script = dialog.locator('[name=script]');
  const mode = format === 'txt' ? 'original' : 'simplified';
  await script.selectOption(mode);
  assert.equal(await script.inputValue(), mode, 'Requested export language was not selected');
  if (format === 'epub') {
    const engine = dialog.locator('[name=engine][value=opencc]');
    const idioms = dialog.locator('[name=idioms]');
    await engine.check();
    await idioms.setChecked(true);
    assert(await engine.isChecked() && await idioms.isChecked(), 'OpenCC or regional idioms were not selected');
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
        state.reset ||= !timer.hidden && timer.textContent === '0s';
      }
      if (!state.started) return;
      const steps = /正在下[載载]章[節节]（已[處处]理\s*(\d+)\s*\/\s*(\d+)）/.exec(message);
      if (steps) {
        const entry = steps.slice(1).map(Number);
        const last = state.progress.at(-1);
        if (!last || last[0] !== entry[0] || last[1] !== entry[1]) state.progress.push(entry);
      }
      state.elapsed = timer.hidden ? null : timer.textContent;
      state.completed = new RegExp('^' + format.toUpperCase() + ' 已[匯导]出').test(message);
      state.chaptersFailed = /有\s*\d+\s*章下[載载]失[敗败]/.test(message);
      state.openccError = /(?:無法載入|无法加载) OpenCC/.test(message);
      state.error = status.hasAttribute('data-error');
      state.coverStatus = message.includes('已嵌入封面') ? 'included' :
        /封面下[載载]失[敗败]/.test(message) ? 'download-failed' :
          /[詳详]情[頁页]未找到封面/.test(message) ? 'not-offered' : undefined;
      if (!busy) state.durationMs ??= Math.round(performance.now() - startedAt);
      state.terminal = !busy;
    }

    window.__esjExportObserver = new MutationObserver(update);
    window.__esjExportObserver.observe(node, { subtree: true, childList: true, attributes: true, characterData: true });
  }, format);
}

async function exportFile(page, dialog, format, directory, evidence, deadline) {
  const start = performance.now();
  const requestStart = evidence.requests.length;
  const attempt = { format, mode: format === 'txt' ? 'original' : 'simplified / OpenCC / idioms' };
  evidence.exports.push(attempt);
  const received = [];
  const onDownload = download => received.push(download);
  page.on('download', onDownload);
  try {
    await configureExport(dialog, format);
    await monitorExport(dialog, format);
    await dialog.locator('button[value="' + format + '"]').click();
    try {
      await page.waitForFunction(() => window.__esjExportState?.terminal, null,
        { timeout: Math.max(500, Math.min(22_000, deadline - performance.now())) });
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
    }
    attempt.ui = await page.evaluate(() => window.__esjExportState);
    const ui = attempt.ui;
    attempt.blocked = externalFailure(evidence.requests.slice(requestStart), ui);
    if (attempt.blocked) return { attempt };
    assert(ui.terminal && ui.completed && !ui.error, format.toUpperCase() + ' did not reach successful completion');
    // The completion message may appear immediately before Chromium emits the event.
    if (!received.length) await page.waitForEvent('download', { timeout: 2200 }).catch(() => {});
    assert.equal(received.length, 1, 'Expected a single actual ' + format.toUpperCase() + ' download');
    const download = received[0];
    assert(await download.failure() === null, 'Chromium could not save the download');
    const path = join(directory, 'export.' + format);
    await download.saveAs(path);
    attempt.filename = download.suggestedFilename() === guestBook.title + '.' + format
      ? download.suggestedFilename() : 'unexpected filename';
    attempt.bytes = (await stat(path)).size;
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

async function exerciseDownloads(run, page, catalog, reference, target, evidence, directory, deadline, inspectFiles) {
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
      if (!(await dialog.locator('button[value="' + format + '"]').isEnabled())) {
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
      const elapsed = elapsedFormat.exec(ui.elapsed ?? '');
      assert(elapsed, 'Final elapsed time was absent or invalid');
      const [, hours = '0', minutes = elapsed[4] ?? '0', seconds = elapsed[5] ?? elapsed[6]] = elapsed;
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

export async function checkDownload(root, report, check, { inspectFiles } = {}) {
  const deadline = performance.now() + 57_000;
  const evidence = { selectedMirror: null, attempts: [], exports: [], requests: [], errors: [] };
  report.downloadEvidence = evidence;
  const records = [];
  const run = (id, action) => check(id, downloadCases[id], async entry => {
    records.push(entry);
    if (!action) return { status: 'SKIP', reason: 'A preceding download check did not pass' };
    try {
      return await action();
    } catch (error) {
      throw new Error(error.message.split('\n')[0].slice(0, 300));
    }
  });
  let browser;
  let session;
  let directory;
  try {
    const ready = await check('D97', 'Pinned browser and actual candidate artifact are ready', async () => {
      directory = await mkdtemp(join(tmpdir(), 'esj-alpha-download-'));
      const prepared = await openCandidateBrowser(root, report.versions.alpha, { acceptDownloads: true, downloadsPath: directory });
      ({ browser, session } = prepared);
      evidence.candidate = prepared.candidate;
      evidence.chromium = browser.version();
      if (report.artifacts?.alpha) {
        assert.equal(prepared.candidate.sha256, report.artifacts.alpha.sha256, 'Online downloads did not test the same Alpha build');
      }
    });
    if (!ready) return;
    const selection = await withGuestMirror(async mirror => {
      const page = await session.newPage();
      collectErrors(page, evidence.errors, mirror, 'detail');
      let originalDetail;
      const detail = await openPublicPage(page, mirror, 'detail', 16_000, async response => {
        originalDetail = await response.text();
      });
      const catalog = detail.expectedContent ? await readFixedCatalog(page) : undefined;
      if (!catalog) {
        if (detail.expectedContent) Object.assign(detail, { expectedContent: false, reason: 'Fixed consecutive links were unavailable in the site catalog' });
        await page.close();
        return Object.fromEntries([
          ['detail', detail], ...keys.slice(1).map(key => [key, { expectedContent: false, reason: 'Detail page unavailable' }]),
        ]);
      }
      const chapters = await probeChapters(page);
      const observations = Object.fromEntries(chapters.map(({ html, ...observation }, index) => [keys[index + 1], observation]));
      const valid = chapters.every(chapter => chapter.expectedContent &&
        mirrorOf(new URL(chapter.finalUrl).hostname) === mirrorOf(new URL(detail.finalUrl).hostname));
      if (!valid) await page.close();
      const reference = { detail: originalDetail, source: detail.finalUrl,
        chapters: chapters.map(chapter => ({ html: chapter.html, url: chapter.finalUrl, source: true })) };
      return { detail, ...observations, session: { page, catalog, reference } };
    }, keys);
    evidence.selectedMirror = selection.selectedMirror;
    evidence.attempts = selection.attempts;
    if (!selection.selectedMirror) {
      for (const id of Object.keys(downloadCases)) {
        await run(id, () => {
          if (id === 'D06') assertNoHelperErrors(evidence);
          return { status: 'BLOCKED', reason: 'Neither mirror served the book and both fixed public chapters' };
        });
      }
      return;
    }

    observeRelevantRequests(selection.page, evidence.requests);
    await exerciseDownloads(run, selection.page, selection.catalog, selection.reference,
      evidence.candidate, evidence, directory, deadline, inspectFiles);
  } catch (error) {
    await check('D96', 'Online download session completed', () => { throw new Error(error.message.split('\n')[0]); });
  } finally {
    try {
      await browser?.close();
    } finally {
      if (directory) await rm(directory, { recursive: true, force: true });
    }
    await check('D99', 'Every expected online download case has one result', () => {
      const missing = missingCases(Object.keys(downloadCases), records);
      assert.equal(missing.length, 0, 'Missing or duplicate download cases: ' + missing.join(', '));
    });
  }
}
