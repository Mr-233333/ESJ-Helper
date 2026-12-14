import assert from 'node:assert/strict';
import { guestBook } from './mirrors.mjs';
import { assertCandidateMount, dialogSelector } from './browser-session.mjs';

const settingHash = '#esj-helper-settings-view';
const gmKey = 'esj-helper-preferences';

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
    evidence.selectedMirror && evidence.acceptedAttempt === error.attempt);
  assert.equal(helperErrors.length, 0, 'Uncaught ESJ Helper error (see safe diagnostics)');
  assert.equal(evidence.unexpectedDownload, false, 'A file download was unexpectedly triggered');
}

export async function browseCases(run, book, chapter, candidate, evidence) {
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
    return { durationMs: evidence.detailDurationMs };
  });
  await run('B02', async () => {
    for (const page of [book, chapter]) await assertCandidateMount(page);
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
    await dialog.locator('form:not([data-original-pending]) fieldset:not([disabled])').waitFor({ timeout: 6_200 });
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
    const contents = settings.locator('[name=embedContents]');
    await settings.locator('[name=embedContents]:enabled').waitFor();
    assert.equal(await contents.isChecked(), true, 'The initial setting did not use the default value');
    await contents.uncheck();
    await book.waitForFunction(async key => JSON.parse(await window.GM.getValue(key, 'null'))?.embedContents === false, gmKey);
    await book.evaluate(() => history.back());
    await settings.waitFor({ state: 'hidden' });
    await book.locator('.book-detail h2').waitFor({ state: 'visible' });
    await settingsLink.click();
    await settings.locator('[name=embedContents]:enabled').waitFor();
    assert.equal(await contents.isChecked(), false, 'Changed preference did not persist after reopening');
    await contents.check();
    await book.waitForFunction(async key => JSON.parse(await window.GM.getValue(key, 'null'))?.embedContents === true, gmKey);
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
