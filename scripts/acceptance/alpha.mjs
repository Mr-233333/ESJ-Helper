import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { arch, platform, release, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBuilds, declaredVersions, git } from './build.mjs';
import { checkNetwork } from './network.mjs';
import { checkOffline } from './offline.mjs';
import { checkOnline } from './online.mjs';
import { inspectOnlineQuality } from './file-quality.mjs';
import { acceptanceCases, advisoryCaseIds, allCaseIds, missingCases, qualityCases } from './cases.mjs';

const args = process.argv.slice(2);
const modes = [...Object.keys(acceptanceCases), 'summary'].map(mode => '--' + mode);
if (args.length > 1 || args.some(arg => !modes.includes(arg))) {
  console.error('Usage: node scripts/acceptance/alpha.mjs [' + modes.join('|') + ']');
  process.exit(1);
}

const start = performance.now();
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.env.ESJ_ACCEPTANCE_REPORT ?? join(tmpdir(), `alpha-acceptance-${process.pid}.json`));
const diagnosticsDir = process.env.ESJ_BROWSER_DIAGNOSTICS && resolve(process.env.ESJ_BROWSER_DIAGNOSTICS);
const report = {
  schemaVersion: 7,
  level: 'alpha',
  mode: args[0]?.slice(2) ?? 'all',
  startedAt: new Date().toISOString(),
  runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT) || null,
  git: { branch: null, sha: null },
  versions: {},
  environment: {
    executionPlatform: process.env.GITHUB_ACTIONS === 'true' ? 'GitHub Actions' : process.env.CIRCLECI === 'true' ? 'CircleCI' : 'local',
    runner: process.env.RUNNER_ENVIRONMENT ?? (process.env.CIRCLECI === 'true' ? 'medium' : 'local'),
    image: process.env.ImageOS ?? null,
    imageVersion: process.env.ImageVersion ?? null,
    platform: platform(),
    arch: arch(),
    kernel: release(),
    node: process.versions.node,
    npm: null,
  },
  checks: [],
  artifacts: {},
};

async function check(id, name, action, required = true) {
  const entry = { id, name, required, status: 'SKIP' };
  report.checks.push(entry);
  const tick = performance.now();
  try {
    if (action) Object.assign(entry, { status: 'PASS' }, await action(entry));
    else entry.reason = 'A prerequisite check did not pass';
  } catch (error) {
    entry.status = 'FAIL';
    entry.reason = error.message;
  }
  entry.durationMs ??= Math.round(performance.now() - tick);
  console.log(`[${entry.status}] ${id} ${name} (${entry.durationMs} ms)${entry.reason ? `: ${entry.reason}` : ''}`);
  return entry.status === 'PASS';
}

function conclusion(entries) {
  const required = entries.filter(entry => entry.required);
  if (required.some(entry => entry.status === 'FAIL')) return 'FAIL';
  if (required.some(entry => entry.status === 'BLOCKED')) return 'BLOCKED';
  if (required.length && required.every(entry => entry.status === 'PASS')) return 'PASS';
  return 'SKIP';
}

function identify() {
  report.git.branch = process.env.GITHUB_REF_NAME || process.env.CIRCLE_BRANCH || git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  report.git.sha = git(root, 'rev-parse', 'HEAD');
  const runnerCommit = process.env.GITHUB_SHA || process.env.CIRCLE_SHA1;
  if (runnerCommit) assert.equal(report.git.sha, runnerCommit, 'Checked-out SHA differs from the CI event');
  report.versions = declaredVersions(root);
}

const statuses = ['PASS', 'FAIL', 'BLOCKED', 'SKIP'];

function assertCases(expected, entries) {
  const inconsistent = missingCases(expected, entries);
  assert.equal(inconsistent.length, 0, 'Missing or duplicate cases: ' + inconsistent.join(', '));
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length, 'Duplicate check identifiers');
  for (const entry of entries) {
    assert(statuses.includes(entry.status) && Number.isFinite(entry.durationMs) && entry.durationMs >= 0 &&
      typeof entry.required === 'boolean', 'Invalid check result: ' + entry.id);
    if (expected.includes(entry.id)) {
      assert.equal(entry.required, !advisoryCaseIds.includes(entry.id), 'Case required flag changed: ' + entry.id);
    } else {
      assert(!allCaseIds.includes(entry.id), 'Unexpected core case in this report: ' + entry.id);
    }
  }
}

