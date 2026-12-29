import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { allRunJobs } from '../../scripts/acceptance/action-jobs.mjs';
import { checkProduct, verifyAdvance, dispatch, publish, verifyJobs, verifyReport, verifyRun, sourceRun, verifyTrusted } from '../../scripts/release.mjs';
import { betaOnlineIds, betaSamples } from '../../scripts/acceptance/beta-online-cases.mjs';
import { acceptanceCases, guestCaseIds, allCaseIds } from '../../scripts/acceptance/cases.mjs';
import { validateBetaBundle } from '../../scripts/acceptance/beta-contract.mjs';
import { betaOfflineCases } from '../../scripts/acceptance/beta-offline-cases.mjs';
import { dispatchCircle, publicCircleDispatch } from '../../scripts/acceptance/circle-dispatch.mjs';
import { installGmRequest, registerImageBridge } from '../../scripts/acceptance/cover.mjs';
import { reuseChapters } from '../../scripts/acceptance/online-download.mjs';
import { guestBook, guestHost } from '../../scripts/acceptance/mirrors.mjs';
import { accessIssue, mirrorOf, withGuestSite } from '../../scripts/acceptance/mirrors.mjs';
import { circleRunFingerprint, validateCircleRun, validateReport } from '../../scripts/acceptance/report-contract.mjs';
import { stableOfflineCases, stableOnlineCases } from '../../scripts/acceptance/stable-cases.mjs';
import { deferredReleaseChecks, validateStableChecks } from '../../scripts/acceptance/stable-contract.mjs';

const origin = 'https://' + guestHost;

test('Beta guest entry reaches candidate validation before visiting the site', t => {
  const dir = mkdtempSync(join(tmpdir(), 'esj-missing-candidate-'));
  t.after(() => rmSync(dir, { recursive:true, force:true }));
  const output = join(dir, 'report.json');
  const entry = fileURLToPath(new URL('../../scripts/acceptance/beta-online.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [entry, '--candidate=beta'], {
    env: { ...process.env, ESJ_ACCEPTANCE_CANDIDATE_DIR:dir, ESJ_ACCEPTANCE_REPORT:output }, timeout:5000,
  });
  assert.equal(result.status, 1);
  const report = JSON.parse(readFileSync(output, 'utf8'));
  assert.equal(report.candidateRole, 'beta');
  assert.deepEqual(report.checks.filter(row => row.status === 'FAIL').map(row => row.id), ['I97']);
  assert.deepEqual(report.onlineEvidence.attempts, []);
});

test('Only verified guest responses can be reused and reader navigation stays live', async () => {
  const url = origin + guestBook.chapter;
  let handler;
  await reuseChapters({ route(pattern, action) { assert(pattern.test(url)); handler = action; } },
    { chapters:[{ url, html:'fixture' }] });
  const request = (address, type = 'fetch', method = 'GET') => handler({
    request: () => ({ method:() => method, resourceType:() => type, url:() => address }),
    fulfill: ({ body }) => body, abort:() => 'blocked', continue:() => 'live',
  });
  assert.equal(request(url), 'fixture');
  assert.equal(request(url, 'document'), 'live');
  assert.equal(request(url, 'fetch', 'POST'), 'blocked');
  assert.equal(request(url.replace(guestHost, 'other.invalid')), 'blocked');
  assert.equal(request(url.replace('580517', '999999')), 'blocked');
});

function stableChecks() {
  const result = (id, status = 'PASS') => ({ id, status, required: true, durationMs: 0 });
  const live = Object.keys(stableOnlineCases).map(id => result(id));
  const txt = live.find(row => row.id === 'SL02');
  const epub = live.find(row => row.id === 'SL03');
  txt.details = { quality: [result('Q02')] };
  epub.details = { quality: [
    { ...result('Q03'), details: { coverStatus: 'included' } },
    result('Q04'),
    { ...result('Q05'), details: { counts: { fatal: 0, error: 0, warning: 0 } } },
  ] };
  return live;
}

test('Stable requires the real EPUB results and reports publication checks separately', () => {
  const live = stableChecks();
  const epub = live.find(row => row.id === 'SL03');
  validateStableChecks(live, 'online');
  epub.details.quality.at(-1).details.counts.warning = 1;
  assert.throws(() => validateStableChecks(live, 'online'));
  epub.status = 'BLOCKED';
  validateStableChecks(live, 'online');
  assert.throws(() => validateStableChecks(live.slice(1), 'online'), /Missing/);
  assert.deepEqual(deferredReleaseChecks().map(row => [row.id, row.status]), [['SR01', 'SKIP'], ['SR02', 'SKIP']]);
});

