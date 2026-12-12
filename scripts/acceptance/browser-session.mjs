import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { inspectChapter } from '../../src/site/chapter-status.js';
import { metadata } from './build.mjs';
import { candidateFile, candidatePath, candidateRole } from './candidate.mjs';
import { installGmRequest, registerImageBridge } from './cover.mjs';
import { accessIssue, guestBook, mirrorOf, mirrorUrl, publicAddress } from './mirrors.mjs';

const candidateSource = 'esj-helper-candidate.user.js';
export const dialogSelector = '#esj-download-panel #esj-download-dialog';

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

export function collectErrors(page, errors, mirror, pageKind, attempt) {
  page.on('pageerror', error => {
    const stack = error.stack ?? '';
    const isHelper = stack.includes(candidateSource);
    if (errors.length >= 30 && !isHelper) return;
    const frame = stack.match(/esj-helper-candidate\.user\.js:\d+:\d+/)?.[0];
    // Page errors can contain response text, login codes or other user data.
    errors.push({ mirror, attempt, page: pageKind, source: isHelper ? 'ESJ Helper' : 'site or unattributed', type: error.name, frame });
  });
}

export const publicPageBudgetMs = 60_000;

export async function openPublicPage(page, mirror, key, pageBudget = publicPageBudgetMs, onReady, sample = guestBook) {
  const url = mirrorUrl(mirror, sample[key]);
  const start = performance.now();
  const remaining = () => Math.max(1, Math.floor(pageBudget - (performance.now() - start)));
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
    if (final.protocol !== 'https:' || !mirrorOf(final.hostname) || final.pathname !== sample[key]) {
      return finish({ code: 'unexpected-url', reason: 'Navigation did not reach the fixed public page' });
    }
    const observation = await page.waitForFunction(({ kind, title, chapter, chapterTitle, betaSample }) => {
      if (/just a moment|access denied|attention required|request blocked|captcha/i.test(document.title)) {
        return 'challenge';
      }
      if (!document.querySelector('.offcanvas-wrapper') || !document.querySelector('.navbar') ||
          !document.title.includes(title)) return false;
      if (betaSample && kind === 'detail' && document.querySelector('#oops, #ageGate, .age-gate, form[action*="/my/login"]')) return 'restricted';
      if (kind === 'detail') {
        return Boolean(document.querySelector('.book-detail h2') && document.querySelector('.site-footer') &&
          document.querySelector('#chapterList a[href*="' + chapter + '"]')) && 'ok';
      }
      if (!new RegExp(chapterTitle).test(document.title)) return false;
      const body = document.querySelector('.forum-content');
      if (body || document.readyState !== 'loading') {
        const { state } = window.__esjInspectChapter(document);
        if (state !== 'readable') return state !== 'missing' || document.readyState === 'complete' ? state : false;
      }
      return (body?.textContent.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 100 && 'ok';
    }, { kind: key, title: sample.title, chapter: sample.chapter, chapterTitle: sample.chapterTitle.source, betaSample: sample !== guestBook }, { timeout: remaining(), polling: 100 })
      .then(handle => handle.jsonValue());
    if (observation !== 'ok') return finish({ code: observation, reason: observation === 'challenge'
      ? 'Challenge or access restriction page returned' : 'Expected public content was unavailable (' + observation + ')' });
    // Export interactions depend on the site's own DOM/jQuery initialization.
    if (key === 'detail' || onReady) {
      awaitingNativeReady = true;
      await page.waitForLoadState('domcontentloaded', { timeout: remaining() });
    }
    if (onReady) await onReady(response);
    return finish({ expectedContent: true });
  } catch (error) {
    const netError = /net::ERR_[A-Z_]+/.exec(error.message)?.[0];
    if (!netError && error.name !== 'TimeoutError' && !/Execution context was destroyed/.test(error.message)) throw error;
    if (awaitingNativeReady) return finish({ code: 'site-startup-timeout', reason: 'The site did not finish its DOM startup in time' });
    const reason = netError ?? (result.httpStatus ? 'Public page did not expose the expected site content in time'
      : 'Browser navigation returned no response within the time limit');
    return finish({ code: netError ?? (error.name === 'TimeoutError'
      ? (result.httpStatus ? 'site-content-timeout' : 'timeout') : 'navigation-interrupted'), reason });
  }
}

export async function openCandidateBrowser(root, expectedVersion, { acceptDownloads = false, downloadsPath, role = candidateRole() } = {}) {
  const file = candidateFile(role);
  const script = await readFile(candidatePath(root, role));
  const text = script.toString('utf8');
  const [version] = metadata(text).version ?? [];
  assert.equal(version, expectedVersion);
  const candidate = { file, version, sha256: createHash('sha256').update(script).digest('hex') };
  const { chromium } = createRequire(join(root, 'tests/offline/package.json'))('playwright');
  const browser = await chromium.launch({ proxy: browserProxy(), timeout: 8_000, downloadsPath });
  try {
    const session = await browser.newContext({ acceptDownloads });
    session.setDefaultTimeout(2400);
    const trackCover = acceptDownloads ? await registerImageBridge(session) : undefined;
    await session.addInitScript({ content: '(\n' + preparePage.toString() + '\n)();\n' +
      'window.__esjInspectChapter = (' + inspectChapter.toString() + ');\n' +
      (trackCover ? '(' + installGmRequest.toString() + ')();\n' : '') + text +
      '\nwindow.__esjSmoke.returned = true;\n//# sourceURL=' + candidateSource });
    return { browser, candidate, session, trackCover };
  } catch (error) {
    await browser.close();
    throw error;
  }
}

export async function assertCandidateMount(page) {
  const mount = await page.evaluate(() => ({
    probe: window.__esjSmoke,
    styles: document.querySelectorAll('#esj-helper-ui-typography').length,
  }));
  assert.equal(mount.probe?.readyState, 'loading', 'The candidate started after document parsing');
  assert.equal(mount.probe?.beforeBody, true, 'The candidate did not start before the body');
  assert.equal(mount.probe?.returned, true, 'The checked-in script did not return from initial execution');
  assert.equal(mount.styles, 1, 'The initial typography marker is missing or duplicated');
}
