import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metadata, prepareStableHeader } from './build.mjs';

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
    cpSync(join(root, 'src'), join(dir, 'src'), { recursive: true });
    cpSync(join(root, 'LICENSE'), join(dir, 'LICENSE'));
    mkdirSync(join(dir, 'scripts'));
    cpSync(join(root, 'scripts/build.mjs'), join(dir, 'scripts/build.mjs'));
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
    if (role === 'stable') {
      for (const input of ['package.json', 'scripts/update-badges.mjs', 'scripts/badges', 'assets/badges']) {
        cpSync(join(root, input), join(dir, input), { recursive: true });
      }
      prepareStableHeader(dir);
      execFileSync('npm', ['run', 'build'], { cwd: dir });
    } else {
      execFileSync(process.execPath, [join(dir, 'scripts/build.mjs'), '--beta']);
    }
    console.log(dir);
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}
