import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { acceptanceCases, advisoryCaseIds, allCaseIds, missingCases } from './cases.mjs';

export const schemaVersion = 8;
export function conclusion(entries) {
  const required = entries.filter(entry => entry.required);
  if (required.some(entry => entry.status === 'FAIL')) return 'FAIL';
  if (required.some(entry => entry.status === 'BLOCKED')) return 'BLOCKED';
  if (required.length && required.every(entry => entry.status === 'PASS')) return 'PASS';
  return 'SKIP';
}

export const statuses = ['PASS', 'FAIL', 'BLOCKED', 'SKIP'];

export function assertCases(expected, entries) {
  const inconsistent = missingCases(expected, entries);
  assert.equal(inconsistent.length, 0, 'Missing or duplicate cases: ' + inconsistent.join(', '));
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length, 'Duplicate check identifiers');
  for (const entry of entries) {
    assert(statuses.includes(entry.status) && Number.isFinite(entry.durationMs) && entry.durationMs >= 0 &&
      typeof entry.required === 'boolean', 'Invalid check result: ' + entry.id);
    if (expected.includes(entry.id)) {
      assert.equal(entry.required, !advisoryCaseIds.includes(entry.id), 'Case required flag changed: ' + entry.id);
    } else {
      assert(!allCaseIds.includes(entry.id), 'Unexpected core case in this report: ' + entry.id);
    }
  }
}

export function validateReport(part, { mode, git, versions, platform }) {
  assert(part?.schemaVersion === schemaVersion && part.mode === mode &&
    part.git?.sha === git.sha && part.git.branch === git.branch, 'Report schema, mode, branch or commit mismatch');
  if (platform) assert.equal(part.environment?.executionPlatform, platform, 'Report platform mismatch');
  assert.deepEqual(part.versions, versions, 'Job used different version declarations');
  assert(Array.isArray(part.checks) && Number.isFinite(part.durationMs) && part.durationMs >= 0 &&
    Date.parse(part.finishedAt) >= Date.parse(part.startedAt), 'Job report lacks checks or elapsed time');
  assertCases(acceptanceCases[mode], part.checks);
  const status = conclusion(part.checks);
  assert.equal(part.conclusion, status, 'Job conclusion does not match its checks');
  return status;
}

export function validateCandidate(candidate, version, sha, required, role = 'alpha') {
  if (required) assert(candidate, 'Missing identity of the tested candidate');
  if (candidate) {
    const file = role === 'stable' ? 'ESJ-Helper.user.js' : 'ESJ-Helper.' + role + '.user.js';
    assert(candidate.file === file && candidate.version === version, 'Online candidate version or file mismatch');
    assert(/^[a-f0-9]{64}$/.test(sha) && candidate.sha256 === sha, 'Online candidate SHA-256 differs from the expected build');
  }
}

export function circleRunFingerprint({ pipelineId, workflowId, jobNumber }) {
  const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  if (!id.test(pipelineId ?? '') || !id.test(workflowId ?? '') || !Number.isSafeInteger(jobNumber) || jobNumber <= 0) return null;
  return createHash('sha256').update(JSON.stringify([pipelineId, workflowId, jobNumber])).digest('hex');
}

export function validateCircleRun(part, fingerprint) {
  assert(/^[a-f0-9]{64}$/.test(fingerprint ?? '') && part.circleRun?.fingerprint === fingerprint,
    'CircleCI artifact run identity mismatch');
}
