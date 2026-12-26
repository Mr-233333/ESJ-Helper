import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { CHAPTER_TIMEOUT, SAMPLE_TIMEOUT } from '../../src/platform/request.js';
import { betaOnlineIds, betaSamples } from './beta-online-cases.mjs';
import { assertCandidateMount, collectErrors, dialogSelector, openCandidateBrowser, openPublicPage } from './browser-session.mjs';
import { declaredVersions, git } from './build.mjs';
import { candidateRole } from './candidate.mjs';
import { guestCaseIds, missingCases, qualityCases } from './cases.mjs';
import { inspectOnlineQuality, readQualitySources } from './file-quality.mjs';
import { guestHost, withGuestSite } from './mirrors.mjs';
import { exportFile, observeRelevantRequests, readFixedCatalog, reuseChapters, selectRange } from './online-download.mjs';
import { conclusion, schemaVersion, statuses } from './report-contract.mjs';
import { checkOnline } from './online.mjs';
import { stableJourney } from './stable-online.mjs';
import { stableChapters, stableOnlineCases } from './stable-cases.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const betaBudgetMs = 320_000;
const args = process.argv.slice(2);
if (args.length > 1 || args.some(input => !['--candidate=alpha', '--candidate=beta'].includes(input))) {
  console.error('Usage: node scripts/acceptance/beta-online.mjs [--candidate=alpha|--candidate=beta]');
  process.exit(1);
}

function safeReason(error) {
  // Errors in the browser can include URLs, novel excerpts or site-supplied values.
  return error instanceof assert.AssertionError ? error.message.split('\n')[0].slice(0, 200)
    : error?.name === 'TimeoutError' ? 'Browser interaction timed out'
      : 'Acceptance operation failed (' + (error?.name ?? 'Error') + ')';
}

async function measure(id, name, action, rows) {
  const start = performance.now();
  const row = { id, name, required: true, status: 'PASS' };
  rows.push(row);
  try { Object.assign(row, await action(row)); }
  catch (error) { Object.assign(row, { status: 'FAIL', reason: safeReason(error) }); }
  row.durationMs = Math.round(performance.now() - start);
  console.log('[' + row.status + '] ' + id + ' ' + name + ' (' + row.durationMs + ' ms)' + (row.reason ? ' · ' + row.reason : ''));
  return row;
}

async function preflight(session, sample, errors) {
  let book;
  let detail;
  let chapter;
  const raw = {};
  try {
    const selection = await withGuestSite(async (host, attempt) => {
      await Promise.all([
        detail?.expectedContent ? undefined : (async () => {
          book = await session.newPage();
          collectErrors(book, errors, host, 'detail', attempt);
          detail = await openPublicPage(book, host, 'detail', undefined,
            async response => { raw.detail = await response.text(); }, sample);
          if (!detail.expectedContent) await book.close();
        })(),
        chapter?.expectedContent ? undefined : (async () => {
          const page = await session.newPage();
          try {
            chapter = await openPublicPage(page, host, 'chapter', undefined,
              async response => { raw.chapter = await response.text(); }, sample);
          } finally {
            await page.close();
          }
        })(),
      ]);
      return { detail, chapter, session: { book, reference: { detail: raw.detail, source: detail.finalUrl,
        chapters: [{ html: raw.chapter, url: chapter.finalUrl, source: true }] } } };
    }, undefined, { retry: true });
    if (selection.selectedMirror) return selection;
    await book?.close();
    return selection;
  } catch (error) {
    await book?.close().catch(() => {});
    throw error;
  }
}

async function siteConverter(page) {
  const values = await page.evaluate(() => [window.JTPYStr?.(), window.FTPYStr?.()]);
  const [simplified, traditional] = values;
  assert(typeof simplified === 'string' && simplified.length > 0 && simplified.length === traditional?.length,
    'The public site conversion tables were unavailable to the independent check');
  const table = new Map();
  for (let index = 0; index < simplified.length; index++) {
    const char = simplified[index];
    if (char.charCodeAt(0) > 10000 && !table.has(char)) table.set(char, traditional[index]);
  }
  return value => value.split('').map(char => table.get(char) ?? char).join('');
}

