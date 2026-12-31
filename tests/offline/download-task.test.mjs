import { settingsMotion } from './settings-motion.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { bookPath, download, exportField, fixturePage, launchBrowser, openEpub,
  openExport, origin, returnToDownloadSettings, showExport } from './browser-fixtures.mjs';
import { downloadTips } from '../../src/ui/download-tips.js';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

const chapter = id => `/forum/9001/${id}.html`;
const status = page => exportField(page, '.esj-status');
const cancel = page => exportField(page, '[data-cancel-download]');
const back = page => exportField(page, '[data-return-download]');

function mockWakeLock({ delayFirst = false } = {}) {
  window.wake = { calls: [], released: [] };
  Object.defineProperty(navigator, 'wakeLock', { value: {
    async request(kind) {
      const id = wake.calls.push(kind);
      if (wake.deny) throw new DOMException('Unavailable', 'NotAllowedError');
      if (id === 1 && delayFirst) await new Promise(resolve => { wake.grant = resolve; });
      const lock = new EventTarget();
      lock.release = async () => {
        wake.released.push(id);
        lock.released = true;
        lock.dispatchEvent(new Event('release'));
      };
      wake.current = lock;
      return lock;
    }
  } });
}

function trackDownloads(page) {
  const downloads = [];
  page.on('download', file => downloads.push(file));
  return downloads;
}

async function cancelExport(page) {
  // Dispatch a second click in the same turn to exercise the cancellation guard.
  await cancel(page).evaluate(button => {
    button.click();
    if (!button.disabled) throw new Error('Cancel did not disable immediately');
    button.click();
  });
  await back(page).waitFor();
  assert.match(await status(page).textContent(), /^下[載载]已取消$/);
  assert.equal(await status(page).getAttribute('data-error'), null);
  assert.equal(await cancel(page).isHidden(), true);
}

test('O30 Cancellation releases the raw detail fetch and chapter retry without a file', async t => {
  const body = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
  const { page, requests } = await fixturePage(t, browser, { candidate: true, clock: true, respond: async (route, url) => {
    if (url.pathname === bookPath) {
      if (route.request().isNavigationRequest()) {
        await route.fulfill({ contentType: 'text/html', body: body.replace('data-encode="0"', 'data-encode="1"') });
      } else if (requests.get(bookPath) === 2) {
        // Hold the shared original detail response until AbortController stops it.
        return true;
      } else await route.fulfill({ contentType: 'text/html', body });
      return true;
    }
    if (url.pathname === chapter(101) && requests.get(chapter(101)) === 1) {
      await route.fulfill({ status: 503, body: 'Synthetic failure' });
      return true;
    }
    return false;
  } });
  const files = trackDownloads(page);
  await page.addInitScript(mockWakeLock, { delayFirst: true });
  await page.addInitScript(() => {
    window.abortedPaths = [];
    const fetch = window.fetch;
    window.fetch = (input, options) => {
      options?.signal?.addEventListener('abort', () => window.abortedPaths.push(new URL(input, location.href).pathname), { once: true });
      return fetch(input, options);
    };
  });
  await page.goto(origin + bookPath);
  // Submit inside the preview debounce even on busy runners. The 503 belongs
  // to the export retry test, not a speculative language sample.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 500)));
  await page.locator('#esj-download-trigger').click();
  await exportField(page, '[name=end]').fill('1');
  await exportField(page, '[name=title]').fill('自訂書名');
  await exportField(page, 'button[value=txt]').click();
  await page.clock.resume();
  assert.match(await status(page).textContent(), /原始書名|原始书名/);
  await cancelExport(page);
  assert.deepEqual(await page.evaluate(() => window.abortedPaths), [bookPath]);
  assert.equal(requests.get(bookPath), 2, 'Original detail preview and export share one request');
  assert.equal(files.length, 0);
  await returnToDownloadSettings(page);
  assert.equal(await exportField(page, '[name=title]').inputValue(), '自訂書名');

  const response = page.waitForResponse(res => res.url().endsWith(chapter(101)) && res.status() === 503);
  await exportField(page, 'button[value=txt]').click();
  await response;
  assert.deepEqual(await page.evaluate(() => wake.calls), ['screen', 'screen']);
  await page.evaluate(() => wake.grant());
  assert.deepEqual(await page.evaluate(() => wake.released), [1], 'late lock cannot replace the new task lock');
  await cancelExport(page);
  assert.deepEqual(await page.evaluate(() => wake.released), [1, 2]);
  await page.clock.runFor(1700);
  assert.equal(requests.get(chapter(101)), 1, 'Cancellation must not retry a failed chapter');
  assert.equal(files.length, 0);

  const output = await readFile(await download(page, 'txt'), 'utf8');
  assert.equal(files.length, 1);
  assert.match(output, /^\ufeff自訂書名/);
  assert.match(output, /雲端地圖 & 測試/);
  assert.doesNotMatch(output, /抓取失败/);
  assert.deepEqual(await page.evaluate(() => wake.released), [1, 2, 3]);
});

