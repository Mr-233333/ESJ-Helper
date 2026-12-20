import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { metadata } from './build.mjs';
import { allCaseIds } from './cases.mjs';
import { betaOfflineCases } from './beta-offline-cases.mjs';
import { betaOnlineIds, betaSamples } from './beta-online-cases.mjs';
import { assertCases, conclusion, schemaVersion } from './report-contract.mjs';
import { acceptedBeta, previousStable, stableVersion } from './stable-baselines.mjs';
import { stableOfflineCases, stableOnlineCases, stablePostReleaseCases } from './stable-cases.mjs';
import { validateStableChecks } from './stable-contract.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const repository = 'Mr-233333/ESJ-Helper';
const api = 'https://api.github.com/repos/' + repository;
const releaseBase = 'https://github.com/' + repository + '/releases/download/';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const [mode, path, confirmation, ...rest] = process.argv.slice(2);
const options = ['preflight', 'post-publish'];

export function qualification(report, version = stableVersion) {
  assert(report?.schemaVersion === schemaVersion && report.level === 'stable' && report.mode === 'summary' &&
    report.candidateRole === 'stable' && report.git?.branch === 'dev' && /^[a-f0-9]{40}$/.test(report.git.sha),
  'A complete Stable workflow summary from dev is required');
  const { alpha, stable, extensions, candidate } = report;
  assertCases(allCaseIds, alpha.checks);
  assertCases(Object.keys(betaOfflineCases), extensions.offline.checks);
  assertCases([...betaOnlineIds, ...betaSamples.map(sample => sample.access + 'UI')], extensions.online.checks);
  validateStableChecks(stable.preRelease, 'preRelease');
  validateStableChecks(stable.online, 'online');
  const automation = conclusion([...alpha.checks, ...extensions.offline.checks, ...extensions.online.checks,
    ...stable.preRelease, ...stable.online]);
  assert(automation === report.conclusion && automation === report.releaseGate?.automation, 'Stable conclusions disagree');
  if (automation === 'BLOCKED') throw new RemoteUnavailable('Stable automation was blocked');
  if (automation === 'SKIP') throw new PendingPublication('Stable automation is incomplete');
  assert.equal(automation, 'PASS', 'Stable automation did not pass');
  const count = allCaseIds.length + Object.keys(betaOfflineCases).length + betaOnlineIds.length +
    Object.keys(stableOfflineCases).length + Object.keys(stableOnlineCases).length;
  assert(report.coreCounts?.expected === count && report.coreCounts.PASS === count - (alpha.checks.find(row => row.id === 'N01').status === 'PASS' ? 0 : 1),
    'Stable core check counts are incomplete');
  assert(candidate?.file === 'ESJ-Helper.user.js' && candidate.version === version &&
    /^[a-f0-9]{64}$/.test(candidate.sha256) && candidate.sha256 === alpha.artifacts.stable.sha256 &&
    /^[a-f0-9]{64}$/.test(stable.badgeSha256) && stable.badgeSha256 === alpha.artifacts.badge.sha256,
  'Candidate or version badge identity is missing or inconsistent');
  return { tag: 'v' + candidate.version, candidate, sha: report.git.sha, badge: stable.badgeSha256 };
}

class PendingPublication extends Error {}
class RemoteUnavailable extends Error {}

async function publicResponse(url, { release = false } = {}) {
  let response;
  try {
    response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(25_000),
      headers: { 'User-Agent': 'ESJ-Helper-Stable-Acceptance' } });
  } catch {
    throw new RemoteUnavailable('Publication service did not respond');
  }
  if (release && response.status === 404) throw new PendingPublication('A public official release is not available yet');
  if (response.status === 429 || response.status === 403 || response.status >= 500) {
    throw new RemoteUnavailable('Publication service returned HTTP ' + response.status);
  }
  assert(response.ok, 'Required publication URL returned HTTP ' + response.status);
  return response;
}

