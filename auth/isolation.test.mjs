// Run before enabling the Environment. No storageState, credentials or site responses.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { hash } from './identity.mjs';
import { sandbox, limits } from './run.mjs';
import { synthetic } from './fixture.mjs';

test('Unprivileged verifier has no runner files, session, network, CI outputs or writable image', () => {
  const probe = `
    const fs = require('node:fs'), assert = require('node:assert/strict');
    for (const key of Object.keys(process.env)) assert(!/GITHUB|ESJ_TEST|TOKEN|SECRET|ACTIONS/.test(key));
    for (const path of ['/github','/workspace','/var/run/docker.sock','/audit/.git']) assert(!fs.existsSync(path));
    assert(process.getuid() !== 0);
    assert.throws(() => fs.writeFileSync('/audit/leak','fixture'));
    assert.deepEqual(Object.keys(require('node:os').networkInterfaces()),['lo']);
    assert(!fs.existsSync('/audit/candidate.bin'));
  `;
  const result = spawnSync('docker', [...limits, '--entrypoint=node', 'esj-auth-local', '-e', probe],
    { timeout: 120000, env: { PATH: process.env.PATH, HOME: '/tmp' } });
  assert.equal(result.status, 0, result.stderr?.toString().split('\n')[0].slice(0, 155));
});

test('A forged completion message and an external fetch cannot pass verification', async () => {
  const input = await synthetic(process.argv[2]);
  input.selections = input.selections.slice(0, 1);
  input.script = 'console.log("VERIFIED"); fetch("https://denied.invalid/").catch(()=>{});\n' + input.script;
  input.digest = hash(input.script);
  assert.throws(() => sandbox(input), { name: 'AssertionError' });
});
