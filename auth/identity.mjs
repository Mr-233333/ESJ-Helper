import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const repo = 'Mr-233333/ESJ-Helper';
export const hash = data => createHash('sha256').update(data).digest('hex');
export function identity(inputs) {
  const { level, source, commit, digest } = inputs;
  assert.deepEqual(Object.keys(inputs).sort(), ['commit', 'digest', 'level', 'source']);
  assert(Object.values(inputs).every(value => typeof value === 'string'));
  assert(['alpha', 'beta', 'stable-drill', 'stable'].includes(level));
  assert(/^[1-9]\d{0,14}$/.test(source) && /^[a-f0-9]{40}$/.test(commit) && /^[a-f0-9]{64}$/.test(digest));
  return { level, source, commit, digest };
}

export function verifySource(input, run, jobs, signed) {
  const { level, source, commit, digest } = identity(input);
  const workflow = level.split('-')[0] + '-acceptance.yml';
  assert(run.repository.full_name === repo && run.head_repository.full_name === repo &&
    run.path === '.github/workflows/' + workflow && run.head_branch === 'dev' && run.head_sha === commit &&
    String(run.id) === source && run.run_attempt === 1 && run.status === 'in_progress' &&
    run.actor.login === 'Mr-233333' && run.triggering_actor.login === run.actor.login &&
    (run.event === 'workflow_dispatch' || (level === 'alpha' && run.event === 'push')));
  assert(signed.sha === commit && signed.author.login === 'Mr-233333' && signed.commit.verification.verified === true);
  const job = name => {
    const found = jobs.filter(j => j.name === name && j.head_sha === commit && String(j.run_id) === source && j.run_attempt === 1);
    assert.equal(found.length, 1);
    return found[0];
  };
  assert.equal(job('Build checks').conclusion, 'success');
  if (level !== 'stable-drill' && job('Unified acceptance result').conclusion !== 'success') {
    assert(level === 'alpha' && run.event === 'workflow_dispatch' &&
      digest === '298d45a1f70c4014b14c4a7e32110f75abceff950798b7d5e4d4fb58e211b750');
    assert.equal(job('Unified acceptance result').conclusion, 'skipped');
    assert.equal(job('Verify pinned Alpha evidence').conclusion, 'success');
  }
  assert.equal(job('AUTH ' + level + ' ' + digest + ' / Trusted check').status, 'in_progress');
  return workflow;
}

export function verifyCandidate(input, bytes) {
  const { level, digest } = identity(input);
  // Stable rehearsal and release are strictly version-only transformations.
  // Compare with the actual isolated build digest before any injection.
  const source = bytes.toString('utf8');
  const version = source.match(/^\/\/ @version\s+(\S+)$/m)?.[1];
  assert.match(version, level === 'alpha' ? /^\d+\.\d+\.\d+-alpha\.\d+$/ : /^\d+\.\d+\.\d+-beta\.\d+$/);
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
  const workflow = verifySource(input, await api(path), (await api(path + '/attempts/1/jobs?per_page=100')).jobs,
    await api('commits/' + commit));
  const pins = JSON.parse(await readFile('auth/workflows.json'));
  for (const name of [workflow, 'authenticated-gate.yml']) {
    assert.equal(hash(await api('contents/.github/workflows/' + name + '?ref=' + commit, true)), pins[name]);
  }
  const file = level === 'alpha' ? 'ESJ-Helper.alpha.user.js' : 'ESJ-Helper.beta.user.js';
  const bytes = verifyCandidate(input, await api('contents/' + file + '?ref=' + commit, true));
  await writeFile(process.env.RUNNER_TEMP + '/candidate.bin', bytes, { mode: 0o600, flag: 'wx' });
}

if (import.meta.main) await authenticate().catch(() => { console.log('Source validation failed'); process.exitCode = 1; });
