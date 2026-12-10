import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { Script } from 'node:vm';
import { stableVersion } from './stable-baselines.mjs';

const required = {
  match: ['*://www.esjzone.one/*', '*://esjzone.one/*', '*://www.esjzone.cc/*', '*://esjzone.cc/*'],
  grant: ['GM_xmlhttpRequest', 'GM.xmlHttpRequest', 'GM_getValue', 'GM_setValue', 'GM.getValue', 'GM.setValue', 'unsafeWindow'],
  connect: ['*'],
  'run-at': ['document-start'],
  noframes: [''],
};
const modes = {
  stable: ['build', 'ESJ-Helper.user.js'],
  alpha: ['build:alpha', 'ESJ-Helper.alpha.user.js'],
  beta: ['build:beta', 'ESJ-Helper.beta.user.js'],
};

export function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

export function metadata(source) {
  const sections = [...source.matchAll(/^\/\/ ==\/?UserScript==[^\S\r\n]*\r?$/gm)];
  assert(sections.length === 2 && sections[0].index === 0 &&
    sections[0][0].trimEnd() === '// ==UserScript==' && sections[1][0].trimEnd() === '// ==/UserScript==',
  'Expected exactly one opening and closing userscript header');
  const fields = Object.create(null);
  for (const line of source.slice(sections[0][0].length, sections[1].index).trim().split(/\r?\n/)) {
    const match = /^\/\/\s+@([\w:-]+)(?:[ \t]+(.*))?$/.exec(line.trimEnd());
    assert(match, 'Malformed userscript metadata line');
    (fields[match[1]] ??= []).push(match[2]?.trim() ?? '');
  }
  return fields;
}

export function declaredVersions(root) {
  const header = readFileSync(join(root, 'src/userscript-header.txt'), 'utf8');
  const builder = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
  const prerelease = /const prereleaseVersions = \{\s*'--alpha':\s*'([^']+)',\s*'--beta':\s*'([^']+)'\s*\}/.exec(builder);
  const stable = process.env.ESJ_ACCEPTANCE_CANDIDATE === 'stable' ? stableVersion : metadata(header).version?.[0];
  return { stable, alpha: prerelease?.[1], beta: prerelease?.[2] };
}

export function prepareStableHeader(copy) {
  const file = join(copy, 'src/userscript-header.txt');
  const source = readFileSync(file, 'utf8');
  assert.equal(metadata(source).version?.length, 1, 'Expected one stable version declaration');
  writeFileSync(file, source.replace(/^(\/\/ @version[ \t]+)\S+$/m, (_, prefix) => prefix + stableVersion));
}

function checkMetadata(fields) {
  for (const key of ['name', 'namespace', 'version', 'description', 'license', 'homepageURL', 'supportURL']) {
    assert(fields[key]?.length === 1 && fields[key][0], `Expected one nonempty @${key}`);
  }
  for (const [key, values] of Object.entries(required)) {
    assert.deepEqual(fields[key]?.toSorted(), values.toSorted(), `Unexpected @${key} values`);
  }
  for (const key of ['require', 'resource']) assert(!fields[key], `Standalone script must not declare @${key}`);
}

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function snapshot(root, directory = '', files = new Map()) {
  for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
    if (!directory && entry.name === 'node_modules') continue;
    const name = join(directory, entry.name);
    const path = join(root, name);
    if (entry.isDirectory()) snapshot(root, name, files);
    else {
      assert(entry.isFile(), `Unexpected non-file output: ${name}`);
      files.set(name, `${statSync(path).mode & 0o777}:${digest(readFileSync(path))}`);
    }
  }
  return files;
}

function unchanged(before, after, allowed = []) {
  const changes = [...new Set([...before.keys(), ...after.keys()])]
    .filter(path => !allowed.includes(path) && before.get(path) !== after.get(path));
  assert(changes.length === 0, `Unexpected workspace changes: ${changes.join(', ')}`);
}

function run(root, command, args, timeout = 45_000) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', timeout });
  if (result.error) throw result.error;
  assert(result.status === 0, `${command} ${args.join(' ')} exited with ${result.status ?? result.signal}\n${result.stderr.trim().slice(-1600)}`);
  return result.stdout.trim();
}

function copyInputs(root, target, inputs) {
  for (const file of inputs) {
    const path = join(target, file);
    mkdirSync(dirname(path), { recursive: true });
    cpSync(join(root, file), path);
  }
}

function inspectArtifact(path, version, fields, esbuild) {
  const bytes = readFileSync(path);
  const code = bytes.toString('utf8');
  assert(Buffer.from(code).equals(bytes), 'Build output is not valid UTF-8');
  assert.deepEqual({ ...metadata(code) }, { ...fields, version: [version] }, 'Built metadata differs from the source header');
  assert(code.includes('\n(function () {\n\'use strict\';\n') && code.trimEnd().endsWith('})();'),
    'Expected a scoped strict-mode userscript wrapper');
  new Script(code);
  // Match the granted injection signature documented for Safari Userscripts 4.x.
  new Function('{GM, GM_info, GM_xmlhttpRequest, GM_getValue, GM_setValue}', code);
  const standalone = esbuild.buildSync({
    stdin: { contents: code },
    platform: 'browser',
    bundle: true,
    external: ['*'],
    logLevel: 'silent',
    write: false,
    metafile: true,
  });
  assert(standalone.outputFiles.length === 1 &&
    Object.values(standalone.metafile.outputs).every(output => output.imports.length === 0),
  'Built userscript contains external module references');

  const gear = /<p class="version">ESJ Helper V\$\{([$\w]+)\}<\/p>/.exec(code);
  const settings = /data-label="installed"><\/span> <strong>V\$\{([$\w]+)\}<\/strong>/.exec(code);
  assert(gear && settings && gear[1] === settings[1], 'Expected one shared version binding in the gear and settings templates');
  const binding = gear[1].replaceAll('$', '\\$');
  const definitions = [...code.matchAll(new RegExp(`(?:\\b(?:var|let|const) |,)${binding}="([^"]+)"(?=[,;])`, 'g'))];
  assert.deepEqual(definitions.map(match => match[1]), [version], 'Internal version binding does not match @version');
  return { file: basename(path), version, bytes: bytes.length, sha256: digest(bytes) };
}

