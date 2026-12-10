import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectErrors, dialogSelector, openCandidateBrowser, openPublicPage, publicPageBudgetMs } from './browser-session.mjs';
import { browseCases } from './browsing.mjs';
import { browserCases, downloadCases, missingCases } from './cases.mjs';
import { candidateRole } from './candidate.mjs';
import { mirrorOf, withGuestSite } from './mirrors.mjs';
import { exerciseDownloads, exportBudgetMs, observeRelevantRequests, probeCompanionChapter, readFixedCatalog } from './online-download.mjs';

const onlineBudgetMs = 300_000;

async function preflight(session, mirror, number, evidence, needsDownload, unexpectedDownloads) {
  const start = performance.now();
  const [book, chapter] = await Promise.all([session.newPage(), session.newPage()]);
  collectErrors(book, evidence.errors, mirror, 'detail', number);
  collectErrors(chapter, evidence.errors, mirror, 'chapter', number);
  let exporting = false;
  for (const page of [book, chapter]) page.on('download', item => {
    if (page === book && exporting) return;
    unexpectedDownloads.add(number);
    void item.cancel().catch(() => {});
  });
  const allowExports = value => { exporting = value; };
  const remaining = () => Math.max(1, Math.floor(publicPageBudgetMs - (performance.now() - start)));
  let originalDetail;
  let originalChapter;
  const [detail, episode] = await Promise.all([
    openPublicPage(book, mirror, 'detail', remaining(), needsDownload ? async response => {
      originalDetail = await response.text();
    } : undefined),
    openPublicPage(chapter, mirror, 'chapter', remaining(), needsDownload ? async response => {
      originalChapter = await response.text();
    } : undefined),
  ]);
  const discard = () => Promise.all([book.close(), chapter.close()]);
  if (!needsDownload) return { detail, chapter: episode, discard, session: { book, chapter } };

  let catalog;
  let second = { expectedContent: false, code: 'dependency', reason: 'Public book or first chapter was unavailable', durationMs: 0 };
  let companionHtml;
  if (detail.expectedContent && episode.expectedContent) {
    catalog = await readFixedCatalog(book);
    if (!catalog) {
      Object.assign(detail, { expectedContent: false, code: 'catalog', reason: 'Fixed consecutive links were unavailable in the site catalog' });
    } else {
      ({ html: companionHtml, ...second } = await probeCompanionChapter(book, remaining()));
    }
  }
  const reference = { detail: originalDetail, source: detail.finalUrl, chapters: [
    { html: originalChapter, url: episode.finalUrl, source: true },
    { html: companionHtml, url: second.finalUrl, source: true },
  ] };
  return { detail, chapter: episode, companion: second, discard, session: { book, chapter, catalog, reference, allowExports } };
}

async function capture(dir, mirror, pages) {
  for (const [kind, page] of Object.entries(pages)) {
    await page.screenshot({ path: join(dir, mirror + '-' + kind + '.png'),
      mask: [page.locator(kind === 'chapter' ? 'body' : '#details, .forum-content')],
      animations: 'disabled', timeout: 1300 }).catch(() => {});
  }
}

