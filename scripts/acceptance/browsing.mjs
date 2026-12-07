import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { metadata } from './build.mjs';
import { browserCases, missingCases } from './cases.mjs';
import { accessIssue, guestBook, mirrorOf, mirrorUrl, publicAddress, withGuestMirror } from './mirrors.mjs';

const candidateName = 'ESJ-Helper.alpha.user.js';
const candidateSource = 'esj-helper-candidate.user.js';
const settingHash = '#esj-helper-settings-view';
const gmKey = 'esj-helper-preferences';
const dialogSelector = '#esj-download-panel #esj-download-dialog';

function preparePage() {
  window.__esjSmoke = {
    readyState: document.readyState,
    beforeBody: !document.body,
    startedAt: performance.now(),
  };
  window.GM = {
    async getValue(key, fallback) {
      const stored = localStorage.getItem('__esj_smoke_gm:' + key);
      return stored === null ? fallback : JSON.parse(stored);
    },
    async setValue(key, value) {
      localStorage.setItem('__esj_smoke_gm:' + key, JSON.stringify(value));
    },
  };
}

function browserProxy() {
  const value = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!value) return;
  const url = new URL(value);
  return { server: url.origin, username: decodeURIComponent(url.username) || undefined,
    password: decodeURIComponent(url.password) || undefined, bypass: process.env.NO_PROXY || process.env.no_proxy };
}

function collectErrors(page, errors, mirror, pageKind) {
  page.on('pageerror', error => {
    const stack = error.stack ?? '';
    const isHelper = stack.includes(candidateSource);
    if (errors.length >= 30 && !isHelper) return;
    const frame = stack.match(/esj-helper-candidate\.user\.js:\d+:\d+/)?.[0];
    // Page errors can contain response text, login codes or other user data.
    errors.push({ mirror, page: pageKind, source: isHelper ? 'ESJ Helper' : 'site or unattributed', type: error.name, frame });
  });
}

