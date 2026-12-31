import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import test from 'node:test';
import { fetchImage, imageBudget, readResponse, requestExternalImage } from '../../src/platform/request.js';
import { fetchChapter } from '../../src/site/chapters.js';
import { createElapsedTimer } from '../../src/ui/elapsed-time.js';
import { ordinaryAppearanceRoute } from '../../src/site/appearance-compat.js';

test('O01 A response body can time out after headers arrive', async t => {
  let finishedHeaders = false;
  let aborted = false;
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    finishedHeaders = true;
    return {
      ok: true,
      text: () => new Promise((_, reject) => signal.addEventListener('abort', () => {
        aborted = true;
        reject(signal.reason);
      })),
    };
  });
  await assert.rejects(readResponse('https://book.invalid/chapter', {}, 15, response => response.text()), /请求超时/);
  assert.equal(finishedHeaders, true);
  assert.equal(aborted, true);
});

test('O02 A chapter retries twice and surfaces the final error', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.location = new URL('https://esjzone.one/detail/9001.html');
  t.after(() => { delete globalThis.location; delete globalThis.DOMParser; });
  const ch = { url: '/forum/9001/101.html' };
  const fetch = t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  for (const url of ['https://book.invalid/forum/9001/1.html', 'https://u:p@esjzone.one/forum/1/1.html',
    'https://esjzone.one:8080/forum/1/1.html', '/my/login', 'javascript:/forum/1/1.html']) {
    await assert.rejects(fetchChapter({ url }));
  }
  assert.equal(fetch.mock.callCount(), 0);
  const processed = assert.rejects(fetchChapter(ch), /HTTP 503/);
  await nextTurn();
  assert.equal(fetch.mock.callCount(), 1);
  t.mock.timers.tick(1_500);
  await nextTurn();
  assert.equal(fetch.mock.callCount(), 2);
  t.mock.timers.tick(3_000);
  await processed;
  assert.equal(fetch.mock.callCount(), 3);
  for (const status of [400, 404, 410, 401, 403, 429]) {
    fetch.mock.resetCalls();
    fetch.mock.mockImplementation(async () => ({ ok:false, status }));
    await assert.rejects(fetchChapter(ch), { state:status === 401 ? 'login' :
      [403,429].includes(status) ? 'restricted' : 'request-error' });
    assert.equal(fetch.mock.callCount(), 1);
  }
  fetch.mock.resetCalls();
  fetch.mock.mockImplementation(async () => ({ ok:true, url:'https://foreign.invalid' + ch.url,
    text() { assert.fail('Unexpected body read'); } }));
  await assert.rejects(fetchChapter(ch), { state:'missing' });
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(async () => ({ ok:true, status:200, url:'https://esjzone.one/my/login',
    text() { assert.fail('Unexpected login body read'); } }));
  await assert.rejects(fetchChapter(ch), { state:'login' });
  fetch.mock.resetCalls();
  fetch.mock.mockImplementation(async () => ({ ok:false, status:503 }));
  const controller = new AbortController();
  const stopped = assert.rejects(fetchChapter(ch, controller.signal), { name:'AbortError' });
  await nextTurn();
  controller.abort();
  await stopped;
  t.mock.timers.tick(1500);
  assert.equal(fetch.mock.callCount(), 1);
  const body = { querySelector: () => null };
  globalThis.DOMParser = class {
    parseFromString() { return { querySelector:q => q === '.forum-content' ? body : null,
      createTreeWalker:() => ({ nextNode:() => true }) }; }
  };
  globalThis.NodeFilter = {};
  t.after(() => { delete globalThis.NodeFilter; });
  fetch.mock.resetCalls();
  fetch.mock.mockImplementation(async (url, { signal }) => {
    if (fetch.mock.callCount() === 0) return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    return { ok:true, status:200, url, text:async () => '' };
  });
  const recovered = fetchChapter(ch);
  await nextTurn();
  t.mock.timers.tick(20000);
  await nextTurn();
  t.mock.timers.tick(1500);
  assert.equal(await recovered, body);
  assert.equal(fetch.mock.callCount(), 2);
});

