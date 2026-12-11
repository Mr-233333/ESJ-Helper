import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { acceptanceCases, advisoryCaseIds } from '../../scripts/acceptance/cases.mjs';
import { validateBetaBundle } from '../../scripts/acceptance/beta-contract.mjs';
import { betaOfflineCases } from '../../scripts/acceptance/beta-offline-cases.mjs';
import { dispatchCircle, publicCircleDispatch } from '../../scripts/acceptance/circle-dispatch.mjs';
import { installGmRequest, registerImageBridge } from '../../scripts/acceptance/cover.mjs';
import { guestBook, guestHost } from '../../scripts/acceptance/mirrors.mjs';
import { homepage } from '../../scripts/acceptance/network.mjs';
import { circleRunFingerprint, validateCircleRun, validateReport } from '../../scripts/acceptance/report-contract.mjs';
import { stableOnlineCases } from '../../scripts/acceptance/stable-cases.mjs';
import { deferredReleaseChecks, validateStableChecks } from '../../scripts/acceptance/stable-contract.mjs';

const origin = 'https://' + guestHost;

test('Stable requires the real EPUB results and reports publication checks separately', () => {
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
  validateStableChecks(live, 'online');
  epub.details.quality.at(-1).details.counts.warning = 1;
  assert.throws(() => validateStableChecks(live, 'online'));
  epub.status = 'BLOCKED';
  validateStableChecks(live, 'online');
  assert.throws(() => validateStableChecks(live.slice(1), 'online'), /Missing/);
  assert.deepEqual(deferredReleaseChecks().map(row => [row.id, row.status]), [['SR01', 'SKIP'], ['SR02', 'SKIP']]);
});

test('Guest homepage accepts a forum category table and rejects unrelated or wrong-host pages', () => {
  const layout = '<div class="offcanvas-wrapper"><header class="navbar"></header>';
  const guest = '<title>論壇 - ESJ Zone</title>' + layout +
    '<table class="table forum-board"><tr><td><div class="forum-desc"><a href="/forum/123/">Category</a></div></td></tr></table>';
  const books = '<title>ESJ Zone</title>' + layout + '<a href="/detail/123.html">Book</a>';
  assert.equal(homepage(guest, new URL(origin)).pageType, 'guest-forum');
  assert.equal(homepage(books, new URL(origin)).pageType, 'book-home');
  assert.equal(homepage(guest, new URL('https://esjzone.one/')), false);
  assert.equal(homepage('<title>Just a moment</title>' + layout, new URL(origin)), false);
  assert.ok(homepage(guest.replace('forum-board', 'something-else'), new URL(origin)).reason);
  assert.equal(homepage(guest, new URL(origin + '/forum/')), false);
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
  schemaVersion: 8, mode: 'site-online', git, versions, environment: { executionPlatform: 'CircleCI' },
  durationMs: 1, startedAt: '2026-01-01', finishedAt: '2026-01-02', conclusion: 'PASS',
  checks: acceptanceCases['site-online'].map(id => ({ id, required: !advisoryCaseIds.includes(id), status: 'PASS', durationMs: 0 })),
  candidate: { file: 'ESJ-Helper.alpha.user.js', version: versions.alpha, sha256: candidateSha },
  circleRun: { fingerprint: circleRunFingerprint({ pipelineId: pipeline, workflowId: workflow, jobNumber: 1 }) },
});

test('Report rejects schema, identity, missing and duplicate required checks', () => {
  const identity = { mode: 'site-online', git, versions, platform: 'CircleCI' };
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
      const part = report();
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
        checkout: { branch: 'dev' }, parameters: { online_acceptance: true } });
      triggers++;
      return Response.json({ id: pipeline, number: 1 });
    }
    if (url.pathname.endsWith('/workflow')) {
      polls++;
      if (variant === 'registering' && polls === 1) return new Response(null, { status: 404 });
      return Response.json({ items: [
        { id: workflow, name: 'alpha-online', pipeline_id: pipeline,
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
      { path: 'alpha-online.json', url: 'https://output.circle-artifacts.com/report' },
    ] });
    assert.fail('Unexpected mock path');
  };
  return { run: () => dispatchCircle({ token, slug, definition: workflow, git, versions, candidateSha, remote, fetcher, interval: 1 }),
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
    ['missing', /missing/], ['bad-json', /JSON/], ['artifact-mismatch', /identity/], ['other-job', /job identity/]]) {
    const mock = mockCircle(variant);
    await assert.rejects(mock.run(), problem);
    assert.equal(mock.triggers(), variant === 'auth' ? 0 : 1);
  }
});
