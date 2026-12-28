import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { candidatePath } from '../../scripts/acceptance/candidate.mjs';
import { offlineBytes } from '../../scripts/acceptance/test-data.mjs';
import { openccData } from '../../src/platform/data-sources.js';
import { c2 } from '../../src/conversion/s2-cache.js';
import { bookPath, fixturePage, launchBrowser, origin } from './browser-fixtures.mjs';

// Control idle dispatch and the short storage deadline independently of machine
// speed. Count the Wheel reader's bounded output buffers, not elapsed time.
function monitor({ key, entries }) {
  const stats = window.stats = { reads: 0, writes: 0, inflates: [], deadlines: 0 };
  const lengths = new Set(entries.map(([, n]) => n + 1));
  window.Uint8Array = new Proxy(Uint8Array, {
    construct(target, args) {
      if (lengths.has(args[0])) stats.inflates.push(args[0] - 1);
      return Reflect.construct(target, args);
    }
  });
  const store = IDBObjectStore.prototype;
  const get = store.get, put = store.put;
  store.get = function (id) {
    if (id === key) stats.reads++;
    return get.call(this, id);
  };
  store.put = function (value, id) {
    if (id === key) {
      stats.writes++;
      if (window.quota) throw new DOMException('quota', 'QuotaExceededError');
    }
    return put.call(this, value, id);
  };
  const schedule = window.setTimeout;
  window.setTimeout = (fn, ms, ...args) => {
    if (ms === 60) {
      stats.deadlines++;
      window.expireRead = fn;
      return schedule(fn, 5000);
    }
    return schedule(fn, ms === 2500 ? 0 : ms, ...args);
  };
  window.requestIdleCallback = fn => { window.idle = fn; return 1; };
  window.cancelIdleCallback = () => { window.idle = undefined; };
  window.flush = async () => {
    const now = Date.now();
    Date.now = () => now + 3000;
    await window.idle();
  };
}

const plain = '雲端地圖與軟件鼠標';
const regional = '雲端地圖與軟體滑鼠';
const chapter = origin + '/forum/9001/101.html';
const body = `<!doctype html><title>測試</title>
<div class="customizer"><div class="customizer-body"><div class="customizer-text-switch">
<button class="trans active" data-encode="0">原</button></div></div></div>
<div class="offcanvas-wrapper"><div class="entry-navigation"><a class="view-all" href="/detail/9001.html">目錄</a></div>
<div class="forum-content"><p>云端地图与软件鼠标</p></div></div>`;

async function flush(page) {
  await page.waitForFunction(() => !!window.idle);
  await page.evaluate(() => window.flush());
}

test('O50 Candidate warms one C2, switches idioms and reuses both records across offline browser restart', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'esj-c2-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const code = await readFile(candidatePath(process.cwd()), 'utf8');
  let requests = 0;
  const unexpected = [];
  for (const restart of [false, true]) {
    const context = await chromium.launchPersistentContext(dir, { offline: true, serviceWorkers: 'block',
      args: ['--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND'] });
    try {
      await context.route('**/*', async route => {
        const url = route.request().url();
        if (url === chapter) return route.fulfill({ contentType: 'text/html;charset=utf-8', body });
        if (url === openccData.sources[0] && !restart) {
          requests++;
          return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: await offlineBytes(openccData) });
        }
        unexpected.push(new URL(url).hostname);
        await route.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      await page.addInitScript({ content: `(${monitor})(${JSON.stringify(c2)});
        localStorage.setItem('esj-helper-preferences', JSON.stringify({ readingScope: 'chapter',
          readingMode: 'override', readingScript: 'traditional', readingIdioms: ${restart} || !!sessionStorage.hot }));
        ${code}` });
      await page.goto(chapter);
      const converted = text => page.waitForFunction(value => document.querySelector('.forum-content p').textContent === value, text);
      if (!restart) {
        await converted(plain);
        assert.equal(await page.evaluate(() => stats.writes), 0);
        await flush(page);
        const cold = await page.evaluate(() => { sessionStorage.hot = '1'; return stats; });
        assert.equal(cold.writes, 1);
        assert.deepEqual(cold.inflates.sort(), c2.entries.map(([, n]) => n).sort());
        await page.reload();
      }
      await converted(regional);
      await page.evaluate(() => {
        window.switchMode = (readingScope, readingScript, readingIdioms) => {
          localStorage.setItem('esj-helper-preferences', JSON.stringify({
            readingScope, readingScript, readingIdioms, readingMode: 'override'
          }));
          window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        };
        switchMode('chapter', 'traditional', false);
      });
      await converted(plain);
      await page.evaluate(() => {
        switchMode('chapter', 'simplified', true);
        switchMode('default', 'traditional', false);
      });
      await converted('云端地图与软件鼠标');
      await page.evaluate(() => switchMode('chapter', 'traditional', true));
      await converted(regional);
      assert.deepEqual(await page.evaluate(() => stats), { reads: 1, writes: 0, inflates: [], deadlines: 1 });
    } finally { await context.close(); }
  }
  assert.equal(requests, 1);
  assert.deepEqual(unexpected, []);
});