async function openPublicPage(page, mirror, key) {
  const url = mirrorUrl(mirror, guestBook[key]);
  const start = performance.now();
  const pageBudget = 12_000;
  const remaining = () => Math.max(200, pageBudget - (performance.now() - start));
  const result = { url, finalUrl: null, httpStatus: null, expectedContent: false };
  const finish = issue => ({ ...result, durationMs: Math.round(performance.now() - start), ...issue });
  let awaitingNativeReady = false;
  try {
    const response = await page.goto(url, { waitUntil: 'commit', timeout: pageBudget });
    result.httpStatus = response?.status() ?? 0;
    result.finalUrl = publicAddress(page.url());
    const final = new URL(page.url());
    const challenge = response?.headers()['cf-mitigated'] === 'challenge';
    const headerIssue = accessIssue(result.httpStatus, final, { challenge });
    if (headerIssue) return finish(headerIssue);
    if (final.protocol !== 'https:' || !mirrorOf(final.hostname) || final.pathname !== guestBook[key]) {
      return finish({ code: 'unexpected-url', reason: 'Navigation did not reach the fixed public page' });
    }
    const observation = await page.waitForFunction(({ kind, title, chapter }) => {
      if (/just a moment|access denied|attention required|request blocked|captcha/i.test(document.title)) {
        return 'challenge';
      }
      if (!document.querySelector('.offcanvas-wrapper') || !document.querySelector('.navbar') ||
          !document.title.includes(title)) return false;
      if (kind === 'detail') {
        return Boolean(document.querySelector('.book-detail h2') && document.querySelector('.site-footer') &&
          document.querySelector('#chapterList a[href*="' + chapter + '"]')) && 'ok';
      }
      if (!/第五[話话]/.test(document.title)) return false;
      const body = document.querySelector('.forum-content');
      if (body?.querySelector('#oops')) return 'chapter-unavailable';
      return (body?.textContent.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 100 && 'ok';
    }, { kind: key, title: guestBook.title, chapter: guestBook.chapter }, { timeout: remaining() })
      .then(handle => handle.jsonValue());
    if (observation !== 'ok') return finish({ code: observation, reason: observation === 'challenge'
      ? 'Challenge or access restriction page returned' : 'ESJ Zone returned an unavailable chapter placeholder' });
    // Export interactions depend on the site's own DOM/jQuery initialization.
    if (key === 'detail') {
      awaitingNativeReady = true;
      await page.waitForLoadState('domcontentloaded', { timeout: remaining() });
    }
    return finish({ expectedContent: true });
  } catch (error) {
    const netError = /net::ERR_[A-Z_]+/.exec(error.message)?.[0];
    if (!netError && error.name !== 'TimeoutError' && !/Execution context was destroyed/.test(error.message)) throw error;
    if (awaitingNativeReady) return finish({ code: 'site-startup-timeout', reason: 'The site did not finish its DOM startup in time' });
    const reason = netError ?? (result.httpStatus ? 'Public page did not expose the expected site content in time'
      : 'Browser navigation returned no response within the time limit');
    return finish({ code: netError ?? (result.httpStatus ? 'unexpected-content' : 'timeout'), reason });
  }
}

async function capture(dir, mirror, key, page) {
  await mkdir(dir, { recursive: true });
  const path = join(dir, mirror + '-' + key + '.png');
  const mask = page.locator(key === 'chapter'
    ? 'body:not(:has(.offcanvas-wrapper)), .offcanvas-wrapper, .forum-content'
    : '#details, .forum-content');
  await page.screenshot({ path, mask: [mask], animations: 'disabled', timeout: 1300 }).catch(() => {});
}

function liveCatalog(input) {
  const title = document.querySelector('.book-detail h2')?.textContent.trim();
  const author = Array.from(document.querySelectorAll('ul.book-detail > li'), row => row.textContent.trim())
    .find(row => /^作者\s*[:：]/.test(row))?.replace(/^作者\s*[:：]\s*/, '');
  const chapterLinks = Array.from(document.querySelectorAll('#chapterList a[href*="/forum/"]'), link => ({
    pathname: link.pathname,
    title: link.textContent.trim(),
  }));
  // This book labels its numbered chapters and has a few numbered illustration entries.
  const numbered = chapterLinks.filter(chapter => /^第[一二三四五六七八九十百零〇\d]+[話话章]/.test(chapter.title));
  const count = chapterLinks.filter(chapter => chapter.title).length;
  return { title, author, count, titles: chapterLinks.filter(chapter => chapter.title).map(chapter => chapter.title),
    numbered: numbered.length, publicChapter: chapterLinks.some(chapter => chapter.pathname === input) };
}

function checkRuntimeErrors(evidence) {
  const helperErrors = evidence.errors.filter(error => error.source === 'ESJ Helper' &&
    evidence.attempts.some(attempt => attempt.mirror === error.mirror && attempt[error.page].expectedContent));
  assert.equal(helperErrors.length, 0, 'Uncaught ESJ Helper error (see safe diagnostics)');
  assert.equal(evidence.unexpectedDownload, false, 'A file download was unexpectedly triggered');
}

async function browseCases(run, book, chapter, candidate, evidence) {
  const trigger = book.locator('#esj-download-trigger');
  const dialog = book.locator(dialogSelector);
  const settings = book.locator('#esj-helper-settings-page');
  const settingsLink = book.locator('.esj-footer-settings-link');
  const preview = dialog.locator('#esj-range-preview');
  const catalog = await book.evaluate(liveCatalog, guestBook.chapter);
  evidence.catalog = { listed: catalog.count, numbered: catalog.numbered, fixedChapter: catalog.publicChapter };

  await run('B01', async () => {
    assert.equal(catalog.title, guestBook.title, 'Unexpected detail heading');
    assert.ok(catalog.publicChapter && catalog.numbered > 5, 'The expected catalog was not displayed');
    return { durationMs: evidence.attempts.at(-1).detail.durationMs };
  });
  await run('B02', async () => {
    for (const page of [book, chapter]) {
      const mount = await page.evaluate(() => ({
        probe: window.__esjSmoke,
        styles: document.querySelectorAll('#esj-helper-ui-typography').length,
      }));
      assert.equal(mount.probe?.readyState, 'loading', 'The candidate started after document parsing');
      assert.equal(mount.probe?.beforeBody, true, 'The candidate did not start before the body');
      assert.equal(mount.probe?.returned, true, 'The checked-in script did not return from initial execution');
      assert.equal(mount.styles, 1, 'The initial typography marker is missing or duplicated');
    }
  });
  let clicked = false;
  await run('B03', async () => {
    await trigger.first().waitFor({ state: 'visible' });
    assert.equal(await trigger.count(), 1, 'Expected exactly one download button');
    assert.equal(await trigger.isEnabled(), true);
    await trigger.click();
    clicked = true;
  });
  const openStart = performance.now();
  const opened = clicked && await book.locator(dialogSelector + '[open]').waitFor({ timeout: 4_000 })
    .then(() => true, error => {
      if (error.name !== 'TimeoutError') throw error;
      return false;
    });
  const openDuration = performance.now() - openStart;
  await run('B05', opened && (async () => {
    await dialog.locator('fieldset:not([disabled])').waitFor({ timeout: 6_200 });
    assert.equal(await dialog.locator('[name=title]').inputValue(), guestBook.title);
    assert.equal(catalog.author, guestBook.author);
    assert.equal(await dialog.locator('[name=author]').inputValue(), catalog.author);
    assert.ok(catalog.titles[0] && catalog.titles.at(-1));
    const names = await preview.textContent();
    assert.ok(names.includes(catalog.titles[0]) && names.includes(catalog.titles.at(-1)), 'Default preview does not contain the two catalog endpoints');
  }));
  await run('B06', opened && (async () => {
    const from = dialog.locator('[name=start]');
    const to = dialog.locator('[name=end]');
    assert.equal(await from.inputValue(), '1');
    assert.equal(await to.inputValue(), String(catalog.count), 'Default end does not match the live catalog');
    assert.equal(await to.getAttribute('max'), String(catalog.count));
    await from.fill('2');
    await to.fill('2');
    assert.equal(await from.inputValue(), '2');
    assert.equal(await to.inputValue(), '2');
    assert.ok(catalog.titles[1] && (await preview.textContent()).includes(catalog.titles[1]),
      'Changing the range did not update the chapter preview');
  }));
  const closed = await run('B04', clicked && (async entry => {
    const closeStart = performance.now();
    try {
      assert.ok(opened, 'Click did not open the dialog within 4 seconds after site DOM startup');
      await dialog.locator('.esj-close').click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await dialog.evaluate(node => node.open), false, 'Close click did not dismiss the dialog');
    } finally {
      entry.durationMs = Math.round(openDuration + performance.now() - closeStart);
    }
  }));
  const settingsReachable = closed || !opened;
  await run('B07', settingsReachable && (async () => {
    const gear = book.locator('.customizer');
    const version = gear.locator('#esj-helper-settings .version');
    assert.equal(await version.textContent(), 'ESJ Helper V' + candidate.version);
    await gear.locator('.customizer-toggle').click();
    try {
      await book.locator('.customizer.open').waitFor({ state: 'attached' }).catch(() => {});
      if (!(await gear.evaluate(node => node.classList.contains('open')))) {
        const nativeReady = await book.evaluate(() => typeof window.jQuery === 'function');
        if (!nativeReady) return { status: 'BLOCKED', reason: 'The site gear did not open and its jQuery runtime was unavailable' };
        assert.fail('Click did not open the gear panel');
      }
      await version.waitFor({ state: 'visible' });
      assert.equal(await version.count(), 1);
      assert.equal(await gear.locator('#more-settings').isVisible(), true);
    } finally {
      if (await gear.evaluate(node => node.classList.contains('open'))) await gear.locator('.customizer-toggle').click();
    }
  }));
  await run('B08', settingsReachable && (async () => {
    await settingsLink.click();
    await settings.waitFor();
    assert.equal(new URL(book.url()).hash, settingHash);
    const tags = settings.locator('[name=embedTags]');
    await settings.locator('[name=embedTags]:enabled').waitFor();
    assert.equal(await tags.isChecked(), true, 'The initial setting did not use the default value');
    await tags.uncheck();
    await book.waitForFunction(async key => JSON.parse(await window.GM.getValue(key, 'null'))?.embedTags === false, gmKey);
    await book.evaluate(() => history.back());
    await settings.waitFor({ state: 'hidden' });
    await book.locator('.book-detail h2').waitFor({ state: 'visible' });
    await settingsLink.click();
    await settings.locator('[name=embedTags]:enabled').waitFor();
    assert.equal(await tags.isChecked(), false, 'Changed preference did not persist after reopening');
    await tags.check();
    await book.waitForFunction(async key => JSON.parse(await window.GM.getValue(key, 'null'))?.embedTags === true, gmKey);
    await book.evaluate(() => history.back());
    await settings.waitFor({ state: 'hidden' });
    await book.locator('.book-detail h2').waitFor({ state: 'visible' });
  }));
  await run('B09', async () => {
    const body = chapter.locator('.forum-content').first();
    await body.waitFor({ state: 'visible' });
    const letters = await body.evaluate(node => node.innerText.match(/[\p{L}\p{N}]/gu)?.length ?? 0);
    assert.ok(letters >= 100, 'Public chapter did not display substantive text');
    assert.equal(await chapter.locator('#esj-helper-settings .version').textContent(), 'ESJ Helper V' + candidate.version);
  });
  await run('B10', () => checkRuntimeErrors(evidence));
}

