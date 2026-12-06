import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { arch, platform, release, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBuilds, declaredVersions, git } from './build.mjs';
import { checkNetwork } from './network.mjs';

const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => !['--build-only', '--network-only'].includes(arg))) {
  console.error('Usage: node scripts/acceptance/alpha.mjs [--build-only|--network-only]');
  process.exit(1);
}

const start = performance.now();
const root = fileURLToPath(new URL('../../', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'esj-alpha-'));
const output = resolve(process.env.ESJ_ACCEPTANCE_REPORT ?? join(tmpdir(), `alpha-acceptance-${process.pid}.json`));
const report = {
  schemaVersion: 1,
  level: 'alpha',
  mode: args[0]?.slice(2) ?? 'all',
  startedAt: new Date().toISOString(),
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

async function check(id, name, action) {
  const entry = { id, name, status: 'SKIP', durationMs: 0 };
  report.checks.push(entry);
  const tick = performance.now();
  try {
    if (action) Object.assign(entry, { status: 'PASS' }, await action());
    else entry.reason = 'A prerequisite check did not pass';
  } catch (error) {
    entry.status = 'FAIL';
    entry.reason = error.message;
  }
  entry.durationMs = Math.round(performance.now() - tick);
  console.log(`[${entry.status}] ${id} ${name} (${entry.durationMs} ms)${entry.reason ? `: ${entry.reason}` : ''}`);
  return entry.status === 'PASS';
}

function conclusion(entries) {
  if (entries.some(entry => entry.status === 'FAIL')) return 'FAIL';
  if (entries.some(entry => entry.status === 'BLOCKED')) return 'BLOCKED';
  if (entries.length && entries.every(entry => entry.status === 'PASS')) return 'PASS';
  return 'SKIP';
}

function cell(value) {
  return String(value ?? '—').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;').replace(/\s+/g, ' ');
}

function summary() {
  const { environment: env, versions, checks } = report;
  const rows = checks.map(entry => {
    const { details } = entry;
    const observed = details ? `HTTP ${details.httpStatus ?? '—'} · ${details.finalUrl ?? details.url ?? '—'} · expected content: ${details.expectedContent ? 'yes' : 'no'}` : '';
    return `| ${entry.id} | ${cell(entry.name)} | ${entry.status} | ${entry.durationMs} | ${cell([entry.reason, observed].filter(Boolean).join(' · '))} |`;
  });
  const artifacts = Object.values(report.artifacts).map(artifact => `- \`${artifact.file}\` · \`${artifact.sha256}\``);
  return [
    '## Alpha acceptance', '',
    `**${report.conclusion}** · Build: **${report.build}** · Connectivity: **${report.connectivity}** · ${report.durationMs} ms`, '',
    `- Candidate: ${cell(versions.alpha)} · Stable build: ${cell(versions.stable)} · Beta build: ${cell(versions.beta)}`,
    `- Git: ${cell(report.git.branch)} · ${cell(report.git.sha)}`,
    `- Runner: ${cell(env.runner)} · ${cell(env.image ?? env.platform)}/${cell(env.arch)} · Image: ${cell(env.imageVersion)} · Node.js: ${env.node} · npm: ${cell(env.npm)}`,
    '', '| ID | Check | Result | ms | Details |', '| --- | --- | --- | ---: | --- |', ...rows,
    '', '### Build artifacts (SHA-256)', '', ...(artifacts.length ? artifacts : ['—']), '',
  ].join('\n');
}

try {
  await check('A00', 'Repository and candidate identity', () => {
    report.git.branch = process.env.GITHUB_REF_NAME || git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
    report.git.sha = git(root, 'rev-parse', 'HEAD');
    report.versions = declaredVersions(root);
  });
  if (report.mode !== 'network-only') {
    try {
      await checkBuilds(root, work, report, check);
    } catch (error) {
      await check('A99', 'Build suite setup', () => { throw error; });
    }
  }
  if (report.mode !== 'build-only') {
    await checkNetwork(root, check);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
  report.checks.sort((a, b) => a.id.localeCompare(b.id));
  report.build = conclusion(report.checks.filter(entry => entry.id.startsWith('A') && entry.id !== 'A00'));
  report.connectivity = conclusion(report.checks.filter(entry => entry.id.startsWith('N')));
  report.conclusion = conclusion(report.checks);
  report.durationMs = Math.round(performance.now() - start);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary());
  console.log(`Alpha acceptance: ${report.conclusion} (build ${report.build}, connectivity ${report.connectivity}, ${report.durationMs} ms)`);
  console.log(`Report: ${output}`);
  process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2, SKIP: 1 }[report.conclusion];
}
