import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { brotliDecompressSync } from 'node:zlib';
import { zipSync } from 'fflate';
import { offlineBytes } from '../../scripts/acceptance/test-data.mjs';
import { openccData, brotliData, readBinary, verifyData } from '../../src/platform/data-sources.js';
import { c2, assembleC2, installC2 } from '../../src/conversion/s2-cache.js';
import { indexWheel, wheelConverter } from '../../src/conversion/wheel.js';
import { bookPath, fixturePage, launchBrowser, origin, settingsHash } from './browser-fixtures.mjs';

let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

test('O42 Five equal separators, bilingual settings and hidden export preferences retain values', async t => {
  const detail = await readFile(new URL('./fixtures/detail.html', import.meta.url), 'utf8');
  const adFixture = `
    <style>.m-b-15 { margin-bottom: 15px; } .m-b-20 { margin-bottom: 20px; }</style>
    <div id="ad-google-parent" class="m-b-15"><ins id="ad-google" class="adsbygoogle" data-ad-status="unfill-optimized" style="display:block;height:250px"></ins><script>window.fixtureAdInit = true;</script></div>
    <div id="ad-scupio-parent" class="text-center m-b-20"><ins id="ad-scupio" class="scupioadslot" style="display:block;height:250px"></ins></div>
    <div id="ad-mixed" class="text-center m-b-15"><ins class="adsbygoogle"></ins><a id="ad-legitimate" href="#book">Normal link</a></div>
    <div id="ad-text" class="top-ad m-b-15">Normal text<ins class="adsbygoogle"></ins></div>
    <div id="ad-unknown" class="text-center m-b-15 unknown"><ins class="scupioadslot"></ins></div>
    <div class="forum-content"><p>Normal chapter</p></div><div class="comments-section">Comment</div>
    <iframe id="ad-fallback" src="https://img.scupio.com/fixture.html"></iframe>
    <iframe id="ad-lookalike" src="https://img.scupio.com.example.invalid/fixture.html"></iframe>
  `;
  const { page, requests } = await fixturePage(t, browser, { candidate: true, preferences: { appearanceMode:'system' },
    init: () => { window.GM_info = { scriptHandler:'Tampermonkey' }; },
    respond: async (route, url) => {
    if (url.origin === origin && url.pathname === bookPath) {
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: detail.replace('<section id="book">', '<section id="book">' + adFixture) });
      return true;
    }
    if (['img.scupio.com','img.scupio.com.example.invalid'].includes(url.hostname)) {
      await route.fulfill({ contentType: 'text/html', body: '<p>Fixture</p>' });
      return true;
    }
    return false;
  } });
  await page.goto(origin + bookPath + settingsHash);
  const root = page.locator('#esj-helper-settings-page');
  const group = root.locator('[data-option-group]');
  const fold = name => root.locator('[aria-controls=esj-' + name + '-panel]');
  const apple = root.locator('[name=appleBooksToc]');
  const pagination = root.locator('[name=appleBooksFoldPagination]');
  const suffix = root.locator('[name=randomSuffix]');
  const blockAds = root.locator('[name=blockAds]');
  const adStyle = (selector, property) => page.locator(selector).evaluate((el, name) => getComputedStyle(el)[name], property);
  const adClass = () => page.locator('html').evaluate(el => el.classList.contains('esj-block-ads'));
  // Model the site's inherited customizer color and the profile's later chat.css.
  const siteStyles = () => page.addStyleTag({ content: `
    .offcanvas-wrapper { color: black; }
    .container { padding: 0 15px; }
    .card { background: white; border: 1px solid #e1e7ec; border-radius: 7px; }
    .card-header { background: #f5f5f5; }
    .h6 { color: #374250; font-weight: 500; margin: 0; }
    .profile .card { background: #f4f5fb; border: 0; margin-bottom: 16px; }
  ` });
  await siteStyles();
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend','<div class="card" id="host-card"></div>'));
  const layout = async (view = 'main', expanded = false) => {
    const issues = await root.evaluate((node, { view, expanded }) => {
      const errors = [];
      const check = (ok, message) => { if (!ok) errors.push(message); };
      const rect = el => el.getBoundingClientRect();
      const center = el => rect(el).top + rect(el).height / 2;
      const visible = selector => [...node.querySelectorAll(selector)].filter(el =>
        el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
      const cards = visible('.esj-settings-card');
      const grey = 'rgb(96, 105, 117)';
      check(cards.length === (view === 'main' ? 4 : 2), 'card count');
      for (const [i, card] of cards.entries()) {
        const css = getComputedStyle(card);
        check(css.color === grey && css.backgroundColor === 'rgb(255, 255, 255)', 'card colors');
        check(css.borderRadius === '7px' && css.boxShadow === 'none' && css.marginBottom === '0px', 'card shape');
        check(['Top','Right','Bottom','Left'].every(side => {
          const border = 'border' + side;
          const width = parseFloat(css[border + 'Width']);
          return css[border + 'Style'] === 'solid' && css[border + 'Color'] === 'rgb(225, 231, 236)' &&
            width > 0 && Math.abs(width - 1) < 1 / devicePixelRatio;
        }), 'card border');
        if (i) check(Math.abs(rect(card).top - rect(cards[i - 1]).bottom - 16) <= 1, 'card spacing');
        const heading = getComputedStyle(card.querySelector('h2'));
        check(heading.color === 'rgb(55, 66, 80)' && heading.fontWeight === '500' &&
          getComputedStyle(card.querySelector('.card-header')).backgroundColor === 'rgb(245, 245, 245)', 'heading');
      }
      check(Math.abs(rect(visible('.esj-reset-footer button')[0]).top - rect(cards.at(-1)).bottom - 16) <= 1, 'footer spacing');
      for (const row of visible('.esj-setting-row')) {
        const left = row.firstElementChild, right = row.lastElementChild;
        check(Math.abs(center(left) - center(right)) <= 1, 'row alignment ' + (right.name || left.textContent.slice(0, 6)));
        check(rect(left).right <= rect(right).left && row.scrollWidth <= row.clientWidth + 1, 'row overflow ' + (right.name || left.textContent) + ' ' + row.scrollWidth + '/' + row.clientWidth);
        if (right.matches('.esj-setting-switch')) check(rect(right).width === 38 && rect(right).height === 22, 'switch');
      }
      check(document.documentElement.scrollWidth <= innerWidth, 'page overflow');
      if (view === 'main') {
        check(visible('.esj-embed-row').length === (expanded ? 8 : 2) + visible('[data-appearance-transition-row]').length, 'switch rows');
        check(visible('#esj-network-preferences select').length === 2, 'network');
        const version = visible('[data-label=installed] + strong')[0];
        const box = version.parentElement;
        check(version.textContent.startsWith('V') && box.scrollWidth <= box.clientWidth + 1 &&
          box.scrollHeight <= box.clientHeight + 1, 'version');
        check(visible('.esj-fold [data-mode]').length === 3 && !node.querySelector('[aria-controls=esj-apple-panel] [data-mode]'), 'modes');
        for (const mode of visible('.esj-fold [data-mode]')) {
          check(Math.abs(center(mode) - center(mode.nextElementSibling)) <= 1, 'mode alignment');
        }
        const icons = visible('.esj-more [data-open] > :last-child');
        check(icons.length === 3 && icons.every(el => rect(el).width === 18 &&
          Math.abs(rect(el).left - rect(icons[0]).left) <= 1), 'menu icons');
        check(visible('.esj-setting-row strong, .esj-setting-modes label, .esj-fold svg, .esj-more [aria-hidden]')
          .every(el => getComputedStyle(el).color === grey), 'inherited colors');
        check(visible('.esj-setting-row small').every(el => getComputedStyle(el).color === 'rgb(103, 117, 128)'), 'hints');
      }
      return [...new Set(errors)];
    }, { view, expanded });
    assert.deepEqual(issues, [], view + ' at ' + page.viewportSize().width + 'px: ' + issues.join(', '));
  };
  const mode = key => root.locator('[name=exportMode][value=' + key + ']').check();
  await root.locator('[name=fontMode]:enabled').first().waitFor();
  await page.setViewportSize({ width:384, height:780 });
  await layout();
  await page.evaluate(() => document.body.classList.add('profile'));
  await layout();
  for (const width of [1100, 768, 320]) {
    await page.emulateMedia({ colorScheme: width === 768 ? 'dark' : 'light' });
    await page.setViewportSize({ width, height: 780 });
    await page.waitForSelector(width === 768 ? 'html[data-esj-dark=standard]' : 'html:not([data-esj-dark])');
    if (width !== 768) {
      assert(await root.locator('.esj-settings-card:visible').evaluateAll(cards =>
        cards.length === 4 && cards.every(card => getComputedStyle(card).backgroundColor === 'rgb(255, 255, 255)')));
      assert.equal(await page.locator('#host-card').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(244, 245, 251)');
    }
    const tracks = await root.locator('.esj-setting-switch').evaluateAll(nodes => nodes.map(el => [
      getComputedStyle(el).backgroundColor, getComputedStyle(el,'::before').backgroundColor, el.checked,
    ]));
    assert(tracks.some(([, , checked]) => checked) && tracks.some(([, , checked]) => !checked));
    for (const [track, knob, checked] of tracks) {
      assert.equal(track, checked ? 'rgb(8, 125, 171)' : 'rgb(117, 131, 142)');
      assert.equal(knob, 'rgb(255, 255, 255)');
    }
    const lines = await root.locator('.esj-embed-options').evaluateAll(groups => groups.map(node => {
      const css = getComputedStyle(node);
      const bottom = node.getBoundingClientRect().bottom;
      return [bottom - node.lastElementChild.getBoundingClientRect().bottom - 1,
        (node.nextElementSibling.querySelector('legend') ?? node.nextElementSibling).getBoundingClientRect().top - bottom,
        css.borderBottomWidth, css.borderBottomColor];
    }));
    assert.deepEqual(lines, Array(5).fill([16, 12, '1px', width === 768 ? 'rgb(70, 78, 84)' : 'rgb(225, 231, 236)']));
    const type = await root.evaluate(node => {
      const fields = node.querySelectorAll('[data-preference-fields]');
      const styles = selector => [...fields].flatMap(field =>
        [...field.querySelectorAll(selector)].map(el => getComputedStyle(el)));
      return [
        styles('legend, strong').every(css => css.fontWeight === '700' && css.fontFamily.includes('PingFang') &&
          css.fontFamily.includes('Noto Sans CJK') && css.fontSynthesis.includes('weight')),
        styles('small, label:not(strong label), .esj-setting-hint, select').every(css => css.fontWeight === '400'),
        getComputedStyle(node.querySelector('.esj-setting-row small')).marginTop,
        getComputedStyle(node.querySelector('.esj-settings-card + .esj-settings-card')).marginTop,
      ];
    });
    assert.deepEqual(type, [true, true, '4px', '16px']);
  }
  const hidden = async () => {
    assert.equal(await group.evaluate(node => {
      const field = node.querySelector('select');
      field.focus();
      return node.disabled && node.hidden && !node.getClientRects().length && !field.matches(':focus');
    }), true);
  };
  await hidden();
  assert.equal(await root.locator('.esj-fold[aria-expanded=false]').count(),5);
  assert(!await blockAds.isChecked() && !await adClass());
  assert(await blockAds.evaluate(el => { el.focus(); return !el.matches(':focus') && !!el.closest('[inert]'); }));
  assert.equal(await adStyle('#ad-google', 'display'), 'block');
  assert.equal(await root.locator('#esj-reading-preferences .esj-fold').first().getAttribute('aria-controls'), 'esj-appearance-panel');
  await fold('appearance').press('Enter');
  const look = root.locator('[name=appearanceMode]');
  const start = root.locator('[name=appearanceStart]');
  await look.selectOption('site');
  assert(await root.locator('[name=appearanceDepth]').isHidden());
  await page.emulateMedia({ colorScheme:'dark' });
  await root.locator('#esj-appearance-panel').evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  await layout();
  const notice = root.locator('[data-warning=appearance]');
  const manual = root.locator('[data-appearance-help=experimental]');
  const transitionHelp = root.locator('[data-appearance-help=transition]');
  const transitionSwitch = root.locator('[name=appearanceTransition]');
  const confirm = dialog => dialog.locator('[value=confirm]').click();
  assert(await transitionSwitch.isDisabled() && !await transitionSwitch.isChecked());
  await manual.click();
  assert(await notice.isVisible() && !await notice.locator('[value=dismiss]').isVisible());
  assert.match(await notice.locator('strong[data-label=appearanceCompatTMDetected]').textContent(), /UserScripts API Dynamic/);
  assert.equal(await fold('appearance').getAttribute('aria-expanded'), 'true');
  await confirm(notice);
  await look.selectOption('clock');
  assert(await notice.isVisible() && await notice.locator('[value=dismiss]').isVisible());
  await confirm(notice);
  assert.equal(await transitionSwitch.count(), 1);
  await transitionHelp.click();
  const transitionDialog = root.locator('[data-warning=appearance-transition]');
  assert(await transitionDialog.isVisible());
  await confirm(transitionDialog);
  await look.selectOption('site');
  await look.selectOption('clock');
  assert(await notice.isVisible());
  await notice.locator('[value=dismiss]').click();
  await look.selectOption('site');
  await look.selectOption('clock');
  assert(!await notice.isVisible());
  await manual.click();
  assert(await notice.isVisible() && !await notice.locator('[value=dismiss]').isVisible());
  await confirm(notice);
  const transitionStyle = page.locator('style#esj-appearance-transition');
  await look.selectOption('dark');
  assert(!await notice.isVisible());
  await transitionSwitch.check();
  await transitionStyle.waitFor({state:'attached'});
  assert.match(await transitionStyle.textContent(), /@view-transition\s*\{\s*navigation:auto/);
  await page.reload();
  await root.locator('[name=fontMode]:enabled').first().waitFor();
  await fold('appearance').click();
  assert.equal(await look.inputValue(), 'dark');
  assert(await transitionSwitch.isChecked() && !await notice.isVisible());
  await transitionStyle.waitFor({state:'attached'});
  await look.selectOption('site');
  await transitionStyle.waitFor({state:'detached'});
  assert(await transitionSwitch.isDisabled());
  assert.equal(await transitionSwitch.count(), 1);
  await look.selectOption('clock');
  await transitionSwitch.uncheck();
  await start.fill('06:00');
  assert.equal(await start.inputValue(), '19:00');
  await start.fill('20:15');
  await root.locator('[name=appearanceDepth]').selectOption('black');
  await look.selectOption('site');
  assert(await start.isHidden());
  await page.emulateMedia({ colorScheme:'light' });
  await fold('appearance').click();
  await fold('blocking').press('Enter');
  const comments = root.locator('[name=hideComments]');
  const social = root.locator('[name=hideSocialIcons]');
  await comments.check();
  assert(!await social.isChecked() && !await adClass());
  await social.check();
  await comments.uncheck();
  assert(await social.isChecked() && !await adClass());
  await blockAds.check();
  assert(await adClass());
  // Leave the settings route so its own stylesheet is not hiding the book.
  await page.evaluate(() => { location.hash = ''; });
  await root.waitFor({ state:'hidden' });
  for (const slot of ['#ad-google', '#ad-scupio', '#ad-fallback']) assert.equal(await adStyle(slot, 'display'), 'none');
  assert.notEqual(await adStyle('#ad-lookalike', 'display'), 'none');
  assert.equal(await adStyle('#ad-google-parent', 'marginBottom'), '0px');
  for (const parent of ['#ad-mixed', '#ad-text', '#ad-unknown']) assert.equal(await adStyle(parent, 'marginBottom'), '15px');
  for (const el of ['#ad-legitimate', '.forum-content p', '.comments-section']) assert(await page.locator(el).isVisible());
  assert.equal(await adStyle('#ad-scupio-parent', 'marginBottom'), '0px');
  await page.locator('#ad-scupio-parent').evaluate(parent => parent.append('Ordinary content'));
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#ad-scupio-parent')).marginBottom === '20px');
  assert.equal(await page.evaluate(() => document.body.classList.contains('google-anno-skip') && window.fixtureAdInit), true);
  await page.evaluate(() => document.querySelector('#ad-mixed').insertAdjacentHTML('beforeend', '<ins id="late-ad" class="adsbygoogle"></ins>'));
  assert.equal(await adStyle('#late-ad', 'display'), 'none');
  await page.evaluate(hash => { location.hash = hash; }, settingsHash);
  await blockAds.uncheck();
  assert.equal(await adStyle('#late-ad', 'display'), 'inline');
  assert(!await page.evaluate(() => document.body.classList.contains('google-anno-skip')));
  await page.evaluate(() => document.body.classList.add('google-anno-skip'));
  await blockAds.check();
  await blockAds.uncheck();
  assert(await page.evaluate(() => document.body.classList.contains('google-anno-skip')));
  await blockAds.check();
  await fold('blocking').click();
  assert(await apple.evaluate(el => { el.focus(); return !el.matches(':focus') && !!el.closest('[inert]'); }));
  await fold('apple').press('Enter');
  assert(!await apple.isChecked() && !await pagination.isChecked() && !await suffix.isChecked());
  for (const [kind, dialog, control] of [['toc','apple-toc',apple],['pagination','apple-pagination',pagination]]) {
    const initial = await control.isChecked();
    await root.locator('[data-appearance-help=' + kind + ']').click();
    const popup = root.locator('[data-warning=' + dialog + ']');
    assert(await popup.isVisible());
    assert.equal(await popup.locator('p').count(), 2);
    assert.equal(await popup.locator('button').count(), 1);
    await popup.locator('[value=confirm]').click();
    assert.equal(await control.isChecked(), initial);
  }
  await pagination.check();
  assert(!await apple.isChecked() && !await suffix.isChecked());
  await apple.check();
  await suffix.check();
  await fold('apple').dblclick();
  assert.equal(await fold('apple').getAttribute('aria-expanded'), 'true');
  await fold('export').click();
  await mode('auto');
  assert.equal(await root.locator('[name=exportMode]:checked').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(8, 125, 171)');
  assert.equal(await fold('export').locator('[data-mode]').textContent(), '自動偵測');
  await group.locator('[name=script]').selectOption('traditional');
  await group.locator('[name=engine]').selectOption('opencc');
  await group.locator('[name=idioms]').check();
  await mode('default');
  await hidden();
  await page.reload();
  await siteStyles();
  await page.evaluate(() => document.body.classList.add('profile'));
  await root.locator('[name=fontMode]:enabled').first().waitFor();
  await hidden();
  await page.emulateMedia({ reducedMotion:'reduce' });
  await fold('apple').click();
  await fold('blocking').click();
  assert(await blockAds.isChecked() && await adClass());
  assert.equal(await adStyle('#ad-google', 'display'), 'none');
  assert(await social.isChecked() && !await comments.isChecked());
  assert(await page.evaluate(() => window.fixtureAdInit && document.body.classList.contains('google-anno-skip')));
  assert((requests.get('https://img.scupio.com/fixture.html') ?? 0) >= 2);
  assert(await apple.isChecked() && await pagination.isChecked() && await suffix.isChecked());
  assert.equal(await root.locator('#esj-apple-panel').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await fold('export').click();
  await fold('reading').click();
  await mode('override');
  assert.equal(await group.locator('[name=script]').inputValue(), 'traditional');
  assert.equal(await group.locator('[name=engine]').inputValue(), 'opencc');
  assert.ok(await group.locator('[name=idioms]').isChecked());
  const scope = key => root.locator('[name=readingScope][value=' + key + ']').check();
  const reading = root.locator('[data-reading-options]');
  const modes = root.locator('[data-reading-modes]');
  const checkGap = async (hint, options) => {
    const bottom = await root.locator(hint).evaluate(el => el.getBoundingClientRect().bottom);
    assert.deepEqual(await options.evaluate(el => {
      const [first, second] = el.children;
      return [first.getBoundingClientRect().top,
        second.getBoundingClientRect().top - first.getBoundingClientRect().bottom];
    }), [bottom + 12, 10]);
  };
  await checkGap('#esj-export-mode-hint', group);
  assert.equal(await reading.isVisible(), false);
  assert.equal(await modes.isVisible(), false);
  const language = page.locator('.customizer-text-switch');
  await scope('chapter');
  assert.equal(await language.getAttribute('aria-disabled'), null);
  for (const key of ['auto', 'override']) {
    await modes.locator('[value=' + key + ']').check();
    await checkGap('#esj-reading-mode-hint', reading);
  }
  await scope('site');
  assert.equal(await language.getAttribute('aria-disabled'), 'true');
  assert.equal(await fold('appearance').locator('[data-mode]').textContent(), '沿用網站');
  assert.equal(await start.inputValue(), '20:15');
  await fold('reading').click();
  assert.equal(await fold('reading').locator('[data-mode]').textContent(), '全站覆寫');
  await fold('reading').press('Space');
  assert.equal(await modes.isVisible(), false);
  await checkGap('#esj-reading-scope-hint', reading);
  for (const [label, option, pref, update] of [['混淆章節處理', '壓縮字型', '轉換偏好', '檢查更新'],
    ['混淆章节处理', '压缩字体', '转换偏好', '检查更新']]) {
    if (option === '压缩字体') await page.evaluate(() => {
      document.querySelector('.trans.active').classList.remove('active');
      document.querySelector('.trans[data-encode="1"]').classList.add('active');
    });
    await root.getByText(label, { exact: true }).waitFor();
    assert.equal(await root.locator('[data-label=optimizeMode]').textContent(), option);
    assert.equal(await root.locator('[data-label=exportPreferences]').textContent(), pref);
    const simplified = option === '压缩字体';
    assert.equal(await root.locator('#esj-apple-panel [data-label=appleBooksFoldPagination]').textContent(), simplified ? '折叠分页兼容' : '摺疊分頁相容');
    assert.equal(await root.locator('[data-label=foldPaginationHint]').textContent(), simplified ?
      '改善展开后跳页，可能增加空白页' : '改善展開後跳頁，可能增加空白頁');
    assert.equal(await root.locator('#esj-appearance-fold-title').textContent(), simplified ? '外观' : '外觀');
    assert.equal(await fold('appearance').locator('[data-mode]').textContent(), simplified ? '沿用网站' : '沿用網站');
    assert.equal(await fold('blocking').locator('strong').textContent(), simplified ? '屏蔽设置' : '隱藏設定');
    assert.equal(await root.locator('[data-label=blockAdsHint]').textContent(), simplified ?
      '隐藏已知广告，不拦截广告请求或追踪' : '隱藏已知廣告，不攔截廣告請求或追蹤');
    assert.equal(await root.locator('#esj-updates-heading').textContent(), '更多');
    for (const width of [320, 768, 384]) {
      await page.setViewportSize({ width, height:780 });
      await layout('main', true);
    }
    for (const view of ['cache', 'diagnostics']) {
      await root.locator('[data-open=' + view + ']').click();
      const back = root.locator('[data-view=' + view + '] [data-back]');
      await back.waitFor();
      for (const width of [320, 768, 384]) {
        await page.setViewportSize({ width, height:780 });
        await layout(view);
      }
      await back.click();
      await root.locator('[name=fontMode]:enabled').first().waitFor();
    }
    assert.equal(await root.locator('[data-check-updates]').textContent(), update);
    assert.equal(await root.locator('#esj-font-note,[aria-describedby*=esj-font-note]').count(), 0);
    for (const name of ['keep', 'skip', 'optimize']) {
      await root.locator('[name=fontMode][value=' + name + ']').check();
      assert.match(await root.locator('#esj-font-hint').textContent(), /[^。.]$/);
    }
  }
  await fold('appearance').press('Enter');
  await look.selectOption('system');
  const depth = root.locator('[name=appearanceDepth]');
  const typographyIssues = [];
  for (const [theme, ink, muted] of [
    ['light', 'rgb(96, 105, 117)', 'rgb(103, 117, 128)'],
    ['gray', 'rgb(242, 244, 245)', 'rgb(204, 214, 223)'],
    ['standard', 'rgb(225, 229, 232)', 'rgb(178, 188, 197)'],
    ['black', 'rgb(225, 229, 232)', 'rgb(170, 182, 191)'],
  ]) {
    await page.emulateMedia({ colorScheme: theme === 'light' ? 'light' : 'dark' });
    if (theme !== 'light') await depth.selectOption(theme);
    await page.waitForSelector(theme === 'light' ? 'html:not([data-esj-dark])' : 'html[data-esj-dark=' + theme + ']');
    const issues = await root.evaluate((node, { ink, muted }) => {
      const errors = [];
      for (const [selector, weight, color] of [
        ['[data-preference-fields] :is(legend, strong, strong label), .esj-tool-rows strong', '700', ink],
        ['[data-preference-fields] label:not(strong *, small *)', '400', ink],
        ['.esj-setting-row :is(small, small label), .esj-setting-hint, .esj-appearance-experimental', '400', muted],
      ]) {
        for (const el of node.querySelectorAll(selector)) {
          if (!el.textContent.trim()) continue;
          const css = getComputedStyle(el);
          if (css.fontWeight !== weight || css.color !== color) {
            errors.push((el.dataset.label || el.textContent.trim()) + ' (' + css.fontWeight + ', ' + css.color + ')');
          }
        }
      }
      return errors;
    }, { ink, muted });
    typographyIssues.push(...issues.map(issue => theme + ': ' + issue));
  }
  assert.deepEqual(typographyIssues, [], 'settings typography across all four palettes');
  await root.locator('[data-reset-preferences]').click();
  const reset = root.locator('dialog button[value=reset]');
  await reset.evaluate(el => { el.click(); el.form.requestSubmit(el); });
  assert(await apple.isChecked() && await pagination.isChecked() && await suffix.isChecked());
  await root.locator('[data-reset-preferences]').click();
  await reset.press('Enter');
  assert(!await apple.isChecked() && !await pagination.isChecked() && !await suffix.isChecked());
  assert.equal(await look.inputValue(), 'site');
  assert(!await transitionSwitch.isChecked());
  assert.equal(await page.evaluate(() => localStorage.getItem('esj-helper-appearance-notice-dismissed-v2')), null);
  assert.equal(await start.inputValue(), '19:00');
  assert.equal(await language.getAttribute('aria-disabled'), null);
  assert(!await blockAds.isChecked() && !await adClass() && !await social.isChecked());
  assert.equal(await page.locator('.esj-pure-ad-wrapper').count(), 0);
  assert.equal(await adStyle('#ad-google', 'display'), 'block');
  assert.equal(await adStyle('#ad-google-parent', 'marginBottom'), '15px');
  assert.equal(await page.evaluate(() => document.body.classList.contains('google-anno-skip')), false);
  await hidden();
  assert.equal(await reading.isVisible(), false);
  assert.equal(await modes.isVisible(), false);
});

test('O43 Pinned Wheel matches npm sources and full.js across all four conversion chains', async () => {
  const bytes = await offlineBytes(openccData);
  const entries = [...indexWheel(bytes)].sort(([a], [b]) => a < b ? -1 : 1);
  let size = 0;
  const words = [];
  assert.equal(entries.length, 16);
  for (const [name, extract] of entries) {
    const expected = await readFile(new URL('./node_modules/opencc-data/data/' + name.slice('opencc_data/data/'.length), import.meta.url));
    assert.ok(expected.equals(extract()), name);
    size += expected.length;
    if (name.endsWith('.txt')) for (const line of expected.toString().split('\n')) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      const [key, values] = line.trim().split('\t');
      if (key.length > 1 || key !== values.split(' ')[0]) words.push(key);
    }
  }
  assert.equal(size, 1181726);
  const script = await readFile(new URL('./node_modules/opencc-js/dist/umd/full.js', import.meta.url));
  assert.equal(createHash('sha384').update(script).digest('base64'), 'cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN');
  const full = createRequire(import.meta.url)('opencc-js');
  const files = indexWheel(bytes);
  const build = wheelConverter(files);
  const fromCache = indexWheel(bytes);
  const packed = await assembleC2(files);
  assert.equal(packed.length, 1089022);
  assert.equal(createHash('sha256').update(packed).digest('hex'),
    '6f5ba2e68f870f04d791b55c5270c456f8a2665c9a0dd982249f4093bac88015');
  assert.equal(c2.key, 'esj:derived:opencc:s2tw:c2-v1:1.4.2:' + openccData.sha);
  const pkg = JSON.parse(await readFile(new URL('../../node_modules/opencc-js/package.json', import.meta.url)));
  assert.equal(pkg.version, openccData.version);
  installC2(fromCache, packed);
  const cached = wheelConverter(fromCache);
  const used = new Set();
  for (const [path, extract] of files) files.set(path, () => { used.add(path); return extract(); });
  const cases = ['滑鼠、鼠标、鼠標；自行车、腳踏車和自行車', '软件、軟體、軟件、伺服器、服务器',
    '头发和發展：乾杯、幹活、干燥', '汉字かなカナ ABC 😊：神福、神福', '皇后在后台理发后，打开硬盘看视频',
    '「髮型」&標題　乾隆　著名', '\n\t', '', ...words,
    ...Array.from({ length: 1000 }, (_, i) => words[i * 41] + words[(i * 71) % words.length] + '、中日混合 ABC🙂')];
  assert.equal(cases.length * 4, 250068);
  for (const [from, to] of [['cn', 'tw'], ['cn', 'twp'], ['tw', 'cn'], ['twp', 'cn']]) {
    const reference = full.Converter({ from, to }), convert = await build({ from, to });
    const hot = await cached({ from, to });
    for (const input of cases) {
      const expected = reference(input);
      assert.equal(convert(input), expected);
      assert.equal(hot(input), expected);
    }
    if (to === 'twp') {
      const manifest = [...used].sort().map(path => [path, files.get(path)().length]);
      assert.deepEqual(manifest, c2.entries);
      assert.equal(manifest.length, 9);
    }
  }
});

test('O44 Hash gate, exact paths, ZIP bounds, decompression caps and decoded stream limits', async () => {
  const wheel = await offlineBytes(openccData);
  const damaged = Buffer.from(wheel);
  damaged[123] ^= 1;
  await assert.rejects(verifyData(openccData, damaged), /hash/);
  await assert.rejects(verifyData(openccData, Buffer.alloc(1572865)), /size/);
  const files = Object.fromEntries([...indexWheel(wheel)].map(([name, extract]) => [name, extract()]));
  const [one, two] = Object.keys(files);
  const zip = items => Buffer.from(zipSync(items, { level: 0 }));
  assert.equal(indexWheel(zip({ ...files, '../extra.py': new Uint8Array(32) })).size, 16);
  assert.throws(() => indexWheel(zip({ ...files, [one]: new Uint8Array(1310721) })));
  assert.throws(() => indexWheel(zip({ ...files, [one]: new Uint8Array(1200000), [two]: new Uint8Array(500000) })));
  const missing = { ...files };
  delete missing[one];
  assert.throws(() => indexWheel(zip(missing)));
  const duplicate = zip({ ...files, ['x' + one.slice(1)]: files[one] });
  for (let i = duplicate.indexOf('x' + one.slice(1)); i >= 0; i = duplicate.indexOf('x' + one.slice(1))) duplicate[i] = one.charCodeAt(0);
  assert.throws(() => indexWheel(duplicate));
  for (const mutation of ['offset', 'zip64', 'method', 'length']) {
    const buf = Buffer.from(wheel);
    let p = buf.readUInt32LE(buf.length - 6);
    while (buf.toString('utf8', p + 46, p + 46 + buf.readUInt16LE(p + 28)) !== one) p += 46 + buf.readUInt16LE(p + 28);
    const local = buf.readUInt32LE(p + 42);
    if (mutation === 'offset') buf.writeUInt32LE(buf.length, p + 42);
    if (mutation === 'zip64') buf.writeUInt16LE(65535, buf.length - 12);
    if (mutation === 'method') { buf.writeUInt16LE(12, p + 10); buf.writeUInt16LE(12, local + 8); }
    if (mutation === 'length') { buf.writeUInt32LE(8, p + 24); buf.writeUInt32LE(8, local + 22); }
    assert.throws(() => indexWheel(buf).get(one)(), mutation);
  }
  const url = openccData.sources[0];
  const response = (sizes, final = url) => ({ status: 200, url: final, body: new ReadableStream({
    start(controller) { for (const n of sizes) controller.enqueue(new Uint8Array(n)); controller.close(); }
  }) });
  assert.equal((await readBinary(response([1, 2]), url, 3)).length, 3);
  await assert.rejects(readBinary(response([1, 3]), url, 3), /overflow/);
  await assert.rejects(readBinary(response([2]), url, 3), /truncated/);
  await assert.rejects(readBinary(response([3], url + '?other'), url, 3), /unavailable/);
});

test('O45 Verified per-origin storage, warm offline reuse, corruption, eviction and quota fallback', async t => {
  const { page, requests } = await fixturePage(t, browser, { async respond(route, url) {
    if (!['www.esjzone.one', 'www.esjzone.cc'].includes(url.hostname)) return;
    await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>cache</title>' });
    return true;
  } });
  const read = version => page.evaluate(async version => {
    const { getData, dataStatus } = await import('https://esjzone.one/__src/platform/data-cache.js');
    const { openccData } = await import('https://esjzone.one/__src/platform/data-sources.js');
    const spec = version ? { ...openccData, version } : openccData;
    const a = new AbortController();
    const first = getData(spec, a.signal).catch(() => 'cancelled');
    const next = getData(spec);
    a.abort();
    const data = await next;
    return [await first, data.length, data === await getData(spec), dataStatus(spec)];
  }, version);
  const hits = () => requests.get(openccData.sources[0]);
  const cached = ['cancelled', 553157, true, 'cached'];
  await page.goto(origin + bookPath);
  assert.deepEqual(await read(), cached);
  await page.reload();
  assert.deepEqual(await read(), cached);
  assert.equal(hits(), 1);
  for (const action of ['damage', 'evict']) {
    await page.evaluate(action => new Promise((resolve, reject) => {
      const connection = indexedDB.open('esj-public-data');
      connection.onsuccess = () => {
        const tx = connection.result.transaction('data', 'readwrite');
        const store = tx.objectStore('data');
        tx.oncomplete = () => { connection.result.close(); resolve(); };
        tx.onabort = reject;
        if (action === 'evict') store.clear();
        else store.getAllKeys().onsuccess = ({ target }) => store.put(new Uint8Array(553157), target.result[0]);
      };
    }), action);
    await page.reload();
    assert.deepEqual(await read(), cached);
  }
  assert.equal(hits(), 3);
  assert.deepEqual(await read('future'), cached);
  assert.equal(hits(), 4);
  for (const failure of ['write', 'open']) {
    await page.reload();
    await page.evaluate(failure => {
      if (failure === 'write') IDBObjectStore.prototype.put = () => { throw new DOMException('quota', 'QuotaExceededError'); };
      else Object.defineProperty(window, 'indexedDB', { get() { throw new Error('Private mode'); } });
    }, failure);
    assert.deepEqual(await read(failure), ['cancelled', 553157, true, 'memory']);
  }
  assert.equal(hits(), 6);
  for (const host of ['www.esjzone.one', 'www.esjzone.cc', 'www.esjzone.one']) {
    await page.goto('https://' + host + bookPath);
    assert.deepEqual(await read(), cached);
  }
  assert.equal(hits(), 8);
  assert.ok(await page.evaluate(() => Object.keys(localStorage).every(k => localStorage[k].length < 1024)));
});

test('O46 Anonymous, bounded fetch and GM failover, promotion, winning hash, cancellation and deadline', async t => {
  const { page } = await fixturePage(t, browser);
  await page.goto(origin + bookPath);
  const results = await page.evaluate(async () => {
    const { getData, retryTime } = await import('/__src/platform/data-cache.js');
    const { openccData } = await import('/__src/platform/data-sources.js');
    const wheel = await (await fetch(openccData.sources[0])).arrayBuffer();
    const events = [];
    Object.defineProperty(window, 'indexedDB', { value: undefined });
    Object.defineProperty(navigator, 'locks', { value: undefined });
    window.fetch = async (url, opts) => {
      if (opts.credentials !== 'omit' || opts.referrerPolicy !== 'no-referrer' || opts.redirect !== 'error') throw Error('privacy');
      events.push('fetch');
      return { status: 200, url, body: new Blob([new Uint8Array(wheel.byteLength)]).stream() };
    };
    window.GM_xmlhttpRequest = undefined;
    const spec = { ...openccData, version: 'race' };
    await getData(spec).catch(() => events.push('bad-hash'));
    const delayed = retryTime(spec) > Date.now();
    window.GM = { xmlHttpRequest(options) {
      if (!options.anonymous || options.headers.Referer !== '' || options.redirect !== 'error') throw Error('GM privacy');
      const id = spec.sources.indexOf(options.url);
      events.push('gm' + id);
      if (id === 1) {
        queueMicrotask(() => options.onload({ status: 200, finalUrl: options.url, response: new ArrayBuffer(2) }));
        return { abort() {} };
      }
      return Object.assign(Promise.resolve({ status: 200, finalUrl: options.url, response: wheel }), { abort() {} });
    } };
    await getData(spec);
    const state = JSON.parse(localStorage[Object.keys(localStorage).find(k => k.includes(':race:'))]);
    const ctrl = new AbortController();
    const shared = { ...spec, version: 'pending' };
    let started;
    const seen = new Promise(r => { started = r; });
    window.fetch = (url, opts) => new Promise((_, reject) => {
      started();
      opts.signal.addEventListener('abort', () => { events.push('aborted'); reject(Error()); });
    });
    window.GM_xmlhttpRequest = options => {
      events.push('callback');
      queueMicrotask(() => options.onload({ status: 200, finalUrl: options.url, response: wheel }));
      return { abort() {} };
    };
    const idle = getData(shared, ctrl.signal, true);
    await seen;
    const active = getData(shared);
    const same = await active === await idle;
    const set = window.setTimeout;
    window.setTimeout = (fn, ms) => {
      if (ms === 12000) { events.push('deadline'); return set(fn, 5); }
      return set(fn, ms);
    };
    await getData({ ...spec, version: 'timeout' }).catch(() => events.push('rejected'));
    window.setTimeout = set;
    return { events, delayed, same, state };
  });
  assert.deepEqual(results, { events: ['fetch', 'bad-hash', 'fetch', 'gm1', 'gm2', 'callback', 'aborted',
    'deadline', 'aborted', 'rejected'], delayed: true, same: true, state: { source: 2 } });
});

test('O47 Idle prefetch respects activity, visibility, retry across reload and active override', async t => {
  const failures = [openccData.sources[0]];
  const { page, requests } = await fixturePage(t, browser, { failures });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { value: true });
    window.requestIdleCallback = fn => { window.idle = fn; return 1; };
    window.cancelIdleCallback = () => { window.idle = undefined; };
    window.GM_xmlhttpRequest = undefined;
    const schedule = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => schedule(fn, ms === 2500 ? 1 : ms, ...args);
  });
  await page.goto(origin + bookPath);
  const init = () => page.evaluate(async () => {
    const { prepareIdleData, exportBusy } = await import('/__src/platform/data-idle.js');
    const { getData, retryTime } = await import('/__src/platform/data-cache.js');
    const { openccData } = await import('/__src/platform/data-sources.js');
    window.foreground = () => getData(openccData).then(bytes => bytes.length);
    window.busy = exportBusy;
    window.retry = () => retryTime(openccData);
    prepareIdleData();
  });
  await init();
  await page.waitForFunction(() => !!window.idle);
  await page.evaluate(async () => {
    const callback = window.idle;
    window.busy(true);
    await callback();
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    window.busy(false);
    await callback();
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    const now = Date.now();
    Date.now = () => now + 2000;
  });
  assert.ok(!requests.has(openccData.sources[0]));
  await page.waitForFunction(() => !!window.idle);
  await page.evaluate(() => window.idle());
  const time = await page.evaluate(() => window.retry());
  assert.ok(time > Date.now());
  await page.reload();
  await init();
  assert.equal(await page.evaluate(() => window.retry()), time);
  await page.waitForFunction(() => !!window.idle);
  await page.evaluate(() => window.idle());
  assert.equal(requests.get(openccData.sources[0]), 1);
  failures.length = 0;
  assert.equal(await page.evaluate(() => window.foreground()), openccData.size);
  assert.equal(await page.evaluate(() => window.retry()), 0);
  assert.equal(requests.get(openccData.sources[0]), 2);
});