async function combineReports() {
  report.jobs = {};
  for (const [name, id] of [['build', 'A98'], ['network', 'N98'], ['offline', 'O98'], ['online', 'I98']]) {
    const key = 'ESJ_' + name.toUpperCase();
    const jobResult = process.env[key + '_RESULT'];
    const job = report.jobs[name] = { jobResult };
    await check(id, name + ' job report', () => {
      assert(process.env[key + '_REPORT'], 'No report emitted by the ' + name + ' job (' + jobResult + ')');
      const part = JSON.parse(process.env[key + '_REPORT']);
      assert(part.schemaVersion === report.schemaVersion && part.mode === name + '-only' &&
        part.git.sha === report.git.sha && part.git.branch === report.git.branch, 'Report does not match this job and commit');
      assert.deepEqual(part.versions, report.versions, 'Job used different version declarations');
      const { startedAt, finishedAt, durationMs, runAttempt } = part;
      assert(Array.isArray(part.checks) && Number.isFinite(durationMs) && durationMs >= 0 &&
        Date.parse(finishedAt) >= Date.parse(startedAt), 'Job report lacks checks or elapsed time');
      assertCases(acceptanceCases[part.mode], part.checks);
      Object.assign(job, { startedAt, finishedAt, durationMs, runAttempt, platform: part.environment.executionPlatform });
      report.checks.push(...part.checks);
      if (name === 'build') {
        report.environment = part.environment;
        report.artifacts = part.artifacts;
      }
      const status = conclusion(part.checks);
      if (name === 'online') {
        const tested = report.candidate = part.candidate;
        report.onlineEvidence = part.onlineEvidence;
        report.downloadEvidence = part.downloadEvidence;
        report.browsingEvidence = part.browsingEvidence;
        if (status === 'PASS') assert(tested, 'Missing identity of the tested candidate');
        if (tested) {
          assert(tested.version === report.versions.alpha, 'Online candidate version differs from this commit');
          assert(/^[a-f0-9]{64}$/.test(report.artifacts.alpha?.sha256), 'Missing independently rebuilt Alpha SHA-256');
          assert.equal(tested.sha256, report.artifacts.alpha.sha256, 'Online did not test the same Alpha build');
        }
      }
      assert.equal(part.conclusion, status, 'Job conclusion does not match its checks');
      assert(jobResult === (status === 'PASS' ? 'success' : 'failure'), 'Runner job status differs from its checks');
    });
  }
}

function countCases(ids) {
  const entries = report.checks.filter(entry => ids.includes(entry.id));
  return {
    expected: ids.length,
    ...Object.fromEntries(statuses.map(status => [status, entries.filter(entry => entry.status === status).length])),
    missing: ids.filter(id => !entries.some(entry => entry.id === id)).length,
    durationMs: entries.reduce((time, entry) => time + entry.durationMs, 0),
  };
}

function cell(value) {
  return String(value ?? '—').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;').replace(/\s+/g, ' ');
}

function observations(entry) {
  const { details } = entry;
  if (!details) return '';
  if (details.version && entry.id.startsWith('Q')) {
    const counts = Object.entries(details.counts ?? {}).map(([severity, count]) => severity + ' ' + count).join(', ');
    const codes = [...new Set((details.findings ?? []).map(finding => finding.code).filter(Boolean))].join(', ');
    return ['EPUBCheck ' + details.version, details.java, details.sha256 && 'SHA-256 ' + details.sha256,
      counts, 'exit ' + (details.exitCode ?? '—'), details.classification, codes, entry.reason].filter(Boolean).join(' · ');
  }
  if (entry.id.startsWith('Q') && details.sha256) return ['SHA-256 ' + details.sha256, entry.reason].filter(Boolean).join(' · ');
  if (entry.id === 'Q03' && details.coverStatus) return 'Images: ' + details.images + ' · Cover: ' + details.coverStatus;
  if (details.file) {
    return `Candidate SHA-256: ${details.candidateSha256 ?? '—'} · Rebuild: ${details.rebuiltSha256}` +
      (entry.reason ? ' · ' + entry.reason : '');
  }
  if (details.mirrorAttempts) {
    return 'Selected mirror: ' + (details.selectedMirror ?? '—') + ' · ' + details.mirrorAttempts
      .map(attempt => attempt.mirror + ': ' + (attempt.reason ?? 'verified') + ' (' + attempt.durationMs + ' ms)').join(' / ');
  }
  return details.attempts?.map(attempt => {
    const target = attempt.finalUrl ?? attempt.url ?? details.url;
    const result = attempt.expectedContent ? 'expected content verified' : attempt.reason;
    return `#${attempt.number} ${attempt.durationMs} ms · HTTP ${attempt.httpStatus ?? '—'} · ${target} · ${result}`;
  }).join(' / ') ?? '';
}

