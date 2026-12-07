import { join } from 'node:path';
import { run } from 'node:test';
import { offlineCaseIds } from './cases.mjs';

export async function checkOffline(root, check) {
  const files = ['unit.test.mjs', 'browser.test.mjs'].map(file => join(root, 'tests', 'offline', file));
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
      await check(id, name, entry => {
        entry.durationMs = Math.round(data.details.duration_ms);
        if (data.skip || data.todo) throw new Error('Required offline test was skipped');
        if (type === 'test:fail') {
          const reason = data.details.error?.cause?.message ?? data.details.error?.message;
          throw new Error((reason ?? 'Offline test failed').slice(0, 1100));
        }
      });
    }
    const missing = offlineCaseIds.filter(id => !ids.has(id));
    if (missing.length) infrastructureErrors.push('Missing offline cases: ' + missing.join(', '));
    if (infrastructureErrors.length) throw new Error(infrastructureErrors.join('; '));
  });
}
