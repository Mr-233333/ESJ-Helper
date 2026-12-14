import { appendFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { inspectChapter } from '../../src/site/chapter-status.js';
import { matchesChapter } from '../../src/site/password-frame.js';
import { guestHost } from './mirrors.mjs';

const origin = 'https://' + guestHost;
const paths = { session: '/my', detail: '/detail/1796840387.html', chapter: '/forum/1796840387/633826.html' };

// Evaluate only our own code on a blank offline page. No site script, frame,
// font, image or stylesheet is loaded. Only aggregate observations leave it.
function inspect({ html, paths, step, origin }) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const { state, body } = window.inspectChapter(doc);
  if (state === 'request-error') return { status: 'NETWORK_ERROR' };
  const login = doc.querySelector('input[name=pwd], a.btn-send[data-send=mem_login], form[action*="/my/login"] input[type=password]');
  const loggedOut = doc.querySelector('a[href*="/my/login"]');
  if (state === 'restricted' || state === 'locked') return { status: 'BLOCKED' };
  if (login || state === 'login') return { status: 'AUTH_REQUIRED' };
  if (doc.querySelector('#oops')) return { status: loggedOut ? 'AUTH_REQUIRED' : 'BLOCKED' };
  if (step === 'session') {
    const authenticated = Boolean(doc.querySelector('a[href*="logout"], a[href*="exit"]'));
    return { status: authenticated ? 'PASS' : 'AUTH_REQUIRED', authenticated };
  }
  const url = origin + paths[step];
  for (const node of doc.querySelectorAll('link[rel=canonical], meta[property="og:url"]')) {
    const declared = node.getAttribute('href') || node.getAttribute('content');
    if (declared) {
      const reference = new URL(declared, url);
      if (reference.origin !== origin || reference.pathname !== paths[step]) return { status: 'FAIL' };
    }
  }
  if (step === 'detail') {
    const links = [...doc.querySelectorAll('#chapterList a[href]')].filter(a => a.textContent.trim())
      .map(a => new URL(a.getAttribute('href'), url)).filter(link =>
        link.origin === origin && /^\/forum\/1796840387\/\d+\.html$/.test(link.pathname));
    const target = links.some(link => link.pathname === paths.chapter);
    const detail = Boolean(doc.querySelector('.book-detail h2')?.textContent.trim());
    return { status: detail && target ? 'PASS' : loggedOut ? 'AUTH_REQUIRED' : 'FAIL', chapters: links.length, target };
  }
  const prompt = body?.querySelector('#pw, .btn-send-pw, [role=alert], .alert-danger');
  body?.querySelectorAll('script, style, noscript, template, form, [hidden]').forEach(node => node.remove());
  const paragraphs = [...body?.querySelectorAll('p') ?? []].filter(p => p.textContent.trim()).length;
  const letters = body?.textContent.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  const identity = state === 'readable' && window.matchesChapter(doc, url);
  const readable = Boolean(identity && paragraphs && letters >= 100 && !prompt);
  return { status: readable ? 'PASS' : loggedOut ? 'AUTH_REQUIRED' : 'FAIL', identity, paragraphs, readable };
}

export async function preflight(page, get) {
  await page.evaluate('window.inspectChapter = (' + inspectChapter.toString() +
    '); window.matchesChapter = (' + matchesChapter.toString() + ');');
  const checks = {};
  for (const [step, path] of Object.entries(paths)) {
    const start = performance.now();
    let observation;
    try {
      const url = origin + path;
      let response = await get(url);
      if (step === 'session' && response.redirect === origin + '/my/') response = await get(response.redirect);
      const { status, challenge, redirect, html } = response;
      if (challenge || [403, 429, 451].includes(status)) observation = { status: 'BLOCKED' };
      else if (status === 401 || redirect?.startsWith(origin + '/my/login')) observation = { status: 'AUTH_REQUIRED' };
      else if (status === 408 || status >= 500) observation = { status: 'NETWORK_ERROR' };
      else if (status !== 200) observation = { status: redirect ? 'BLOCKED' : 'FAIL' };
      else observation = await page.evaluate(inspect, { html, paths, step, origin });
    } catch (error) {
      observation = { status: error.network ? 'NETWORK_ERROR' : 'FAIL' };
    }
    checks[step] = { ...observation, durationMs: Math.round(performance.now() - start) };
    if (observation.status !== 'PASS') return { status: observation.status, checks };
  }
  return { status: 'PASS', checks };
}

export async function runAuthenticated(value) {
  if (!value) return { status: 'SKIP' };
  let storageState;
  try {
    storageState = JSON.parse(value);
    if (storageState.origins.length || !storageState.cookies.length ||
        !storageState.cookies.every(cookie => [guestHost, '.' + guestHost].includes(cookie.domain) &&
          typeof cookie.value === 'string' && typeof cookie.name === 'string')) throw new Error();
  } catch { return { status: 'AUTH_REQUIRED' }; }
  const { chromium, request } = createRequire(new URL('../../tests/offline/package.json', import.meta.url))('playwright');
  const browser = await chromium.launch({ args: ['--disable-background-networking'] });
  let client;
  try {
    const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
    client = await request.newContext({ storageState, ignoreHTTPSErrors: false, timeout: 30000 });
    return await preflight(page, async url => {
      try {
        const response = await client.get(url, { maxRedirects: 0, maxRetries: 0 });
        const headers = response.headers();
        return {
          status: response.status(), challenge: headers['cf-mitigated'] === 'challenge',
          redirect: headers.location && new URL(headers.location, url).href,
          html: response.ok() ? await response.text() : ''
        };
      } catch { throw Object.assign(new Error(), { network: true }); }
    });
  } finally {
    await client?.dispose().catch(() => {});
    await browser.close();
  }
}

if (import.meta.main) {
  const state = process.env.ESJ_TEST_STORAGE_STATE;
  delete process.env.ESJ_TEST_STORAGE_STATE;
  const report = await runAuthenticated(state).catch(() => ({ status: 'FAIL' }));
  const output = JSON.stringify(report);
  console.log(output);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
    '## Authenticated Preflight — ' + report.status + '\n\n    ' + output + '\n');
  if (report.status !== 'PASS') process.exitCode = 1;
}
