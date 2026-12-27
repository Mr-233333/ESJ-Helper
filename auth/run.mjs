import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { appendFile, readFile } from 'node:fs/promises';
import { hash, identity } from './identity.mjs';
import { plan } from './plan.mjs';
import { prepare } from './prepare.mjs';
import { safeHost } from './images.mjs';
import { readOnly } from './reader.mjs';

export const limits = ['run', '--rm', '-i', '--pull=never',
    '--network=none', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges',
    '--user=1000:1000', '--pids-limit=256', '--memory=3g', '--cpus=2', '--log-driver=none',
    '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=768m,mode=1777', '--shm-size=256m'];

export function sandbox(input) {
  const env = { PATH: process.env.PATH, HOME: '/tmp' };
  const name = 'esj-' + crypto.randomUUID();
  const result = spawnSync('docker', [...limits, '--name', name, 'esj-auth-local'],
  { input: JSON.stringify(input), env, timeout: 600000, maxBuffer: 1024, encoding: 'utf8' });
  if (result.error) spawnSync('docker', ['rm', '-f', name], { env, timeout: 10000, stdio: 'ignore' });
  if (result.status !== 0 && result.status !== 1) throw new Error('Isolation unavailable');
  assert(result.status === 0 && !result.stderr && !result.error);
  const { inspection, images, compressed, kept } = JSON.parse(result.stdout);
  const entries = input.selections.flatMap(s => s.entries);
  const inspected = entries.find(e => e.href === '/forum/1747656708/527636.html');
  if (!inspected) assert.equal(inspection, 'NONE');
  else if (inspected.dangling) assert.equal(inspection, 'MISSING_SOURCE');
  else assert(['NORMAL', 'MAPPED'].includes(inspection));
  assert([images, compressed, kept].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 512));
  assert.equal(images, input.selections.reduce((n, s) => n + (s.format === 'txt' ? 0 :
    new Set([...s.entries.flatMap(e => e.images ?? []), ...(s.intro ? [s.intro.image] : [])]).size), 0));
  return { inspection, images, compressed, kept };
}

// Never forward exception text, HTTP headers or addresses to Actions.
export function blockedAt(level, sample, reason) {
  const allowed = ['PREFLIGHT', 'IMAGES'];
  for (const { id, ids } of plan(level).exports) allowed.push(id, ...ids.map((_, i) => id + '.' + (i + 1)));
  const codes = ['CATALOG_TITLE', 'CATALOG_PARSE', 'CATALOG_LINK', 'INTRO_MISSING', 'INTRO_FOLD',
    'INTRO_TARGET', 'INTRO_SANITIZE', 'SAMPLE_CHANGED', 'CATALOG', 'POSITION', 'GROUP', 'UNREADABLE', 'CANONICAL', 'ARTWORK', 'THREE_IMAGES', 'TEXT',
    'FONT_EVIDENCE', 'IMAGE_URL', 'IMAGE_HOST', 'IMAGE_SIGNATURE', 'IMAGE_HTTP', 'IMAGE_SIZE', 'IMAGE_TYPE',
    'IMAGE_BODY', 'IMAGE_COUNT', 'IMAGE_TIME', 'IMAGE_TOTAL'];
  return (allowed.includes(sample) ? sample : 'PREFLIGHT') + '/' + (codes.includes(reason) ? reason : 'RESPONSE');
}

