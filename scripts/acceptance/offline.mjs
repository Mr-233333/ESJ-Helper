import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from 'node:test';
import { offlineCaseIds, qualityCases } from './cases.mjs';
import { checkEpubCompliance } from './epubcheck.mjs';

export async function checkOffline(root, check) {
  const directory = await mkdtemp(join(tmpdir(), 'esj-offline-quality-'));
  const file = join(directory, 'offline.epub');
  const measurements = join(directory, 'packing.json');
  const previousMeasurements = process.env.ESJ_OFFLINE_PACKING_REPORT;
  const previous = process.env.ESJ_OFFLINE_QUALITY_EPUB;
  try {
    process.env.ESJ_OFFLINE_QUALITY_EPUB = file;
    process.env.ESJ_OFFLINE_PACKING_REPORT = measurements;
    await check('O96', 'Acceptance harness contracts', async () => {
      for await (const { type, data } of run({ files: [join(root, 'tests/acceptance/harness.test.mjs')], timeout: 10_000 })) {
        if (type === 'test:fail') throw new Error('Acceptance harness test failed: ' + data.name);
        if (type === 'test:pass' && (data.skip || data.todo)) throw new Error('Acceptance harness test did not run: ' + data.name);
      }
    });
    await runOfflineCases(root, check, measurements);
    await check('Q01', qualityCases.Q01, entry => checkEpubCompliance(file, entry));
  } finally {
    if (previous === undefined) delete process.env.ESJ_OFFLINE_QUALITY_EPUB;
    else process.env.ESJ_OFFLINE_QUALITY_EPUB = previous;
    if (previousMeasurements === undefined) delete process.env.ESJ_OFFLINE_PACKING_REPORT;
    else process.env.ESJ_OFFLINE_PACKING_REPORT = previousMeasurements;
    await rm(directory, { recursive: true, force: true });
  }
}

async function runOfflineCases(root, check, measurements) {
  const files = ['unit.test.mjs', 'browser.test.mjs', 'packing.test.mjs', 'download-task.test.mjs', 'special.test.mjs', 'data.test.mjs', 'derived.test.mjs'].map(file => join(root, 'tests', 'offline', file));
  const ids = new Set();
  await check('O99', 'All expected offline cases ran exactly once without skips', async () => {
    const infrastructureErrors = [];
    for await (const { type, data } of run({ files, timeout: 30_000 })) {
      if (type !== 'test:pass' && type !== 'test:fail') continue;
      const match = /^(O\d{2}) (.+)$/.exec(data.name);
      if (!match || data.nesting !== 0 || !offlineCaseIds.includes(match[1]) || ids.has(match[1])) {
        const reason = data.details.error?.cause?.message ?? data.details.error?.message;
        infrastructureErrors.push(data.name + (reason ? ': ' + reason.split('\n')[0] : ''));
        continue;
      }
      const [, id, name] = match;
      ids.add(id);
      await check(id, name, async entry => {
        entry.durationMs = Math.round(data.details.duration_ms);
        if (data.skip || data.todo) throw new Error('Required offline test was skipped');
        if (type === 'test:fail') {
          const reason = data.details.error?.cause?.message ?? data.details.error?.message;
          throw new Error((reason ?? 'Offline test failed').slice(0, 1100));
        }
        if (id === 'O12') entry.details = JSON.parse(await readFile(process.env.ESJ_OFFLINE_QUALITY_EPUB + '.j1.json', 'utf8'));
        if (id === 'O29') entry.details = JSON.parse(await readFile(measurements, 'utf8'));
      });
    }
    const missing = offlineCaseIds.filter(id => !ids.has(id));
    if (missing.length) infrastructureErrors.push('Missing offline cases: ' + missing.join(', '));
    if (infrastructureErrors.length) throw new Error(infrastructureErrors.join('; '));
  });
}
