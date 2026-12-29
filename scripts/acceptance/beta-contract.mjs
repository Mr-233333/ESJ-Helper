import assert from 'node:assert/strict';
import { guestCaseIds } from './cases.mjs';
import { betaOfflineCases } from './beta-offline-cases.mjs';
import { betaOnlineIds, betaSamples } from './beta-online-cases.mjs';
import { assertCases, conclusion, schemaVersion, validateCandidate, validateReport } from './report-contract.mjs';
import { validateStableChecks } from './stable-contract.mjs';

export function validateBetaBundle(bundle, { mode, git, versions, role, platform, sha }) {
  assert(bundle?.schemaVersion === schemaVersion && bundle.level === 'beta' && bundle.mode === mode &&
    bundle.environment?.executionPlatform === platform, 'Beta report schema, mode or platform mismatch');
  assert.deepEqual(bundle.git, git, 'Beta report branch or commit mismatch');
  assert.deepEqual(bundle.versions, versions, 'Beta version declarations mismatch');
  assert.equal(bundle.candidateRole, role);
  validateCandidate(bundle.candidate, versions[role], sha, true, role);
  const { alpha, extended } = bundle;
  const online = mode === 'online';
  if (!online) validateReport(alpha, { mode:'offline-only', git, versions, platform });
  const required = !online ? Object.keys(betaOfflineCases) : role === 'stable'
    ? [...betaOnlineIds, ...betaSamples.map(sample => sample.access + 'UI')] : guestCaseIds;
  assertCases(required, extended.checks);
  for (const check of extended.checks) assert.equal(check.required, true, 'Beta check marked advisory: ' + check.id);
  if (online) {
    assert.equal(extended.schemaVersion, schemaVersion);
    assert.deepEqual(extended.git, git);
    assert.deepEqual(extended.versions, versions);
    assert.equal(extended.environment.executionPlatform, platform);
    assert.equal(extended.candidateRole, role);
    validateCandidate(extended.candidate, versions[role], sha, extended.conclusion === 'PASS', role);
    if (role !== 'stable') {
      const epub = extended.checks.find(row => row.id === 'Q05');
      if (epub.status === 'PASS') assert.deepEqual(epub.details.counts, { fatal:0, error:0, warning:0 });
    } else for (const job of betaSamples.flatMap(book => book.exports)) {
      const entry = extended.checks.find(row => row.id === job.id);
      if (entry.status !== 'PASS') continue;
      const epub = job.format === 'epub';
      const quality = entry.details.quality;
      assert.deepEqual(quality.map(row => row.id).sort(), epub ? ['Q03', 'Q04', 'Q05'] : ['Q02']);
      assert(quality.every(row => row.required === true && row.status === 'PASS'));
      if (epub) assert.deepEqual(quality.find(row => row.id === 'Q05').details.counts, { fatal: 0, error: 0, warning: 0 });
    }
  } else {
    for (const row of extended.checks.filter(check => check.status === 'PASS')) {
      const expected = ['BO01', 'BO04'].includes(row.id) ? 1 : 2;
      const epubs = extended.measurements.filter(exported => exported.id === row.id && exported.format === 'epub');
      assert.equal(epubs.length, expected, 'Missing stress EPUBs for ' + row.id);
      for (const file of epubs) assert.deepEqual(file.epubcheck.counts, { fatal: 0, error: 0, warning: 0 });
    }
  }
  assert.equal(extended.conclusion, conclusion(extended.checks), 'Beta extended conclusion disagrees with checks');
  const stable = role === 'stable' ? bundle.stable?.checks : [];
  if (role === 'stable') validateStableChecks(stable, mode);
  const status = conclusion([...(online ? [] : alpha.checks), ...extended.checks, ...stable]);
  assert.equal(bundle.conclusion, status, 'Beta bundle conclusion disagrees with checks');
  return status;
}