export async function checkBrowsing(root, report, check, diagnosticsDir) {
  const records = [];
  const evidence = { selectedMirror: null, attempts: [], errors: [], unexpectedDownload: false };
  report.browsingEvidence = evidence;
  const run = (id, action) => check(id, browserCases[id], async entry => {
    records.push(entry);
    if (!action) return { status: 'SKIP', reason: 'A preceding browser interaction failed' };
    try {
      return await action(entry);
    } catch (error) {
      throw new Error(error.message.split('\n')[0].slice(0, 400));
    }
  });
  let browser;
  let session;
  const ready = await check('B97', 'Pinned browser and candidate file are ready', async () => {
    const script = await readFile(join(root, candidateName));
    const text = script.toString('utf8');
    const [version] = metadata(text).version ?? [];
    assert.equal(version, report.versions.alpha);
    report.candidate = { file: candidateName, version, sha256: createHash('sha256').update(script).digest('hex') };
    const { chromium } = createRequire(join(root, 'tests/offline/package.json'))('playwright');
    browser = await chromium.launch({ proxy: browserProxy(), timeout: 8_000 });
    evidence.chromium = browser.version();
    session = await browser.newContext({ acceptDownloads: false });
    session.setDefaultTimeout(2400);
    await session.addInitScript({ content: '(\n' + preparePage.toString() + '\n)();\n' + text +
      '\nwindow.__esjSmoke.returned = true;\n//# sourceURL=' + candidateSource });
  });
  try {
    if (!ready) return;
    const publicPages = await withGuestMirror(async mirror => {
      const book = await session.newPage();
      const episode = await session.newPage();
      for (const [kind, page] of [['detail', book], ['chapter', episode]]) {
        collectErrors(page, evidence.errors, mirror, kind);
        page.on('download', download => {
          evidence.unexpectedDownload = true;
          void download.cancel().catch(() => {});
        });
      }
      const [detail, chapter] = await Promise.all([
        openPublicPage(book, mirror, 'detail'), openPublicPage(episode, mirror, 'chapter'),
      ]);
      if (!detail.expectedContent || !chapter.expectedContent ||
          mirrorOf(new URL(detail.finalUrl).hostname) !== mirrorOf(new URL(chapter.finalUrl).hostname)) {
        await Promise.all([capture(diagnosticsDir, mirror, 'detail', book), capture(diagnosticsDir, mirror, 'chapter', episode)]);
        await Promise.all([book.close(), episode.close()]);
      }
      return { detail, chapter, book, episode };
    });
    const { selectedMirror, attempts, book, episode } = publicPages;
    evidence.selectedMirror = selectedMirror;
    evidence.attempts = attempts;

    if (!selectedMirror) {
      for (const id of Object.keys(browserCases)) {
        await run(id, () => {
          if (id === 'B10') checkRuntimeErrors(evidence);
          const sample = { B01: 'detail', B09: 'chapter' }[id];
          const durationMs = sample ? attempts.reduce((total, attempt) => total + attempt[sample].durationMs, 0) : 0;
          return { status: 'BLOCKED', reason: 'Neither mirror served both fixed public pages', durationMs };
        });
      }
    } else {
      await browseCases(run, book, episode, report.candidate, evidence);
      if (records.some(entry => entry.status !== 'PASS')) {
        await Promise.all([capture(diagnosticsDir, selectedMirror, 'detail', book), capture(diagnosticsDir, selectedMirror, 'chapter', episode)]);
      }
    }
  } catch (error) {
    await check('B96', 'Browser test session completed', () => { throw error; });
  } finally {
    await browser?.close();
    await check('B99', 'Every expected online browser case has one result', () => {
      const missing = missingCases(Object.keys(browserCases), records);
      assert.equal(missing.length, 0, 'Missing or duplicate browser cases: ' + missing.join(', '));
    });
    if (records.some(entry => entry.status !== 'PASS') || records.length !== Object.keys(browserCases).length) {
      await mkdir(diagnosticsDir, { recursive: true });
      await writeFile(join(diagnosticsDir, 'browser-diagnostics.json'), JSON.stringify({
        ...evidence, candidate: report.candidate, checks: records,
      }, null, 2));
    }
  }
}
