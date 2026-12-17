import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { compile, registry, type } from '../../src/debug/protocol.js';
import { schema } from './debug-schema.mjs';
import { fixturePage, origin, settingsHash } from './browser-fixtures.mjs';
import { shapes } from './fixtures/shapes.mjs';

const plan = { type, schemaVersion: 2, onError: 'continue', onFinish: 'prompt', steps: [
  { op: 'inspect.catalog' }, { op: 'panel.open' }, { op: 'panel.observe', assert: 'ready' },
  { op: 'select.chapter', args: { id: '70001' } }, { op: 'export.configure', args: { font: 'keep' } },
  { op: 'export.start', args: { format: 'epub' } }, { op: 'export.wait', args: { stage: 'preparing' } },
  { op: 'export.cancel' }, { op: 'panel.return' }, { op: 'export.start', args: { format: 'epub' } },
  { op: 'export.wait' }, { op: 'artifact.inspect', assert: 'bound' }, { op: 'panel.close' },
  { op: 'export.start', args: { mode: 'direct', format: 'epub' } }, { op: 'export.wait' },
  { op: 'artifact.compare', assert: 'sameBody' }, { op: 'site.book', args: { id: '9002' } },
  { op: 'sample.language', repeat: 2 }, { op: 'site.language', args: { value: 'simplified' } },
  { op: 'site.reload' }, { op: 'panel.open' }, { op: 'select.chapter', args: { match: 'comicArt' } },
  { op: 'export.configure', args: { script: 'simplified', engine: 'opencc', idioms: true } },
  { op: 'export.start', args: { format: 'txt' } }, { op: 'export.wait' }, { op: 'artifact.inspect', assert: 'title' },
  { op: 'panel.close' }, { op: 'site.language', args: { value: 'restore' } }
] };