test('Guest access never retries challenges, login walls or an unapproved host', async () => {
  assert.equal(mirrorOf('esjzone.one'), undefined);
  for (const issue of [accessIssue(200, new URL(origin), { challenge:true }),
    accessIssue(200, new URL(origin + '/my/login')), accessIssue(403, new URL(origin))]) {
    assert(issue);
    const observed = await withGuestSite(async () => ({ detail: issue, chapter:{ code:'timeout' } }),
      ['detail','chapter'], { retry:true });
    assert.equal(observed.attempts.length, 1);
    assert(!observed.selectedMirror);
  }
});

test('GM legacy callbacks, modern Promise, Blob and ArrayBuffer, timeout, abort and errors', async () => {
  let reply;
  const requests = [];
  const window = { GM: {}, __esjAcceptanceImage: async request => {
    requests.push(request);
    return request.cancel ? { kind: 'abort' } : reply;
  } };
  runInNewContext('(' + installGmRequest.toString() + ')()', { window, Blob, Uint8Array, crypto, atob });
  const options = { url: 'https://img.ketiv.net/image/test', method: 'GET', anonymous: true, responseType: 'blob', timeout: 80 };
  reply = { kind: 'success', status: 200, mime: 'image/webp', payload: 'AQID', finalUrl: options.url };
  const result = await new Promise(resolve => {
    const handle = window.GM_xmlhttpRequest({ ...options, onload: resolve });
    assert.equal(typeof handle.abort, 'function');
    assert.equal(typeof handle.then, 'undefined');
  });
  assert.equal(result.response.type, 'image/webp');
  assert.deepEqual([...new Uint8Array(await result.response.arrayBuffer())], [1, 2, 3]);
  const modern = await window.GM.xmlHttpRequest({ ...options, responseType: 'arraybuffer' });
  assert.deepEqual([...new Uint8Array(modern.response)], [1, 2, 3]);
  reply = { kind: 'timeout' };
  let timedOut = false;
  await assert.rejects(window.GM.xmlHttpRequest({ ...options, ontimeout: () => { timedOut = true; } }), /timeout/);
  assert(timedOut);
  reply = { kind: 'error' };
  await assert.rejects(window.GM.xmlHttpRequest(options), /error/);
  const pending = window.GM.xmlHttpRequest(options);
  pending.abort();
  await assert.rejects(pending, /abort/);
  assert(requests.at(-1).cancel);
});

test('GM binding only sends credential-free GETs for the fixed book and approved cover URL', async () => {
  const testUrl = 'https://img.ketiv.net/image/test';
  const frame = { url: () => origin + guestBook.detail };
  const page = { mainFrame: () => frame, evaluate: () => [testUrl], on() {} };
  let bind;
  let redirect = true;
  const calls = [];
  const track = await registerImageBridge({ exposeBinding: (_, callback) => { bind = callback; } }, async (url, options) => {
    calls.push([url, options]);
    return redirect ? new Response(null, { status: 302, headers: { location: 'https://other.invalid/img' } }) :
      new Response('abc', { headers: { 'Content-Type': 'image/webp' } });
  });
  const state = await track(page, '');
  const input = { id: 'test', method: 'GET', anonymous: true, type: 'blob', url: testUrl };
  assert.equal((await bind({ page, frame: {} }, input)).kind, 'error');
  assert.equal((await bind({ page, frame }, { ...input, url: 'https://img.ketiv.net/image/not-in-book' })).kind, 'error');
  assert.equal(calls.length, 0);
  assert.equal((await bind({ page, frame }, input)).kind, 'error');
  assert.equal(calls.length, 1);
  redirect = false;
  assert.equal((await bind({ page, frame }, input)).payload, 'YWJj');
  assert.equal(calls.at(-1)[1].credentials, 'omit');
  assert.equal(calls.at(-1)[1].headers, undefined);
  assert.equal(state.bodies[0].record.bytes, 3);
});

const git = { branch: 'dev', sha: '1'.repeat(40) };
const versions = { alpha: '2.6.0-alpha.3' };
const candidateSha = '2'.repeat(64);
const pipeline = '11111111-1111-1111-1111-111111111111';
const workflow = '22222222-2222-2222-2222-222222222222';
const jobId = '33333333-3333-3333-3333-333333333333';
const slug = 'circleci/org/project';
const report = () => ({
  schemaVersion: 9, mode: 'offline-only', git, versions, environment: { executionPlatform: 'CircleCI' },
  durationMs: 1, startedAt: '2026-01-01', finishedAt: '2026-01-02', conclusion: 'PASS',
  checks: acceptanceCases['offline-only'].map(id => ({ id, required: true, status: 'PASS', durationMs: 0 })),
  candidate: { file: 'ESJ-Helper.alpha.user.js', version: versions.alpha, sha256: candidateSha },
  circleRun: { fingerprint: circleRunFingerprint({ pipelineId: pipeline, workflowId: workflow, jobNumber: 1 }) },
});

