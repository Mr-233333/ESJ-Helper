import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metadata, prepareCandidateWorkspace, prepareStableHeader } from './build.mjs';

export function candidateRole(role = process.env.ESJ_ACCEPTANCE_CANDIDATE ?? 'alpha') {
  assert(['alpha', 'beta', 'stable'].includes(role), 'Unexpected candidate role');
  return role;
}

export function candidateFile(role = candidateRole()) {
  return candidateRole(role) === 'stable' ? 'ESJ-Helper.user.js' : 'ESJ-Helper.' + role + '.user.js';
}

export function candidatePath(root, role = candidateRole()) {
  if (role === 'stable') assert(process.env.ESJ_ACCEPTANCE_CANDIDATE_DIR &&
    realpathSync(process.env.ESJ_ACCEPTANCE_CANDIDATE_DIR) !== realpathSync(root),
  'Stable must use a freshly built candidate outside the checkout');
  return join(process.env.ESJ_ACCEPTANCE_CANDIDATE_DIR ?? root, candidateFile(role));
}

export function candidateIdentity(root, version, role = candidateRole()) {
  const bytes = readFileSync(candidatePath(root, role));
  assert.equal(metadata(bytes.toString()).version?.[0], version, 'Candidate version mismatch');
  return { file: candidateFile(role), version, sha256: createHash('sha256').update(bytes).digest('hex') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const role = candidateRole(process.env.ESJ_ACCEPTANCE_CANDIDATE ?? 'beta');
  assert(role !== 'alpha', 'Alpha uses the checked-in candidate');
  const dir = mkdtempSync(join(tmpdir(), 'esj-' + role + '-candidate-'));
  try {
    prepareCandidateWorkspace(root, dir, process.env.ESJ_ACCEPTANCE_BUILD_NODE_MODULES);
    if (role === 'stable') prepareStableHeader(dir);
    execFileSync('npm', ['run', role === 'stable' ? 'build' : 'build:beta'], {
      cwd: dir,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    console.log(dir);
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    console.error(`Could not build isolated ${role} candidate: ${error.message}`);
    process.exitCode = 1;
  }
}
