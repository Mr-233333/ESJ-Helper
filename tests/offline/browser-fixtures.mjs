import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { fileURLToPath } from 'node:url';
import { candidatePath } from '../../scripts/acceptance/candidate.mjs';

const repo = new URL('../../', import.meta.url);
const fixtures = new URL('./fixtures/', import.meta.url);
import { openccData, brotliData } from '../../src/platform/data-sources.js';
import { offlineBytes } from '../../scripts/acceptance/test-data.mjs';

export const origin = 'https://esjzone.one';
export const bookPath = '/detail/9001.html';
export const settingsHash = '#esj-helper-settings-view';
export const preferencesKey = 'esj-helper-preferences';

const routes = new Map([
  [bookPath, 'detail.html'],
  ['/forum/9001/101.html', 'chapter-101.html'],
  ['/forum/9001/102.html', 'chapter-102.html'],
  ['/forum/9001/103.html', 'chapter-103.html'],
  ['/forum/9001/109.html', 'chapter-109.html'],
  ['/forum/9001/120.html', 'mapped.html'],
  ['/forum/9001/125.html', 'chapter-125.html'],
  ['/forum/9001/126.html', 'chapter-126.html'],
]);
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNQMHAAIgYIBQAPTgJB4qnmPgAAAABJRU5ErkJggg==', 'base64');

export function launchBrowser(engine = 'chromium', allowLoopback = false) {
  return engine === 'webkit' ? webkit.launch() : chromium.launch({
    args: ['--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND' + (allowLoopback ? ', EXCLUDE 127.0.0.1' : '')],
  });
}

export async function fixturePage(t, browser, {
  candidate = false, duplicate = false, preferences, failures = [], holds = new Map(), empty = false, clock = false, respond,
  previousScript, init, hasTouch = false,
} = {}) {
  const context = await browser.newContext({ offline: true, serviceWorkers: 'block', acceptDownloads: true, hasTouch });
  const unexpected = [];
  const errors = [];
  const requests = new Map();
  t.after(async () => {
    await context.close();
    assert.deepEqual(unexpected, [], 'Unexpected requests were blocked by the fixture router');
    assert.deepEqual(errors, [], 'Browser emitted an uncaught error');
  });
  context.setDefaultTimeout(2500);
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    // WebKit can report a local Worker or download Blob to the route handler.
    if (url.protocol === 'blob:' && url.origin === origin) return route.continue();
    const { pathname } = url;
    const key = url.origin === origin ? pathname : url.href;
    requests.set(key, (requests.get(key) ?? 0) + 1);
    if (respond && await respond(route, url)) return;
    if (holds.has(key)) await holds.get(key);
    if (failures.includes(key)) {
      if (url.origin !== origin) return route.abort('failed');
      return route.fulfill({ status: 503, body: 'Synthetic unavailable response' });
    }
    const spec = [openccData, brotliData].find(item => item.sources.includes(key));
    if (spec) {
      return route.fulfill({ contentType: 'application/octet-stream', headers: { 'access-control-allow-origin': '*' },
        body: await offlineBytes(spec) });
    }
    const mod = { '/__deps/core': 'opencc-js/dist/esm-lib/core.js', '/__deps/fflate': 'fflate/esm/browser.js' }[key];
    if (mod) return route.fulfill({ contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' },
      body: await readFile(new URL('./node_modules/' + mod, import.meta.url)) });
    if (key === 'https://art.invalid/fail.png') return route.abort('failed');
    if (key === 'https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js') {
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: '// @version 2.5.4\n' });
    }
    if (url.origin === origin) {
      if (pathname === '/images/cover.png' || pathname === '/images/shared.png') {
        return route.fulfill({ contentType: 'image/png', body: image });
      }
      if (pathname === '/assets/js/chinese_convert.js') {
        return route.fulfill({ contentType: 'application/javascript', body: await readFile(new URL('chinese_convert.js', fixtures)) });
      }
      if (/^\/__src\/(?:[\w-]+\/)*[\w-]+\.js$/.test(pathname)) {
        return route.fulfill({
          contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' },
          body: (await readFile(new URL(pathname.slice('/__src/'.length), new URL('src/', repo)), 'utf8'))
            .replace("'fflate'", "'/__deps/fflate'").replace("'opencc-js/core'", "'/__deps/core'"),
        });
      }
      if (routes.has(pathname)) {
        let body = empty ? '<!doctype html><title>未掛載頁面</title><main id="native">原有內容</main>'
          : await readFile(new URL(routes.get(pathname), fixtures), 'utf8');
        if (pathname === bookPath && url.searchParams.has('mapped')) {
          body = body.replace('/forum/9001/103.html', '/forum/9001/120.html');
        }
        if (pathname === bookPath && url.searchParams.has('ruby')) {
          body = body.replace('/forum/9001/101.html', '/forum/9001/125.html');
        }
        if (pathname === bookPath && url.searchParams.has('ruby-epub')) {
          const synopsis = await readFile(new URL('ruby-synopsis.html', fixtures), 'utf8');
          body = body.replace('/forum/9001/101.html', '/forum/9001/126.html')
            .replace('<div class="description">', '<div class="description">' + synopsis);
        }
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
      }
    }
    unexpected.push(url.href);
    return route.abort('blockedbyclient');
  });
  await context.addInitScript(({ prefs, storageKey }) => {
    if (prefs && !localStorage.getItem(storageKey)) localStorage.setItem(storageKey, JSON.stringify(prefs));
    window.fixtureImageRequests = [];
    window.GM_xmlhttpRequest = request => {
      window.fixtureImageRequests.push({ url: request.url, anonymous: request.anonymous, range: request.headers?.Range ?? null });
      queueMicrotask(() => request.onerror());
    };
  }, { prefs: preferences, storageKey: preferencesKey });
  if (init) await context.addInitScript(init);
  if (candidate) {
    const script = await readFile(candidatePath(fileURLToPath(repo)), 'utf8');
    const content = previousScript ? `
      if (localStorage.getItem('esj-test-upgraded') === 'yes') {
        window.GM = {
          getValue(key, fallback) { return localStorage.getItem('esj-test-gm:' + key) ?? fallback; },
          setValue(key, value) { localStorage.setItem('esj-test-gm:' + key, value); }
        };
        ${script}
      } else {
        ${previousScript}
      }
    ` : duplicate ? script + '\n' + script : script;
    await context.addInitScript({ content });
  }

  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  if (clock) await page.clock.install();
  return { page, requests };
}

