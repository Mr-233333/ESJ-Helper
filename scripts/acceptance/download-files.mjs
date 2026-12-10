import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

export function openEpub(file) {
  const entries = execFileSync('unzip', ['-Z1', file], { encoding: 'utf8' }).trimEnd().split('\n');
  assert.equal(new Set(entries).size, entries.length, 'EPUB contains duplicate archive members');
  const cache = new Map();
  const entry = name => {
    assert.ok(entries.includes(name), 'Missing archive member: ' + name);
    // Reserialized chapter illustrations can exceed unzip's default 1 MiB output buffer.
    if (!cache.has(name)) cache.set(name, execFileSync('unzip', ['-p', file, name], { maxBuffer: 32 * 1024 * 1024 }));
    return cache.get(name);
  };
  assert.equal(entries[0], 'mimetype');
  assert.equal(entry('mimetype').toString(), 'application/epub+zip');
  return { entries, entry, xml: name => entry('OEBPS/' + name).toString() };
}

export async function readBomTxt(file) {
  const bytes = await readFile(file);
  assert(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), 'TXT lacks the UTF-8 BOM');
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(3));
}

export function assertTxtChapterOrder(text, titles) {
  const [head, ...parts] = text.split(/\n={40}\n\n/);
  assert(parts.length === 1 && head.split('\n').includes('共 ' + titles.length + ' 章'),
    'TXT header does not declare the selected chapter count');
  const chapters = parts[0].split('\n\n\n');
  assert(chapters.length === titles.length && chapters.every((chapter, index) => chapter.startsWith(titles[index] + '\n\n')),
    'TXT has a missing, extra or out-of-order chapter');
  for (const chapter of chapters) {
    const body = chapter.slice(chapter.indexOf('\n\n') + 2);
    assert((body.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 100 && !body.includes('[抓取失败:'),
      'A TXT chapter is empty or contains a failure placeholder');
  }
  return chapters.length;
}