function summary() {
  const { environment: env, versions, checks } = report;
  const rows = checks.map(entry => {
    const scope = entry.required ? 'Required' : 'Non-blocking';
    return `| ${entry.id} | ${cell(entry.name)} | ${scope} | ${entry.status} | ${entry.durationMs} | ${cell(observations(entry) || entry.reason)} |`;
  });
  const artifacts = Object.values(report.artifacts).map(artifact => `- \`${artifact.file}\` · \`${artifact.sha256}\``);
  const jobs = Object.entries(report.jobs ?? {}).map(([name, job]) =>
    `- ${name}: ${job.jobResult} · attempt ${job.runAttempt ?? '—'} · ${job.durationMs ?? '—'} ms`);
  return [
    '## Alpha acceptance', '',
    `**${report.conclusion}** · Build: **${report.build}** · Connectivity: **${report.connectivity}** · Offline: **${report.offline}** · Browsing: **${report.browsing}** · Download: **${report.download}** · Quality: **${report.quality}** · ${report.durationMs} ms`, '',
    `- Candidate: ${cell(versions.alpha)} · Stable build: ${cell(versions.stable)} · Beta build: ${cell(versions.beta)}`,
    `- Git: ${cell(report.git.branch)} · ${cell(report.git.sha)}`,
    `- Runner: ${cell(env.runner)} · ${cell(env.image ?? env.platform)}/${cell(env.arch)} · Image: ${cell(env.imageVersion)} · Node.js: ${env.node} · npm: ${cell(env.npm)}`,
    ...jobs,
    '- CI platform: ' + cell(env.executionPlatform),
    '', '| Stage | Expected | PASS | FAIL | BLOCKED | SKIP | Missing | Case time (ms) |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...Object.entries(report.stageCounts).filter(([, stage]) => stage.expected).map(([name, stage]) =>
      '| ' + [name, stage.expected, stage.PASS, stage.FAIL, stage.BLOCKED, stage.SKIP, stage.missing, stage.durationMs].join(' | ') + ' |'),
    ...(report.onlineEvidence ? [
      '### Online acceptance', '',
      '- Chromium ' + cell(report.onlineEvidence.chromium) + ' · Selected mirror: ' + cell(report.onlineEvidence.selectedMirror),
      ...(report.candidate ? ['- Tested candidate SHA-256: ' + cell(report.candidate.sha256)] : []),
      ...Object.entries(report.onlineEvidence.timingsMs).map(([stage, ms]) => '- ' + cell(stage) + ' wall time: ' + ms + ' ms'),
      ...report.onlineEvidence.attempts.flatMap(attempt => [
        '- Attempt ' + attempt.number + ' · ' + cell(attempt.mirror) + ' · ' + attempt.durationMs + ' ms · ' +
          cell(attempt.reason ?? 'verified') + (attempt.next ? ' · ' + cell(attempt.next) : ''),
        ...[attempt.detail, attempt.chapter, attempt.companion].filter(Boolean).map(page =>
          '  - ' + cell(page.finalUrl ?? page.url) + ' · HTTP ' + cell(page.httpStatus) +
          ' · ' + page.durationMs + ' ms · ' + cell(page.reason ?? 'verified')),
      ]),
    ] : []),
    ...(report.downloadEvidence ? [
      '### Online downloads', '',
      ...(report.downloadEvidence.selection ? ['- Range: ' + report.downloadEvidence.selection.from + '–' +
        report.downloadEvidence.selection.to + ' · ' + report.downloadEvidence.selection.count + ' chapters'] : []),
      ...report.downloadEvidence.exports.map(item =>
        '- ' + item.format.toUpperCase() + ' · ' + cell(item.mode) + ' · ' + cell(item.chapterCount) + ' chapters · ' +
        cell(item.bytes) + ' bytes · ' + item.durationMs + ' ms' + (item.blocked ? ' · ' + cell(item.blocked) : '')),
    ] : []),
    '', '| ID | Check | Scope | Result | ms | Details |', '| --- | --- | --- | --- | ---: | --- |', ...rows,
    '', '### Build artifacts (SHA-256)', '', ...(artifacts.length ? artifacts : ['—']), '',
  ].join('\n');
}

