import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import test from 'node:test';
import { readResponse, requestExternalImage } from '../../src/platform/request.js';
import { fetchChapter } from '../../src/site/chapters.js';
import { createElapsedTimer } from '../../src/ui/elapsed-time.js';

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
  const fetch = t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  const processed = assert.rejects(fetchChapter({ url: 'https://book.invalid/chapter' }), /HTTP 503/);
  await nextTurn();
  assert.equal(fetch.mock.callCount(), 1);
  t.mock.timers.tick(1_500);
  await nextTurn();
  assert.equal(fetch.mock.callCount(), 2);
  t.mock.timers.tick(3_000);
  await processed;
  assert.equal(fetch.mock.callCount(), 3);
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
    chapterConcurrency: 5, imageConcurrency: 2, hideComments: true })]]);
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
  const migrated = { ...defaultPreferences, readingScope: 'chapter', readingMode: 'override', readingScript: 'traditional', hideComments: true };
  assert.deepEqual(await readPreferences(), migrated);
  assert.deepEqual(JSON.parse(shared), migrated);
  assert.equal(readEarlyStylePreferences().hideComments, true);
  local.clear();
  local.set(key, JSON.stringify({ embedTags: false, readingScript: 'simplified' }));
  assert.deepEqual(await readPreferences(), migrated);
  assert.equal(writes, 1);
  assert.equal(await savePreferences(defaultPreferences), 'shared');
  assert.deepEqual(JSON.parse(shared), defaultPreferences);
  assert.deepEqual(await readPreferences(), defaultPreferences);
  assert.equal(readEarlyStylePreferences().hideComments, false);
});