test('O03 A cross-origin image timeout aborts the manager request', async t => {
  let options, aborted = false;
  globalThis.GM_xmlhttpRequest = request => {
    options = request;
    return { abort() { aborted = true; } };
  };
  t.after(() => { delete globalThis.GM_xmlhttpRequest; });
  await assert.rejects(requestExternalImage('https://art.invalid/picture', 15), /图片请求超时/);
  assert.equal(options.responseType, 'blob');
  assert.equal(options.anonymous, true);
  assert.equal(aborted, true);
});

test('O04 The timer uses elapsed monotonic time, preserves the final value and resets', t => {
  let now = 500;
  t.mock.method(performance, 'now', () => now);
  t.mock.timers.enable({ apis: ['setInterval'] });
  globalThis.document = new EventTarget();
  document.hidden = false;
  t.after(() => { delete globalThis.document; });
  const output = [];
  const timer = createElapsedTimer(value => output.push(value));
  timer.start();
  now += 8_000;
  t.mock.timers.tick(1000);
  document.hidden = true;
  now = 80_500;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(output, ['0s', '8s']);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  now = 725_500;
  t.mock.timers.tick(1000);
  now = 3_750_500;
  timer.stop();
  document.dispatchEvent(new Event('visibilitychange'));
  t.mock.timers.tick(5000);
  assert.deepEqual(output, ['0s', '8s', '1m20s', '12m05s', '1h02m30s']);
  timer.start();
  timer.reset();
  t.mock.timers.tick(1000);
  assert.deepEqual(output.slice(5), ['0s', '']);
});