export async function checkOnline(root, report, check, { browsing, download, inspectFiles, diagnosticsDir }) {
  const evidence = { selectedMirror: null, attempts: [], errors: [], timingsMs: {} };
  report.onlineEvidence = evidence;
  const downloadEvidence = { exports: [], requests: [] };
  const browseEvidence = { unexpectedDownload: false };
  if (download) report.downloadEvidence = downloadEvidence;
  if (browsing) report.browsingEvidence = browseEvidence;
  const cases = { ...(browsing ? browserCases : {}), ...(download ? downloadCases : {}) };
  const records = [];
  const run = (id, action) => check(id, cases[id], async entry => {
    records.push(entry);
    if (!action) return { status: 'SKIP', reason: 'A preceding online check did not pass' };
    try {
      return await action(entry);
    } catch (error) {
      throw new Error(error.message.split('\n')[0].slice(0, 300));
    }
  });
  let browser;
  let directory;
  let timedOut = false;
  const unexpectedDownloads = new Set();
  const deadline = performance.now() + onlineBudgetMs;
  const timer = setTimeout(() => {
    timedOut = true;
    void browser?.close().catch(() => {});
  }, onlineBudgetMs);
  let interrupted = false;
  try {
    let session;
    let trackCover;
    const ready = await check('I97', 'Pinned browser and actual candidate artifact are ready', async () => {
      if (download) directory = await mkdtemp(join(tmpdir(), 'esj-alpha-download-'));
      const role = candidateRole();
      const prepared = await openCandidateBrowser(root, report.versions[role],
        { acceptDownloads: download, downloadsPath: directory });
      ({ browser, session, trackCover } = prepared);
      report.candidate = prepared.candidate;
      evidence.chromium = browser.version();
      if (report.artifacts[role]) assert.equal(report.candidate.sha256, report.artifacts[role].sha256);
    });
    if (!ready) {
      interrupted = true;
      return;
    }
    const pages = download ? ['detail', 'chapter', 'companion'] : ['detail', 'chapter'];
    let browseOnly;
    const preflightStarted = performance.now();
    const selection = await withGuestSite(async (mirror, attempt) => {
      const result = await preflight(session, mirror, attempt, evidence, download, unexpectedDownloads);
      if (!browsing || !download || !result.detail.expectedContent || !result.chapter.expectedContent) return result;
      const bookMirror = mirrorOf(new URL(result.detail.finalUrl).hostname);
      const chapterMirror = mirrorOf(new URL(result.chapter.finalUrl).hostname);
      if (bookMirror !== chapterMirror) return result;
      const discard = result.discard;
      result.discard = () => {
        if (browseOnly) return discard();
        // If the public companion chapter cannot be used, B can still validate the public book/chapter pair.
        browseOnly = { ...result.session, selectedMirror: bookMirror, acceptedAttempt: attempt, discard };
      };
      return result;
    }, pages, { retry: true });
    evidence.timingsMs.preflight = Math.round(performance.now() - preflightStarted);
    const { attempts } = selection;
    const selected = selection.selectedMirror ? selection : browseOnly;
    if (selection.selectedMirror) await browseOnly?.discard();
    const { selectedMirror = null, acceptedAttempt = selectedMirror ? attempts.at(-1).number : null,
      book, chapter } = selected ?? {};
    Object.assign(evidence, { attempts, selectedMirror, acceptedAttempt,
      downloadPreflightPassed: download ? Boolean(selection.selectedMirror) : undefined });
    const blockedCases = { ...(!selected ? browserCases : {}), ...(!selection.selectedMirror ? downloadCases : {}) };
    for (const id of Object.keys(cases).filter(id => id in blockedCases)) {
      await run(id, () => ({ status: 'BLOCKED', reason: 'The configured guest host did not serve the fixed public samples for this stage' }));
    }
    if (!selected) return;

    // Exports use untouched preferences. The browsing test changes preferences only afterwards.
    // Keep the site page and HTTP cache; the download dialog is dismissed before testing its defaults.
    const prefs = () => book.evaluate(() => Object.entries(localStorage)
      .filter(([key]) => key.startsWith('__esj_smoke_gm:') && key.includes('preferences')));
    let browsingPage = book;
    if (download && selection.selectedMirror) {
      Object.assign(downloadEvidence, { acceptedAttempt, errors: evidence.errors });
      const initialPreferences = await prefs();
      const cover = await trackCover(book, selection.reference.detail);
      downloadEvidence.cover = cover.evidence;
      observeRelevantRequests(book, downloadEvidence.requests);
      selection.allowExports(true);
      const downloadStarted = performance.now();
      let qualityTime = 0;
      try {
        await exerciseDownloads(run, book, selection.catalog, selection.reference, report.candidate,
          downloadEvidence, directory, Math.min(deadline, downloadStarted + 2 * exportBudgetMs + 10_000), inspectFiles && (async files => {
            const qualityStarted = performance.now();
            try {
              await inspectFiles({ ...files, cover });
            } finally {
              qualityTime = performance.now() - qualityStarted;
              evidence.timingsMs.quality = Math.round(qualityTime);
            }
          }));
      } finally {
        selection.allowExports(false);
        evidence.timingsMs.download = Math.round(performance.now() - downloadStarted - qualityTime);
      }
      if (browsing) {
        const dialog = book.locator(dialogSelector + '[open]');
        const close = dialog.locator('.esj-close');
        if (await dialog.count() && await close.isEnabled()) await close.click();
        const isolated = await check('I95', 'Browsing starts with the same preferences and a closed dialog', async () => {
          assert.deepEqual(await prefs(), initialPreferences, 'Export left modified preferences');
          assert.equal(await dialog.count(), 0, 'An export left the shared dialog open');
        });
        if (!isolated) browsingPage = null;
      }
    }

    if (browsing && !browsingPage) {
      for (const id of Object.keys(browserCases)) await run(id, false);
    }
    if (browsing && browsingPage) {
      const browsingStarted = performance.now();
      const detailDurationMs = attempts.find(attempt => attempt.number === acceptedAttempt).detail.durationMs;
      try {
        await browseCases(run, browsingPage, chapter, report.candidate, {
          acceptedAttempt, selectedMirror, detailDurationMs, errors: evidence.errors,
          get unexpectedDownload() { return unexpectedDownloads.has(acceptedAttempt); },
        });
      } finally {
        browseEvidence.unexpectedDownload = unexpectedDownloads.has(acceptedAttempt);
        evidence.timingsMs.browsing = Math.round(performance.now() - browsingStarted);
      }
    }
    if (diagnosticsDir && records.some(entry => entry.status !== 'PASS')) {
      await mkdir(diagnosticsDir, { recursive: true });
      await capture(diagnosticsDir, selectedMirror, { detail: book, chapter });
    }
  } catch (error) {
    interrupted = true;
    await check('I96', 'Online session completed', () => {
      throw new Error(timedOut ? 'Online run exceeded ' + onlineBudgetMs + ' ms' : error.message.split('\n')[0].slice(0, 300));
    });
  } finally {
    clearTimeout(timer);
    try {
      await browser?.close();
    } finally {
      if (directory) await rm(directory, { recursive: true, force: true });
    }
    if (interrupted) for (const id of Object.keys(cases)) {
      if (!records.some(entry => entry.id === id)) await run(id, false);
    }
    if (diagnosticsDir && records.some(entry => entry.status !== 'PASS')) {
      await mkdir(diagnosticsDir, { recursive: true });
      await writeFile(join(diagnosticsDir, 'online-diagnostics.json'), JSON.stringify({ ...evidence, checks: records }, null, 2));
    }
    await check('I99', 'Every expected online case has one result', () => {
      const missing = missingCases(Object.keys(cases), records);
      assert.equal(missing.length, 0, 'Missing or duplicate online cases: ' + missing.join(', '));
    });
  }
}
