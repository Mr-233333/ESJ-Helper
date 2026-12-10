import assert from 'node:assert/strict';
import { assertCases } from './report-contract.mjs';
import { stableOfflineCases, stableOnlineCases, stablePostReleaseCases } from './stable-cases.mjs';

export function deferredReleaseChecks() {
  return Object.entries(stablePostReleaseCases).map(([id, name]) => ({
    id, name, required: true, durationMs: 0, status: 'SKIP', reason: 'Only executable after publication',
  }));
}

export function validateStableChecks(checks, phase) {
  const expected = phase === 'offline' ? Object.keys(stableOfflineCases).filter(id => id !== 'SP04')
    : phase === 'online' ? Object.keys(stableOnlineCases) : Object.keys(stableOfflineCases);
  assert(Array.isArray(checks), 'Stable stage did not produce its required checks');
  assertCases(expected, checks);
  for (const row of checks) assert.equal(row.required, true, 'Stable check marked advisory: ' + row.id);
  if (phase !== 'online') return;
  for (const [id, expectedQuality] of [['SL02', ['Q02']], ['SL03', ['Q03', 'Q04', 'Q05']]]) {
    const row = checks.find(check => check.id === id);
    if (row.status !== 'PASS') continue;
    const quality = row.details.quality;
    assert.deepEqual(quality.map(check => check.id).sort(), expectedQuality);
    assert(quality.every(check => check.required === true && check.status === 'PASS'));
    if (id === 'SL03') {
      const epub = quality.find(check => check.id === 'Q05').details;
      assert.deepEqual(epub.counts, { fatal: 0, error: 0, warning: 0 });
      assert.equal(quality.find(check => check.id === 'Q03').details.coverStatus, 'included');
    }
  }
}