export async function publishedChecks({ tag, candidate, sha, badge }, cacheRetries = 0) {
  const checks = [];
  async function check(id, operation) {
    const started = performance.now();
    const row = { id, name: stablePostReleaseCases[id], required: true, durationMs: 0, status: 'PASS' };
    try { Object.assign(row, await operation()); }
    catch (error) {
      row.status = error instanceof RemoteUnavailable ? 'BLOCKED' : error instanceof PendingPublication ? 'SKIP' : 'FAIL';
      row.reason = error.message.split('\n')[0];
    }
    row.durationMs = Math.round(performance.now() - started);
    checks.push(row);
    return row;
  }
  let asset;
  const release = await check('SR01', async () => {
    const release = await (await publicResponse(api + '/releases/tags/' + tag, { release: true })).json();
    assert(release.tag_name === tag && release.draft === false && release.prerelease === false,
      'GitHub release is not the expected official publication');
    const latest = await (await publicResponse(api + '/releases/latest')).json();
    assert.equal(latest.tag_name, tag, 'GitHub Latest does not point to the official candidate');
    const ref = await (await publicResponse(api + '/commits/' + tag)).json();
    assert.equal(ref.sha, sha, 'Release tag is not the accepted source revision');
    const matches = release.assets.filter(file => file.name === candidate.file && file.state === 'uploaded');
    assert.equal(matches.length, 1, 'Expected one official script attachment');
    [asset] = matches;
    assert.equal(asset.browser_download_url, releaseBase + tag + '/' + candidate.file);
    assert.equal(asset.digest, 'sha256:' + candidate.sha256, 'Release digest differs from qualification');
    return { details: { tag, sha, url: asset.browser_download_url } };
  });
  await check('SR02', async () => {
    if (release.status !== 'PASS') return { status: 'SKIP', reason: 'SR01 did not verify a published release' };
    const bytes = Buffer.from(await (await publicResponse(asset.browser_download_url)).arrayBuffer());
    assert(bytes.length === asset.size && digest(bytes) === candidate.sha256, 'Public installer bytes differ from qualification');
    assert.equal(metadata(bytes.toString()).version?.[0], candidate.version, 'Installer version does not match qualification');
    const badgeUrl = 'https://raw.githubusercontent.com/' + repository + '/' + tag + '/assets/badges/version.png';
    assert.equal(digest(Buffer.from(await (await publicResponse(badgeUrl)).arrayBuffer())), badge, 'Published badge differs from the tested badge');
    const update = 'https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js';
    let remote;
    for (let i = 0; i <= cacheRetries; i++) {
      if (i) await sleep(60000);
      remote = metadata(await (await publicResponse(update)).text());
      if (remote.version?.[0] === candidate.version) break;
    }
    assert.equal(remote.version?.[0], candidate.version, 'Sleazy Fork update channel has not delivered this official version');
    return { details: { version: candidate.version, sha256: candidate.sha256, bytes: bytes.length, badgeSha256: badge } };
  });
  return checks;
}

async function cli() {
  if (mode === 'fetch-baselines' && !path) {
    const tags = [previousStable, acceptedBeta].map(release => 'refs/tags/v' + release.version);
    execFileSync('git', ['fetch', '--no-tags', 'origin', ...tags.map(tag => tag + ':' + tag)], { cwd: root, timeout: 45_000 });
  } else {
    assert(options.includes(mode) && path && !rest.length &&
      (!confirmation || mode === 'preflight' && confirmation === '--maintainer-confirmed'),
    'Usage: stable-release.mjs fetch-baselines | preflight REPORT [--maintainer-confirmed] | post-publish REPORT');
    const identity = qualification(JSON.parse(await readFile(path, 'utf8')));
    if (mode === 'preflight') {
      const confirmed = confirmation === '--maintainer-confirmed';
      console.log(JSON.stringify({ ...identity, status: confirmed ? 'PASS' : 'SKIP',
        reason: confirmed ? undefined : 'Maintainer confirmation has not been recorded' }, null, 2));
      process.exitCode = confirmed ? 0 : 1;
    } else {
      const checks = await publishedChecks(identity);
      const status = conclusion(checks);
      console.log(JSON.stringify({ ...identity, status, checks }, null, 2));
      process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2, SKIP: 1 }[status];
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) cli().catch(error => {
  const status = error instanceof RemoteUnavailable ? 'BLOCKED' : error instanceof PendingPublication ? 'SKIP' : 'FAIL';
  console.error(JSON.stringify({ status, reason: error.message.split('\n')[0] }));
  process.exitCode = status === 'BLOCKED' ? 2 : 1;
});