async function run(input, state, counters, progress) {
  const { exports, allowed } = plan(input.level);
  if (!state) return 'AUTH_REQUIRED';
  const script = await readFile(process.env.RUNNER_TEMP + '/candidate.bin', 'utf8');
  assert.equal(hash(script), input.digest);
  const read = readOnly(state, allowed);
  const { chromium } = createRequire(new URL('../tests/offline/package.json', import.meta.url))('playwright');
  const browser = await chromium.launch({ env: { HOME: process.env.HOME, PATH: process.env.PATH },
    args: ['--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  let approved;
  try {
    const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
    approved = await prepare(page, read, exports, progress);
  } finally {
    progress.phase();
    await browser.close();
  }
  if (exports.length) {
    progress.phase('sandbox');
    Object.assign(counters, sandbox({ script, digest: input.digest, ...approved }));
  }
  return 'PASS';
}

export function report(input, trusted, status, elapsed, counters = {}) {
  const { source_attempt, ...binding } = identity(input);
  assert(/^[a-f0-9]{40}$/.test(trusted));
  assert(['PASS', 'BLOCKED', 'AUTH_REQUIRED', 'NETWORK_ERROR', 'FAIL', 'SKIP'].includes(status));
  assert(Number.isSafeInteger(elapsed) && elapsed >= 0);
  const ranges = status === 'PASS' ? plan(binding.level).exports : [];
  const chapters = new Set(ranges.flatMap(x => x.ids)).size;
  if (ranges.length) {
    if (binding.level.startsWith('stable')) {
      assert(['NORMAL', 'MAPPED', 'MISSING_SOURCE'].includes(counters.inspection));
      assert(counters.images >= 8);
    } else assert.equal(counters.inspection, 'NONE');
    assert([counters.images, counters.compressed, counters.kept].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 512));
    if (binding.level.startsWith('stable')) assert(counters.kept >= 1 && counters.compressed + counters.kept >= 3);
    else assert(counters.images >= 3 && counters.compressed + counters.kept >= 1);
  } else if (status === 'BLOCKED' && safeHost(counters.imageHost)) {
    assert.deepEqual(Object.keys(counters), ['imageHost']);
  } else assert.deepEqual(counters, {});
  const rejected = Number(counters.inspection === 'MISSING_SOURCE');
  return { schema: 2, ...binding, imageHost: counters.imageHost, sourceAttempt: Number(source_attempt), trusted, attempt: 1, status, elapsed,
    passed: status === 'PASS' ? ['AUTH01', 'AUTH02', 'AUTH03', ...ranges.map(sample => sample.id)] : [],
    chapters, exported: chapters - rejected, rejected, inspection: counters.inspection, images: counters.images,
    kept: counters.kept, compressed: counters.compressed, txts: ranges.filter(x => x.format === 'txt').length,
    epubs: ranges.filter(x => x.format === 'epub').length };
}

export function failureStatus(error) {
  if (error.network) return 'NETWORK_ERROR';
  return ['BLOCKED', 'AUTH_REQUIRED', 'NETWORK_ERROR'].includes(error.status) ? error.status : 'FAIL';
}

async function auditOnce(input, state, execute) {
  const counters = {};
  const phaseMs = {};
  let phase, since;
  const progress = { phase(next) {
    const now = performance.now();
    if (phase) phaseMs[phase] = Math.round(now - since);
    phase = next;
    since = now;
  } };
  const status = await execute(input, state, counters, progress).catch(error => {
    if (error.status === 'BLOCKED') progress.reason = error.reason;
    if (error.status === 'BLOCKED' && safeHost(error.imageHost)) counters.imageHost = error.imageHost;
    return failureStatus(error);
  });
  progress.phase();
  return { status, counters, progress, phaseMs };
}

export async function audit(input, state, execute = run) {
  const first = await auditOnce(input, state, execute);
  if (first.status !== 'NETWORK_ERROR') return first;
  console.log('Retrying trusted acceptance once after NETWORK_ERROR');
  return auditOnce(input, state, execute);
}

if (import.meta.main) {
  const start = Date.now();
  const state = process.env.ESJ_TEST_STORAGE_STATE;
  delete process.env.ESJ_TEST_STORAGE_STATE;
  const input = identity(JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH)).inputs);
  const { status, counters, progress, phaseMs } = await audit(input, state);
  const result = report(input, process.env.GITHUB_SHA, status, Date.now() - start, counters);
  result.phaseMs = phaseMs;
  console.log('Phase ms ' + JSON.stringify({ ...phaseMs, total: result.elapsed }));
  if (status === 'PASS') {
    const { chapters, exported, rejected, inspection, images, epubs, txts } = result;
    console.log('Verified totals ' + JSON.stringify({ chapters, exported, rejected, inspection, images, epubs, txts }));
  }
  if (status === 'BLOCKED') {
    result.blockedAt = blockedAt(input.level, progress.sample, progress.reason);
    console.log('Blocked check ' + result.blockedAt);
  }
  await appendFile(process.env.GITHUB_STEP_SUMMARY, '    ' + JSON.stringify(result) + '\n');
  await appendFile(process.env.GITHUB_OUTPUT, 'status=' + status + '\n');
  if (status !== 'PASS') process.exitCode = 1;
}
