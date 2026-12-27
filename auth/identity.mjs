import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { allRunJobs, isAttempt, latestRunJobs } from '../scripts/acceptance/action-jobs.mjs';

const repo = 'Mr-233333/ESJ-Helper';
export const hash = data => createHash('sha256').update(data).digest('hex');
export function identity(inputs) {
  const { level, source, source_attempt, commit, digest } = inputs;
  assert.deepEqual(Object.keys(inputs).sort(), ['commit', 'digest', 'level', 'source', 'source_attempt']);
  assert(Object.values(inputs).every(value => typeof value === 'string'));
  assert(['beta', 'stable-drill', 'stable'].includes(level));
  assert(/^[1-9]\d{0,14}$/.test(source) && /^[a-f0-9]{40}$/.test(commit) && /^[a-f0-9]{64}$/.test(digest));
  assert(/^[1-9]\d*$/.test(source_attempt) && isAttempt(Number(source_attempt)));
  return { level, source, source_attempt, commit, digest };
}

export function verifySource(input, run, jobs, signed) {
  const { level, source, source_attempt, commit, digest } = identity(input);
  const workflow = level.split('-')[0] + '-acceptance.yml';
  assert(run.repository.full_name === repo && run.head_repository.full_name === repo &&
    run.path === '.github/workflows/' + workflow && run.head_branch === 'dev' && run.head_sha === commit &&
    String(run.id) === source && run.run_attempt === Number(source_attempt) && run.status === 'in_progress' &&
    run.actor.login === 'Mr-233333' && run.triggering_actor.login === run.actor.login &&
    run.event === 'workflow_dispatch');
  assert(signed.sha === commit && signed.author.login === 'Mr-233333' && signed.commit.verification.verified === true);
  const latest = latestRunJobs(jobs, run);
  assert.equal(latest.get('Build checks')?.conclusion, 'success');
  if (level !== 'stable-drill') assert.equal(latest.get('Unified acceptance result')?.conclusion, 'success');
  const gate = latest.get('AUTH ' + level + ' ' + digest + ' / Trusted check');
  assert(gate?.status === 'in_progress' && gate.run_attempt === run.run_attempt);
  return workflow;
}

export function verifyCandidate(input, bytes) {
  const { level, digest } = identity(input);
  // Stable rehearsal and release are strictly version-only transformations.
  // Compare with the actual isolated build digest before any injection.
  const source = bytes.toString('utf8');
  const version = source.match(/^\/\/ @version\s+(\S+)$/m)?.[1];
  assert.match(version, /^\d+\.\d+\.\d+-beta\.\d+$/);
  if (level.startsWith('stable')) {
    const fields = source.split(version);
    assert.equal(fields.length, 4);
    assert.match(fields[0], /\/\/ @version[ \t]+$/);
    assert.match(fields[1], /\bvar [\w$]+="$/);
    assert.match(fields[2], /^",[\w$]+="https:\/\/update\.sleazyfork\.org\//);
    assert.match(fields[2], /function [\w$]+\([\w$]+,[\w$]+="$/);
    assert.match(fields[3], /^"\)\{let [\w$]+=[\w$]+\?\.schemaVersion===1;/);
    bytes = Buffer.from(fields.join(version.split('-')[0]));
  }
  assert.equal(hash(bytes), digest);
  return bytes;
}

async function authenticate() {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH));
  const input = identity(event.inputs);
  const { source, commit, level } = input;
  const api = async (path, raw = false) => {
    const response = await fetch('https://api.github.com/repos/' + repo + '/' + path, {
      redirect: 'error', signal: AbortSignal.timeout(15000), headers: {
        Authorization: 'Bearer ' + process.env.GH_TOKEN,
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      }
    });
    assert(response.ok);
    if (!raw) return response.json();
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(bytes.length > 0 && bytes.length < 1024 * 1024);
    return bytes;
  };
  const path = 'actions/runs/' + source;
  const workflow = verifySource(input, await api(path), await allRunJobs(api, source),
    await api('commits/' + commit));
  const pins = JSON.parse(await readFile('auth/workflows.json'));
  for (const name of [workflow, 'authenticated-gate.yml']) {
    assert.equal(hash(await api('contents/.github/workflows/' + name + '?ref=' + commit, true)), pins[name]);
  }
  const file = 'ESJ-Helper.beta.user.js';
  const bytes = verifyCandidate(input, await api('contents/' + file + '?ref=' + commit, true));
  await writeFile(process.env.RUNNER_TEMP + '/candidate.bin', bytes, { mode: 0o600, flag: 'wx' });
}

if (import.meta.main) await authenticate().catch(() => { console.log('Source validation failed'); process.exitCode = 1; });