async function expectedConverter(page, options) {
  if (options.script === 'original') return value => value;
  if (options.engine === 'site') return siteConverter(page);
  const OpenCC = createRequire(join(root, 'tests/offline/package.json'))('opencc-js');
  return OpenCC.Converter(options.script === 'simplified'
    ? { from: options.idioms ? 'twp' : 'tw', to: 'cn' }
    : { from: 'cn', to: options.idioms ? 'twp' : 'tw' });
}

async function originalContentsTraditional(dialog) {
  const completed = dialog.locator('option[value=original]:is([data-text=originalTraditional],' +
    '[data-text=originalSimplified],[data-text=originalUnknown],[data-text=originalMapped],[data-text=originalMixed])');
  // Preview may fetch the site table before sampling the selected chapter.
  // Allow for both request budgets and the debounced UI update.
  await completed.waitFor({ state: 'attached', timeout: CHAPTER_TIMEOUT + SAMPLE_TIMEOUT + 1000 });
  const detected = await completed.getAttribute('data-text');
  if (detected === 'originalTraditional' || detected === 'originalSimplified') return detected === 'originalTraditional';
  assert(['originalUnknown', 'originalMapped', 'originalMixed'].includes(detected), 'Original language detection did not finish');
  return await dialog.getAttribute('lang') === 'zh-Hant';
}