test('O31 EPUB cancellation aborts a live GM image and compression Worker before browser handoff', async t => {
  const { page } = await fixturePage(t, browser, { candidate: true, respond: async (route, url) => {
    if (url.pathname !== chapter(102)) return false;
    await route.fulfill({ contentType: 'text/html', body: '<div class="forum-content"><p>' +
      '文字與插圖，用來測試 EPUB 打包。'.repeat(450) + '</p><p><img src="https://art.invalid/fail.png"></p></div>' });
    return true;
  } });
  const files = trackDownloads(page);
  await page.addInitScript(() => {
    window.imageAborts = 0;
    window.workerAborts = 0;
    window.holdWorker = true;
    window.Worker = new Proxy(Worker, {
      construct(NativeWorker, args) {
        if (!window.holdWorker) return new NativeWorker(...args);
        window.workerStarted = true;
        return { postMessage() {}, terminate() { window.workerAborts++; } };
      }
    });
  });
  await openExport(page);
  await exportField(page, '[name=end]').fill('2');
  await exportField(page, '[name=start]').fill('2');
  await page.evaluate(() => {
    const original = window.GM_xmlhttpRequest;
    window.GM_xmlhttpRequest = request => {
      if (!request.url.endsWith('fail.png') || window.imageAborts) return original(request);
      window.waitingForImage = true;
      return { abort() {
        window.imageAborts++;
        // Simulate callbacks delivered after abort in a script manager.
        setTimeout(() => request.onload({ status: 200, response: new Blob(['late'], { type: 'image/png' }) }), 80);
      } };
    };
  });
  await exportField(page, 'button[value=epub]').click();
  await page.waitForFunction(() => window.waitingForImage);
  assert.match(await status(page).textContent(), /插[圖图].*[01] \/ 2/);
  await cancelExport(page);
  assert.equal(await page.evaluate(() => window.imageAborts), 1);
  assert.equal(files.length, 0);

  await returnToDownloadSettings(page);
  await exportField(page, 'button[value=epub]').click();
  await page.waitForFunction(() => window.workerStarted);
  assert.match(await status(page).textContent(), /打包 EPUB/);
  await cancelExport(page);
  assert.equal(await page.evaluate(() => window.workerAborts), 1);
  assert.equal(files.length, 0);

  await page.evaluate(() => {
    window.holdWorker = false;
    // A cancel click inside browser handoff is too late, even though it remains the same JS task.
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.download) document.querySelector('#esj-download-panel').shadowRoot.querySelector('[data-cancel-download]').click();
      return click.call(this);
    };
  });
  const result = openEpub(await download(page, 'epub'));
  assert.match(result.xml('chapter1.xhtml'), /文字與插圖/);
  assert.equal(files.length, 1);
  assert.match(await status(page).textContent(), /^EPUB 已[匯导]出/);
});

