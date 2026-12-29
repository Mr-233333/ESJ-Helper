import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { run } from 'node:test';
import { fileURLToPath } from 'node:url';
import { declaredVersions, git as gitCommand } from './build.mjs';
import { candidateIdentity, candidateRole } from './candidate.mjs';
import { betaOfflineCases } from './beta-offline-cases.mjs';
import { validateBetaBundle } from './beta-contract.mjs';
import { assertCases, circleRunFingerprint, conclusion, schemaVersion, statuses, validateCircleRun } from './report-contract.mjs';
import { allCaseIds, guestCaseIds } from './cases.mjs';
import { betaOnlineIds } from './beta-online-cases.mjs';
import { stableOfflineCases, stableOnlineCases } from './stable-cases.mjs';
import { deferredReleaseChecks, validateStableChecks } from './stable-contract.mjs';
import { sha256File } from './quality-tools.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const [mode] = process.argv.slice(2);
assert(['offline', 'online', 'summary'].includes(mode), 'Usage: node scripts/acceptance/beta.mjs offline|online|summary');
const start = performance.now();
const startedAt = new Date().toISOString();
const work = mkdtempSync(join(tmpdir(), 'esj-beta-'));
const role = candidateRole();
const versions = declaredVersions(root);
const git = { branch: gitCommand(root, 'branch', '--show-current') || process.env.GITHUB_REF_NAME || process.env.CIRCLE_BRANCH,
  sha: gitCommand(root, 'rev-parse', 'HEAD') };
const executionPlatform = process.env.CIRCLECI === 'true' ? 'CircleCI' : process.env.GITHUB_ACTIONS === 'true' ? 'GitHub Actions' : 'local';
const stable = role === 'stable';
const report = { schemaVersion, level: stable && mode === 'summary' ? 'stable' : 'beta', mode, startedAt,
  versions, git, candidateRole: role, environment: { executionPlatform } };
const output = resolve(process.env.ESJ_ACCEPTANCE_REPORT ?? join(tmpdir(), 'esj-beta-' + mode + '.json'));
const exitCodes = { PASS: 0, FAIL: 1, BLOCKED: 2, SKIP: 1 };

function child(program, args, extraEnv, commandBudget) {
  const path = join(work, program + '.json');
  const env = { ...process.env, ...extraEnv, ESJ_ACCEPTANCE_REPORT: path, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' };
  const result = spawnSync(process.execPath, [join(root, 'scripts/acceptance', program + '.mjs'), ...args],
    { env, cwd: root, stdio: 'inherit', timeout: commandBudget });
  assert(!result.error && !result.signal, program + ' did not complete within its command budget');
  const data = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(result.status, exitCodes[data.conclusion], program + ' exit status disagrees with report');
  return data;
}

async function namedOfflineChecks(file, cases, timeout) {
  const checks = [];
  for await (const { type, data } of run({ files: [join(root, 'tests/offline', file)], timeout })) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    const id = /^[A-Z]+\d{2}(?= )/.exec(data.name)?.[0];
    assert(id && Object.hasOwn(cases, id) && data.nesting === 0, 'Unexpected test: ' + data.name);
    const passed = type === 'test:pass' && !data.skip && !data.todo;
    const row = { id, name: cases[id], required: true, status: passed ? 'PASS' : 'FAIL',
      durationMs: Math.round(data.details.duration_ms), reason: passed ? undefined :
        (data.details.error?.cause?.message ?? 'Skipped or unfinished test').slice(0, 1800) };
    checks.push(row);
    console.log('[' + row.status + '] ' + id + ' (' + row.durationMs + ' ms)' + (row.reason ? ' · ' + row.reason : ''));
  }
  assertCases(Object.keys(cases), checks);
  return checks;
}

async function offlineChecks() {
  const measures = join(work, 'measurements.json');
  process.env.ESJ_BETA_MEASUREMENTS = measures;
  const checks = await namedOfflineChecks('beta.test.mjs', betaOfflineCases, 180_000);
  const measurements = JSON.parse(readFileSync(measures, 'utf8'));
  return { checks, measurements, conclusion: conclusion(checks) };
}