test('Report rejects schema, identity, missing and duplicate required checks', () => {
  const identity = { mode: 'offline-only', git, versions, platform: 'CircleCI' };
  assert.equal(validateReport(report(), identity), 'PASS');
  assert.throws(() => validateReport(undefined, identity), /schema/);
  for (const change of [
    part => { part.schemaVersion = 7; }, part => { part.environment.executionPlatform = 'GitHub Actions'; },
    part => { part.git = { ...git, sha: '0'.repeat(40) }; }, part => { part.checks.pop(); },
    part => { part.checks.push(part.checks.at(-1)); }, part => { part.checks.at(-1).required = false; },
  ]) {
    const part = report();
    change(part);
    assert.throws(() => validateReport(part, identity));
  }
});

test('Beta reports require the selected build identity and all conformant stress EPUBs', () => {
  const identity = { mode: 'offline', git, versions, platform: 'GitHub Actions', role: 'alpha', sha: candidateSha };
  const alpha = { ...report(), mode: 'offline-only', environment: { executionPlatform: identity.platform },
    checks: acceptanceCases['offline-only'].map(id => ({ id, required: true, status: 'PASS', durationMs: 0 })) };
  const checks = Object.keys(betaOfflineCases).map(id => ({ id, required: true, status: 'PASS', durationMs: 0 }));
  const measurements = checks.flatMap(({ id }) => Array.from({ length: ['BO01', 'BO04'].includes(id) ? 1 : 2 }, () =>
    ({ id, format: 'epub', epubcheck: { counts: { fatal: 0, error: 0, warning: 0 } } })));
  const bundle = { ...alpha, mode: identity.mode, level: 'beta', candidateRole: 'alpha',
    alpha, extended: { checks, measurements, conclusion: 'PASS' } };
  assert.equal(validateBetaBundle(bundle, identity), 'PASS');
  assert.throws(() => validateBetaBundle(bundle, { ...identity, sha: 'b'.repeat(64) }), /SHA-256/);
  measurements[0].epubcheck.counts.warning = 1;
  assert.throws(() => validateBetaBundle(bundle, identity), /warning/);
  measurements[0].epubcheck.counts.warning = 0;
  checks[0].status = 'BLOCKED';
  bundle.conclusion = bundle.extended.conclusion = 'BLOCKED';
  assert.equal(validateBetaBundle(bundle, identity), 'BLOCKED');
  checks.pop();
  assert.throws(() => validateBetaBundle(bundle, identity), /Missing/);
});

function mockCircle(variant = '') {
  let polls = 0;
  let triggers = 0;
  const token = 'synthetic-local-only';
  const remote = {};
  const fetcher = async (input, options) => {
    const url = new URL(input);
    if (url.hostname === 'signed.s3.amazonaws.com') {
      assert(!options.headers['Circle-Token']);
      const rows = guestCaseIds.map(id => ({ id, required:true, status:'PASS', durationMs:0 }));
      rows.find(row => row.id === 'Q05').details = { counts:{ fatal:0, error:0, warning:0 } };
      const part = { ...report(), level:'beta', mode:'online', candidateRole:'alpha',
        extended:{ ...report(), candidateRole:'alpha', checks:rows } };
      if (variant === 'omitted') rows.pop();
      Object.assign(part.circleRun, { pipelineId: pipeline, workflowId: workflow, jobNumber: 1 });
      if (variant === 'artifact-mismatch') {
        part.circleRun.fingerprint = circleRunFingerprint({ pipelineId: pipeline, workflowId: workflow, jobNumber: 2 });
      }
      return variant === 'bad-json' ? new Response('{') : Response.json(part);
    }
    if (url.hostname === 'output.circle-artifacts.com') {
      return new Response(null, { status: 302, headers: { location: 'https://signed.s3.amazonaws.com/report?signature=mock' } });
    }
    assert.equal(url.hostname, 'circleci.com');
    assert.equal(options.headers['Circle-Token'], token);
    if (url.pathname.endsWith('/project/' + slug)) {
      return variant === 'auth' ? new Response(null, { status: 401 }) : Response.json({ slug });
    }
    if (url.pathname.endsWith('/pipeline/run')) {
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { definition_id: workflow, config: { branch: 'dev' },
        checkout: { branch: 'dev' }, parameters: { beta_acceptance: 'alpha' } });
      triggers++;
      return Response.json({ id: pipeline, number: 1 });
    }
    if (url.pathname.endsWith('/workflow')) {
      polls++;
      if (variant === 'registering' && polls === 1) return new Response(null, { status: 404 });
      return Response.json({ items: [
        { id: workflow, name: 'beta-online', pipeline_id: pipeline,
          status: polls === 1 ? 'running' : variant === 'canceled' ? 'canceled' : 'success' },
      ] });
    }
    if (url.pathname.endsWith('/pipeline/' + pipeline)) {
      return Response.json({ vcs: { revision: variant === 'revision' ? '0'.repeat(40) : git.sha } });
    }
    if (url.pathname.endsWith('/job')) return Response.json({ items: [
      { id: jobId, name: 'online-acceptance', type: 'build', job_number: 1, project_slug: 'gh/example/repo', status: 'success' },
    ] });
    if (url.pathname.endsWith('/jobs/' + jobId)) return Response.json({ id: jobId, name: 'online-acceptance',
      project_id: variant === 'other-job' ? 'another-project' : 'project', pipeline_id: pipeline,
      workflow_id: workflow, job_number: 1, status: 'success' });
    if (url.pathname.endsWith('/artifacts')) return Response.json({ items: variant === 'missing' ? [] : [
      { path: 'beta-online.json', url: 'https://output.circle-artifacts.com/report' },
    ] });
    assert.fail('Unexpected mock path');
  };
  return { run: () => dispatchCircle({ suite:'beta', role:'alpha', token, slug, definition: workflow, git, versions, candidateSha, remote, fetcher, interval: 1 }),
    remote, triggers: () => triggers };
}