try {
  const identity = { 'network-only': 'N00', 'offline-only': 'O00', 'browsing-only': 'B00', 'download-only': 'D00', 'online-only': 'I00', summary: 'S00' }[report.mode] ?? 'A00';
  await check(identity, 'Repository and candidate identity', identify);
  if (report.mode === 'summary') await combineReports();
  if (report.mode === 'all' || report.mode === 'build-only') {
    const work = mkdtempSync(join(tmpdir(), 'esj-alpha-'));
    try {
      await checkBuilds(root, work, report, check);
    } catch (error) {
      await check('A99', 'Build suite setup', () => { throw error; });
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  if (report.mode === 'all' || report.mode === 'network-only') await checkNetwork(root, check);
  if (report.mode === 'all' || report.mode === 'offline-only') await checkOffline(root, check);
  const browsing = ['all', 'online-only', 'browsing-only'].includes(report.mode);
  const download = ['all', 'online-only', 'download-only'].includes(report.mode);
  if (browsing || download) {
    await checkOnline(root, report, check, { browsing, download, diagnosticsDir,
      inspectFiles: files => inspectOnlineQuality(root, check, files) });
  }
  if (download) {
    const blocked = report.checks.some(entry => entry.id.startsWith('D') && entry.status === 'BLOCKED');
    for (const [id, name] of Object.entries(qualityCases)) {
      if (id === 'Q01' || report.checks.some(entry => entry.id === id)) continue;
      await check(id, name, () => ({
        status: blocked ? 'BLOCKED' : 'SKIP',
        reason: 'The required online export file was unavailable',
      }));
    }
  }
  const expected = acceptanceCases[report.mode] ?? allCaseIds;
  const auditId = {
    'build-only': 'A97', 'network-only': 'N97', 'offline-only': 'O97',
    'browsing-only': 'B94', 'download-only': 'D94', 'online-only': 'I94',
  }[report.mode] ?? 'S99';
  await check(auditId, 'All expected core checks have a single valid result', entry =>
    assertCases(expected, report.checks.filter(result => result !== entry)));
} finally {
  report.checks.sort((a, b) => a.id.localeCompare(b.id));
  report.build = conclusion(report.checks.filter(entry => entry.id.startsWith('A')));
  report.connectivity = conclusion(report.checks.filter(entry => entry.id.startsWith('N')));
  report.offline = conclusion(report.checks.filter(entry => entry.id.startsWith('O')));
  report.browsing = conclusion(report.checks.filter(entry => entry.id.startsWith('B')));
  report.download = conclusion(report.checks.filter(entry => entry.id.startsWith('D')));
  report.quality = conclusion(report.checks.filter(entry => entry.id.startsWith('Q')));
  report.online = conclusion(report.checks.filter(entry => /^[BDI]/.test(entry.id) || /^Q0[2-5]$/.test(entry.id)));
  const expected = acceptanceCases[report.mode] ?? allCaseIds;
  report.stageCounts = Object.fromEntries(Object.entries({
    build: 'A', connectivity: 'N', offline: 'O', browsing: 'B', download: 'D', quality: 'Q',
  }).map(([stage, prefix]) => [stage, countCases(expected.filter(id => id.startsWith(prefix)))]));
  report.coreCounts = countCases(expected);
  report.conclusion = conclusion(report.checks);
  report.durationMs = Math.round(performance.now() - start);
  report.finishedAt = new Date().toISOString();
  const jobs = Object.values(report.jobs ?? {}).filter(job => job.startedAt);
  if (jobs.length) {
    // An isolated rerun can reuse a report from an earlier attempt.
    report.durationMs += new Set(jobs.map(job => job.runAttempt)).size === 1
      ? Math.max(...jobs.map(job => Date.parse(job.finishedAt))) - Math.min(...jobs.map(job => Date.parse(job.startedAt)))
      : Math.max(...jobs.map(job => job.durationMs));
  }
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary());
  if (process.env.GITHUB_OUTPUT && report.mode.endsWith('-only')) {
    appendFileSync(process.env.GITHUB_OUTPUT, 'report=' + JSON.stringify(report) + '\n');
  }
  console.log(`Alpha acceptance: ${report.conclusion} (build ${report.build}, connectivity ${report.connectivity}, offline ${report.offline}, browsing ${report.browsing}, download ${report.download}, quality ${report.quality}, ${report.durationMs} ms)`);
  console.log(`Report: ${output}`);
  process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2, SKIP: 1 }[report.conclusion];
}