export async function openExport(page, path = bookPath) {
  await page.goto(origin + path);
  await showExport(page);
}

export async function showExport(page) {
  await page.locator('#esj-download-trigger').click();
  const panel = page.locator('#esj-download-panel');
  await panel.locator('#esj-download-dialog[open] form:not([data-original-pending]) fieldset:not([disabled])').waitFor();
}

export function exportField(page, selector) {
  return page.locator('#esj-download-panel').locator(selector);
}

export async function returnToDownloadSettings(page) {
  const back = exportField(page, '.esj-progress-area[data-expanded] [data-return-download]');
  if (await back.isVisible()) await back.click();
}

export async function download(page, format, timeout = 8500, scenario) {
  await returnToDownloadSettings(page);
  let result;
  if (scenario) {
    const { observedDownload } = await import('./download-observer.mjs');
    result = await observedDownload(page, exportField(page, `button[value="${format}"]`), scenario, { timeout });
  } else {
    const event = page.waitForEvent('download', { timeout });
    await exportField(page, `button[value="${format}"]`).click();
    result = await event;
  }
  assert.equal(await result.failure(), null);
  assert.ok(result.suggestedFilename().endsWith('.' + format));
  return result.path();
}

export { openEpub } from '../../scripts/acceptance/download-files.mjs';

export async function golden(name) {
  return readFile(new URL('./golden/' + name, import.meta.url), 'utf8');
}

export function treeRss() {
  const processes = execFileSync('ps', ['-e', '-o', 'pid=,ppid=,rss='], { encoding: 'utf8' }).trim().split('\n')
    .map(row => row.trim().split(/\s+/).map(Number));
  const owned = new Set([process.pid]);
  for (let size = 0; size !== owned.size;) {
    size = owned.size;
    for (const [pid, parent] of processes) if (owned.has(parent)) owned.add(pid);
  }
  return processes.reduce((total, [pid, , rss]) => total + (owned.has(pid) ? rss * 1024 : 0), 0);
}