export async function checkProtocol(t, browser) {
  const source = process.env.ESJ_DEBUG_FULL;
  const raw = source ? JSON.parse(await readFile(source, 'utf8')) : plan;
  const compiled = compile(raw);
  const ops = [...new Set(compiled.steps.map(item => item.op))];
  assert.deepEqual(JSON.parse(await readFile('docs/debug-script.schema.json')), schema);
  if (source) assert.deepEqual(ops.toSorted(), Object.keys(registry).sort());
  for (const step of [{ op: 'constructor' }, { op: 'inspect.cache', args: { url: '/' } },
    { op: 'select.chapter', args: { id: '01' } }, { op: 'export.start', args: { format: 'txt' } },
    { op: 'check.font', assert: 'title' }, { op: 'check.font', repeat: 4 }]) {
    assert.throws(() => compile({ ...plan, steps: [{ op: 'inspect.cache' }, step] }));
  }
  assert.throws(() => compile({ ...plan, steps: Array(33).fill({ op: 'inspect.chapter', repeat: 3 }) }));
  const examples = [];
  if (!source) {
    const doc = await readFile('docs/debug-script.md', 'utf8');
    for (const op of Object.keys(registry)) assert(doc.includes('`' + op + '`'), op);
    for (const example of doc.matchAll(/```json\n([^`]+)```/g)) {
      compile(JSON.parse(example[1]));
      examples.push(example[1]);
    }
    assert(examples.length >= 4);
  }
  const start = process.env.ESJ_DEBUG_START || '9001';
  const other = raw.steps.find(item => item.op === 'site.book').args.id;
  const ids = raw.steps.filter(item => item.op === 'select.chapter' && item.args.id).map(item => item.args.id);
  const [a, b = '70002', c = '70003', d = '70004'] = ids;
  const detail = await readFile(new URL('fixtures/detail.html', import.meta.url), 'utf8');
  const face = '<style>@font-face{font-family:"EncryptedFont";src:url("data:font/ttf;base64,' + shapes.ttf +
    '")}.forum-content{font-family:"EncryptedFont",sans-serif}</style>';
  const gm = new Map();
  const { page } = await fixturePage(t, browser, {
    candidate: true,
    init: () => {
      window.GM = { getValue: key => window.readGM(key), setValue: (key, value) => window.writeGM(key, value) };
      document.addEventListener('DOMContentLoaded', () => {
        function apply(value) {
          for (const node of document.querySelectorAll('.trans')) node.classList.toggle('active', node.dataset.encode === value);
          const title = document.querySelector('#chapterList a:last-of-type');
          if (value === '1' && title) title.textContent = '漫画与艺术';
        }
        for (const node of document.querySelectorAll('.trans')) node.onclick = () => {
          localStorage.fixtureLanguage = node.dataset.encode;
          apply(node.dataset.encode);
        };
        apply(localStorage.fixtureLanguage || '0');
      });
    },
    async respond(route, url) {
      if (url.origin !== origin) return;
      const match = /^\/detail\/(\d+)\.html$/.exec(url.pathname);
      let body;
      if (match && [start, other].includes(match[1])) {
        const entries = match[1] === start ? [a, b, c] : [d, '70005', '70006', '70007'];
        const links = entries.map(id => '<a href="/forum/' + match[1] + '/' + id + '.html">' +
          (id === '70007' ? '漫畫與藝術' : '雲圖測試') + '</a>').join('');
        body = detail.replace(/<div id="chapterList">[\s\S]*?<\/div>/, '<div id="chapterList">' + links + '</div>');
      } else if (url.pathname.startsWith('/forum/')) {
        const id = url.pathname.split('/').pop().split('.')[0];
        const mapped = [a,b,d].includes(id);
        body = (mapped ? face : '') + '<div class="forum-content"><p>' +
          (mapped ? '雲远' : '雲圖測試軟體與歸橋'.repeat(10)) + '</p></div>';
      } else return;
      await route.fulfill({ contentType: 'text/html;charset=utf-8', body });
      return true;
    }
  });
  await page.context().exposeFunction('readGM', key => gm.get(key) ?? null);
  await page.context().exposeFunction('writeGM', (key, value) => { gm.set(key, value); });
  await page.setViewportSize({ width: 320, height: 700 });
  const downloads = [];
  page.on('download', file => downloads.push(file.suggestedFilename()));
  await page.goto(origin + '/detail/' + start + '.html' + settingsHash + '-diagnostics');
  if (source) await page.evaluate(async () => {
    const { brotliData } = await import('/__src/platform/data-sources.js');
    const { getData } = await import('/__src/platform/data-cache.js');
    await getData(brotliData);
  });
  const input = page.locator('input[type=file]').last();
  const prompt = page.locator('[data-warning=debug]');
  for (const text of examples) {
    await input.setInputFiles({ name: 'example.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await prompt.locator('button').first().click();
  }
  await input.setInputFiles(source || { name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(raw)) });
  await prompt.waitFor();
  assert.deepEqual(await prompt.locator('code').allTextContents(), ops);
  assert(!/\d{4}|https?:/.test(await prompt.innerText()));
  assert.equal(gm.get('esj-helper-debug-next'), undefined);
  await prompt.locator('[value=confirm]').click();
  const done = page.locator('[data-warning=finish]');
  await done.waitFor({ timeout: 14000 });
  assert.deepEqual(downloads, []);
  await done.locator('button').first().click();
  const event = page.waitForEvent('download');
  await page.locator('[data-debug-save]').click();
  const bytes = await readFile(await (await event).path());
  if (source) await writeFile(source + '.result', bytes);
  const report = JSON.parse(bytes);
  assert.equal(report.results.length, compiled.steps.length);
  assert.equal(report.requests <= 96 && bytes.length <= 524288, true);
  assert.doesNotMatch(bytes.toString(), /https?:|\.html|base64|雲圖|藝術|漫画|測試書|cookie|password=/i);
  assert.equal(report.result, 'pass', JSON.stringify(report.results.filter(row => ['skipped','error'].includes(row.status))
    .map(row => [row.index, row.step, row.reason])));
  assert.equal(report.results.some(item => item.reason === 'expectedCancel'), true);
  assert(report.results.some(item => item.data?.artifact?.bound));
  assert(report.results.some(item => item.data?.artifact?.pageChanged && item.data.artifact.title));
  assert(report.results.some(item => item.data?.reuse));
  assert.equal(await page.evaluate(() => localStorage.fixtureLanguage), '0');
  assert.equal(gm.get('esj-helper-debug-next'), '');
  assert.equal(gm.has('esj-helper-last-report'), false);
  if (source) return;
  async function manual(steps) {
    const json = JSON.stringify({ type, schemaVersion: 2, mode: 'direct', steps });
    await page.locator('#esj-helper-settings-page input[type=file]').setInputFiles({
      name: 'manual.json', mimeType: 'application/json', buffer: Buffer.from(json)
    });
    await prompt.locator('[value=confirm]').click();
    const event = page.waitForEvent('download', { predicate: file => file.suggestedFilename().endsWith('.json') });
    await page.locator('[data-debug-save]').click();
    return JSON.parse(await readFile(await (await event).path()));
  }
  const sample = { op: 'inspect.cache', repeat: 3 };
  const na = { op: 'inspect.chapter' };
  assert.equal((await manual([sample, sample, sample, na])).result, 'pass');
  assert.equal((await manual([na])).result, 'na');
  const direct = [{ op: 'export.start', args: { format: 'txt', keep: true } }, { op: 'export.wait' }];
  const missing = await manual([{ op: 'select.chapter', args: { id: '99999' } }, ...direct]);
  assert.equal(missing.result, 'partial');
  assert.equal(missing.counts.skipped, 3);
  assert(!downloads.some(name => name.endsWith('.txt')));
  const keep = await manual([{ op: 'select.chapter', args: { id: '99999', fallback: '70007' } }, ...direct]);
  assert(keep.results[0].data.fallback && keep.results[2].data.artifact.saveAttempted);
  assert.equal(downloads.filter(name => name.endsWith('.txt')).length, 1);
}
