import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';
import { git, metadata } from '../../scripts/acceptance/build.mjs';
import { candidatePath } from '../../scripts/acceptance/candidate.mjs';
import { acceptedBeta, previousStable, stableVersion } from '../../scripts/acceptance/stable-baselines.mjs';
import { stableOfflineCases } from '../../scripts/acceptance/stable-cases.mjs';
import { bookPath, fixturePage, launchBrowser, origin, preferencesKey, settingsHash } from './browser-fixtures.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
let browser;
after(async () => { await browser?.close(); });
const settingsOn = page => page.locator('#esj-helper-settings-page');
const gearVersion = page => page.locator('#esj-helper-settings .version');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const publicBeta = 'ESJ-Helper.beta.user.js';
const stableFile = 'ESJ-Helper.user.js';
const updatePath = 'https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js';

function publicScript(release, file) {
  const script = execFileSync('git', ['show', 'refs/tags/v' + release.version + ':' + file], { cwd: root, encoding: 'utf8' });
  assert.equal(digest(script), release.sha256, 'Published baseline file hash differs from the pinned release');
  assert.equal(metadata(script).version?.[0], release.version);
  return script;
}

test('SP01 ' + stableOfflineCases.SP01, async t => {
  browser ??= await launchBrowser();
  let reported = previousStable.version;
  const { page } = await fixturePage(t, browser, { candidate: true, respond: async (route, url) => {
    if (url.href !== updatePath) return false;
    await route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: '// @version ' + reported + '\n' });
    return true;
  } });
  await page.goto(origin + bookPath + settingsHash);
  const settings = settingsOn(page);
  await settings.locator('[name=embedSynopsis]:enabled').waitFor();
  assert.equal(await gearVersion(page).textContent(), 'ESJ Helper V' + stableVersion);
  assert.equal(await page.locator('#esj-download-trigger').count(), 1);
  assert(await settings.locator('[name=embedSynopsis]').isChecked());
  assert(await settings.locator('[name=embedContents]').isChecked());
  assert.equal(await settings.locator('[name=embedTags],[name=compressEpub]').count(), 0);
  assert.equal(await settings.locator('[name=hideComments]').isChecked(), false);
  const update = settings.locator('[data-check-updates]');
  const link = settings.locator('[data-update-link]');
  const status = settings.locator('[data-update-status]');
  await update.click();
  await status.filter({ hasText: previousStable.version }).waitFor();
  assert.equal(await link.isVisible(), false, 'An older public version was offered as an update');

  const parts = stableVersion.split('.').map(Number);
  reported = [parts[0], parts[1], parts[2] + 1].join('.');
  await update.click();
  await status.filter({ hasText: reported }).waitFor();
  assert(await link.isVisible(), 'Newer official version was not offered');
  assert.equal(new URL(await link.getAttribute('href')).host, 'sleazyfork.org');
});

test('SP02 ' + stableOfflineCases.SP02, async t => {
  browser ??= await launchBrowser();
  const previousScript = publicScript(previousStable, stableFile);
  const { page } = await fixturePage(t, browser, { candidate: true, previousScript });
  const url = origin + bookPath + settingsHash;
  const settings = settingsOn(page);
  await page.goto(url);
  await settings.locator('[name=embedSynopsis]:enabled').waitFor();
  assert.equal(await gearVersion(page).textContent(), 'ESJ Helper V' + previousStable.version);
  await settings.locator('[name=embedSynopsis]').uncheck();
  await settings.locator('[name=hideComments]').check();
  await page.waitForFunction(key => {
    const old = JSON.parse(localStorage.getItem(key));
    return old?.embedSynopsis === false && old?.hideComments === true;
  }, preferencesKey);
  await page.evaluate(() => localStorage.setItem('esj-test-upgraded', 'yes'));
  await page.reload();
  await settings.locator('[name=embedSynopsis]:enabled').waitFor();
  assert.equal(await gearVersion(page).textContent(), 'ESJ Helper V' + stableVersion);
  assert.equal(await settings.locator('[name=embedSynopsis]').isChecked(), false);
  assert(await settings.locator('[name=hideComments]').isChecked());
  await page.waitForFunction(key => {
    const migrated = JSON.parse(localStorage.getItem('esj-test-gm:' + key));
    return migrated?.embedSynopsis === false && migrated?.hideComments === true;
  }, preferencesKey);
  await page.evaluate(key => localStorage.removeItem(key), preferencesKey);
  await page.reload();
  await settings.locator('[name=embedSynopsis]:enabled').waitFor();
  assert.equal(await settings.locator('[name=embedSynopsis]').isChecked(), false);
  assert(await settings.locator('[name=hideComments]').isChecked());
});

test('SP03 ' + stableOfflineCases.SP03, () => {
  assert.equal(acceptedBeta.version.split('-')[0], stableVersion, 'No accepted public Beta pinned for this Stable version');
  assert.equal(git(root, 'rev-parse', 'refs/tags/v' + acceptedBeta.version + '^{commit}'), acceptedBeta.commit);
  const beta = publicScript(acceptedBeta, publicBeta);
  const stable = readFileSync(candidatePath(root, 'stable'), 'utf8');
  assert.equal(metadata(stable).version?.[0], stableVersion);
  function normalize(script, version) {
    const parts = script.split(version);
    assert.equal(parts.length, 4, 'Expected header, runtime and debug protocol versions');
    return parts.join('<release-version>');
  }
  assert(normalize(stable, stableVersion) === normalize(beta, acceptedBeta.version),
    'Official candidate differs in behavior from the accepted public Beta');
});
