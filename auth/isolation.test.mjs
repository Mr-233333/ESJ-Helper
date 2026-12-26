// Run before enabling the Environment. No storageState, credentials or site responses.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { hash } from './identity.mjs';
import { sandbox, limits } from './run.mjs';
import { synthetic } from './fixture.mjs';

test('Unprivileged verifier has no runner files, session, network, CI outputs or writable image', () => {
  const probe = `
    const fs = require('node:fs'), assert = require('node:assert/strict');
    for (const key of Object.keys(process.env)) assert(!/GITHUB|ESJ_TEST|TOKEN|SECRET|ACTIONS/.test(key));
    for (const path of ['/github','/workspace','/var/run/docker.sock','/audit/.git']) assert(!fs.existsSync(path));
    assert(process.getuid() !== 0);
    assert.throws(() => fs.writeFileSync('/audit/leak','fixture'));
    assert.deepEqual(Object.keys(require('node:os').networkInterfaces()),['lo']);
    assert(!fs.existsSync('/audit/candidate.bin'));
  `;
  const result = spawnSync('docker', [...limits, '--entrypoint=node', 'esj-auth-local', '-e', probe],
    { timeout: 120000, env: { PATH: process.env.PATH, HOME: '/tmp' } });
  assert.equal(result.status, 0, result.stderr?.toString().split('\n')[0].slice(0, 155));
});

test('A forged completion message and an external fetch cannot pass verification', async () => {
  const input = await synthetic(process.argv[2]);
  input.selections = input.selections.slice(0, 1);
  input.script = 'console.log("VERIFIED"); fetch("https://denied.invalid/").catch(()=>{});\n' + input.script;
  input.digest = hash(input.script);
  assert.throws(() => sandbox(input), { name: 'AssertionError' });
});

test('A mismatched body title cannot pass with the right numeric catalog label', async () => {
  const input = await synthetic(process.argv[2]);
  input.selections = input.selections.slice(0, 1);
  input.selections[0].entries[0].heading = '錯誤章名';
  assert.throws(() => sandbox(input), { name:'AssertionError' });
});

test('Replay synthetic catalog markup, ordinary TXT, image-only pages and both binding outcomes offline', async () => {
  const input = await synthetic(process.argv[2]);
  const [saint, mapped] = input.selections;
  const url = 'https://images.novelpia.com/fixture/tiny.png';
  input.images = [{ url, mime: 'image/png', payload:
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVQI12P8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==' }];
  const body = '<div class="forum-content"><p>獨立測試正文包含普通文字，旁邊沒有任何外部資源。</p></div>';
  const href = '/forum/1747656708/527636.html';
  const image = '/forum/1711139277/268402.html';
  const prefix = { ...mapped, ids: ['527636', ...mapped.ids], checks: [{ text: 'inspect' }, ...mapped.checks],
    entries: [{ title: '普通', href, path: [] }, { ...mapped.entries[0], path: [] }] };
  input.chapters[image] = '<div class="forum-content"><p><img src="' + url + '"></p></div>';
  input.chapters[href] = body.replace('<p>', '<span style="font-family:EncryptedFont,sans-serif"> </span><p>');
  input.selections = [saint, { ...saint, script: 'simplified', format: 'txt' }, prefix,
    { ...saint, book: '1711139277', ids: ['268402'], checks: [{ text: 'unknown' }],
      entries: [{ title: '圖', path: [], href: image, images: [url] }] }];
  const stats = sandbox(input);
  assert.equal(stats.inspection, 'NORMAL');
  assert.equal(stats.images, 1);
  input.selections = [prefix];
  prefix.entries[0].dangling = true;
  input.chapters[href] = body.replace('<p>', '<p style="font-family:EncryptedFont,sans-serif">');
  assert.equal(sandbox(input).inspection, 'MISSING_SOURCE');
});
