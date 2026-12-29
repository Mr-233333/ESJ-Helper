// Local dispatch runs as the maintainer. Actions only imports the reviewed main tree.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { allRunJobs, isAttempt, latestRunJobs } from './acceptance/action-jobs.mjs';
import { metadata } from './acceptance/build.mjs';
import { candidateFile } from './acceptance/candidate.mjs';
import { publishedChecks } from './acceptance/stable-release.mjs';
import { conclusion, validateCandidate } from './acceptance/report-contract.mjs';

// Versioned contract shared with the summary. Only main may run the publishing jobs.
const schemaVersion = 9;
const owner = 'Mr-233333';
const repo = owner + '/ESJ-Helper';
const web = 'https://github.com/' + repo;
const link = id => web + '/actions/runs/' + id;
const intents = {
  beta:['Alpha 人工验收通过，晋升 Beta', '自动验收通过后发布 Beta'],
  stable:['Beta 人工验收通过，晋升 Stable', '自动验收通过后发布 Stable']
};
const badge = 'assets/badges/version.png';
const pins = 'scripts/acceptance/stable-baselines.mjs';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const oid = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;
const version = /^\d+\.\d+\.\d+$/;
const id = n => Number.isSafeInteger(n) && n > 0;
const single = list => { assert.equal(list.length, 1, 'Expected one exact match'); return list[0]; };
const tag = a => 'v' + a.version;
const sourceLevel = a => a.level === 'stable' ? 'beta' : 'alpha';
const branch = name => 'git/ref/heads/' + name;
const runPath = n => 'actions/runs/' + n;
const artifactName = level => level + '-acceptance';
const gh = (...args) => execFileSync('gh', args, { encoding:'utf8', timeout:60000 }).trim();
let token;

async function api(path, { method = 'GET', body, optional, raw, archive, author = false } = {}) {
  const credential = author ? process.env.RELEASE_AUTHOR_TOKEN?.trim()
    : (token ??= process.env.GH_TOKEN || gh('auth', 'token', '--hostname', 'github.com'));
  assert(credential, 'Missing RELEASE_AUTHOR_TOKEN');
  const binary = Buffer.isBuffer(body);
  const host = binary ? 'uploads.github.com' : 'api.github.com';
  const url = path === 'user' ? path : 'repos/' + repo + '/' + path;
  let response = await fetch('https://' + host + '/' + url, {
    method, redirect:'manual', signal:AbortSignal.timeout(30000), body:binary ? body : JSON.stringify(body),
    headers:{ Authorization:'Bearer ' + credential, 'Content-Type':binary ? 'application/javascript' : 'application/json',
      Accept:raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' }
  });
  if (optional && response.status === 404) return;
  if (archive && response.status === 302) {
    const location = new URL(response.headers.get('location'));
    assert.equal(location.protocol, 'https:');
    // Never forward the GitHub credential to the artifact store.
    response = await fetch(location, { redirect:'error', signal:AbortSignal.timeout(30000) });
  }
  assert(response.ok, method + ' ' + path + ' HTTP ' + response.status);
  return raw || archive ? Buffer.from(await response.arrayBuffer()) : response.json();
}
const file = (sha, path) => api('contents/' + path + '?ref=' + sha, { raw:true });
const head = async name => (await api(branch(name))).object.sha;
const ref = async name => (await api('git/ref/tags/' + name, { optional:true }))?.object.sha;
function temp(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'esj-release-'));
  try { return fn(dir); } finally { rmSync(dir, { recursive:true, force:true }); }
}

