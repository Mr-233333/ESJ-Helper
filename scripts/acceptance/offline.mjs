import { join } from 'node:path';
import { run } from 'node:test';

export async function checkOffline(root, check) {
  const files = ['unit.test.mjs', 'browser.test.mjs'].map(file => join(root, 'tests', 'offline', file));
  const ids = new Set();
  const reservedIds = new Set(['O00', 'O98', 'O99']);
  await check('O99', 'Offline test runner completed without skipped or duplicate cases', async () => {
    const infrastructureErrors = [];
    for await (const { type, data } of run({ files, timeout: 30_000 })) {
      if (type !== 'test:pass' && type !== 'test:fail') continue;
      const match = /^(O\d{2}) (.+)$/.exec(data.name);
      if (!match || data.nesting !== 0 || reservedIds.has(match[1]) || ids.has(match[1])) {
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
    if (!ids.size || infrastructureErrors.length) {
      throw new Error(infrastructureErrors.join('; ') || 'No offline test results were produced');
    }
  });
}