async function sampleProgressMotion(track) {
  return track.evaluate(async node => {
    const { createDownloadProgress } = await import('/__src/ui/download-progress.js');
    const probe = node.cloneNode(true);
    probe.style.width = '200px';
    node.getRootNode().append(probe);
    const capsule = probe.firstElementChild;
    const motion = createDownloadProgress(capsule);
    const realRequest = window.requestAnimationFrame;
    const realCancel = window.cancelAnimationFrame;
    const pending = new Map();
    let id = 0;
    let time = 0;
    window.requestAnimationFrame = callback => (pending.set(++id, callback), id);
    window.cancelAnimationFrame = id => pending.delete(id);
    const step = ms => {
      time += ms;
      const callbacks = [...pending.values()];
      pending.clear();
      for (const callback of callbacks) callback(time);
    };
    const geometry = () => {
      const bounds = capsule.getBoundingClientRect();
      const track = probe.getBoundingClientRect();
      return [(bounds.left - track.left) / track.width, bounds.width / track.width];
    };
    const pill = () => [getComputedStyle(probe).borderRadius, getComputedStyle(capsule).borderRadius, capsule.offsetHeight];
    try {
      motion.start();
      step(0);
      const sliding = [geometry()];
      for (let index = 0; index < 4; index++) {
        step(400);
        sliding.push(geometry());
      }
      step(260);
      const before = geometry();
      motion.update(2, 10, 'chapters');
      const after = geometry();
      step(16);
      const firstFrame = geometry();
      step(384);
      const determinate = geometry();
      const radii = [pill()];

      const burst = [];
      for (let rate = 25; rate <= 95; rate += 5) {
        motion.update(rate, 100, 'chapters');
        if (rate === 25) step(0);
        step(16);
        burst.push([rate / 100, geometry()[1]]);
      }
      motion.update(10, 100, 'chapters');
      motion.update(0, 100, 'chapters');
      step(120);
      const stale = geometry()[1];
      step(1000);
      const high = geometry();
      const settled = pending.size;
      radii.push(pill());

      motion.update(0, 0, 'cover');
      const reverseStart = geometry();
      step(0);
      step(160);
      const reverseFrame = geometry();
      motion.update(1, 100, 'pack');
      const redirected = geometry();
      step(400);
      const low = geometry();
      const ratio = capsule.style.width;
      probe.style.width = '16px';
      motion.update(1, 10000, 'tiny');
      step(0);
      step(400);
      const tiny = geometry();
      motion.update(0, 0, 'switch');
      step(0);
      step(800);
      const edge = geometry();
      motion.update(1, 1, 'finish');
      step(0);
      step(1200);
      const full = geometry();
      probe.style.width = '200px';
      radii.push(pill());

      motion.update(0, 0, 'next');
      step(0);
      step(100);
      const queued = pending.size;
      motion.stop();
      const stopped = pending.size;

      function followAt(intervals) {
        motion.start();
        motion.update(2, 10, 'chapters');
        step(0);
        step(400);
        motion.update(8, 10, 'chapters');
        step(0);
        for (const interval of intervals) step(interval);
        const width = geometry()[1];
        motion.stop();
        return width;
      }

      return {
        sliding, before, after, firstFrame, determinate, burst, stale, high, settled,
        reverseStart, reverseFrame, redirected, low, ratio, tiny, edge, full, radii, queued, stopped,
        cadence: [followAt([40, 40, 40]), followAt([13, 7, 37, 15, 48])],
      };
    } finally {
      motion.stop();
      window.requestAnimationFrame = realRequest;
      window.cancelAnimationFrame = realCancel;
      probe.remove();
    }
  });
}