test('Relay triggers once, polls status and verifies a redirected artifact without forwarding credentials', async () => {
  const mock = mockCircle();
  const result = await mock.run();
  assert.equal(result.conclusion, 'PASS');
  assert.equal(mock.triggers(), 1);
  assert.equal(mock.remote.jobNumber, 1);
  const metadata = publicCircleDispatch({
    ...mock.remote,
    jobId,
    jobUrl: 'https://private.example/job',
  });
  validateCircleRun(result, metadata.fingerprint);
  assert.equal(metadata.status, 'success');
  assert.equal(metadata.jobStatus, 'success');
  for (const field of ['pipelineId', 'workflowId', 'jobId', 'jobNumber', 'jobUrl']) {
    assert(!Object.hasOwn(metadata, field));
    assert(!Object.hasOwn(result.circleRun, field));
  }
});

test('CircleCI proof binds the pipeline, workflow and job number', () => {
  const run = { pipelineId: pipeline, workflowId: workflow, jobNumber: 1 };
  assert.doesNotThrow(() => validateCircleRun(report(), circleRunFingerprint(run)));
  for (const change of [{ pipelineId: jobId }, { workflowId: jobId }, { jobNumber: 2 }, { jobNumber: 0 }]) {
    assert.throws(() => validateCircleRun(report(), circleRunFingerprint({ ...run, ...change })), /identity/);
  }
});

test('Relay permits a short registration delay without a second trigger', async () => {
  const mock = mockCircle('registering');
  const part = await mock.run();
  assert.equal(part.conclusion, 'PASS');
  assert.equal(mock.triggers(), 1);
  assert.equal(mock.remote.registration404s, 1);
});

test('Relay rejects auth, canceled job, different revision, missing and invalid artifacts', async () => {
  for (const [variant, problem] of [['auth', /HTTP 401/], ['canceled', /canceled/], ['revision', /revision/],
    ['missing', /missing/], ['omitted', /Missing/], ['bad-json', /JSON/], ['artifact-mismatch', /identity/], ['other-job', /job identity/]]) {
    const mock = mockCircle(variant);
    await assert.rejects(mock.run(), problem);
    assert.equal(mock.triggers(), variant === 'auth' ? 0 : 1);
  }
});

const sha256 = input => createHash('sha256').update(input).digest('hex');
const installation = (v, debug) => Buffer.from('// ==UserScript==\n// @version ' + v +
  '\n// ==/UserScript==\nvar helper="' + v + '",url="https://update.sleazyfork.org/";' +
  (debug ? 'function compile(p,v="' + v + '"){let legacy=p?.schemaVersion===1;}' : ''));