test('O05 Legacy local settings migrate once and shared values win across mirrors', async t => {
  const key = 'esj-helper-preferences';
  const local = new Map([[key, JSON.stringify({ readingMode: 'override', readingScript: 'traditional',
    embedTags: false, compressEpub: false, chapterConcurrency: 5, imageConcurrency: 2, hideComments: true, hideSocialIcons: true })]]);
  let shared, writes = 0;
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: id => local.get(id),
    setItem: (id, value) => local.set(id, value),
    removeItem: id => local.delete(id),
  } });
  globalThis.GM = {
    getValue: async () => shared,
    setValue: async (_name, value) => { shared = value; writes++; },
  };
  t.after(() => {
    delete globalThis.GM;
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
  });
  const { defaultPreferences, readPreferences, savePreferences, readEarlyStylePreferences } = await import('../../src/preferences.js');
  const { appearanceFields, readInitialAppearance } = await import('../../src/preferences.js');
  const { darkAt } = await import('../../src/site/appearance.js');
  const clock = { appearanceMode:'clock' };
  for (const [start,end,expected] of [['09:00','17:00',[false,true,true,false,false]],
    ['19:00','06:00',[false,true,true,false,true]]]) {
    const fields = appearanceFields({ ...clock, appearanceStart:start, appearanceEnd:end });
    const at = ([hour,minute], offset) => darkAt(fields, false, new Date(2026,0,5,+hour,+minute + offset));
    const a = start.split(':'), b = end.split(':');
    assert.deepEqual([at(a,-1),at(a,0),at(b,-1),at(b,0),at([0,0],0)], expected);
  }
  assert.equal(appearanceFields(clock).appearanceMode, 'clock');
  for (const appearanceStart of [null,'9:00','24:00','03:60','06:00','00:00 ']) {
    assert.deepEqual(appearanceFields({ ...clock, appearanceStart }), appearanceFields({}));
  }
  for (const mode of ['site','system','dark']) for (const system of [true,false]) {
    assert.equal(darkAt({ appearanceMode:mode }, system), mode === 'dark' || mode === 'system' && system);
  }
  assert.equal(defaultPreferences.appleBooksFoldPagination, false);
  assert.equal(defaultPreferences.appearanceMode, 'site');
  assert.equal(defaultPreferences.appearanceTransition, false);
  for (const path of ['/', '/detail/9001.html', '/forum/9001/101.html', '/list-1', '/search', '/tags/1', '/my/record']) {
    assert(ordinaryAppearanceRoute(path), path);
  }
  for (const path of ['/my/login', '/my/logout', '/my/edit', '/forum/9001/post', '/detail/9001/edit']) {
    assert(!ordinaryAppearanceRoute(path), path);
  }
  const migrated = { ...defaultPreferences, readingScope: 'chapter', readingMode: 'override', readingScript: 'traditional', hideComments: true, hideSocialIcons: true };
  assert.deepEqual(await readPreferences(), migrated);
  assert.deepEqual(JSON.parse(shared), migrated);
  assert.equal(readEarlyStylePreferences().hideComments, true);
  assert.equal(readEarlyStylePreferences().blockAds, false);
  // Older cached preferences must keep the other switches.
  local.set('esj-helper-early-styles', JSON.stringify({ hideComments: true, hideSocialIcons: false, expiresAt: Date.now() + 10000 }));
  assert.equal(readEarlyStylePreferences().hideComments, true);
  assert.equal(readEarlyStylePreferences().blockAds, false);
  local.clear();
  local.set(key, JSON.stringify({ embedTags: false, readingScript: 'simplified' }));
  assert.deepEqual(await readPreferences(), migrated);
  assert.equal(writes, 1);
  shared = JSON.stringify({ ...migrated, blockAds: 'true', appleBooksFoldPagination: 'true' });
  assert.deepEqual(await readPreferences(), migrated);
  assert.equal(await savePreferences({ ...defaultPreferences, blockAds: true, appleBooksFoldPagination: true }), 'shared');
  assert.equal(readEarlyStylePreferences().blockAds, true);
  assert.equal((await readPreferences()).blockAds, true);
  assert.equal((await readPreferences()).appleBooksFoldPagination, true);
  assert.equal(await savePreferences(defaultPreferences), 'shared');
  assert.deepEqual(JSON.parse(shared), defaultPreferences);
  assert.deepEqual(await readPreferences(), defaultPreferences);
  assert.equal(readEarlyStylePreferences().hideComments, false);
  assert.equal(readEarlyStylePreferences().blockAds, false);
  const saved = { ...defaultPreferences, appearanceMode:'dark', appearanceDepth:'black' };
  assert.equal(await savePreferences(saved), 'shared');
  const seed = 'esj-helper-appearance';
  assert.deepEqual(JSON.parse(local.get(seed)), appearanceFields(saved));
  globalThis.GM.getValue = () => { throw Error('temporary'); };
  assert.equal((await readPreferences()).appearanceDepth, 'black');
  globalThis.GM.setValue = globalThis.GM.getValue;
  assert.equal(await savePreferences(defaultPreferences), 'temporary');
  assert.equal((await readPreferences()).appearanceMode, 'site');
  assert.deepEqual(readInitialAppearance(), appearanceFields(saved));
  delete globalThis.GM;
  globalThis.GM_getValue = () => JSON.stringify({ appearanceMode:'site' });
  globalThis.GM_setValue = () => {};
  t.after(() => { delete globalThis.GM_getValue; delete globalThis.GM_setValue; });
  const sync = await import('../../src/preferences.js?sync');
  assert.equal(sync.readInitialAppearance().appearanceMode, 'site');
  assert.equal((await sync.readPreferences()).appearanceMode, 'site');
});

