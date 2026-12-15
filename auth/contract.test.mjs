import assert from 'node:assert/strict';
import test from 'node:test';
import { hash, identity, verifyCandidate, verifySource } from './identity.mjs';
import { origin, plan } from './plan.mjs';
import { readOnly } from './reader.mjs';
import { report } from './run.mjs';

const commit = 'a'.repeat(40), trusted = 'b'.repeat(40);
const bytes = Buffer.from('// @version 2.7.1-beta.1\nconst v="2.7.1-beta.1"');
const input = { level: 'beta', source: '14', commit, digest: hash(bytes) };
const repo = { full_name: 'Mr-233333/ESJ-Helper' }, actor = { login: 'Mr-233333' };
const run = { repository: repo, head_repository: repo, id: 14, run_attempt: 1, actor, triggering_actor: actor,
  path: '.github/workflows/beta-acceptance.yml', head_branch: 'dev', head_sha: commit, event: 'workflow_dispatch', status: 'in_progress' };
const jobs = ['Build checks', 'Unified acceptance result', 'AUTH beta ' + input.digest + ' / Trusted check'].map((name, i) =>
  ({ name, run_attempt: 1, run_id: 14, head_sha: commit, conclusion: i < 2 ? 'success' : null, status: i < 2 ? 'completed' : 'in_progress' }));
const signed = { sha: commit, author: actor, commit: { verification: { verified: true } } };

test('Reject forged runs, reports, attempts and candidate substitution', () => {
  verifySource(input, run, jobs, signed);
  verifyCandidate(input, bytes);
  for (const override of [{ source: '1/../../' }, { commit: '../dev' }, { level: 'x' }, { url: origin }, { ref: 'main' }]) {
    assert.throws(() => identity({ ...input, ...override }));
  }
  for (const override of [{ run_attempt: 2 }, { event: 'pull_request' }, { path: 'fake' }, { head_branch: 'main' },
    { actor: { login: 'other' } }, { head_sha: trusted }, { id: 15 }]) {
    assert.throws(() => verifySource(input, { ...run, ...override }, jobs, signed));
  }
  for (const fake of [[], [...jobs, jobs[2]], jobs.slice(0, 2), jobs.slice(1), jobs.map(j => ({ ...j, conclusion: 'failure' }))]) {
    assert.throws(() => verifySource(input, run, fake, signed));
  }
  assert.throws(() => verifySource({ ...input, level: 'stable' }, run, jobs, signed));
  assert.throws(() => verifyCandidate({ ...input, digest: '0'.repeat(64) }, bytes));
  assert.throws(() => verifyCandidate(input, Buffer.from('corrupt')));
  assert.throws(() => report(input, trusted, 'PASS\n::warning::sample', 1));
  assert.throws(() => report({ ...input, level: 'stable-drill' }, trusted, 'PASS', 1));
  for (const status of ['BLOCKED', 'FAIL', 'SKIP', 'NETWORK_ERROR', 'AUTH_REQUIRED']) {
    assert.deepEqual(report(input, trusted, status, 1).passed, []);
  }
  const result = report(input, trusted, 'PASS', 1);
  assert.deepEqual([result.epubs, result.chapters, result.passed.length], [5, 6, 8]);
});

test('Session reader denies unexpected origins, paths, redirects, repeated transfers and expired cookies', async () => {
  const { allowed } = plan('alpha');
  assert.deepEqual([...allowed], ['/my', '/my/', '/detail/1796840387.html', '/forum/1796840387/633826.html']);
  const cookie = { name: 'test', domain: 'www.esjzone.one', value: 'fixture-only', path: '/', expires: -1 };
  const state = c => JSON.stringify({ origins: [], cookies: [c] });
  for (const invalid of [null, '', state({ ...cookie, expires: 1 }), state({ ...cookie, domain: 'other' })]) {
    assert.throws(() => readOnly(invalid, allowed), { status: 'AUTH_REQUIRED' });
  }
  let calls = 0;
  const read = readOnly(state(cookie), allowed, async () => { calls++; return { html: 'fixture' }; });
  for (const invalid of ['http://www.esjzone.one/my', origin + '/my?x', origin + '/my/../my', origin + '/forum/1711139277/282156.html',
    origin + '.invalid/my', 'file:///etc/hosts']) await assert.rejects(read(invalid), { status: 'BLOCKED' });
  await Promise.all([read(origin + '/my'), read(origin + '/my')]);
  assert.equal(calls, 1);
  const redirect = readOnly(state(cookie), allowed, async () => ({ redirect: 'https://invalid.example/' }));
  await assert.rejects(redirect(origin + '/my'), { status: 'BLOCKED' });
});

test('An unexpected address, challenge, timeout or expired account stops the preflight', async () => {
  const { preflight } = await import('../scripts/acceptance/authenticated.mjs');
  for (const [response, expected] of [[{ challenge: true }, 'BLOCKED'], [{ status: 401 }, 'AUTH_REQUIRED'],
    [{ status: 408 }, 'NETWORK_ERROR'], [{ status: 302, redirect: 'https://other.invalid/' }, 'BLOCKED']]) {
    let calls = 0;
    const output = await preflight({ evaluate: async () => {} }, async () => {
      calls++;
      return { ...response, html: 'NEVER_LOG_BODY' };
    });
    assert.equal(calls, 1);
    assert.equal(output.status, expected);
    assert(!JSON.stringify(output).includes('NEVER_LOG_BODY'));
  }
});