function promotion(level) {
  const stable = level === 'stable';
  const version = stable ? '3.0.0' : '3.0.0-beta.1';
  const bytes = installation(version, true), body = '- 📚 Sample';
  const from = installation(stable ? '3.0.0-beta.1' : '3.0.0-alpha.10', true);
  const a = { level, intent:stable ? 'Beta 人工验收通过，晋升 Stable' : 'Alpha 人工验收通过，晋升 Beta',
    version, latest:'v2.7.1', run:42, sourceRun:41, sha:git.sha, source:'2'.repeat(40), base:'3'.repeat(40),
    trust:'4'.repeat(40), digest:sha256(bytes), bytes:bytes.length, sourceDigest:sha256(from), notes:sha256(body) };
  if (stable) Object.assign(a, { main:a.sha, badge:'6'.repeat(64) });
  const candidate = { file:stable ? 'ESJ-Helper.user.js' : 'ESJ-Helper.beta.user.js', version, sha256:a.digest };
  const part = ids => ({ conclusion:'PASS', checks:ids.map(id =>
    ({ id, status:'PASS', required:true, durationMs:1 })) });
  const common = { schemaVersion:9, runId:a.run, runAttempt:1, mode:'summary', git, versions:{ [level]:version }, candidate };
  const build = { [level]:{ ...candidate, bytes:bytes.length }, badge:{ file:'assets/badges/version.png', sha256:a.badge } };
  const report = { ...common, level, candidateRole:level, conclusion:'PASS',
    environment:{ executionPlatform:'GitHub Actions' },
    alpha:{ ...common, runAttempt:1, ...part(allCaseIds), artifacts:build },
    extensions:{ offline:part(Object.keys(betaOfflineCases)), online:part(stable ? [...betaOnlineIds,...betaSamples.map(s => s.access + 'UI')] : guestCaseIds) } };
  Object.assign(report.extensions.online, { git, candidate, candidateRole:level, versions:common.versions });
  if (stable) {
    const preRelease = part(Object.keys(stableOfflineCases)).checks, online = stableChecks();
    const expected = allCaseIds.length + report.extensions.offline.checks.length + betaOnlineIds.length + preRelease.length + online.length;
    Object.assign(report, { releaseGate:{ automation:'PASS', maintainer:'SKIP', status:'SKIP' },
      coreCounts:{ expected, PASS:expected }, stable:{ badgeSha256:a.badge, preRelease, online } });
  }
  report.required = report.alpha.checks.length + report.extensions.offline.checks.length +
    report.extensions.online.checks.length + (stable ? report.stable.preRelease.length + report.stable.online.length : 0);
  return { a, from, bytes, body, report };
}

