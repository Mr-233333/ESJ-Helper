import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { appendFile, readFile } from 'node:fs/promises';
import { hash, identity } from './identity.mjs';
import { plan } from './plan.mjs';
import { prepare } from './prepare.mjs';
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
  assert(result.status === 0 && result.stdout === 'VERIFIED' && !result.stderr && !result.error);
}

async function run(input, state) {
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
    approved = await prepare(page, read, exports);
  } finally { await browser.close(); }
  if (exports.length) sandbox({ script, digest: input.digest, ...approved });
  return 'PASS';
}

export function report(input, trusted, status, elapsed) {
  const binding = identity(input);
  assert(/^[a-f0-9]{40}$/.test(trusted));
  assert(['PASS', 'BLOCKED', 'AUTH_REQUIRED', 'NETWORK_ERROR', 'FAIL', 'SKIP'].includes(status));
  assert(Number.isSafeInteger(elapsed) && elapsed >= 0);
  const ranges = status === 'PASS' ? plan(binding.level).exports : [];
  return { schema: 1, ...binding, sourceAttempt: 1, trusted, attempt: 1, status, elapsed,
    passed: status === 'PASS' ? ['AUTH01', 'AUTH02', 'AUTH03', ...ranges.map(sample => sample.id)] : [],
    chapters: new Set(ranges.flatMap(x => x.ids)).size, epubs: ranges.filter(x => x.format === 'epub').length };
}

if (import.meta.main) {
  const start = Date.now();
  const state = process.env.ESJ_TEST_STORAGE_STATE;
  delete process.env.ESJ_TEST_STORAGE_STATE;
  const input = identity(JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH)).inputs);
  const status = await run(input, state).catch(error => error.network ? 'NETWORK_ERROR' :
    ['BLOCKED', 'AUTH_REQUIRED'].includes(error.status) ? error.status : 'FAIL');
  const result = report(input, process.env.GITHUB_SHA, status, Date.now() - start);
  await appendFile(process.env.GITHUB_STEP_SUMMARY, '    ' + JSON.stringify(result) + '\n');
  await appendFile(process.env.GITHUB_OUTPUT, 'status=' + status + '\n');
  if (status !== 'PASS') process.exitCode = 1;
}
