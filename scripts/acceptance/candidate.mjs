import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metadata } from './build.mjs';

export function candidateRole(role = process.env.ESJ_ACCEPTANCE_CANDIDATE ?? 'alpha') {
  assert(['alpha', 'beta'].includes(role), 'Candidate must be alpha or beta');
  return role;
}

export function candidateFile(role = candidateRole()) {
  return 'ESJ-Helper.' + candidateRole(role) + '.user.js';
}

export function candidatePath(root, role = candidateRole()) {
  return join(process.env.ESJ_ACCEPTANCE_CANDIDATE_DIR ?? root, candidateFile(role));
}

export function candidateIdentity(root, version, role = candidateRole()) {
  const bytes = readFileSync(candidatePath(root, role));
  assert.equal(metadata(bytes.toString()).version?.[0], version, 'Candidate version mismatch');
  return { file: candidateFile(role), version, sha256: createHash('sha256').update(bytes).digest('hex') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'esj-beta-candidate-'));
  cpSync(join(root, 'src'), join(dir, 'src'), { recursive: true });
  mkdirSync(join(dir, 'scripts'));
  cpSync(join(root, 'scripts/build.mjs'), join(dir, 'scripts/build.mjs'));
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  execFileSync(process.execPath, [join(dir, 'scripts/build.mjs'), '--beta']);
  console.log(dir);
}