test('O55 Image body limits fall back once to serial validated byte ranges', async t => {
  const chunk = 4 * 1024 * 1024;
  const bytes = new Uint8Array(chunk * 2 + 1);
  for (let i = 0; i < bytes.length; i++) bytes[i] = i % 251;
  const source = new Blob([bytes], { type: 'image/png' });
  const load = signal => requestExternalImage('https://art.invalid/large.png', 100, signal);
  t.after(() => { delete globalThis.GM_xmlhttpRequest; });
  for (const length of [123, chunk * 2, source.size]) {
    const ranges = [];
    let active = false;
    globalThis.GM_xmlhttpRequest = request => {
      assert.equal(active, false);
      active = true;
      const range = request.headers?.Range;
      ranges.push(range);
      queueMicrotask(() => {
        active = false;
        if (!range) {
          if (length > chunk * 2) return request.onerror();
          return request.onload({ status: 200, response: source.slice(0, length) });
        }
        const [, start, end] = range.match(/bytes=(\d+)-(\d+)/).map(Number);
        if (start) assert.equal(request.headers['If-Range'], '"v1"');
        request.onload({ status: 206, response: source.slice(start, end + 1, source.type),
          responseHeaders: 'ETag: "v1"\r\nContent-Range: bytes ' + start + '-' + end + '/' + length });
      });
    };
    const result = await load();
    assert.deepEqual(ranges, length <= chunk * 2 ? [undefined] :
      [undefined, 'bytes=0-4194303', 'bytes=4194304-8388607', 'bytes=8388608-8388608']);
    assert.deepEqual(new Uint8Array(await result.arrayBuffer()), bytes.subarray(0, length));
  }

  // A failed fetch body is distinct from CORS denial before headers.
  const date = 'Wed, 21 Oct 2015 07:28:00 GMT';
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    requests++;
    if (!headers) return { ok: true, status: 200, blob: async () => { throw new TypeError('body'); } };
    const [, start, end] = headers.Range.match(/bytes=(\d+)-(\d+)/).map(Number);
    assert.equal(headers['If-Range'], start ? date : undefined);
    return new Response(source.slice(start, end + 1, source.type), { status: 206, headers: {
      'Content-Range': 'bytes ' + start + '-' + end + '/' + source.size,
      'Last-Modified': date, ETag: 'W/"weak"'
    } });
  });
  const result = await fetchImage('https://art.invalid/fetch.png', {}, 1000);
  assert.equal(requests, 4);
  assert.deepEqual(new Uint8Array(await result.arrayBuffer()), bytes);

  for (const fault of ['200', '416', 'header', 'start', 'end', 'total', 'truncated', 'etag', 'lost', 'error', 'recover', 'timeout', 'abort']) {
    let calls = 0, stopped = false;
    const controller = new AbortController();
    globalThis.GM_xmlhttpRequest = req => {
      calls++;
      if (!req.headers) return req.onerror();
      const first = calls === 2;
      if (!first) {
        if (fault === 'error' || (fault === 'recover' && calls === 3)) return req.onerror();
        if (fault === 'timeout') return req.ontimeout();
        if (fault === 'abort') {
          queueMicrotask(() => controller.abort());
          return { abort() { stopped = true; } };
        }
      }
      const start = first ? 0 : chunk;
      const end = first ? chunk - 1 : chunk;
      const bad = key => !first && fault === key;
      const range = 'bytes ' + (start + bad('start')) + '-' + (end + bad('end')) + '/' + (chunk + 1 + bad('total'));
      req.onload({ status: !first && Number(fault) || 206,
        response: source.slice(start, end + 1 - bad('truncated')),
        responseHeaders: (bad('lost') ? '' : 'ETag: "' + (bad('etag') ? 'b' : 'a') + '"\n') +
          'Content-Range: ' + (bad('header') ? 'invalid' : range) });
    };
    if (fault === 'recover') assert.equal((await load()).size, chunk + 1);
    else await assert.rejects(load(controller.signal), fault === 'abort' ? { name: 'AbortError' } : /图片|分块/);
    assert.equal(calls, ['error', 'recover'].includes(fault) ? 4 : 3, fault);
    assert.equal(stopped, fault === 'abort');
  }

  // Exercise the actual image transport policy with a controlled clock.
  const { downloadImage, retryImage } = await import('../../src/export/epub/images.js');
  globalThis.location = new URL('https://book.invalid/');
  t.after(() => { delete globalThis.location; });
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const advance = async ms => { t.mock.timers.tick(ms); await nextTurn(); };
  const url = 'https://art.invalid/photo';
  let gm, aborts = 0, gmCalls = 0;
  globalThis.GM_xmlhttpRequest = request => {
    gm = request;
    gmCalls++;
    return { abort() { aborts++; } };
  };
  let task = requestExternalImage(url, 90000);
  await advance(30000);
  gm.onprogress({ loaded: 10 });
  await advance(10000);
  gm.onprogress({ loaded: 10 });
  const stalled = assert.rejects(task, { kind: 'timeout' });
  await advance(5000);
  await stalled;
  assert.equal(aborts, 1);
  assert.equal(gmCalls, 1);

  task = requestExternalImage(url, 90000);
  await advance(59999);
  assert.equal(aborts, 1);
  const noProgress = assert.rejects(task, { kind: 'timeout' });
  await advance(1);
  await noProgress;
  task = requestExternalImage(url, 90000);
  for (let i = 1; i < 9; i++) {
    await advance(10000);
    gm.onprogress({ loaded: i });
  }
  const hard = assert.rejects(task, { kind: 'timeout' });
  await advance(10000);
  await hard;
  assert.equal(aborts, 3);

  let stream;
  globalThis.fetch = async () => new Response(new ReadableStream({ start(controller) { stream = controller; } }));
  task = downloadImage(url);
  for (let i = 0; i < 4; i++) {
    await advance(10000);
    stream.enqueue(Uint8Array.of(i));
    await nextTurn();
  }
  stream.close();
  assert.deepEqual([...new Uint8Array(await (await task).arrayBuffer())], [0, 1, 2, 3]);
  const stopped = assert.rejects(downloadImage(url), { kind: 'timeout' });
  await nextTurn();
  await advance(15000);
  await stopped;
  stream.close();
  let fetches = 0;
  globalThis.fetch = async () => { fetches++; return new Promise(() => {}); };
  const headers = assert.rejects(downloadImage(url), { kind: 'timeout' });
  await advance(20000);
  await headers;
  assert.equal(fetches, 1);
  assert.equal(gmCalls, 3);

  globalThis.fetch = async (_, { headers }) => headers ? new Response('ignored') :
    { status: 200, blob: async () => { throw new TypeError('body'); } };
  task = downloadImage(url);
  await nextTurn();
  assert.equal(gmCalls, 4);
  assert.equal(gm.anonymous, true);
  gm.onload({ status: 200, response: source });
  assert.equal(await task, source);
  await assert.rejects(downloadImage('https://book.invalid/photo'), { kind: 'range' });
  await assert.rejects(downloadImage('https://user@art.invalid/photo'), { kind: 'range' });
  assert.equal(gmCalls, 4);
  for (const status of [404, 410, 429, 503]) {
    globalThis.fetch = async () => new Response('', { status, headers: { 'Retry-After': '2' } });
    const error = await downloadImage(url).catch(e => e);
    assert.equal(error.status, status);
    const budget = imageBudget();
    assert.equal(retryImage(error, budget), status === 429 || status === 503);
    if (error.retryable) assert.equal(budget.retryAt, Date.now() + 2000);
  }
  globalThis.fetch = async () => new Response('', { status: 429, headers: { 'Retry-After': '3600' } });
  await assert.rejects(downloadImage(url), { status: 429, retryable: false });
  globalThis.fetch = async () => new Response('short', { headers: { 'Content-Length': '50' } });
  await assert.rejects(downloadImage(url), { kind: 'truncated', retryable: true });
  assert.equal(gmCalls, 4);

  const budget = imageBudget();
  budget.requests = 1;
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  await assert.rejects(downloadImage(url, undefined, budget), { kind: 'budget' });
  assert.equal(gmCalls, 4);
  task = requestExternalImage(url, 90000);
  gm.onerror({ status: 0 });
  await nextTurn();
  assert.equal(gm.timeout, 45000);
  const rangeTimeout = assert.rejects(task, { kind: 'timeout', ranged: true });
  await advance(45000);
  await rangeTimeout;
  assert.equal(aborts, 4);
});
