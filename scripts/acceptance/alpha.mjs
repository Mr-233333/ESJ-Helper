import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { arch, platform, release, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBuilds, declaredVersions, git } from './build.mjs';
import { checkNetwork } from './network.mjs';
import { checkOffline } from './offline.mjs';
import { checkBrowsing } from './browsing.mjs';
import { checkDownload } from './online-download.mjs';
import { inspectOnlineQuality } from './file-quality.mjs';
import { browserCases, downloadCases, missingCases, offlineCaseIds, qualityCases } from './cases.mjs';

const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => !['--build-only', '--network-only', '--offline-only', '--browsing-only', '--download-only', '--summary'].includes(arg))) {
  console.error('Usage: node scripts/acceptance/alpha.mjs [--build-only|--network-only|--offline-only|--browsing-only|--download-only|--summary]');
  process.exit(1);
}

const start = performance.now();
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.env.ESJ_ACCEPTANCE_REPORT ?? join(tmpdir(), `alpha-acceptance-${process.pid}.json`));
const diagnosticsDir = resolve(process.env.ESJ_BROWSER_DIAGNOSTICS ?? output.replace(/(?:\.json)?$/, '-browser'));
const report = {
  schemaVersion: 6,
  level: 'alpha',
  mode: args[0]?.slice(2) ?? 'all',
  startedAt: new Date().toISOString(),
  runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT) || null,
  git: { branch: null, sha: null },
  versions: {},
  environment: {
    runner: process.env.RUNNER_ENVIRONMENT ?? 'local',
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
  report.git.branch = process.env.GITHUB_REF_NAME || git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  report.git.sha = git(root, 'rev-parse', 'HEAD');
  report.versions = declaredVersions(root);
}

async function combineReports() {
  report.jobs = {};
  const requiredCases = {
    offline: [...offlineCaseIds, 'Q01'],
    browsing: Object.keys(browserCases),
    download: [...Object.keys(downloadCases), ...Object.keys(qualityCases).filter(id => id !== 'Q01')],
  };
  for (const [name, id] of [['build', 'A98'], ['network', 'N98'], ['offline', 'O98'], ['browsing', 'B98'], ['download', 'D98']]) {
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
      assert(part.checks.length && Number.isFinite(durationMs) && Number.isFinite(Date.parse(startedAt)) &&
        Number.isFinite(Date.parse(finishedAt)), 'Job report lacks checks or elapsed time');
      Object.assign(job, { startedAt, finishedAt, durationMs, runAttempt });
      report.checks.push(...part.checks);
      Object.assign(report.artifacts, part.artifacts);
      if (name === 'build') report.environment = part.environment;
      if (requiredCases[name]) {
        const missing = missingCases(requiredCases[name], part.checks);
        assert.equal(missing.length, 0, 'Missing or duplicate cases: ' + missing.join(', '));
      }
      if (name === 'browsing') {
        report.browsingEvidence = part.browsingEvidence;
        report.candidate = part.candidate;
        if (part.candidate && report.artifacts.alpha) {
          assert.equal(part.candidate.sha256, report.artifacts.alpha.sha256, 'Browser did not test the same Alpha build');
        }
      }
      const status = conclusion(part.checks);
      if (name === 'download') {
        report.downloadEvidence = part.downloadEvidence;
        const tested = part.downloadEvidence?.candidate;
        if (status === 'PASS') assert(tested && tested.version === report.versions.alpha, 'Missing identity of the downloaded candidate');
        if (tested && report.artifacts.alpha) {
          assert.equal(tested.sha256, report.artifacts.alpha.sha256, 'Online downloads did not test the same Alpha build');
        }
      }
      assert.equal(part.conclusion, status, 'Job conclusion does not match its checks');
      assert(jobResult === (status === 'PASS' ? 'success' : 'failure'), 'Runner job status differs from its checks');
    });
  }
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
    ...(report.browsingEvidence ? [
      '### Browser diagnostics', '',
      '- Chromium ' + cell(report.browsingEvidence.chromium) + ' · Selected mirror: ' + cell(report.browsingEvidence.selectedMirror),
      ...(report.candidate ? ['- Tested candidate SHA-256: ' + cell(report.candidate.sha256)] : []),
      ...report.browsingEvidence.attempts.flatMap(attempt => [attempt.detail, attempt.chapter].map(page =>
        '- ' + cell(attempt.mirror) + ' · ' + cell(page.finalUrl ?? page.url) + ' · HTTP ' + cell(page.httpStatus) +
        ' · ' + page.durationMs + ' ms · ' + cell(page.reason ?? attempt.reason ?? 'verified'))),
    ] : []),
    ...(report.downloadEvidence ? [
      '### Online downloads', '',
      '- Chromium ' + cell(report.downloadEvidence.chromium) + ' · Selected mirror: ' + cell(report.downloadEvidence.selectedMirror),
      ...(report.downloadEvidence.candidate ? ['- Tested candidate SHA-256: ' + cell(report.downloadEvidence.candidate.sha256)] : []),
      ...(report.downloadEvidence.selection ? ['- Range: ' + report.downloadEvidence.selection.from + '–' +
        report.downloadEvidence.selection.to + ' · ' + report.downloadEvidence.selection.count + ' chapters'] : []),
      ...report.downloadEvidence.attempts.map(attempt =>
        '- Mirror attempt ' + cell(attempt.mirror) + ' · ' + attempt.durationMs + ' ms · ' + cell(attempt.reason ?? 'verified')),
      ...report.downloadEvidence.exports.map(item =>
        '- ' + item.format.toUpperCase() + ' · ' + cell(item.mode) + ' · ' + cell(item.chapterCount) + ' chapters · ' +
        cell(item.bytes) + ' bytes · ' + item.durationMs + ' ms' + (item.blocked ? ' · ' + cell(item.blocked) : '')),
    ] : []),
    '', '| ID | Check | Scope | Result | ms | Details |', '| --- | --- | --- | --- | ---: | --- |', ...rows,
    '', '### Build artifacts (SHA-256)', '', ...(artifacts.length ? artifacts : ['—']), '',
  ].join('\n');
}

try {
  const identity = { 'network-only': 'N00', 'offline-only': 'O00', 'browsing-only': 'B00', 'download-only': 'D00', summary: 'S00' }[report.mode] ?? 'A00';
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
  if (report.mode === 'all' || report.mode === 'browsing-only') await checkBrowsing(root, report, check, diagnosticsDir);
  if (report.mode === 'all' || report.mode === 'download-only') {
    await checkDownload(root, report, check, { inspectFiles: files => inspectOnlineQuality(root, check, files) });
    const blocked = report.checks.some(entry => entry.id.startsWith('D') && entry.status === 'BLOCKED');
    for (const [id, name] of Object.entries(qualityCases)) {
      if (id === 'Q01' || report.checks.some(entry => entry.id === id)) continue;
      await check(id, name, () => ({
        status: blocked ? 'BLOCKED' : 'SKIP',
        reason: 'The required online export file was unavailable',
      }));
    }
  }
} finally {
  report.checks.sort((a, b) => a.id.localeCompare(b.id));
  report.build = conclusion(report.checks.filter(entry => entry.id.startsWith('A')));
  report.connectivity = conclusion(report.checks.filter(entry => entry.id.startsWith('N')));
  report.offline = conclusion(report.checks.filter(entry => entry.id.startsWith('O')));
  report.browsing = conclusion(report.checks.filter(entry => entry.id.startsWith('B')));
  report.download = conclusion(report.checks.filter(entry => entry.id.startsWith('D')));
  report.quality = conclusion(report.checks.filter(entry => entry.id.startsWith('Q')));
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
