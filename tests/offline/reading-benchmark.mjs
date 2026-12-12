// Optional local comparison. No Playwright routing (would disable the HTTP cache).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { offlineBytes } from '../../scripts/acceptance/test-data.mjs';
import { openccData } from '../../src/platform/data-sources.js';

const [baseline, candidate = 'ESJ-Helper.alpha.user.js'] = process.argv.slice(2);
const smoke = process.argv.includes('--smoke');
const full = await readFile(new URL('./node_modules/opencc-js/dist/umd/full.js', import.meta.url));
const wheel = await offlineBytes(openccData);
const js = new Map([
  ['/core.js', await readFile('node_modules/opencc-js/dist/esm-lib/core.js')],
  ['/fflate.js', await readFile('node_modules/fflate/esm/browser.js')],
  ['/full.js', full],
  // Independent compute breakdown, outside the timed navigation.
  ['/wheel.js', (await readFile('src/conversion/wheel.js', 'utf8'))
    .replace("'fflate'", "'/fflate.js'").replace("'opencc-js/core'", "'/core.js'")
    .replace('return output;', 'window.unpack += performance.now() - started; return output;')
    .replace('const input =', 'const started = performance.now(); const input =')
    .replace('const config =', 'const start = performance.now(); const config =')
    .replace('chain(config.conversion_chain) };', 'chain(config.conversion_chain) }; window.parse += performance.now() - start;')]
]);
const sample = [
  '雲端地圖與軟體滑鼠，學校後面的圖書館。風從遠方吹過，尋找失落的魔法書。',
  '云端地图与软件鼠标，学校后面的图书馆。风从远方吹过，寻找失落的魔法书。'
];
let direction, unavailable = false;
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path.startsWith('/forum/')) {
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(`<!doctype html><title>測試</title><body>
      <div class="customizer"><div class="customizer-body"><div class="customizer-text-switch"><button class="trans active" data-encode="0">原</button></div></div></div>
      <div class="offcanvas-wrapper"><div class="entry-navigation"><a class="view-all" href="/detail/9001.html">目录</a></div>
      <div class="forum-content">${('<p>' + sample[direction].repeat(3) + '</p>').repeat(100)}</div></div>
      <script>begin(document.querySelector('.forum-content'))</script>`);
  }
  if (unavailable || (!js.has(path) && !path.endsWith('.whl'))) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': js.has(path) ? 'application/javascript' : 'application/octet-stream',
    'Cache-Control': 'public,max-age=31536000,immutable' });
  res.end(js.get(path) ?? wheel);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const scripts = await Promise.all([baseline, candidate].map(async path => (await readFile(path, 'utf8'))
  .replace('https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js', base + '/full.js')
  .replace('https://files.pythonhosted.org/', base + '/')));