for (const level of ['beta','stable']) {
  test('Release ' + level + ' binds consent, dispatch IDs, signed product identity and mandatory evidence', async () => {
    const { a, from, bytes, report } = promotion(level);
    const calls = [];
    const send = async (...args) => { calls.push(args); return 41 + calls.length; };
    await dispatch(a, send, () => {});
    assert.deepEqual(calls[0], [level + '-acceptance','dev',level === 'beta' ? { candidate:'beta' } : { auth_drill:'false' }]);
    assert.deepEqual(calls[1], ['release','main',{ acceptance:'42', authorization:JSON.stringify(a) }]);
    await assert.rejects(dispatch({ ...a, intent:'测试通过' }, send, () => {}));
    assert.equal(calls.length, 2);
    const intent = '自动验收通过后发布 ' + (level === 'stable' ? 'Stable' : 'Beta');
    await dispatch({ ...a, intent }, send, () => {});
    assert.equal(JSON.parse(calls[3][2].authorization).intent, intent);
    await assert.rejects(dispatch({ ...a, level:level === 'stable' ? 'beta' : 'stable', intent }, send, () => {}), /instruction/);
    checkProduct(a, from, bytes);
    for (const alter of [s => s.replace('schemaVersion','other'), s => s + s, s => s.split('function')[0]]) {
      const input = Buffer.from(alter(from.toString()));
      const output = Buffer.from(alter(bytes.toString()));
      assert.throws(() => checkProduct({ ...a, sourceDigest:sha256(input), digest:sha256(output), bytes:output.length }, input, output));
    }
    const changed = Buffer.concat([bytes, Buffer.from('change')]);
    assert.throws(() => checkProduct({ ...a, digest:sha256(changed), bytes:changed.length }, from, changed));
    verifyReport(a, report);
    const repeated = { ...report, runAttempt:3, alpha:{ ...report.alpha, runAttempt:3 } };
    verifyReport(a, repeated, 3);
    assert.throws(() => verifyReport(a, report, 3));
    assert.throws(() => verifyReport(a, { ...repeated, alpha:report.alpha }, 3));
    for (const mutate of [r => { r.candidateRole = 'alpha'; }, r => { r.git.sha = a.base; },
      r => { r.candidate.sha256 = candidateSha; }, r => { r.alpha.artifacts[level].bytes++; },
      r => { r.runId++; }, r => { r.runAttempt++; }, r => { r.extensions.online.checks.pop(); }, r => { r.extensions.offline.checks[0].status = 'BLOCKED'; }]) {
      const wrong = structuredClone(report);
      mutate(wrong);
      assert.throws(() => verifyReport(a, wrong));
    }
    if (level === 'stable') assert.throws(() => verifyReport({ ...a, badge:candidateSha }, report));
  });

  test('Release ' + level + ' resumes a verified draft and never replaces an asset or republishes', async () => {
    const { a, bytes, body, report } = promotion(level);
    let draft, tag, uploads = 0, attempts = 0, published = 0, advances = 0;
    let deny = true;
    const heads = { main:a.base, dev:a.sha, 'ci-auth':a.trust };
    const request = async (path, options = {}) => {
      assert.equal(!!options.author, path === 'user' || (path.startsWith('releases') && !!options.method));
      if (path === 'user') return { login:'Mr-233333', type:'User' };
      if (path === 'releases?per_page=100') return draft ? [draft] : [];
      if (path.startsWith('git/ref/tags/')) return tag;
      if (path.startsWith('git/ref/heads/')) return { object:{ sha:heads[path.split('/').pop()] } };
      if (path === 'releases/latest') return { tag_name:a.latest };
      if (path === 'releases') {
        assert(!draft);
        return draft = { ...options.body, id:77, author:{ login:'Mr-233333' }, assets:[] };
      }
      if (path === 'releases/77/assets?name=' + report.candidate.file) {
        assert.equal(options.method, 'POST');
        assert.deepEqual(options.body, bytes);
        uploads++;
        return draft.assets.push({ name:report.candidate.file, size:bytes.length, digest:'sha256:' + a.digest, state:'uploaded' });
      }
      if (path === 'git/refs/heads/main') {
        assert.equal(level,'stable');
        assert.deepEqual(options.body, { sha:a.main, force:false });
        if (deny) throw Error('HTTP 403');
        advances++;
        return { object:{ sha:heads.main = a.main } };
      }
      assert.equal(path,'releases/77');
      if (options.method === 'PATCH') {
        if (++attempts === 1) throw Error('simulated interruption');
        assert.equal(options.body.make_latest, String(level === 'stable'));
        published++;
        tag = { object:{ sha:a.sha } };
        draft.draft = false;
      }
      return draft;
    };
    const run = () => publish(a, { bytes, body }, () => {}, request);
    for (const name of ['dev','main','ci-auth']) {
      const saved = heads[name];
      heads[name] = a.source;
      await assert.rejects(run(), /changed/);
      heads[name] = saved;
    }
    if (level === 'stable') {
      await assert.rejects(run(), /HTTP 403/);
      assert.equal(heads.main, a.base);
      deny = false;
    }
    await assert.rejects(run(), /simulated interruption/);
    assert.equal(heads.main, level === 'stable' ? a.sha : a.base);
    draft.author.login = 'github-actions[bot]';
    await assert.rejects(run(), /Release author/);
    draft.author.login = 'Mr-233333';
    draft.assets[0].digest = 'sha256:' + candidateSha;
    await assert.rejects(run(), /conflict/);
    draft.assets[0].digest = 'sha256:' + a.digest;
    await assert.rejects(publish(a, { bytes, body }, () => {}, async (path, options) => {
      const result = await request(path, options);
      return path === 'releases/77' && options?.method === 'PATCH' ? { ...result, author:null } : result;
    }), /Release author/);
    await run();
    assert.deepEqual([uploads, published, advances], [1,1,level === 'stable' ? 1 : 0]);
  });
}

test('Release stops before writing when author credentials are missing or belong to another user', async t => {
  const { a, bytes, body } = promotion('stable');
  const saved = process.env.RELEASE_AUTHOR_TOKEN;
  t.after(() => {
    if (saved === undefined) delete process.env.RELEASE_AUTHOR_TOKEN;
    else process.env.RELEASE_AUTHOR_TOKEN = saved;
  });
  const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.github.com/user');
    assert.equal(options.headers.Authorization, 'Bearer sample');
    return Response.json({ type:'User', login:'other' });
  });
  const run = () => publish(a, { bytes, body }, () => {});
  delete process.env.RELEASE_AUTHOR_TOKEN;
  await assert.rejects(run(), /Missing RELEASE_AUTHOR_TOKEN/);
  assert.equal(request.mock.callCount(), 0);
  process.env.RELEASE_AUTHOR_TOKEN = 'sample';
  await assert.rejects(run(), /identity/);
  assert.equal(request.mock.callCount(), 1);
});