async function checkBook(sample, context, report, directory, deadline) {
  const start = performance.now();
  const { session, trackCover } = context;
  const observed = { id: sample.id, chapterId: sample.chapterId, errors: [], requests: [], exports: [] };
  report.samples.push(observed);
  let selected;
  const access = await measure(sample.access, sample.title + ' · guest detail and substantive public chapter', async row => {
    selected = await preflight(session, sample, observed.errors);
    row.details = { attempts: selected.attempts };
    if (!selected.selectedMirror) return { status: 'BLOCKED', reason: 'The fixed detail or chapter was unavailable to guests' };
  }, report.checks);

  const page = selected?.book;
  try {
    if (access.status !== 'PASS') {
      await measure(sample.access + 'UI', sample.title + ' · candidate, catalog and export dialog',
        () => ({ status: 'SKIP', reason: 'Public sample preflight did not pass' }), report.checks);
      for (const job of sample.exports) await measure(job.id, job.format.toUpperCase() + ' · ' + sample.title,
        () => ({ status: access.status === 'BLOCKED' ? 'BLOCKED' : 'SKIP', reason: 'Public sample preflight did not pass' }), report.checks);
      return;
    }

    const { reference } = selected;
    const paths = [sample.chapter];
    const dialog = page.locator(dialogSelector);
    observeRelevantRequests(page, observed.requests, new Set(paths));
    let prepared;
    let assets;
    let catalog;
    let originalTraditional;
    const setup = await measure(sample.access + 'UI', sample.title + ' · candidate, catalog and export dialog', async () => {
      await assertCandidateMount(page);
      assert(!observed.errors.some(error => error.source === 'ESJ Helper'),
        'The candidate emitted an uncaught error during setup');
      assert.equal(await page.locator('#esj-helper-settings .version').textContent(), 'ESJ Helper V' + context.candidate.version,
        'Loaded helper version did not match the candidate');
      catalog = await readFixedCatalog(page, [{ path: sample.chapter }]);
      assert(catalog, 'The fixed chapter could not be identified unambiguously in the catalog');
      prepared = await readQualitySources(page, reference, paths, true);
      assert(prepared.book.title === sample.title, 'The raw detail heading did not match the fixed title');
      assets = await trackCover(page, reference.detail, {
        detailPath: sample.detail, illustrations: prepared.sources.chapters.flatMap(chapter => chapter.images),
      });
      observed.images = assets.evidence;
      await reuseChapters(page, reference, sample.access === 'BG01' ? stableChapters : []);
      await page.locator('#esj-download-trigger').click();
      await dialog.locator('form:not([data-original-pending]) fieldset:not([disabled])').waitFor({ timeout: 6000 });
      assert.equal(await dialog.locator('[name=title]').inputValue(), prepared.book.title, 'Incorrect original title in the export dialog');
      assert.equal(await dialog.locator('[name=author]').inputValue(), prepared.book.author, 'Incorrect author in the export dialog');
      const range = await selectRange(dialog, catalog);
      // Capture the chosen range's preview before submission suspends preview detection.
      if (sample.exports.some(job => job.format === 'epub' && job.script === 'original')) {
        originalTraditional = await originalContentsTraditional(dialog);
      }
      reference.titles = range.titles;
      observed.selection = { from: range.start, to: range.end, count: 1, chapters: paths };
      observed.source = prepared.sources.chapters.map(chapter => ({
        imageCount: chapter.images.length, ruby: chapter.structure.ruby.length,
        annotations: chapter.structure.annotations.length, rp: chapter.structure.parentheses.length,
        protectedReadings: chapter.structure.annotations.filter(node => node.preserve).length,
        breakRuns: chapter.structure.breaks.length,
      }));
    }, report.checks);
    observed.setupMs = setup.durationMs;

    for (const job of sample.exports) {
      await measure(job.id, sample.title + ' · ' + job.format.toUpperCase() + ' · ' + job.script +
        (job.engine ? ' / ' + (job.engine === 'site' ? 'default' : 'OpenCC') : '') + (job.idioms ? ' / idioms' : ''), async row => {
        if (setup.status !== 'PASS') return { status: 'SKIP', reason: 'Candidate or catalog setup failed' };
        const quality = [];
        const details = row.details = { quality };
        const convert = await expectedConverter(page, job);
        const startedWithErrors = observed.errors.length;
        const result = await exportFile(page, dialog, job.format, directory, observed, deadline,
          { settings: { idioms: false, ...job }, expectedTitle: convert(prepared.book.title), stem: job.id });
        details.export = result.attempt;
        if (result.attempt.blocked) return { status: 'BLOCKED', reason: result.attempt.blocked };
        const verify = async (id, name, action) => measure(id, name, action, quality);
        const profile = {
          convert, language: { original: 'zh', simplified: 'zh-Hans', traditional: 'zh-Hant' }[job.script],
          traditionalContents: job.script === 'original' ? originalTraditional : job.script === 'traditional',
        };
        const qualityStarted = performance.now();
        await inspectOnlineQuality(root, verify, {
          [job.format]: result.path, page, prepared, reference, selection: observed.selection,
          cover: assets, coverStatus: result.attempt.ui.coverStatus, profile,
        });
        details.qualityMs = Math.round(performance.now() - qualityStarted);
        const expected = job.format === 'epub' ? ['Q03', 'Q04', 'Q05'] : ['Q02'];
        assert.equal(missingCases(expected, quality).length, 0, 'A file quality check did not run');
        assert(result.attempt.filename !== 'unexpected filename' && result.attempt.bytes > 0, 'Unexpected or empty downloaded file');
        assert(!observed.errors.slice(startedWithErrors).some(error => error.source === 'ESJ Helper'),
          'The candidate emitted an uncaught error during export');
        const status = conclusion(quality);
        return { status, reason: quality.filter(item => item.status !== 'PASS').map(item => item.id + ' ' + item.reason).join(' · ') || undefined };
      }, report.checks);
    }
    if (report.candidateRole === 'stable' && sample.access === 'BG01' && setup.status === 'PASS') {
      report.stable = await stableJourney(root, context,
        { page, dialog, reference, directory, deadline, measure, converter: expectedConverter });
      if (observed.errors.some(error => error.source === 'ESJ Helper')) {
        await measure('SX01', 'Stable reading runtime', () => {
          assert.fail('The candidate emitted an uncaught runtime error');
        }, report.stable);
      }
    }
  } finally {
    await page?.close();
    observed.durationMs = Math.round(performance.now() - start);
  }
}

