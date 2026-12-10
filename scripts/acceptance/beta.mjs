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
import { assertCases, conclusion, schemaVersion, validateCircleRun } from './report-contract.mjs';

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
const report = { schemaVersion, level: 'beta', mode, startedAt, versions, git, candidateRole: role, environment: { executionPlatform } };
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

async function offlineChecks() {
  const measures = join(work, 'measurements.json');
  process.env.ESJ_BETA_MEASUREMENTS = measures;
  const checks = [];
  for await (const { type, data } of run({ files: [join(root, 'tests/offline/beta.test.mjs')], timeout: 180_000 })) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    const id = /^BO\d{2}(?= )/.exec(data.name)?.[0];
    assert(id && Object.hasOwn(betaOfflineCases, id) && data.nesting === 0, 'Unexpected Beta test: ' + data.name);
    const pass = type === 'test:pass' && !data.skip && !data.todo;
    const entry = { id, required: true, name: betaOfflineCases[id], status: pass ? 'PASS' : 'FAIL',
      durationMs: Math.round(data.details.duration_ms), reason: pass ? undefined :
        (data.details.error?.cause?.message ?? 'Skipped or unfinished test').slice(0, 1800) };
    checks.push(entry);
    console.log('[' + entry.status + '] ' + id + ' (' + entry.durationMs + ' ms)' + (entry.reason ? ' · ' + entry.reason : ''));
  }
  assertCases(Object.keys(betaOfflineCases), checks);
  const measurements = JSON.parse(readFileSync(measures, 'utf8'));
  return { checks, measurements, conclusion: conclusion(checks) };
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
  if (remote) validateCircleRun(online.alpha, JSON.parse(process.env.ESJ_CIRCLE_RUN));
  report.candidate = online.candidate;
  report.extensions = { offline: offline.extended, online: online.extended };
  report.elapsed = { offlineMs: offline.durationMs, onlineMs: online.durationMs };
  const overrides = { ESJ_OFFLINE_REPORT: JSON.stringify(offline.alpha), ESJ_OFFLINE_RESULT: offline.alpha.conclusion === 'PASS' ? 'success' : 'failure',
    ['ESJ_' + (remote ? 'CIRCLE' : 'ONLINE') + '_REPORT']: JSON.stringify(online.alpha),
    ['ESJ_' + (remote ? 'CIRCLE' : 'ONLINE') + '_RESULT']: online.alpha.conclusion === 'PASS' ? 'success' : 'failure' };
  report.alpha = child('alpha', ['--summary'], overrides, 30_000);
  return conclusion([...report.alpha.checks, ...offline.extended.checks, ...online.extended.checks]);
}

try {
  assert(!process.env.GITHUB_SHA || git.sha === process.env.GITHUB_SHA, 'GitHub runner revision mismatch');
  assert(!process.env.CIRCLE_SHA1 || git.sha === process.env.CIRCLE_SHA1, 'CircleCI runner revision mismatch');
  if (mode === 'summary') report.conclusion = summary();
  else {
    report.candidate = candidateIdentity(root, versions[role], role);
    const online = mode === 'online';
    report.alpha = child('alpha', [online ? '--site-online' : '--offline-only'], {}, online ? 450_000 : 120_000);
    report.extended = online ? child('beta-online', [], {}, 620_000) : await offlineChecks();
    report.conclusion = conclusion([...report.alpha.checks, ...report.extended.checks]);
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
    const rows = [...report.extensions?.offline.checks ?? [], ...report.extensions?.online.checks ?? []];
    const escape = value => String(value ?? '—').replaceAll('|', '&#124;').replace(/\s+/g, ' ');
    appendFileSync(summaryPath, [
      '## Beta acceptance · ' + report.conclusion, '',
      '- Candidate: ' + (report.candidate?.version ?? role) + ' · ' + git.sha,
      '- SHA-256: ' + (report.candidate?.sha256 ?? '—'),
      '- Alpha core: ' + (report.alpha ? report.alpha.coreCounts.PASS + '/' + report.alpha.coreCounts.expected : 'unverified'),
      '- Extended offline elapsed: ' + (report.elapsed?.offlineMs ?? '—') + ' ms',
      '- Selected online platform elapsed: ' + (report.elapsed?.onlineMs ?? '—') + ' ms',
      ...(report.error ? ['- ' + escape(report.error)] : []), '',
      '| ID | Result | ms | Details |', '| --- | --- | ---: | --- |',
      ...rows.map(row => '| ' + [row.id, row.status, row.durationMs, escape(row.reason ?? row.name)].join(' | ') + ' |'), '',
    ].join('\n'));
  }
  rmSync(work, { recursive: true, force: true });
  console.log('Beta ' + mode + ': ' + report.conclusion + ' (' + report.durationMs + ' ms)' + (report.error ? ' · ' + report.error : ''));
  process.exitCode = exitCodes[report.conclusion];
}