test('Stable requires a signed descendant and unchanged privileged code', async () => {
  const { a } = promotion('stable');
  let verified = true, ancestor = a.base, change = 'src/main.js';
  const request = async path => {
    if (path === 'commits/' + a.sha) return { sha:a.sha, author:{ login:'Mr-233333' }, commit:{ verification:{ verified } } };
    if (path.startsWith('compare/')) return { status:'ahead', merge_base_commit:{ sha:ancestor } };
    assert(path.startsWith('git/trees/'));
    return { tree:[{ path:change, mode:'100644', sha:path.includes(a.sha) ? a.sha : a.base }] };
  };
  await verifyAdvance(a, request);
  await assert.rejects(verifyAdvance({ ...a, main:a.source }, request));
  verified = false;
  await assert.rejects(verifyAdvance(a, request), /Unverified/);
  verified = true;
  ancestor = a.source;
  await assert.rejects(verifyAdvance(a, request), /Diverged/);
  ancestor = a.base;
  for (change of ['scripts/release.mjs','scripts/acceptance/build.mjs','.github/workflows/new.yml',
    '.github/workflows/release.yml','scripts/update-badges.mjs','package-lock.json']) {
    await assert.rejects(verifyAdvance(a, request), /privileged/);
  }
});

test('Merge preserves both histories and main fast-forwards to the exact tested commit', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'esj-history-'));
  t.after(() => rmSync(cwd, { recursive:true, force:true }));
  const run = (...args) => execFileSync('git', ['-c','user.name=Fixture','-c','user.email=test@example.invalid',
    '-c','commit.gpgsign=false',...args], { cwd, encoding:'utf8', stdio:['ignore','pipe','pipe'] }).trim();
  run('init','-b','main');
  const commit = name => { run('commit','--allow-empty','-m',name); return run('rev-parse','HEAD'); };
  commit('base');
  run('branch','dev');
  const main = commit('badges');
  run('switch','dev');
  const dev = commit('product');
  run('merge','--no-ff','main','-m','sync');
  assert.equal(run('show','-s','--format=%P'), dev + ' ' + main);
  const candidate = commit('stable');
  run('switch','main');
  run('merge','--ff-only','dev');
  assert.equal(run('rev-parse','HEAD'), candidate);
});