const start = performance.now();
const mode = candidateRole(args[0]?.slice('--candidate='.length));
const output = resolve(process.env.ESJ_ACCEPTANCE_REPORT ?? join(tmpdir(), 'beta-online-' + process.pid + '.json'));
const report = {
  schemaVersion, level: 'beta', mode: 'online', candidateRole: mode, host: guestHost, startedAt: new Date().toISOString(),
  git: { branch: process.env.GITHUB_REF_NAME || process.env.CIRCLE_BRANCH || git(root, 'rev-parse', '--abbrev-ref', 'HEAD'),
    sha: git(root, 'rev-parse', 'HEAD') },
  versions: declaredVersions(root), environment: { executionPlatform: process.env.CIRCLECI === 'true' ? 'CircleCI' :
    process.env.GITHUB_ACTIONS === 'true' ? 'GitHub Actions' : 'local', node: process.versions.node },
  checks: [], samples: [],
};
let context;
let directory;
let timedOut = false;
const budget = mode === 'stable' ? 840_000 : betaBudgetMs;
const timeout = setTimeout(() => {
  timedOut = true;
  void context?.browser.close().catch(() => {});
}, budget);
try {
  if (mode !== 'stable') {
    // Both formats and all UI assertions share one live session and one reference pair.
    const check = async (id, name, action) => {
      const row = await measure(id, name, action, report.checks);
      return row.status === 'PASS';
    };
    await checkOnline(root, report, check, { role: mode,
      inspectFiles: files => inspectOnlineQuality(root, check, files) });
    const blocked = report.checks.some(row => row.status === 'BLOCKED');
    for (const [id, name] of Object.entries(qualityCases)) {
      if (id !== 'Q01' && !report.checks.some(row => row.id === id)) {
        await check(id, name, () => ({ status:blocked ? 'BLOCKED' : 'SKIP', reason:'Required export unavailable' }));
      }
    }
  } else {
    directory = await mkdtemp(join(tmpdir(), 'esj-beta-exports-'));
    const boot = performance.now();
    context = await openCandidateBrowser(root, report.versions[mode],
      { role: mode, acceptDownloads: true, downloadsPath: directory });
    report.candidate = context.candidate;
    report.environment.chromium = context.browser.version();
    report.browserSetupMs = Math.round(performance.now() - boot);
    for (const sample of betaSamples) {
      if (timedOut) break;
      await checkBook(sample, context, report, directory, start + budget);
    }
  }
  assert(!timedOut, 'Online acceptance exceeded ' + budget + ' ms');
} catch (error) {
  await measure('BX01', 'Beta runner', () => { throw error; }, report.checks);
} finally {
  clearTimeout(timeout);
  try { await context?.browser.close(); } finally { if (directory) await rm(directory, { recursive: true, force: true }); }
  const ids = mode === 'stable' ? betaOnlineIds : guestCaseIds;
  const invalid = missingCases(ids, report.checks);
  if (invalid.length) await measure('BX02', 'Beta report completeness', () => ({
    status: 'FAIL', reason: 'Missing or repeated cases: ' + invalid.join(', '),
  }), report.checks);
  const core = report.checks.filter(row => ids.includes(row.id));
  report.coreCounts = { expected: ids.length,
    ...Object.fromEntries(statuses.map(status => [status, core.filter(row => row.status === status).length])),
    missing: ids.filter(id => !core.some(row => row.id === id)).length };
  report.conclusion = conclusion(report.checks);
  if (mode === 'stable' && !report.stable) {
    report.stable = Object.entries(stableOnlineCases).map(([id, name]) => ({
      id, name, required: true, status: 'SKIP', durationMs: 0, reason: 'The inherited public book setup did not pass',
    }));
  }
  report.durationMs = Math.round(performance.now() - start);
  report.finishedAt = new Date().toISOString();
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  console.log('Beta acceptance: ' + report.conclusion + ' (' + report.durationMs + ' ms). Report: ' + output);
  process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2, SKIP: 1 }[report.conclusion];
}
