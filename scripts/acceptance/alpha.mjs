import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { arch, platform, release, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBuilds, declaredVersions, git } from './build.mjs';
import { checkOffline } from './offline.mjs';
import { assertCases, conclusion, schemaVersion, statuses, validateReport } from './report-contract.mjs';
import { acceptanceCases, allCaseIds } from './cases.mjs';

const args = process.argv.slice(2);
const modes = [...Object.keys(acceptanceCases), 'summary'].map(mode => '--' + mode);
if (args.length > 1 || args.some(arg => !modes.includes(arg))) {
  console.error('Usage: node scripts/acceptance/alpha.mjs [' + modes.join('|') + ']');
  process.exit(1);
}

const start = performance.now();
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.env.ESJ_ACCEPTANCE_REPORT ?? join(tmpdir(), `alpha-acceptance-${process.pid}.json`));
const report = {
  schemaVersion,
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

function identify() {
  report.git.branch = process.env.GITHUB_REF_NAME || process.env.CIRCLE_BRANCH || git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  report.git.sha = git(root, 'rev-parse', 'HEAD');
  const runnerCommit = process.env.GITHUB_SHA || process.env.CIRCLE_SHA1;
  if (runnerCommit) assert.equal(report.git.sha, runnerCommit, 'Checked-out SHA differs from the CI event');
  report.versions = declaredVersions(root);
}

async function combineReports() {
  report.jobs = {};
  for (const [name, id, mode] of [['build', 'A98', 'build-only'], ['offline', 'O98', 'offline-only']]) {
    const key = 'ESJ_' + name.toUpperCase();
    const jobResult = process.env[key + '_RESULT'];
    const job = report.jobs[name] = { jobResult };
    await check(id, name + ' job report', () => {
      assert(process.env[key + '_REPORT'], 'No report emitted by the ' + name + ' job (' + jobResult + ')');
      const part = JSON.parse(process.env[key + '_REPORT']);
      const status = validateReport(part, { mode, git: report.git, versions: report.versions,
        platform: 'GitHub Actions' });
      const { startedAt, finishedAt, durationMs, runAttempt } = part;
      assert.equal(runAttempt, report.runAttempt, 'Rerun the complete workflow on the same SHA');
      assert(jobResult === (status === 'PASS' ? 'success' : 'failure'), 'Runner job status differs from its checks');
      Object.assign(job, { startedAt, finishedAt, durationMs, runAttempt, platform: part.environment.executionPlatform });
      report.checks.push(...part.checks);
      if (name === 'build') {
        report.environment = part.environment;
        report.artifacts = part.artifacts;
      }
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
  return '';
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
    `**${report.conclusion}** · Build: **${report.build}** · Offline: **${report.offline}** · Quality: **${report.quality}** · ${report.durationMs} ms`, '',
    `- Candidate: ${cell(versions.alpha)} · Stable build: ${cell(versions.stable)} · Beta build: ${cell(versions.beta)}`,
    `- Git: ${cell(report.git.branch)} · ${cell(report.git.sha)}`,
    `- Runner: ${cell(env.runner)} · ${cell(env.image ?? env.platform)}/${cell(env.arch)} · Image: ${cell(env.imageVersion)} · Node.js: ${env.node} · npm: ${cell(env.npm)}`,
    ...jobs,
    '- CI platform: ' + cell(env.executionPlatform),
    '', '| Stage | Expected | PASS | FAIL | BLOCKED | SKIP | Missing | Case time (ms) |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...Object.entries(report.stageCounts).filter(([, stage]) => stage.expected).map(([name, stage]) =>
      '| ' + [name, stage.expected, stage.PASS, stage.FAIL, stage.BLOCKED, stage.SKIP, stage.missing, stage.durationMs].join(' | ') + ' |'),
    '', '| ID | Check | Scope | Result | ms | Details |', '| --- | --- | --- | --- | ---: | --- |', ...rows,
    '', '### Build artifacts (SHA-256)', '', ...(artifacts.length ? artifacts : ['—']), '',
  ].join('\n');
}

try {
  const identity = { 'offline-only': 'O00', summary: 'S00' }[report.mode] ?? 'A00';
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
  if (report.mode === 'all' || report.mode === 'offline-only') await checkOffline(root, check);
  const expected = acceptanceCases[report.mode] ?? allCaseIds;
  const auditId = { 'build-only': 'A97', 'offline-only': 'O97' }[report.mode] ?? 'S99';
  await check(auditId, 'All expected core checks have a single valid result', entry =>
    assertCases(expected, report.checks.filter(result => result !== entry)));
} finally {
  report.checks.sort((a, b) => a.id.localeCompare(b.id));
  report.build = conclusion(report.checks.filter(entry => entry.id.startsWith('A')));
  report.offline = conclusion(report.checks.filter(entry => entry.id.startsWith('O')));
  report.quality = conclusion(report.checks.filter(entry => entry.id.startsWith('Q')));
  const expected = acceptanceCases[report.mode] ?? allCaseIds;
  report.stageCounts = Object.fromEntries(Object.entries({
    build: 'A', offline: 'O', quality: 'Q',
  }).map(([stage, prefix]) => [stage, countCases(expected.filter(id => id.startsWith(prefix)))]));
  report.coreCounts = countCases(expected);
  report.conclusion = conclusion(report.checks);
  report.durationMs = Math.round(performance.now() - start);
  report.finishedAt = new Date().toISOString();
  const jobs = Object.values(report.jobs ?? {}).filter(job => job.startedAt);
  if (jobs.length) {
    report.durationMs += Math.max(...jobs.map(job => Date.parse(job.finishedAt))) -
      Math.min(...jobs.map(job => Date.parse(job.startedAt)));
  }
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary());
  if (process.env.GITHUB_OUTPUT && (report.mode.endsWith('-only'))) {
    appendFileSync(process.env.GITHUB_OUTPUT, 'report=' + JSON.stringify(report) + '\n');
  }
  console.log(`Alpha acceptance: ${report.conclusion} (build ${report.build}, offline ${report.offline}, quality ${report.quality}, ${report.durationMs} ms)`);
  console.log(`Report: ${output}`);
  process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2, SKIP: 1 }[report.conclusion];
}