test('Release rejects drills, mismatched runs and missing or unbound AUTH results', async () => {
  const { a } = promotion('stable');
  const repository = { full_name:'Mr-233333/ESJ-Helper' }, actor = { login:'Mr-233333' };
  const run = { id:a.run, head_branch:'dev', head_sha:a.sha, repository, head_repository:repository,
    actor, triggering_actor:actor, event:'workflow_dispatch', path:'.github/workflows/stable-acceptance.yml',
    status:'completed', conclusion:'success', run_attempt:1 };
  const check = r => verifyRun(r, a.level, a.sha, a.run);
  check(run);
  for (const wrong of [{ id:40 }, { run_attempt:0 }, { run_attempt:'2' }, { actor:{ login:'bot' } }, { triggering_actor:{ login:'other' } }, { event:'push' }, { head_branch:'main' }]) {
    assert.throws(() => check({ ...run, ...wrong }));
  }
  check({ ...run, run_attempt:2 });
  const alpha = { ...run, path:'.github/workflows/alpha-acceptance.yml', event:'push' };
  const candidates = [alpha, { ...alpha, id:100, event:'workflow_dispatch' }, { ...alpha, id:101, run_attempt:2 }];
  assert.equal(sourceRun(candidates, 'alpha', a.sha), 100);
  assert.equal(sourceRun(candidates, 'alpha', a.sha, alpha.id), alpha.id);
  assert.equal(sourceRun([{ ...run, run_attempt:2 }], 'stable', a.sha), run.id);
  assert.throws(() => verifyRun({ ...alpha, run_attempt:2 }, 'alpha', a.sha, a.run));
  for (const n of [101, 0, '1e2']) assert.throws(() => sourceRun(candidates, 'alpha', a.sha, n));
  assert.throws(() => sourceRun(candidates, 'alpha', a.source));
  const job = (name, conclusion = 'success') => ({ name, run_id:a.run, head_sha:a.sha, run_attempt:1, conclusion });
  const common = [job('Build checks'), job('Unified acceptance result')];
  verifyJobs([...common, job('Offline regression')], 'alpha', a.sha, a.run, a.digest);
  assert.throws(() => verifyJobs(common, 'alpha', a.sha, a.run, a.digest));
  for (const [level, offline] of [['beta','Alpha regression and Beta offline stress'],
                                 ['stable','Alpha, Beta and Stable offline acceptance']]) {
    const auth = job('AUTH ' + level + ' ' + a.digest + ' / Trusted check');
    const verify = (...extra) => verifyJobs([...common, auth, ...extra], level, a.sha, a.run, a.digest);
    const local = job(offline), github = job('Online acceptance'), circle = job('CircleCI online acceptance');
    const skip = j => ({ ...j, conclusion:'skipped' });
    verify(local, github);
    verify(local, github, skip(circle));
    verify(local, skip(github), circle);
    for (const invalid of [[github], [skip(local), github], [local], [local, skip(circle)],
      [local, skip(github), skip(circle)], [local, github, circle], [local, github, skip(github)],
      [local, github, { ...circle, conclusion:'failure' }], [local, { ...github, conclusion:'failure' }, skip(circle)]]) {
      assert.throws(() => verify(...invalid));
    }
    for (const wrong of [{ run_id:0 }, { head_sha:a.source }, { run_attempt:2 }]) {
      assert.throws(() => verify({ ...local, ...wrong }, github));
      assert.throws(() => verify(local, { ...circle, ...wrong }));
      assert.throws(() => verify(local, github, { ...skip(circle), ...wrong }));
    }
    const active = { ...auth, run_attempt:3 };
    const rerun = [...common, local, github, skip(circle), { ...auth, conclusion:'failure' }, active];
    assert.deepEqual(verifyJobs(rerun, level, a.sha, a.run, a.digest, 3), { attempt:3, summaryAttempt:1 });
    for (const job of [
      { ...local, run_attempt:2, conclusion:'failure' }, { ...github, run_attempt:2, conclusion:'cancelled' },
      { ...common[1], run_attempt:2, conclusion:'failure' }, { ...github, run_attempt:2 },
      { ...local, run_attempt:4 }, { ...active, run_id:40 }, { ...active, head_sha:a.source }, active,
    ]) assert.throws(() => verifyJobs([...rerun, job], level, a.sha, a.run, a.digest, 3));
    assert.throws(() => verifyJobs(rerun.slice(0,-1), level, a.sha, a.run, a.digest, 3));
    assert.doesNotThrow(() => verifyJobs([...common, local, github, auth].map(j => ({ ...j, run_attempt:3 })),
      level, a.sha, a.run, a.digest, 3));
    const original = [...common, local, github].map(j => ({ ...j, started_at:'2026-01-01T00:00:00Z', completed_at:'2026-01-01T00:01:00Z' }));
    const copied = original.map(j => ({ ...j, run_attempt:3 }));
    const copiedRun = () => verifyJobs([...original,...copied,active], level, a.sha, a.run, a.digest, 3);
    assert.equal(copiedRun().summaryAttempt, 1);
    copied[0].started_at = '2026-01-01T00:00:01Z';
    assert.throws(copiedRun, /Stale/);
    copied[1].completed_at = '2026-01-01T00:02:00Z';
    assert.equal(copiedRun().summaryAttempt, 3);
    auth.name = auth.name.replace(level, level + '-drill');
    assert.throws(() => verify(local, github));
  }
  const title = 'AUTH stable ' + a.run + ' ' + a.sha + ' ' + a.digest + ' attempt ';
  const bot = { login:'github-actions[bot]' };
  const child = { ...run, id:43, head_branch:'ci-auth', actor:bot, triggering_actor:bot, head_sha:a.trust,
    path:'.github/workflows/authenticated-acceptance.yml', display_title:title + '3' };
  const pass = { name:child.display_title + ' PASS', conclusion:'success', run_id:43, head_sha:a.trust, run_attempt:1 };
  const old = { ...child, id:44, display_title:title + '1', conclusion:'failure' };
  const trusted = (runs = [old, child], jobs = [pass]) => verifyTrusted(a, 3, async path =>
    path.includes('/jobs') ? { jobs } : { workflow_runs:runs });
  assert.equal(await trusted(),43);
  await assert.rejects(trusted([old]));
  await assert.rejects(trusted([old, child, child]));
  for (const wrong of [{ head_sha:a.sha }, { run_attempt:2 }, { triggering_actor:actor }, { conclusion:'failure' }]) {
    await assert.rejects(trusted([{ ...child, ...wrong }]));
  }
  for (const wrong of [{ conclusion:'skipped' }, { run_id:44 }, { head_sha:a.sha }, { run_attempt:2 }]) {
    await assert.rejects(trusted([child], [{ ...pass, ...wrong }]));
  }
});

test('Actions job discovery keeps older dependencies and reads every page', async () => {
  const first = Array.from({ length:100 }, (_, id) => ({ id }));
  const second = [{ id:100 }];
  const seen = [];
  const request = async path => {
    seen.push(path);
    return { total_count:101, jobs:seen.length === 1 ? first : second };
  };
  assert.deepEqual(await allRunJobs(request, 42), [...first, ...second]);
  assert.deepEqual(seen, [1,2].map(page => 'actions/runs/42/jobs?filter=all&per_page=100&page=' + page));
  await assert.rejects(allRunJobs(async () => ({ total_count:101, jobs:[] }), 42));
});