function installer(bytes) {
  const v = single(metadata(bytes.toString()).version);
  assert(v && bytes.length < 1024 * 1024);
  return { version:v, sha256:hash(bytes), bytes:bytes.length };
}
export function checkProduct(a, from, to) {
  const source = installer(from);
  const target = installer(to);
  assert.equal(source.sha256, a.sourceDigest);
  assert.equal(target.version, a.version);
  assert.equal(target.sha256, a.digest);
  assert.equal(target.bytes, a.bytes);
  const base = a.version.split('-')[0];
  assert(version.test(base));
  assert.match(source.version, a.level === 'beta' ? /^\d+\.\d+\.\d+-alpha\.\d+$/ : /^\d+\.\d+\.\d+-beta\.\d+$/);
  assert.equal(source.version.split('-')[0], base);
  const fields = from.toString().split(source.version);
  // The debug compiler also embeds its default helper version.
  assert.equal(fields.length, 4);
  assert.match(fields[0], /\/\/ @version[ \t]+$/);
  assert.match(fields[1], /\bvar [\w$]+="$/);
  assert.match(fields[2], /^",[\w$]+="https:\/\/update\.sleazyfork\.org\//);
  assert.match(fields[2], /function [\w$]+\([\w$]+,[\w$]+="$/);
  assert.match(fields[3], /^"\)\{let [\w$]+=[\w$]+\?\.schemaVersion===1;/);
  assert(Buffer.from(fields.join(a.version)).equals(to), 'Product changed beyond the version fields');
}

function authorize(a) {
  assert(id(a.run));
  validateScope(a);
}
function validateScope(a) {
  assert(['beta','stable'].includes(a.level) && intents[a.level].includes(a.intent), 'Missing promotion instruction');
  assert([a.sha,a.source,a.base,a.trust].every(s => typeof s === 'string' && oid.test(s)) && id(a.sourceRun));
  assert([a.digest,a.sourceDigest,a.notes].every(s => digest.test(s)) && id(a.bytes));
  assert.match(a.latest, /^v\d+\.\d+\.\d+$/);
  const prior = a.latest.slice(1).split('.').map(Number);
  const next = a.version.split('-')[0].split('.').map(Number);
  const part = next.findIndex((n,i) => n !== prior[i]);
  assert(next[part] > prior[part], 'Target must advance Latest');
  if (a.level === 'stable') {
    assert.match(a.version, version);
    assert(a.main === a.sha && a.sha !== a.base && digest.test(a.badge));
  } else {
    assert.match(a.version, /^\d+\.\d+\.\d+-beta\.[1-9]\d*$/);
    assert(!a.main && !a.badge);
  }
}

async function signed(sha, request = api) {
  const c = await request('commits/' + sha);
  assert(c.sha === sha && c.author?.login === owner && c.commit.verification.verified, 'Unverified commit');
  return c;
}

const validAttempt = (level, attempt) => level === 'alpha' ? attempt === 1 : isAttempt(attempt);

export function verifyRun(run, level, sha, number) {
  assert(run.repository.full_name === repo && run.head_repository.full_name === repo &&
    run.id === number && run.head_branch === 'dev' && run.head_sha === sha && validAttempt(level, run.run_attempt) &&
    run.actor.login === owner && run.triggering_actor.login === owner &&
    run.path === '.github/workflows/' + artifactName(level) + '.yml' &&
    (run.event === 'workflow_dispatch' || (level === 'alpha' && run.event === 'push')), 'Wrong acceptance run');
  if (run.status === 'completed') assert.equal(run.conclusion, 'success', 'Acceptance failed');
}
export function verifyJobs(jobs, level, sha, number, sum, attempt = 1) {
  const latest = latestRunJobs(jobs, { id:number, head_sha:sha, run_attempt:attempt });
  const success = name => {
    const job = latest.get(name);
    assert(job?.conclusion === 'success', name);
    return job;
  };
  const build = success('Build checks');
  const summary = success('Unified acceptance result');
  if (level === 'alpha') {
    success('Offline regression');
  } else {
    const auth = success('AUTH ' + level + ' ' + sum + ' / Trusted check');
    assert.equal(auth.run_attempt, attempt, 'Trusted check did not execute in this attempt');
    const offline = success(level === 'beta' ? 'Alpha regression and Beta offline stress' : 'Alpha, Beta and Stable offline acceptance');
    const online = ['Online acceptance', 'CircleCI online acceptance'].map(name => latest.get(name)).filter(Boolean);
    single(online.filter(j => j.conclusion === 'success'));
    assert(online.every(j => ['success','skipped'].includes(j.conclusion)), 'Online runner selection');
    assert([build, offline, ...online].every(j => j.run_attempt <= summary.run_attempt), 'Stale acceptance summary');
  }
  // GitHub also lists copied successful jobs under the new attempt with
  // new database IDs. Only an identical completed execution owns the report.
  const copies = jobs.filter(j => j.name === summary.name && j.conclusion === 'success' &&
    j.started_at === summary.started_at && j.completed_at === summary.completed_at);
  const summaryAttempt = Number.isFinite(Date.parse(summary.started_at)) &&
    Date.parse(summary.completed_at) > Date.parse(summary.started_at)
    ? Math.min(...copies.map(j => j.run_attempt)) : summary.run_attempt;
  if (summaryAttempt < summary.run_attempt) {
    for (const job of latest.values()) {
      if (job === summary || job.name.startsWith('AUTH ') || job.conclusion === 'skipped' || job.run_attempt <= summaryAttempt) continue;
      assert(jobs.some(old => old.name === job.name && old.run_attempt <= summaryAttempt &&
        old.conclusion === 'success' && old.started_at === job.started_at && old.completed_at === job.completed_at &&
        Number.isFinite(Date.parse(job.started_at)) && Number.isFinite(Date.parse(job.completed_at))), 'Stale copied summary');
    }
  }
  return { attempt, summaryAttempt };
}
async function completed(level, sha, number, sum, wait = false) {
  const path = runPath(number);
  const until = Date.now() + (wait ? 55 * 60000 : 0);
  for (;;) {
    const run = await api(path);
    verifyRun(run, level, sha, number);
    if (run.status === 'completed') {
      const jobs = level === 'alpha' ? (await api(path + '/attempts/1/jobs?per_page=100')).jobs : await allRunJobs(api, number);
      return verifyJobs(jobs, level, sha, number, sum, run.run_attempt);
    }
    assert(Date.now() < until, 'Acceptance not complete');
    await sleep(60000);
  }
}

export function verifyReport(a, report, summaryAttempt = 1) {
  authorize(a);
  const { alpha, extensions, candidate } = report;
  assert(report.schemaVersion === schemaVersion && report.mode === 'summary' && report.level === a.level &&
    report.candidateRole === a.level && report.conclusion === 'PASS' && report.versions[a.level] === a.version);
  assert.deepEqual(report.git, { branch:'dev', sha:a.sha });
  assert(isAttempt(summaryAttempt) && report.runId === a.run && report.runAttempt === summaryAttempt);
  assert.deepEqual(alpha.git, report.git);
  assert(alpha.mode === 'summary' && alpha.conclusion === 'PASS' && alpha.schemaVersion === schemaVersion);
  assert.deepEqual(alpha.versions, report.versions);
  assert(alpha.runAttempt === summaryAttempt && report.environment.executionPlatform === 'GitHub Actions');
  assert.deepEqual(extensions.online.git, report.git);
  assert.deepEqual(extensions.online.versions, report.versions);
  assert.equal(extensions.online.candidateRole, a.level);
  validateCandidate(extensions.online.candidate, a.version, a.digest, true, a.level);
  validateCandidate(candidate, a.version, a.digest, true, a.level);
  const build = alpha.artifacts[a.level];
  validateCandidate(build, a.version, a.digest, true, a.level);
  assert.equal(build.bytes, a.bytes);
  // The acceptance summary owns the case inventory. Bind each required stage,
  // its aggregate count and its actual results to the authenticated workflow.
  const stages = [alpha, extensions.offline, extensions.online];
  if (a.level === 'stable') {
    assert.equal(report.releaseGate?.automation, 'PASS');
    assert.equal(report.stable.badgeSha256, a.badge);
    assert.equal(alpha.artifacts.badge.sha256, a.badge);
    assert.equal(alpha.artifacts.badge.file, badge);
    stages.push({ checks: report.stable.preRelease }, { checks: report.stable.online });
  } else assert(!report.stable);
  const ids = new Set();
  for (const part of stages) {
    assert(part.checks.length && conclusion(part.checks) === 'PASS');
    if (part.conclusion !== undefined) assert.equal(part.conclusion, 'PASS');
    for (const row of part.checks) {
      assert(row.required === true && row.status === 'PASS' && row.id && !ids.has(row.id));
      ids.add(row.id);
    }
  }
  assert.equal(ids.size, report.required);
}

async function reportFor(a) {
  const name = artifactName(a.level);
  const list = await api(runPath(a.run) + '/artifacts?per_page=100');
  const item = single(list.artifacts.filter(x => x.name === name + '-report'));
  assert(!item.expired && item.workflow_run.id === a.run && item.workflow_run.head_sha === a.sha &&
    item.size_in_bytes < 2 ** 20);
  const zip = await api('actions/artifacts/' + item.id + '/zip', { archive:true });
  assert.equal('sha256:' + hash(zip), item.digest);
  return temp(dir => {
    const path = join(dir, 'report.zip');
    writeFileSync(path, zip);
    return JSON.parse(execFileSync('unzip', ['-p', path, name + '.json'], { maxBuffer:2097152 }));
  });
}

function checkAsset(asset, data) {
  assert(asset.state === 'uploaded' && asset.size === data.bytes &&
    asset.digest === 'sha256:' + data.sha256, 'Attachment conflict');
}
async function released(level, name) {
  const r = await api('releases/tags/' + name);
  assert(!r.draft && r.prerelease === (level === 'beta') && r.tag_name === name);
  const sha = await ref(name);
  await signed(sha);
  const path = candidateFile(level);
  const data = installer(await file(sha, path));
  assert.equal(name, 'v' + data.version);
  checkAsset(single(r.assets.filter(x => x.name === path)), data);
  return { version:data.version, sha256:data.sha256, commit:sha };
}
export function sourceRun(runs, level, sha, requested) {
  if (requested !== undefined) assert(/^[1-9]\d*$/.test(String(requested)), 'Invalid source run ID');
  const options = runs.filter(r => r.head_branch === 'dev' && r.head_sha === sha && validAttempt(level, r.run_attempt) &&
    r.conclusion === 'success' && r.actor.login === owner && r.triggering_actor.login === owner &&
    (r.event === 'workflow_dispatch' || (level === 'alpha' && r.event === 'push')));
  const selected = requested ? options.find(r => r.id === Number(requested)) : options.sort((a,b) => b.id - a.id)[0];
  assert(selected && id(selected.id), 'No matching successful run on this SHA');
  return selected.id;
}
async function priorRun(level, sha, sum, requested = process.env.ESJ_SOURCE_RUN) {
  if (requested !== undefined) {
    assert(/^[1-9]\d*$/.test(String(requested)) && id(Number(requested)));
    await completed(level, sha, Number(requested), sum);
    return Number(requested);
  }
  const runs = await api('actions/workflows/' + artifactName(level) + '.yml/runs?head_sha=' + sha + '&status=success');
  const number = sourceRun(runs.workflow_runs, level, sha);
  await completed(level, sha, number, sum);
  return number;
}
async function baselines(latest, betaVersion, requested) {
  assert.match(latest, /^v\d+\.\d+\.\d+$/);
  assert.match(betaVersion, /^\d+\.\d+\.\d+-beta\.\d+$/);
  const previous = await released('stable', latest);
  const beta = await released('beta', 'v' + betaVersion);
  const run = await priorRun('beta', beta.commit, beta.sha256, requested);
  const stable = betaVersion.split('-')[0];
  const text = `// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '${previous.version}',
  sha256: '${previous.sha256}',
};
export const acceptedBeta = {
  version: '${beta.version}',
  commit: '${beta.commit}',
  sha256: '${beta.sha256}',
  run: ${run},
};
// Rehearsals can build before the next public Beta is pinned. SP03 must still fail closed.
export const stableVersion = '${stable}';
`;
  return { text, source:beta.commit, sourceRun:run };
}

async function tree(sha, request) {
  const data = await request('git/trees/' + sha + '?recursive=1');
  assert(!data.truncated);
  return new Map(data.tree.filter(x => x.type !== 'tree').map(x => [x.path, x.mode + ':' + x.sha]));
}

// Main owns the publisher and badge writer. Only the four acceptance workflows
// pinned by ci-auth may move independently. Stable pins are checked as exact data.
export async function verifyAdvance(a, request = api) {
  assert(a.main === a.sha && a.base !== a.sha);
  await signed(a.sha, request);
  const diff = await request('compare/' + a.base + '...' + a.sha + '?per_page=1');
  assert(diff.status === 'ahead' && diff.merge_base_commit.sha === a.base, 'Diverged main');
  const base = await tree(a.base, request), target = await tree(a.sha, request);
  // Before the first common-history release only, the reviewed acceptance
  // dependencies live on the signed Stable tag, not the projected main.
  const legacyCI = /^(?:\.github\/workflows\/authenticated-preflight\.yml|scripts\/acceptance\/(?:cases|mirrors|report-contract|stable-release|beta-online-cases|circle-dispatch|beta-contract)\.mjs)$/;
  let previous;
  const reviewed = /^(?:\.github\/workflows\/|scripts\/(?:release\.mjs$|update-badges\.mjs$|badges\/)|(?:package(?:-lock)?\.json|\.npmrc|\.node-version)$|scripts\/acceptance\/(?:action-jobs|build|candidate|stable-release|report-contract|cases|beta-offline-cases|beta-online-cases|stable-cases|stable-contract|mirrors|circle-dispatch|beta-contract|authenticated)\.mjs$)/;
  for (const path of new Set([...base.keys(), ...target.keys()])) {
    if (!reviewed.test(path) || base.get(path) === target.get(path)) continue;
    if (/^\.github\/workflows\/(?:alpha-acceptance|beta-acceptance|stable-acceptance|authenticated-gate)\.yml$/.test(path)) continue;
    if (legacyCI.test(path) && a.latest === 'v2.7.3') {
      const legacy = 'd636f4e61f9bc289a77080b350879c3fccaf1256';
      previous ??= await tree(legacy, request);
      if (target.has(path) && target.get(path) === previous.get(path)) continue;
    }
    assert.fail('Review and register privileged change on main: ' + path);
  }
}

function notes(text, v) {
  const section = single(text.split(/^## /m).filter(s => s.startsWith(v + '\n'))).slice(v.length).trim();
  assert(section && section.split('\n').every(s => /^- \p{Extended_Pictographic}/u.test(s)), 'Expected emoji release bullets');
  return section;
}
async function product(a) {
  const bytes = await file(a.sha, candidateFile(a.level));
  checkProduct(a, await file(a.source, candidateFile(sourceLevel(a))), bytes);
  const body = notes((await file(a.sha, 'CHANGELOG.md')).toString(), a.version);
  assert.equal(hash(body), a.notes);
  return { bytes, body };
}
export async function verifyTrusted(a, attempt, request = api) {
  assert(isAttempt(attempt));
  const title = ['AUTH',a.level,a.run,a.sha,a.digest,'attempt',attempt].join(' ');
  const workflow = 'authenticated-acceptance.yml';
  const list = await request('actions/workflows/' + workflow + '/runs?branch=ci-auth&event=workflow_dispatch&head_sha=' + a.trust + '&per_page=100');
  const child = single(list.workflow_runs.filter(r => r.display_title === title));
  assert(child.repository.full_name === repo && child.head_repository.full_name === repo &&
    child.path === '.github/workflows/' + workflow && child.head_sha === a.trust && child.head_branch === 'ci-auth' &&
    child.event === 'workflow_dispatch' && child.actor.login === 'github-actions[bot]' &&
    child.triggering_actor.login === child.actor.login && child.run_attempt === 1 &&
    child.status === 'completed' && child.conclusion === 'success');
  const { jobs } = await request(runPath(child.id) + '/attempts/1/jobs?per_page=100');
  const pass = single(jobs.filter(j => j.name === title + ' PASS'));
  assert(pass.run_id === child.id && pass.head_sha === a.trust && pass.run_attempt === 1 && pass.conclusion === 'success');
  return child.id;
}

async function gate(a, log) {
  const { attempt, summaryAttempt } = await completed(a.level, a.sha, a.run, a.digest, true);
  log('源工作流和指定候选任务已通过');
  verifyReport(a, await reportFor(a), summaryAttempt);
  log('游客必测与产物身份已核对');
  log('[可信 AUTH](' + link(await verifyTrusted(a, attempt)) + ') 已通过');
  const commit = a.level === 'beta' && await signed(a.sha);
  await signed(a.source);
  await product(a);
  // The pinned reusable job verifies the exact child ID, actor, attempt and PASS job.
  // Independently check its implementation and the source workflow against ci-auth.
  const hashes = JSON.parse(await file(a.trust, 'auth/workflows.json'));
  if (a.level === 'beta') {
    assert.equal(hash(await file(a.source, '.github/workflows/alpha-acceptance.yml')), hashes['alpha-acceptance.yml']);
  }
  for (const name of a.level === 'stable' ? ['alpha-acceptance.yml','beta-acceptance.yml','stable-acceptance.yml','authenticated-gate.yml'] : ['beta-acceptance.yml','authenticated-gate.yml']) {
    assert.equal(hash(await file(a.sha, '.github/workflows/' + name)), hashes[name]);
  }
  if (a.level === 'stable') {
    const beta = installer(await file(a.sha, candidateFile('beta')));
    const expected = await baselines(a.latest, beta.version, a.sourceRun);
    assert(expected.source === a.source && expected.sourceRun === a.sourceRun && beta.sha256 === a.sourceDigest);
    assert.equal((await file(a.sha, pins)).toString(), expected.text);
    assert.equal(hash(await file(a.sha, badge)), a.badge);
    await verifyAdvance(a);
  } else {
    assert.equal(single(commit.parents).sha, a.source);
    await completed('alpha', a.source, a.sourceRun, a.sourceDigest);
  }
}

export async function dispatch(a, send, log, previous) {
  validateScope(a);
  if (!previous) {
    const inputs = a.level === 'stable' ? { auth_drill:'false' } : { candidate:'beta' };
    a.run = await send(artifactName(a.level), 'dev', inputs);
  } else a.run = previous;
  authorize(a);
  log(link(a.run));
  const release = await send('release', 'main', { acceptance:String(a.run), authorization:JSON.stringify(a) });
  assert(id(release));
  log(link(release));
}
// Load the reviewed command from the exact GitHub main object. Keep cwd at
// the dev checkout so candidate bytes and the Stable pins remain local data.
async function local(intent, previous) {
  const base = await head('main');
  assert(oid.test(base));
  execFileSync('git', ['fetch', '--no-tags', web + '.git', base], { stdio:'ignore' });
  const dir = mkdtempSync(join(tmpdir(), 'esj-main-'));
  try {
    const archive = execFileSync('git', ['archive', base, 'scripts', 'package.json'], { maxBuffer: 8 * 1024 ** 2 });
    execFileSync('tar', ['-xf', '-', '-C', dir], { input: archive });
    const trusted = await import(join(dir, 'scripts/release.mjs'));
    await trusted.dispatchFromMain(intent, previous, base);
  } finally { rmSync(dir, { recursive:true, force:true }); }
}

export async function dispatchFromMain(intent, previous, expectedMain) {
  assert(!process.env.GITHUB_ACTIONS && gh('api','user','--jq','.login') === owner);
  assert(intent === 'prepare-stable' || Object.values(intents).some(options => options.includes(intent)), 'Explicit promotion instruction required');
  assert.equal(await head('main'), expectedMain, 'Trusted main moved');
  const latest = (await api('releases/latest')).tag_name;
  if (intent === 'prepare-stable') {
    const beta = installer(readFileSync(candidateFile('beta')));
    const approved = await baselines(latest, beta.version);
    assert.equal(beta.sha256, installer(await file(approved.source, candidateFile('beta'))).sha256);
    writeFileSync(pins, approved.text);
    return;
  }
  const level = single(Object.keys(intents).filter(k => intents[k].includes(intent)));
  const sha = await head('dev'), base = await head('main');
  assert.equal(execFileSync('git',['rev-parse','HEAD'], { encoding:'utf8' }).trim(), sha);
  assert.equal(base, expectedMain, 'Trusted main moved');
  const commit = await signed(sha);
  const target = installer(await file(sha, candidateFile(level)));
  const a = { level, intent, sha, base, latest, trust:await head('ci-auth'), version:target.version,
    digest:target.sha256, bytes:target.bytes, notes:hash(notes((await file(sha, 'CHANGELOG.md')).toString(), target.version)) };
  assert.match(target.version, /^\d+\.\d+\.\d+(-beta\.\d+)?$/);
  assert(!await ref(tag(a)), 'Tag already exists. Resume the original release run instead.');
  if (level === 'stable') {
    const beta = installer(await file(sha, candidateFile('beta')));
    const approved = await baselines(latest, beta.version);
    assert.equal((await file(sha, pins)).toString(), approved.text);
    Object.assign(a, { source:approved.source, sourceRun:approved.sourceRun, sourceDigest:beta.sha256,
      main:sha, badge:hash(await file(sha, badge)) });
  } else {
    a.source = single(commit.parents).sha;
    await signed(a.source);
    a.sourceDigest = hash(await file(a.source, candidateFile('alpha')));
    a.sourceRun = await priorRun('alpha', a.source, a.sourceDigest);
  }
  await product(a);
  if (level === 'stable') await verifyAdvance(a);
  const send = async (workflow, ref, inputs) => (await api('actions/workflows/' + workflow + '.yml/dispatches',
    { method:'POST', body:{ ref, inputs, return_run_details:true } })).workflow_run_id;
  if (previous !== undefined) assert(/^[1-9]\d*$/.test(previous) && id(Number(previous)));
  await dispatch(a, send, console.log, Number(previous));
}

function releaseMatches(r, a, body) {
  assert(r.author?.login === owner, 'Unexpected Release author');
  assert(r.tag_name === tag(a) && r.target_commitish === a.sha && r.body === body &&
    r.name === 'ESJ Helper ' + tag(a) && r.prerelease === (a.level === 'beta'), 'Conflicting release');
  if (r.assets.length) {
    const asset = single(r.assets);
    assert.equal(asset.name, candidateFile(a.level));
    checkAsset(asset, { bytes:a.bytes, sha256:a.digest });
  }
  assert(r.draft || r.assets.length === 1);
}
export async function publish(a, { bytes, body }, log, request = api) {
  authorize(a);
  assert.equal(hash(bytes), a.digest);
  assert.equal(bytes.length, a.bytes);
  assert.equal(hash(body), a.notes);
  const stable = a.level === 'stable';
  const name = tag(a);
  const user = await request('user', { author:true });
  assert(user.login === owner && user.type === 'User', 'Unexpected RELEASE_AUTHOR_TOKEN identity');
  const matching = (await request('releases?per_page=100')).filter(r => r.tag_name === name);
  let r = matching.length ? single(matching) : undefined;
  const currentTag = async () => (await request('git/ref/tags/' + name, { optional:true }))?.object.sha;
  const existing = await currentTag();
  if (r) {
    releaseMatches(r, a, body);
    if (!r.draft) {
      assert.equal(existing, a.sha);
      return log('已公开，仅复核渠道', true);
    }
  }
  assert(!existing || (r && existing === a.sha), 'Conflicting tag');
  async function guard() {
    assert.equal((await request('releases/latest')).tag_name, a.latest, 'Latest changed');
    assert.equal((await request(branch('dev'))).object.sha, a.sha, 'dev changed');
    assert.equal((await request(branch('ci-auth'))).object.sha, a.trust, 'Trust changed');
    const main = (await request(branch('main'))).object.sha;
    assert(main === a.base || (stable && r?.draft && main === a.sha), 'main changed');
    return main;
  }
  await guard();
  if (!r) {
    r = await request('releases', { author:true, method:'POST', body:{ tag_name:name, target_commitish:a.sha,
      name:'ESJ Helper ' + name, body, draft:true, prerelease:!stable } });
    releaseMatches(r, a, body);
    assert(r.draft);
    log('草稿已创建');
  }
  assert(id(r.id));
  const endpoint = 'releases/' + r.id;
  if (!r.assets.length) {
    await request(endpoint + '/assets?name=' + candidateFile(a.level), { author:true, method:'POST', body:bytes });
    log('附件已上传');
  }
  r = await request(endpoint);
  releaseMatches(r, a, body);
  assert(r.draft && r.assets.length === 1);
  log('附件摘要已核对');
  const main = await guard();
  if (stable && main === a.base) {
    const result = await request('git/refs/heads/main', { method:'PATCH', body:{ sha:a.main, force:false } });
    assert.equal(result.object.sha, a.main);
    log('main 已快进');
  }
  if (stable) assert.equal(await guard(), a.sha);
  const target = await currentTag();
  assert(!target || target === a.sha);
  r = await request(endpoint, { author:true, method:'PATCH', body:{ draft:false, prerelease:!stable, make_latest:String(stable) } });
  assert.equal(r.draft, false);
  releaseMatches(r, a, body);
  log('已公开，发行作者已核对 ' + owner, true);
  assert.equal(await currentTag(), a.sha);
}

async function channels(a, log) {
  const stable = a.level === 'stable';
  const filename = candidateFile(a.level);
  const main = await head('main');
  assert.equal(main, stable ? a.main : a.base);
  assert.equal(await ref(tag(a)), a.sha);
  const release = await api('releases/tags/' + tag(a));
  assert(release.author?.login === owner, 'Unexpected Release author');
  assert(!release.draft && release.prerelease === !stable);
  const asset = single(release.assets);
  assert.equal(asset.name, filename);
  checkAsset(asset, { bytes:a.bytes, sha256:a.digest });
  assert.equal(asset.browser_download_url, web + '/releases/download/' + tag(a) + '/' + filename);
  if (stable) {
    assert.equal(hash(await file(main, filename)), a.digest);
    assert.equal(hash(await file(main, badge)), a.badge);
    const checks = await publishedChecks({ tag:tag(a), sha:a.sha, badge:a.badge,
      candidate:{ file:filename, sha256:a.digest, version:a.version } }, 6);
    log(checks.map(r => r.id + ' ' + r.status).join(' · '), true);
    assert.equal(conclusion(checks), 'PASS', checks.find(r => r.reason)?.reason);
    return;
  } else {
    const res = await fetch(asset.browser_download_url, { signal:AbortSignal.timeout(30000) });
    assert(res.ok && hash(Buffer.from(await res.arrayBuffer())) === a.digest);
    log('Beta 公开下载已核对', true);
  }
  for (let i = 0; i < 7; i++) {
    if (i) await sleep(60000);
    assert.equal((await api('releases/latest')).tag_name, a.latest);
    let fresh = true;
    for (const [route, expected] of [['install',asset.browser_download_url],['releases',web + '/releases/tag/' + tag(a)]]) {
      const res = await fetch('https://esj-helper.dogetech.lol/' + route + '/beta',
        { redirect:'manual', signal:AbortSignal.timeout(15000) });
      assert.equal(res.status, 302);
      if (res.headers.get('location') !== expected) fresh = false;
    }
    if (fresh) return;
  }
  throw Error('Channel cache did not converge');
}

async function action(mode) {
  const env = process.env;
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH));
  const summary = text => appendFileSync(env.GITHUB_STEP_SUMMARY, text + '\n\n');
  let published = mode === 'channels' ? '是' : '未核实';
  const log = (text, visible) => { if (visible) published = '是'; summary(text); };
  summary('### ' + mode + ' · [发布运行](' + link(env.GITHUB_RUN_ID) + ')');
  let a;
  try {
    assert(env.GITHUB_REPOSITORY === repo && env.GITHUB_REF === 'refs/heads/main' &&
      env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.GITHUB_ACTOR === owner &&
      env.GITHUB_TRIGGERING_ACTOR === owner && event.sender.login === owner);
    a = JSON.parse(event.inputs.authorization);
    authorize(a);
    assert(env.GITHUB_SHA === a.base && env.TRUST === a.trust && event.inputs.acceptance === String(a.run));
    summary(a.intent + ' · [验收](' + link(a.run) + ') · [来源](' + link(a.sourceRun) + ')');
    summary('`' + a.source + '` → `' + tag(a) + '` · `' + a.sha + '` · SHA-256 `' + a.digest + '`');
    if (mode === 'gate') {
      await gate(a, log);
      log('条件授权与正式验收一致，允许发布该候选一次。');
    } else if (mode === 'publish') {
      await publish(a, await product(a), log);
    } else {
      assert.equal(mode, 'channels');
      await channels(a, log);
      log('公开渠道核对通过', true);
    }
  } catch (error) {
    if (a && typeof a.version === 'string' && /^\d+\.\d+\.\d+(-beta\.\d+)?$/.test(a.version)) {
      try { published = await api('releases/tags/' + tag(a), { optional:true }) ? '是' : '否'; } catch { /* unknown */ }
    }
    summary('**停止于 ' + mode + '** · 已公开 ' + published + '。' +
      (published === '是' ? '核实公开记录，重跑失败作业，仅复核渠道。' :
        '检查验收与身份或草稿冲突。相同授权仅重跑失败作业，禁止覆盖附件。产品变化须重新授权。'));
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, previous] = process.argv.slice(2);
  if (process.env.GITHUB_ACTIONS) await action(mode);
  else await local(mode, previous);
}
