import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { epubcheck, java, sha256File, toolsDirectory } from './quality-tools.mjs';

assert(process.platform === 'linux' && process.arch === 'x64', 'Use the pinned Linux x64 quality tools');
const cache = join(toolsDirectory, 'archives');
await mkdir(cache, { recursive: true });

for (const tool of [epubcheck, java]) {
  const archive = join(cache, tool.archive);
  const exists = await access(archive).then(() => true, () => false);
  if (!exists) {
    const pending = archive + '.download';
    try {
      execFileSync('curl', ['--fail', '--silent', '--show-error', '--location', '--retry', '2',
        '--max-time', '120', '--output', pending, tool.url], { stdio: 'inherit' });
      assert(await sha256File(pending) === tool.sha256, 'Downloaded archive SHA-256 differs: ' + tool.archive);
      await rename(pending, archive);
    } finally {
      await rm(pending, { force: true });
    }
  }
  assert(await sha256File(archive) === tool.sha256, 'Cached archive SHA-256 differs: ' + tool.archive);
  const directory = join(toolsDirectory, tool.directory);
  await rm(directory, { recursive: true, force: true });
  if (tool === java) execFileSync('tar', ['-xzf', archive, '-C', toolsDirectory]);
  else execFileSync('unzip', ['-q', archive, '-d', toolsDirectory]);
}

const javaBinary = join(toolsDirectory, java.directory, 'bin', 'java');
const runtime = execFileSync(javaBinary, ['--version'], { encoding: 'utf8' });
assert(runtime.includes(java.version.replace(' ', '-')), 'Unexpected Java runtime version');
const version = execFileSync(javaBinary, ['-jar', join(toolsDirectory, epubcheck.directory, 'epubcheck.jar'),
  '--version'], { encoding: 'utf8' });
assert(version.trim() === 'EPUBCheck v' + epubcheck.version, 'Unexpected EPUBCheck version');
console.log(epubcheck.version, java.version);