test('O48 Export diagnostics, offline debug plans and Worker decoding', async t => {
  const { checkDiagnostics, checkPrivate, checkPlans } = await import('./diagnostics.mjs');
  const { checkProtocol, checkHandoff, checkRecovery } = await import('./debug.mjs');
  // Use separate contexts so the controlled navigation clock and the
  // real delayed reload cannot affect the panel or ordinary export checks.
  await Promise.all([checkProtocol(t, browser), navigation(), diagnostics()]);
  async function navigation() {
    await checkHandoff(t, browser);
    await checkRecovery(t, browser);
  }
  async function diagnostics() {
    await checkDiagnostics(t, browser);
    const legacy = createRequire(import.meta.url)('brotli/dec/dictionary.bin.js');
    assert.deepEqual(brotliDecompressSync(Buffer.from(legacy, 'base64')), await offlineBytes(brotliData));
    await checkPrivate(t, browser);
    const { page, requests } = await fixturePage(t, browser, { candidate: true });
    await page.goto(origin + bookPath);
    await page.locator('#more-settings').click();
    await page.locator('[data-open=diagnostics]').click();
    const native = await page.evaluate(async () => {
      const { nativeBrotli, nativeDecode, sample } = await import('/__src/platform/brotli.js');
      if (!await nativeBrotli()) return false;
      try { await nativeDecode(sample, 9); } catch { return true; }
      throw Error('Output limit not enforced');
    });
    await checkPlans(page, requests, native);
  }
});