async function stableOffline() {
  const { SP04, ...cases } = stableOfflineCases;
  const checks = await namedOfflineChecks('stable.test.mjs', cases, 35_000);
  return { checks, badgeSha256: await sha256File(join(process.env.ESJ_ACCEPTANCE_CANDIDATE_DIR, 'assets/badges/version.png')) };
}

function summary() {
  const remote = process.env.ESJ_ONLINE_PLATFORM === 'circleci';
  const read = name => {
    assert(process.env['ESJ_' + name + '_REPORT'], 'Missing ' + name + ' report');
    return JSON.parse(process.env['ESJ_' + name + '_REPORT']);
  };
  const build = read('BUILD');
  const offline = read('OFFLINE');
  const online = read(remote ? 'CIRCLE' : 'ONLINE');
  const sha = build.artifacts?.[role]?.sha256;
  assert(/^[0-9a-f]{64}$/.test(sha ?? ''), 'No reproducible build hash for the tested candidate');
  for (const [bundle, name, platform] of [[offline, 'OFFLINE', 'GitHub Actions'],
    [online, remote ? 'CIRCLE' : 'ONLINE', remote ? 'CircleCI' : 'GitHub Actions']]) {
    const result = validateBetaBundle(bundle, { mode: name === 'OFFLINE' ? 'offline' : 'online', git, versions, role, sha, platform });
    assert.equal(process.env['ESJ_' + name + '_RESULT'], result === 'PASS' ? 'success' : 'failure');
  }
  if (remote) validateCircleRun(online, JSON.parse(process.env.ESJ_CIRCLE_RUN).fingerprint);
  report.candidate = online.candidate;
  report.extensions = { offline: offline.extended, online: online.extended };
  report.elapsed = { offlineMs: offline.durationMs, onlineMs: online.durationMs };
  report.alpha = child('alpha', ['--summary'], {
    ESJ_OFFLINE_REPORT: JSON.stringify(offline.alpha),
    ESJ_OFFLINE_RESULT: offline.alpha.conclusion === 'PASS' ? 'success' : 'failure',
  }, 30_000);
  const rows = [...report.alpha.checks, ...offline.extended.checks, ...online.extended.checks];
  if (stable) {
    const started = performance.now();
    const badge = build.artifacts.badge.sha256;
    const reproduced = build.checks.some(row => row.id === 'A40' && row.status === 'PASS') &&
      /^[a-f0-9]{64}$/.test(badge) && offline.stable.badgeSha256 === badge;
    const reproducibility = { id: 'SP04', name: stableOfflineCases.SP04, required: true,
      status: reproduced ? 'PASS' : 'FAIL', durationMs: Math.round(performance.now() - started),
      reason: reproduced ? undefined : 'Official candidate or badge does not match the two validated clean builds' };
    const preRelease = [...offline.stable.checks, reproducibility];
    validateStableChecks(preRelease, 'preRelease');
    report.stable = { preRelease, online: online.stable.checks, postRelease: deferredReleaseChecks(), badgeSha256: badge };
    rows.push(...preRelease, ...online.stable.checks);
    const core = [...report.alpha.checks.filter(row => allCaseIds.includes(row.id)),
      ...offline.extended.checks, ...online.extended.checks.filter(row => betaOnlineIds.includes(row.id)),
      ...preRelease, ...online.stable.checks.filter(row => Object.hasOwn(stableOnlineCases, row.id))];
    report.coreCounts = {
      expected: allCaseIds.length + Object.keys(betaOfflineCases).length + betaOnlineIds.length +
        Object.keys(stableOfflineCases).length + Object.keys(stableOnlineCases).length,
      ...Object.fromEntries(statuses.map(status => [status, core.filter(row => row.status === status).length])),
    };
    const automation = conclusion(rows);
    report.releaseGate = { automation, maintainer: 'SKIP', status: automation === 'PASS' ? 'SKIP' : automation,
      reason: automation === 'PASS' ? 'Maintainer confirmation is recorded outside automated qualification' :
        'Stable automation has not passed' };
  } else {
    const core = rows.filter(row => allCaseIds.includes(row.id) || Object.hasOwn(betaOfflineCases, row.id) || guestCaseIds.includes(row.id));
    report.coreCounts = { expected: allCaseIds.length + Object.keys(betaOfflineCases).length + guestCaseIds.length,
      ...Object.fromEntries(statuses.map(status => [status, core.filter(row => row.status === status).length])) };
  }
  assert.equal(report.alpha.conclusion, conclusion(report.alpha.checks));
  report.runId = Number(process.env.GITHUB_RUN_ID) || null;
  report.runAttempt = Number(process.env.GITHUB_RUN_ATTEMPT) || null;
  report.required = rows.filter(row => row.required).length;
  return conclusion(rows);
}