// O50 owns two persistent sessions. O51 and O52 need only fresh contexts.
let browser;
after(async () => browser?.close());
async function setup(t) {
  browser ??= await launchBrowser();
  const failures = [];
  const { page, requests } = await fixturePage(t, browser, { failures });
  await page.context().addInitScript(monitor, c2);
  await page.context().addInitScript(key => {
    window.mutate = fn => new Promise((resolve, reject) => {
      const open = indexedDB.open('esj-public-data', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('data');
      open.onsuccess = () => {
        const tx = open.result.transaction('data', 'readwrite');
        const store = tx.objectStore('data');
        const read = store.get(key);
        read.onsuccess = () => fn(store, key, read.result);
        tx.oncomplete = () => { open.result.close(); resolve(); };
        tx.onabort = reject;
      };
    });
    window.init = async () => {
      const { getOpenCCConverter } = await import('/__src/conversion/opencc.js');
      const { prepareIdleData, exportBusy } = await import('/__src/platform/data-idle.js');
      window.busy = exportBusy;
      window.convert = async (idioms = false, signal) =>
        (await getOpenCCConverter('traditional', idioms, signal))('云端地图与软件鼠标');
      window.reverse = async () => (await getOpenCCConverter('simplified', true))('雲端地圖與軟體滑鼠');
      prepareIdleData();
    };
  }, c2.key);
  await page.goto(origin + bookPath);
  await page.evaluate(() => window.init());
  return { page, requests, failures };
}

test('O51 Invalid C2, old versions, quota and late opens safely fall back without deleting unrelated records', async t => {
  const { page, requests, failures } = await setup(t);
  await page.evaluate(() => mutate((store, key) => {
    store.put(1, key.replace(':c2-v1:', ':c2-v0:'));
    store.put(2, key.replace(':1.4.2:', ':1.4.1:'));
    store.put(6, key.replace(':c2-v1:', ':c2-v2:'));
    store.put(7, key.replace(':1.4.2:', ':1.4.3:'));
    store.put(3, key + ':unrelated');
    store.put(4, 'another-site');
    store.put(5, 'esj:brotli:original');
  }));
  await page.reload();
  await page.evaluate(() => init());
  assert.equal(await page.evaluate(() => convert()), plain);
  await flush(page);
  const keys = await page.evaluate(async () => {
    let keys;
    await mutate(store => { store.getAllKeys().onsuccess = event => { keys = event.target.result; }; });
    return keys;
  });
  assert.deepEqual(keys.sort(), [c2.key, c2.key.replace(':c2-v1:', ':c2-v2:'),
    c2.key.replace(':1.4.2:', ':1.4.3:'), c2.key + ':unrelated', 'another-site', 'esj:brotli:original',
    ['esj', openccData.id, openccData.version, openccData.format, openccData.sha].join(':')].sort());
  for (const issue of ['type', 'truncated', 'hash', 'quota']) {
    await page.evaluate(issue => mutate((store, key, value) => {
      value[0] ^= 1;
      store.put(issue === 'type' ? value.buffer : issue === 'truncated' ? value.slice(1) : value, key);
    }), issue);
    await page.reload();
    await page.evaluate(() => init());
    assert.equal(await page.evaluate(async issue => { window.quota = issue === 'quota'; return convert(true); }, issue), regional);
    assert.equal(await page.evaluate(() => stats.writes), 0);
    await flush(page);
    const result = await page.evaluate(() => stats);
    assert.equal(result.writes, 1);
    assert.equal(result.inflates.filter(n => n === 1006430).length, 1);
  }
  await page.reload();
  await page.evaluate(() => init());
  // The failed replacement must leave the damaged value, recover on the next page.
  assert.equal(await page.evaluate(() => convert()), plain);
  await flush(page);
  assert.equal(await page.evaluate(() => stats.writes), 1);
  await page.reload();
  await page.evaluate(() => init());
  assert.equal(await page.evaluate(() => reverse()), '云端地图与软件鼠标');
  assert.equal(await page.evaluate(() => stats.reads), 0);
  const result = await page.evaluate(async () => {
    const open = indexedDB.open.bind(indexedDB);
    let released, closed = false;
    indexedDB.open = (...args) => {
      const request = open(...args);
      request.addEventListener('success', event => {
        event.stopImmediatePropagation();
        const close = request.result.close.bind(request.result);
        request.result.close = () => { closed = true; close(); };
        released = () => request.onsuccess();
        window.expireRead();
      }, { once: true });
      return request;
    };
    const output = await convert();
    released();
    indexedDB.open = open;
    return { output, other: await convert(true), closed, stats, queued: !!window.idle };
  });
  assert.deepEqual([result.output, result.other, result.closed, result.queued], [plain, regional, true, false]);
  assert.equal(result.stats.deadlines, 1);
  assert.equal(result.stats.reads + result.stats.writes, 0);
  await page.reload();
  await page.evaluate(() => init());
  assert.equal(await page.evaluate(() => convert()), plain);
  assert.deepEqual(await page.evaluate(() => stats.inflates), []);
  assert.equal(requests.get(openccData.sources[0]), 1);
  // A verified derived entry never substitutes for the original dependency.
  await page.evaluate(raw => mutate(store => store.delete(raw)),
    ['esj', openccData.id, openccData.version, openccData.format, openccData.sha].join(':'));
  failures.push(...openccData.sources);
  await page.reload();
  await page.evaluate(() => init());
  await assert.rejects(page.evaluate(() => convert()), /No verified resource/);
  assert.equal(await page.evaluate(() => stats.reads), 0);
});

test('O52 Shared preparation respects cancellation, visibility, busy periods and a competing tab', async t => {
  const { page, requests } = await setup(t);
  assert.equal(await page.evaluate(() => stats.reads), 0);
  // Losing one client during the shared read does not cancel another.
  const first = await page.evaluate(async () => {
    const a = new AbortController();
    const b = new AbortController();
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key) {
      if (key.startsWith('esj:derived:')) a.abort();
      return get.call(this, key);
    };
    const results = await Promise.all([convert(true, a.signal).catch(error => error.name), convert(false, b.signal)]);
    IDBObjectStore.prototype.get = get;
    window.owner = b;
    return results;
  });
  assert.deepEqual(first, ['AbortError', plain]);
  await page.waitForFunction(() => !!window.idle);
  await page.evaluate(() => {
    owner.abort();
    if (window.idle) throw Error('cancelled user left a scheduled write');
  });
  assert.deepEqual(await page.evaluate(() => Promise.all([convert(), convert(true), convert()])), [plain, regional, plain]);
  await page.waitForFunction(() => !!window.idle);
  await page.evaluate(async () => {
    const stale = window.idle;
    busy(true);
    await stale();
    busy(false);
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    await stale();
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    await stale();
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  assert.equal(await page.evaluate(() => stats.writes), 0);

  const other = await page.context().newPage();
  await other.goto(origin + bookPath);
  await other.evaluate(() => init());
  // Hold the first writer while the second tab reads and asks for a nonblocking lock.
  await page.evaluate(() => {
    const request = navigator.locks.request.bind(navigator.locks);
    navigator.locks.request = (name, options, callback) => request(name, options, async lock => {
      if (!options.ifAvailable || !lock) throw Error('Unexpected lock mode');
      await new Promise(resolve => { window.release = resolve; });
      return callback(lock);
    });
  });
  const writing = flush(page);
  await page.waitForFunction(() => !!window.release);
  try {
    assert.equal(await other.evaluate(() => convert(true)), regional);
    await flush(other);
    assert.equal(await other.evaluate(() => stats.writes), 0);
  } finally {
    await page.evaluate(() => release());
    await writing;
  }
  const stats = await page.evaluate(() => window.stats);
  assert.equal(stats.reads, 1);
  assert.equal(stats.writes, 1);
  assert.deepEqual(stats.inflates.sort(), c2.entries.map(([, n]) => n).sort());
  assert.equal(requests.get(openccData.sources[0]), 1);
  await other.reload();
  await other.evaluate(() => init());
  assert.equal(await other.evaluate(() => convert()), plain);
  assert.deepEqual(await other.evaluate(() => window.stats.inflates), []);
  assert.equal(await other.evaluate(() => Object.keys(localStorage).some(key => key.startsWith('esj:derived:'))), false);
});