const comparingWheel = scripts[0].includes('opencc_data-1.4.2');
const options = { args: ['--enable-precise-memory-info', '--disable-background-networking',
  '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] };
function measure({ preferences, first }) {
  localStorage.setItem('esj-helper-preferences', JSON.stringify(preferences));
  const now = () => performance.now();
  const stats = window.stats = { hash: 0, read: 0, frames: 0, gap: 0, long: 0, apply: 0 };
  const heap = performance.memory.usedJSHeapSize;
  const digest = crypto.subtle.digest.bind(crypto.subtle);
  crypto.subtle.digest = async (...args) => {
    const start = now(), result = await digest(...args);
    if (args[1].byteLength === 1089022) stats.c2Hash = now() - start;
    stats.hash += now() - start;
    return result;
  };
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const query = put.apply(this, args);
    if (args[1]?.startsWith('esj:derived:')) this.transaction.addEventListener('complete', () => { window.written = true; });
    return query;
  };
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (...args) {
    const start = now(), query = get.apply(this, args);
    query.addEventListener('success', () => { stats.read += now() - start; });
    return query;
  };
  const clone = Node.prototype.cloneNode;
  let lastClone, last = now();
  Node.prototype.cloneNode = function (...args) {
    if (this.classList?.contains('forum-content')) lastClone = now();
    return clone.apply(this, args);
  };
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) stats.long = Math.max(stats.long, entry.duration);
  }).observe({ type: 'longtask' });
  const interval = setInterval(() => { stats.gap = Math.max(stats.gap, now() - last - 5); last = now(); }, 5);
  window.begin = body => {
    const start = now();
    function frame() {
      if (!stats.done) { stats.frames++; requestAnimationFrame(frame); }
    }
    requestAnimationFrame(frame);
    const complete = () => {
      if (stats.done || !body.lastChild.textContent.startsWith(first)) return;
      stats.elapsed = now() - start;
      stats.apply = lastClone ? now() - lastClone : 0;
      stats.done = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        clearInterval(interval);
        stats.heapMiB = (performance.memory.usedJSHeapSize - heap) / 1048576;
        const entries = performance.getEntriesByType('resource').filter(r => /full\.js|\.whl/.test(r.name));
        stats.transferred = entries.reduce((sum, r) => sum + r.transferSize, 0);
        stats.fetchMs = entries[0]?.duration ?? 0;
        stats.ready = true;
      }));
    };
    new MutationObserver(complete).observe(body, { subtree: true, characterData: true });
    if (preferences.readingScope === 'default') addEventListener('load', complete);
  };
}
async function compute({ modern, settings, text }) {
  const now = () => performance.now();
  window.unpack = window.parse = 0;
  let builder = window.OpenCC?.Converter, index = 0;
  if (modern) {
    const { wheelConverter, indexWheel } = await import('/wheel.js');
    const response = await fetch(performance.getEntriesByType('resource').find(e => e.name.endsWith('.whl')).name);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const start = now();
    builder = wheelConverter(indexWheel(bytes));
    index = now() - start;
  }
  const begin = now(), convert = await builder(settings);
  const init = now() - begin - window.unpack - window.parse;
  const start = now();
  for (let i = 0; i < 5; i++) convert(text);
  return { index, unpack: window.unpack, parse: window.parse - window.unpack, init, reuse: (now() - start) / 5 };
}
const results = [];
async function visit(context, version, mode, turns) {
  const modern = scripts[version].includes('opencc_data-1.4.2');
  const derived = scripts[version].includes('esj:derived:opencc:');
  direction = mode < 2 ? 0 : 1;
  const tw = mode % 2 ? 'twp' : 'tw', disabled = mode === 4;
  const settings = direction ? { from: 'cn', to: tw } : { from: tw, to: 'cn' };
  const preferences = { readingScope: disabled ? 'default' : 'chapter', readingMode: 'override',
    readingScript: direction ? 'traditional' : 'simplified', readingIdioms: !!(mode % 2) };
  const page = await context.newPage();
  const config = { preferences, first: sample[disabled ? direction : 1 - direction][0] };
  await page.addInitScript({ content: `(${measure})(${JSON.stringify(config)});\n` + scripts[version] });
  for (const turn of turns) {
    await page.goto(base + '/forum/9001/' + (turn === 'next' ? 102 : 101) + '.html');
    await page.waitForFunction(() => window.stats?.ready, null, { timeout: 5000 });
    const row = await page.evaluate(() => window.stats);
    if (disabled || !['cold', 'seed'].includes(turn)) assert.equal(row.transferred, 0, JSON.stringify(row));
    else assert.ok(row.transferred > 0);
    if (derived && direction && !disabled) {
      // Exclude the background write from the cold reading measurement.
      if (turn === 'cold' || turn === 'seed') await page.waitForFunction(() => window.written, null, { timeout: 10000 });
      else row.verifiedC2 = row.c2Hash !== undefined;
    }
    if (!comparingWheel && turn === 'cold' && !disabled) Object.assign(row, await page.evaluate(compute,
      { modern, settings, text: sample[direction].repeat(300) }));
    results.push({ mode, version, turn, ...row });
  }
  await page.close();
}
const browser = await chromium.launch(options);
const dir = await mkdtemp(join(tmpdir(), 'esj-reading-'));
try {
  for (let trial = 0; trial < (smoke ? 1 : 3); trial++) {
    for (const mode of smoke ? [3] : comparingWheel ? [2, 3] : [0, 1, 2, 3, 4]) for (const version of [trial % 2, 1 - trial % 2]) {
      const context = await browser.newContext();
      await visit(context, version, mode, ['cold', 'hot', 'next']);
      await context.close();
    }
  }
  // New profile and process, then relaunch it with both data endpoints unavailable.
  for (const version of smoke ? [] : [0, 1]) for (const turn of ['seed', 'restart']) {
    unavailable = turn === 'restart';
    const context = await chromium.launchPersistentContext(join(dir, String(version)), options);
    try { await visit(context, version, comparingWheel ? 3 : 1, [turn]); } finally { await context.close(); }
  }
  console.log(JSON.stringify({ browser: browser.version(), results }));
} finally {
  await browser.close();
  server.close();
  await rm(dir, { recursive: true, force: true });
}