export async function checkBuilds(root, work, report, check) {
  const inputs = [...new Set(git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0'))]
    .filter(file => file && existsSync(join(root, file)));
  const syntax = await check('A01', 'JavaScript source syntax', () => {
    for (const file of inputs.filter(path => /\.(?:mjs|cjs|js)$/.test(path))) {
      run(root, process.execPath, ['--check', join(root, file)], 10_000);
    }
  });
  let fields;
  const declarations = await check('A02', 'Source versions, metadata and build constraints', () => {
    fields = metadata(readFileSync(join(root, 'src/userscript-header.txt'), 'utf8'));
    checkMetadata(fields);
    for (const mode of Object.keys(modes)) {
      const suffix = mode === 'stable' ? '' : `-${mode}\\.[1-9]\\d*`;
      assert(new RegExp(`^\\d+\\.\\d+\\.\\d+${suffix}$`).test(report.versions[mode]), `Invalid ${mode} version`);
    }
    const builder = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
    for (const contract of [/\btarget:\s*'es2020'/, /\bplatform:\s*'browser'/, /\bformat:\s*'iife'/,
      /\bminify:\s*true/, /\bmetafile:\s*true/]) {
      assert(contract.test(builder), `Missing build constraint: ${contract}`);
    }
  });
  const environment = await check('A03', 'Pinned Node.js and npm', () => {
    const pinned = readFileSync(join(root, '.node-version'), 'utf8').trim();
    assert.equal(process.versions.node, pinned, 'Unexpected Node.js version');
    report.environment.npm = run(root, 'npm', ['--version']);
    assert.equal(report.environment.npm, '11.6.2', 'Use the npm bundled with Node.js 24.11.1');
  });

  const rounds = [];
  for (const round of [1, 2]) {
    const target = join(work, `build-${round}`);
    const ready = await check(`A1${round}`, `Clean lockfile install (build ${round})`, environment && (() => {
      copyInputs(root, target, inputs);
      if (process.env.ESJ_ACCEPTANCE_CANDIDATE === 'stable') prepareStableHeader(target);
      const before = snapshot(target);
      run(target, 'npm', ['ci', '--include=dev', '--no-audit', '--no-fund'], 60_000);
      unchanged(before, snapshot(target));
      const lock = JSON.parse(readFileSync(join(target, 'package-lock.json'), 'utf8'));
      report.environment.lockfileSha256 = digest(readFileSync(join(target, 'package-lock.json')));
      report.environment.dependencies = {};
      for (const name of Object.keys(lock.packages[''].devDependencies)) {
        const installed = JSON.parse(readFileSync(join(target, 'node_modules', name, 'package.json'), 'utf8')).version;
        assert.equal(installed, lock.packages[`node_modules/${name}`].version, `Unexpected ${name} version`);
        report.environment.dependencies[name] = installed;
      }
    }));
    const artifacts = {};
    rounds.push(artifacts);
    for (const [index, [mode, [command, file]]] of Object.entries(modes).entries()) {
      await check(`A${round + 1}${index + 1}`, `${mode} build, artifact checks and file isolation (build ${round})`,
        syntax && declarations && ready && (() => {
          const path = join(target, file);
          rmSync(path, { force: true });
          const badge = 'assets/badges/version.png';
          if (mode === 'stable') rmSync(join(target, badge), { force: true });
          const before = snapshot(target);
          run(target, 'npm', ['run', command]);
          unchanged(before, snapshot(target), mode === 'stable' ? [file, badge] : [file]);
          const esbuild = createRequire(join(target, 'package.json'))('esbuild');
          artifacts[mode] = inspectArtifact(path, report.versions[mode], fields, esbuild);
          if (mode === 'stable') artifacts.badge = { file: badge, sha256: digest(readFileSync(join(target, badge))) };
        }));
    }
  }
  report.artifacts = rounds[0];
  const candidate = report.artifacts.alpha;
  await check('A41', 'Checked-in Alpha candidate matches a clean rebuild (SHA-256)', candidate && (entry => {
    entry.details = { file: candidate.file, version: candidate.version, rebuiltSha256: candidate.sha256 };
    git(root, 'ls-files', '--error-unmatch', candidate.file);
    const committedCopy = readFileSync(join(root, candidate.file));
    entry.details.candidateSha256 = digest(committedCopy);
    assert(entry.details.candidateSha256 === candidate.sha256, 'Alpha candidate and rebuilt SHA-256 differ');
  }));
  await check('A40', 'Two clean builds produce byte-identical artifacts',
    Object.values(rounds).every(round => Object.keys(round).length === 4) && (() => {
      assert.deepEqual(rounds[0], rounds[1], 'Build hashes differ across clean workspaces');
    }));
}