function assertProgressMotion(samples) {
  function near(actual, expected, tolerance = 0.001) {
    assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${actual} near ${expected}`);
  }
  for (const [[left, width], target] of samples.sliding.map((point, index) => [point, [0, .35, .7, .35, 0][index]])) {
    near(left, target);
    near(width, .3);
  }
  assert.deepEqual(samples.before, samples.after);
  assert.ok(samples.firstFrame[0] > 0 && samples.firstFrame[0] < samples.before[0]);
  assert.ok(samples.firstFrame[1] < .3 && samples.firstFrame[1] > .2);
  near(samples.determinate[0], 0);
  near(samples.determinate[1], .2);
  let previous = samples.determinate[1];
  for (const [target, visual] of samples.burst) {
    assert.ok(visual > previous && visual < target, 'Frequent updates must advance smoothly below real progress');
    previous = visual;
  }
  assert.ok(samples.stale >= previous && samples.stale <= .95, 'An older update must not move the capsule backwards');
  near(samples.high[1], .95);
  assert.equal(samples.settled, 0);
  assert.deepEqual(samples.reverseStart, samples.high);
  assert.ok(samples.reverseFrame[1] < samples.high[1] && samples.reverseFrame[1] > .3);
  assert.deepEqual(samples.redirected, samples.reverseFrame);
  near(samples.low[0], 0);
  near(parseFloat(samples.ratio) / 100, .01);
  near(samples.low[1], 8 / 200);
  assert.deepEqual(samples.tiny, [0, .5]);
  assert.ok(samples.edge[0] > 0 && samples.edge[0] + samples.edge[1] <= 1);
  assert.deepEqual(samples.full, [0, 1]);
  assert.deepEqual(samples.radii, Array(3).fill(['8px', '8px', 8]));
  assert.deepEqual([samples.queued, samples.stopped], [1, 0]);
  near(samples.cadence[0], .2 + .6 * (1 - Math.exp(-1)));
  near(samples.cadence[1], samples.cadence[0]);
}

async function sampleTipTurns(row, { interrupt = false, distances = [null] } = {}) {
  return row.evaluate(async (node, { interrupt, distances }) => {
    const label = node.querySelector('.esj-tip-text');
    const star = node.querySelector('svg');
    const measure = node.querySelector('.esj-tip-measure');
    const shimmer = label.getAnimations().find(animation => animation.animationName === 'esj-tip-shimmer');
    shimmer.pause();
    await shimmer.ready;
    shimmer.currentTime = 1500;
    const random = Math.random;

    function sample() {
      const text = label.getBoundingClientRect();
      const icon = star.getBoundingClientRect();
      const row = node.getBoundingClientRect();
      const style = getComputedStyle(star);
      return {
        text: label.textContent, x: icon.left - row.left, gap: text.left - icon.right,
        center: (icon.left + text.right - row.left - row.right) / 2,
        contained: icon.left >= row.left - .05 && text.right <= row.right + .05,
        visible: style.visibility === 'visible' && Number(style.opacity) === 1,
        textVisible: Number(getComputedStyle(label).opacity),
        starBackground: style.backgroundImage,
        height: row.height,
        shimmer: label.getAnimations().includes(shimmer) && shimmer.currentTime === 1500,
      };
    }

    async function playTurn() {
      const active = new Map();
      const frames = [];
      const motion = [];
      let time = 0;
      while (time <= 1000) {
        const added = [...label.getAnimations().filter(effect => effect !== shimmer), ...star.getAnimations()]
          .filter(effect => !active.has(effect));
        for (const effect of added) {
          effect.pause();
          const end = time + effect.effect.getComputedTiming().endTime;
          active.set(effect, { start: time, end });
          if (effect.effect.target === star) motion.push({ start: time, end });
        }
        if (!active.size) break;
        if (added.length) await Promise.all(added.map(effect => effect.ready));
        for (const [effect, { start }] of active) effect.currentTime = time - start;
        frames.push({ time, ...sample() });
        const finished = [...active].filter(([, { end }]) => end <= time);
        if (finished.length) {
          for (const [effect] of finished) {
            effect.finish();
            active.delete(effect);
          }
          await Promise.all(finished.map(([effect]) => effect.finished));
          // The fade's handoff and animation commits run in microtasks.
          await Promise.resolve();
          await Promise.resolve();
          frames.push({ time, ...sample() });
          continue;
        }
        time = Math.min(time + 5, ...[...active.values()].map(({ end }) => end));
      }
      if (time > 1000) throw new Error('The tip animation did not settle');
      return { frames, motion };
    }

    function requestTurn(value) {
      Math.random = () => value;
      for (let index = 0; index < 2; index++) {
        label.dispatchEvent(new AnimationEvent('animationiteration', { animationName: shimmer.animationName }));
      }
    }


    try {
      const groups = [];
      const shortWidth = label.getBoundingClientRect().width;
      for (const distance of distances) {
        // Clip the same long label at controlled widths while preserving real
        // browser text measurement and the actual download tip layout.
        if (distance !== null) {
          label.style.maxWidth = measure.style.maxWidth = `${shortWidth + 2 * distance}px`;
        } else {
          label.style.maxWidth = measure.style.maxWidth = '';
        }
        const turns = [];
        for (const next of [.9999, 0]) {
          const start = sample();
          requestTurn(next);
          const { frames, motion } = await playTurn();
          turns.push({ start, frames, motion, end: sample() });
        }
        groups.push({ distance, turns });
      }
      let interrupted;
      if (interrupt) {
        requestTurn(.9999);
        const active = star.getAnimations().length + label.getAnimations().length;
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
        interrupted = [active, star.getAnimations().length + label.getAnimations().length];
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      }
      return { groups, interrupted };
    } finally {
      label.style.maxWidth = measure.style.maxWidth = '';
      Math.random = random;
      if (label.getAnimations().includes(shimmer)) shimmer.play();
    }
  }, { interrupt, distances });
}

function assertTipTurns({ groups }, language = 0) {
  for (const { distance, turns } of groups) {
    assert.equal(turns[0].end.text, downloadTips.at(-1)[language] + '…');
    assert.equal(turns[1].end.text, turns[0].start.text);
    for (const [index, { start, frames, motion, end }] of turns.entries()) {
      const movement = Math.abs(end.x - start.x);
      if (distance !== null) assert.ok(Math.abs(movement - distance) < .06);
      else assert.ok(movement > 1);
      assert.equal(motion.length, movement >= 1 ? 1 : 0,
        `One uninterrupted glide for ${movement.toFixed(2)}px, phases: ${JSON.stringify(motion)}`);
      assert.ok(Math.abs(end.gap - 6) < .05 && Math.abs(end.center) < .05);
      assert.equal(end.textVisible, 1);
      const old = frames.filter(frame => frame.text === start.text);
      const next = frames.filter(frame => frame.text === end.text);
      assert.equal(old.at(-1).time, 420);
      assert.equal(next.at(-1).time, 840);
      assert.ok(old.some(frame => frame.textVisible > 0 && frame.textVisible < 1));
      assert.ok(next.some(frame => frame.textVisible > 0 && frame.textVisible < 1));
      assert.ok(next[0].time - old.at(-1).time <= 5, 'Safe clearance must precede the handoff without a blank hold');
      const direction = index === 0 ? -1 : 1;
      if (motion.length) {
        const [glide] = motion;
        assert.ok(index === 0 ? glide.start === 0 : glide.start >= old.at(-1).time);
        const duration = glide.end - glide.start;
        const steps = frames.slice(1).flatMap((frame, i) => {
          const previous = frames[i];
          const elapsed = frame.time - previous.time;
          if (elapsed < 4 || previous.time < glide.start || frame.time > glide.end) return [];
          return [{ phase: ((previous.time + frame.time) / 2 - glide.start) / duration,
            speed: (frame.x - previous.x) * direction / elapsed }];
        });
        const central = steps.filter(({ phase }) => phase >= .2 && phase <= .8);
        assert.ok(central.length > 1 && central.every(({ speed }) => speed > movement / 700),
          'A glide must keep moving through the middle');
        const peak = Math.max(...central.map(({ speed }) => speed));
        assert.ok(steps[0].speed < peak && steps.at(-1).speed < peak, 'The glide must ease in and out');
      }

      let previous = { ...start, time: 0 };
      for (const frame of [...frames, { ...end, time: frames.at(-1).time }]) {
        assert.ok(frame.visible && frame.contained);
        if (frame.textVisible > 0) assert.ok(frame.gap >= 1.94, 'Visible text must keep a safe gap');
        const increment = (frame.x - previous.x) * direction;
        assert.ok(increment >= -.05 && (end.x - frame.x) * direction >= -.05,
          'The star must approach the target without a reversal or overshoot');
        if (movement >= 1 && frame.time === previous.time) assert.ok(increment < .06, 'No position jump on text swap or commit');
        assert.equal(frame.height, start.height, 'Tip changes must keep the row height');
        assert.equal(frame.shimmer, true);
        assert.equal(frame.starBackground, 'none');
        previous = frame;
      }
    }
  }
}

test('O32 Download interaction keeps real progress, focus and bilingual rotating tips scoped to the task', async t => {
  await settingsMotion(t, browser);
  assert.equal(downloadTips.length, 32);
  for (const column of [0, 1]) assert.equal(new Set(downloadTips.map(pair => pair[column])).size, downloadTips.length);
  let hold = true;
  const { page } = await fixturePage(t, browser, { candidate: true, clock: true, preferences:{appearanceMode:'system'}, respond: async (route, url) => {
    if (hold && url.pathname === chapter(101)) return true;
    return false;
  } });
  const files = trackDownloads(page);
  await page.addInitScript(mockWakeLock);
  await page.addInitScript(() => {
    Math.random = () => 0;
    // Desktop viewport and UA with Android client hints.
    Object.defineProperty(navigator, 'userAgentData', { value: { platform: 'Android' } });
  });
  await page.goto(origin + bookPath);
  await page.locator('#esj-download-trigger').focus();
  await showExport(page);
  assert.deepEqual(await exportField(page, 'select[name=script]').evaluate(el => {
    const css = getComputedStyle(el);
    return [css.appearance, css.height, css.paddingRight, css.backgroundPositionX];
  }), ['none', '42px', '34px', 'calc(100% - 17px), calc(100% - 12px)']);
  const activeControl = () => exportField(page, 'dialog').evaluate(node => {
    const active = node.getRootNode().activeElement;
    return active?.id || active?.className || active?.value;
  });
  assert.equal(await activeControl(), 'esj-dialog-title');
  await page.keyboard.press('Escape');
  await exportField(page, 'dialog').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'esj-download-trigger');
  await page.locator('#esj-download-trigger').click();
  await exportField(page, 'fieldset:not([disabled])').waitFor();
  await exportField(page, '[name=end]').fill('1');
  const dialog = exportField(page, 'dialog');
  const tipRow = exportField(page, '.esj-tip');
  const tip = tipRow.locator('.esj-tip-text');
  const tipEffects = () => tipRow.evaluate(node => node.getAnimations({ subtree: true }).length);
  // ResizeObserver runs on real rendering updates, even while the test clock is paused.
  const afterTipLayout = () => tipRow.evaluate(row => new Promise(resolve => {
    const observer = new ResizeObserver(() => {
      observer.disconnect();
      resolve();
    });
    observer.observe(row);
  }));
  const track = exportField(page, '[role=progressbar]');
  const capsule = track.locator('.esj-progress-capsule');
  assertProgressMotion(await sampleProgressMotion(track));
  assert.deepEqual(await page.evaluate(() => wake.calls), []);
  const colors = () => track.evaluate(el => [el, el.firstElementChild].map(n => getComputedStyle(n).backgroundColor));
  assert.deepEqual(await colors(), ['rgb(232, 235, 232)', 'rgb(79, 117, 93)']);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForSelector('html[data-esj-dark=standard]');
  assert.deepEqual(await colors(), ['rgb(66, 83, 74)', 'rgb(157, 204, 172)']);
  await page.emulateMedia({ colorScheme: 'light' });
  const options = exportField(page, '.esj-options');
  const engine = exportField(page, '.esj-engine-motion');
  const idioms = exportField(page, '.esj-idioms-motion');
  const estimatedHeight = async () => (await dialog.boundingBox()).height;
  await exportField(page, '[name=script]').selectOption('simplified');
  await exportField(page, '[name=engine][value=opencc]').check();
  await engine.locator('[name=idioms]').check();
  assert.equal(await idioms.getAttribute('data-expanded'), '');
  await exportField(page, '[name=engine][value=site]').check();
  assert.equal(await idioms.getAttribute('inert'), '');
  await exportField(page, '[name=script]').selectOption('original');
  assert.equal(await engine.getAttribute('inert'), '');
  await page.clock.runFor(320);
  const expanded = await estimatedHeight();
  // Advance the export clock explicitly while the browser samples native Web Animations.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 2000)));
  await exportField(page, 'button[value=txt]').click();
  assert.equal(await options.getAttribute('inert'), '');
  assert.equal(await exportField(page, '[name=title]').isDisabled(), true);
  assert.equal(await exportField(page, '.esj-close').isDisabled(), true);
  await page.keyboard.press('Escape');
  assert.equal(await dialog.evaluate(node => node.open), true);
  await page.clock.runFor(420);
  assert.ok(await estimatedHeight() < expanded);
  assert.match(await status(page).textContent(), /章[節节] 0 \/ 1/);
  assert.equal(await track.getAttribute('aria-valuenow'), '0');
  assert.equal(await track.getAttribute('aria-valuemax'), '1');
  assert.equal(await track.locator('span').count(), 1);
  assert.deepEqual(await cancel(page).evaluate(node => {
    const style = getComputedStyle(node);
    return [style.color, style.borderTopColor, style.backgroundColor];
  }), ['rgb(199, 81, 81)', 'rgb(199, 81, 81)', 'rgb(255, 255, 255)']);
  const slidePosition = await capsule.evaluate(node => node.style.left);
  await page.clock.runFor(128);
  assert.notEqual(await capsule.evaluate(node => node.style.left), slidePosition);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.deepEqual(await page.evaluate(() => wake.released), [1]);
  const hiddenStyle = await capsule.getAttribute('style');
  await page.clock.runFor(128);
  assert.equal(await capsule.getAttribute('style'), hiddenStyle);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(128);
  assert.notEqual(await capsule.getAttribute('style'), hiddenStyle);
  assert.deepEqual(await page.evaluate(() => wake.calls), ['screen', 'screen']);
  await page.evaluate(() => wake.current.release());
  const normal = await sampleTipTurns(tipRow, { distances: [6, 0, .5, 2, 4, 10, 18, null] });
  assertTipTurns(normal);
  await page.setViewportSize({ width: 235, height: 840 });
  await afterTipLayout();
  const narrow = await sampleTipTurns(tipRow, { interrupt: true });
  assertTipTurns(narrow);
  assert.deepEqual(narrow.interrupted, [3, 0]);
  // Resize while effects are still pending. The observed layout must settle
  // with the visible old or new text and release both swap effects.
  await tipRow.evaluate(node => {
    const label = node.querySelector('.esj-tip-text');
    for (let index = 0; index < 2; index++) {
      label.dispatchEvent(new AnimationEvent('animationiteration', { animationName: 'esj-tip-shimmer' }));
    }
    node.style.width = `${node.getBoundingClientRect().width - 38}px`;
  });
  await afterTipLayout();
  assert.deepEqual(await tipRow.evaluate(node => {
    const text = node.querySelector('.esj-tip-text').getBoundingClientRect();
    const star = node.querySelector('svg').getBoundingClientRect();
    return [node.getAnimations({ subtree: true }).length, Math.round(text.left - star.right)];
  }), [1, 6]);
  await tipRow.evaluate(node => { node.style.width = ''; });
  await afterTipLayout();
  const first = await tip.textContent();
  const tipIndex = downloadTips.findIndex(pair => pair[0] + '…' === first);
  assert.ok(tipIndex >= 0);
  await tip.evaluate(node => {
    for (let index = 0; index < 2; index++) {
      node.dispatchEvent(new AnimationEvent('animationiteration', { animationName: 'esj-tip-shimmer' }));
    }
    document.querySelector('.trans.active').classList.remove('active');
    document.querySelector('.trans[data-encode="1"]').classList.add('active');
  });
  assert.equal(await tip.textContent(), downloadTips[tipIndex][1] + '…');
  assert.deepEqual(await tipRow.evaluate(node => {
    const label = node.querySelector('.esj-tip-text');
    const star = node.querySelector('svg');
    return [node.getAnimations({ subtree: true }).length,
      Math.round(label.getBoundingClientRect().left - star.getBoundingClientRect().right)];
  }), [1, 6]);
  assert.equal(await tip.evaluate(node => getComputedStyle(node).animationDuration), '3s');
  assertTipTurns(await sampleTipTurns(tipRow, { distances: [4, null] }), 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await exportField(page, '.esj-tip[data-animating]').waitFor({ state: 'detached' });
  const reducedStyle = await capsule.getAttribute('style');
  await page.clock.runFor(2100);
  assert.equal(await page.evaluate(() => wake.calls.length), 3);
  await page.evaluate(() => wake.current.release());
  await page.clock.runFor(1000);
  assert.equal(await page.evaluate(() => wake.calls.length), 3, 'no immediate retry on a second revocation');
  await page.clock.runFor(3100);
  assert.equal(await page.evaluate(() => wake.calls.length), 4);
  assert.equal(await capsule.getAttribute('style'), reducedStyle);
  assert.notEqual(await tip.textContent(), downloadTips[tipIndex][1] + '…');
  assert.equal(await tip.evaluate(node => getComputedStyle(node).animationName), 'none');
  assert.equal(await tipEffects(), 0);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.deepEqual(await page.evaluate(() => wake.released), [1, 2, 3, 4]);
  const paused = await tip.textContent();
  await page.clock.runFor(6200);
  assert.equal(await tip.textContent(), paused);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(6200);
  assert.notEqual(await tip.textContent(), paused);
  assert.match(await exportField(page, '[role=timer]').textContent(), /^00:(?:1[89]|2[01])$/);
  await cancelExport(page);
  assert.equal(await tip.isHidden(), true);
  assert.equal(await tipEffects(), 0);
  assert.equal(await back(page).evaluate(node => node.getRootNode().activeElement === node), true);
  assert.equal(files.length, 0);
  assert.equal(await back(page).evaluate(node => getComputedStyle(node).borderTopColor), 'rgb(214, 214, 214)');
  const cancelledStyle = await capsule.getAttribute('style');
  const finalTime = await exportField(page, '[role=timer]').textContent();
  await page.clock.runFor(1000);
  assert.equal(await exportField(page, '[role=timer]').textContent(), finalTime);
  assert.equal(await capsule.getAttribute('style'), cancelledStyle);
  await page.clock.resume();
  await returnToDownloadSettings(page);
  assert.equal(await exportField(page, '[name=end]').inputValue(), '1');
  assert.equal(await exportField(page, '[name=title]').isEnabled(), true);
  assert.equal(await exportField(page, '[role=timer]').isHidden(), true);
  assert.deepEqual(await page.evaluate(() => wake.released), [1, 2, 3, 4, 5]);
  await page.evaluate(() => { wake.deny = true; });
  hold = false;
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await download(page, 'txt');
  assert.match(await status(page).textContent(), /^TXT 已[匯导]出/);
  assert.equal(files.length, 1);
  assert.deepEqual(await page.evaluate(() => wake.calls), Array(6).fill('screen'));
  const completedStyle = await capsule.getAttribute('style');
  await page.clock.runFor(800);
  assert.equal(await capsule.getAttribute('style'), completedStyle);
  assert.equal(await tipEffects(), 0);
  await exportField(page, '.esj-close').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await tipEffects(), 0);
});