test('O49 Auto, override and site reading share the verified resource across fresh documents', async t => {
  const chapter = (await readFile(new URL('./fixtures/chapter-101.html', import.meta.url), 'utf8'))
    .replace('<body>', '<body><div class="customizer"><div class="customizer-body"><div class="customizer-text-switch"><button class="trans active" data-encode="0">原</button></div></div></div>');
  for (const [readingScope, readingMode] of [['chapter', 'auto'], ['chapter', 'override'], ['site', 'override']]) {
    const { page, requests } = await fixturePage(t, browser, { candidate: true, async respond(route, url) {
      if (readingMode === 'auto' || url.pathname !== '/forum/9001/101.html') return;
      await route.fulfill({ contentType: 'text/html;charset=utf-8', body: chapter });
      return true;
    }, preferences: {
      readingScope, readingMode, readingScript: 'simplified', readingIdioms: true
    } });
    for (let i = 0; i < 2; i++) {
      await page.goto(origin + '/forum/9001/101.html?turn=' + i);
      await page.waitForFunction(() => document.querySelector('.forum-content').textContent.includes('软件与鼠标'));
      assert.equal(await page.title(), readingScope === 'site' ? '第一章：云端 - ESJ Zone' : '第一章：雲端 - ESJ Zone');
      assert.equal(requests.get(openccData.sources[0]), 1);
      assert.equal(await page.evaluate(() => typeof window.OpenCC), 'undefined');
      assert.equal(requests.get('/forum/9001/101.html'), (readingMode === 'auto' ? 2 : 1) * (i + 1));
    }
  }
});
