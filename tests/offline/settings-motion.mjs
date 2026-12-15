import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { bookPath, exportField, fixturePage, origin, showExport } from './browser-fixtures.mjs';

// Freeze the actual candidate's first animated frame, then seek the live
// animations. Wall-clock sleeps can skip an entire fade on a busy runner.
export async function settingsMotion(t, browser) {
  const raw = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
  const detail = raw.replace('trans active', 'trans').replace('trans" data-encode="1', 'trans active" data-encode="1');
  const ready = Promise.withResolvers();
  let failed = false;
  const { page, requests } = await fixturePage(t, browser, {
    candidate: true, preferences: { exportMode: 'auto', script: 'simplified', engine: 'opencc', idioms: true },
    respond: async (route, url) => {
      let body;
      if (url.pathname === bookPath) {
        if (route.request().isNavigationRequest()) body = detail;
        else { await ready.promise; body = failed ? '<html></html>' : raw; }
      } else if (url.pathname.startsWith('/forum/')) body = '<div class="forum-content">' + '雲圖測試軟體'.repeat(20) + '</div>';
      else return false;
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body });
      return true;
    },
  });
  await page.setViewportSize({ width: 330, height: 840 });
  const field = selector => exportField(page, selector);
  const dialog = field('dialog');
  const open = async () => {
    await page.locator('#esj-download-trigger').click();
    await field('form fieldset:enabled').first().waitFor();
  };
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    window.framesSeen = [];
    Element.prototype.animate = function (...args) {
      const effect = animate.apply(this, args);
      if (this.matches('.esj-engine-motion, .esj-outcome, [data-status-fade]')) {
        effect.pause();
        framesSeen.push(effect);
      }
      return effect;
    };
  });
  const sample = async selector => dialog.evaluate((el, selector) => {
    const node = el.querySelector(selector);
    const effects = framesSeen.splice(0).filter(a => a.playState !== 'idle');
    const frames = [0, 90, 290].map(time => {
      for (const a of effects) a.currentTime = Math.min(time, a.effect.getTiming().duration);
      return [node.getBoundingClientRect().height, Number(getComputedStyle(el.querySelector('[data-status-fade]') || node).opacity)];
    });
    for (const a of effects) a.finish();
    return { frames, durations: effects.map(a => a.effect.getTiming().duration).sort() };
  }, selector);
  const checkEngine = async () => {
    await field('.esj-engine-motion[data-expanded]').waitFor({ state: 'attached' });
    const { frames: [first, mid, last], durations } = await sample('.esj-engine-motion');
    assert.deepEqual(durations, [180, 290]);
    assert.equal(first[0], 0);
    assert.ok(mid[0] > 0 && mid[0] < last[0] && mid[1] > 0 && mid[1] < 1);
    assert.equal(last[1], 1);
    return last[0];
  };
  await page.goto(origin + bookPath);
  await open();
  const cold = await checkEngine();
  await field('[name=author]').fill('我的作者');
  assert.match(await field('.esj-status').textContent(), /正在/);
  ready.resolve();
  await field('form:not([data-original-pending])').waitFor();
  await field('.esj-status:empty').waitFor({ state: 'attached' });
  const { frames: [before, mid, after], durations } = await sample('.esj-outcome');
  assert.deepEqual(durations, [180, 290]);
  assert.ok(before[0] > mid[0] && mid[0] > after[0] && mid[1] > 0 && mid[1] < 1);
  assert.equal(after[0], 0);
  assert.equal(await field('[name=author]').inputValue(), '我的作者');
  const reads = () => [...requests].filter(([key]) => key.startsWith('/forum/'));
  const firstReads = reads();
  assert.equal(firstReads.length, 3);
  await field('.esj-close').click();
  await showExport(page);
  assert.equal(await checkEngine(), cold);
  assert.deepEqual(reads(), firstReads);
  await field('[name=script]').selectOption('original');
  await sample('.esj-engine-motion');
  await field('[name=script]').selectOption('simplified');
  assert.equal(await checkEngine(), cold);
  await field('[name=end]').fill('1');
  await field('[name=end]').fill('2');
  await field('.esj-close').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await showExport(page);
  await field('.esj-engine-motion[data-expanded]').waitFor({ state: 'attached' });
  assert.equal(await dialog.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  assert.equal(await field('[data-status-fade]').count(), 0);
  failed = true;
  await page.reload();
  await showExport(page);
  await field('option[data-text=originalTraditional]').waitFor({ state: 'attached' });
  await field('.esj-status').filter({ hasText: /無法|无法/ }).waitFor();
}