try {
  assert(!process.env.GITHUB_SHA || git.sha === process.env.GITHUB_SHA, 'GitHub runner revision mismatch');
  assert(!process.env.CIRCLE_SHA1 || git.sha === process.env.CIRCLE_SHA1, 'CircleCI runner revision mismatch');
  if (mode === 'summary') report.conclusion = summary();
  else {
    report.candidate = candidateIdentity(root, versions[role], role);
    const online = mode === 'online';
    // The full Alpha offline suite shares one child process. Its aggregate
    // budget must cover all 59 cases, including the individual EPUBCheck runs.
    if (!online) report.alpha = child('alpha', ['--offline-only'], {}, 300_000);
    if (online && process.env.CIRCLECI === 'true') report.circleRun = { fingerprint: circleRunFingerprint({
      pipelineId: process.env.ESJ_CIRCLE_PIPELINE_ID, workflowId: process.env.CIRCLE_WORKFLOW_ID,
      jobNumber: Number(process.env.CIRCLE_BUILD_NUM),
    }) };
    report.extended = online ? child('beta-online', [], {}, stable ? 860_000 : 620_000) : await offlineChecks();
    if (stable) report.stable = online ? { checks: report.extended.stable } : await stableOffline();
    report.conclusion = conclusion([...(report.alpha?.checks ?? []), ...report.extended.checks, ...report.stable?.checks ?? []]);
    validateBetaBundle(report, { mode, git, versions, role, platform: executionPlatform, sha: report.candidate.sha256 });
  }
} catch (error) {
  report.conclusion = 'FAIL';
  report.error = error.message.split('\n')[0];
} finally {
  report.durationMs = Math.round(performance.now() - start);
  report.finishedAt = new Date().toISOString();
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  if (process.env.GITHUB_OUTPUT && mode !== 'summary') appendFileSync(process.env.GITHUB_OUTPUT, 'report=' + JSON.stringify(report) + '\n');
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath && mode === 'summary') {
    const rows = [...report.extensions?.offline.checks ?? [], ...report.extensions?.online.checks ?? [],
      ...report.stable?.preRelease ?? [], ...report.stable?.online ?? [], ...report.stable?.postRelease ?? []];
    const escape = value => String(value ?? '—').replaceAll('|', '&#124;').replace(/\s+/g, ' ');
    appendFileSync(summaryPath, [
      '## ' + (stable ? 'Stable' : 'Beta') + ' acceptance · ' + report.conclusion, '',
      '- Candidate: ' + (report.candidate?.version ?? role) + ' · ' + git.sha,
      '- SHA-256: ' + (report.candidate?.sha256 ?? '—'),
      '- Build and offline: ' + (report.alpha ? report.alpha.coreCounts.PASS + '/' + report.alpha.coreCounts.expected : 'unverified'),
      '- Extended offline elapsed: ' + (report.elapsed?.offlineMs ?? '—') + ' ms',
      '- Selected online platform elapsed: ' + (report.elapsed?.onlineMs ?? '—') + ' ms',
      ...(report.coreCounts ? ['- Core: ' + report.coreCounts.PASS + '/' + report.coreCounts.expected] : []),
      ...(stable && report.releaseGate ? [
        '- Maintainer confirmation: ' + report.releaseGate.maintainer] : []),
      ...(report.error ? ['- ' + escape(report.error)] : []), '',
      '| ID | Result | ms | Details |', '| --- | --- | ---: | --- |',
      ...rows.map(row => '| ' + [row.id, row.status, row.durationMs, escape(row.reason ?? row.name)].join(' | ') + ' |'), '',
    ].join('\n'));
  }
  rmSync(work, { recursive: true, force: true });
  console.log('Beta ' + mode + ': ' + report.conclusion + ' (' + report.durationMs + ' ms)' + (report.error ? ' · ' + report.error : ''));
  process.exitCode = exitCodes[report.conclusion];
}
