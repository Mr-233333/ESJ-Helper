import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const prereleaseVersions = { '--alpha': '2.6.2-alpha.3', '--beta': '2.6.1-beta.2' };
const prereleaseVersion = args.length === 1 && Object.hasOwn(prereleaseVersions, args[0]) ? prereleaseVersions[args[0]] : null;
if (args.length && !prereleaseVersion) throw new Error('Usage: node scripts/build.mjs [--alpha|--beta]');

let header = (await readFile(new URL('../src/userscript-header.txt', import.meta.url), 'utf8')).trimEnd();
const versionLine = /^(\/\/ @version[ \t]+)(\S+)$/m;
const stableVersion = header.match(versionLine)?.[2];
if (!stableVersion || !header.startsWith('// ==UserScript==\n')) throw new Error('Invalid userscript header');

const version = prereleaseVersion ?? stableVersion;
if (prereleaseVersion) header = header.replace(versionLine, (_, prefix) => prefix + version);
const outfile = prereleaseVersion ? `ESJ-Helper.${args[0].slice(2)}.user.js` : 'ESJ-Helper.user.js';

const fflateLicense = await readFile(new URL('../node_modules/fflate/LICENSE', import.meta.url), 'utf8');
const fflate = JSON.parse(await readFile(new URL('../node_modules/fflate/package.json', import.meta.url), 'utf8'));
if (fflate.version !== '0.8.3' || fflate.license !== 'MIT' ||
    createHash('sha256').update(fflateLicense).digest('hex') !== '0a1df3a083d0c010560aa342e87959c8c1070e6fd54545741f083f22d0c8b551') {
  throw new Error('The pinned fflate license changed. Review the combined notices before building.');
}
const upstreamTerms = fflateLicense.slice(fflateLicense.indexOf('Permission is hereby granted')).replace(/\s+/g, ' ').trim();
const upstreamCopyright = fflateLicense.match(/^Copyright .+$/m)[0];
const repoLicense = await readFile(new URL('../LICENSE', import.meta.url), 'utf8');
const combinedNotices = [header.replace(/^ \* ?/gm, ''), repoLicense.split('Third-party dependency: opencc-js')[0]];
for (const notice of combinedNotices) {
  if (!notice.includes('Copyright (c) 2014 Jameson Little') || !notice.includes('Copyright 2013 Google Inc.') ||
      !notice.includes('brotli.js 1.3.3')) throw new Error('Missing bundled Brotli notices');
  if (!notice.includes(upstreamCopyright) || !notice.includes('Copyright (c) 2026 kaimenzzz') ||
      notice.replace(/\s+/g, ' ').split(upstreamTerms).length !== 2) {
    throw new Error('Expected one complete combined MIT notice for the original script and fflate');
  }
}

async function workerSource(module) {
  const result = await build({
    absWorkingDir: root, entryPoints: ['src/export/epub/' + module + '.js'],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2020', minify: true, write: false
  });
  const source = result.outputFiles[0].text;
  new Script(source);
  return JSON.stringify(source);
}
const apache = repoLicense.match(/```\s*(Apache License[\s\S]+?END OF TERMS AND CONDITIONS)\s*```/)?.[1];
if (!apache?.includes('END OF TERMS AND CONDITIONS')) throw new Error('Missing Apache-2.0 license');
header += '\n/* Brotli decoder — Apache License 2.0\n' + apache + '\n*/';
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/main.js'],
  outfile,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2020',
  charset: 'utf8',
  minify: true,
  // Keep strict mode inside our own scope when a userscript manager wraps the file.
  banner: { js: header + "\n\n(function () {\n'use strict';" },
  footer: { js: '})();' },
  define: {
    __ESJ_VERSION__: JSON.stringify(version),
    __ESJ_FONT_WORKER__: await workerSource('font-worker'),
    __ESJ_BROTLI__: await workerSource('font-brotli')
  },
  metafile: true,
  write: false,
});

if (result.outputFiles.length !== 1 || result.metafile.outputs[outfile].imports.length) {
  throw new Error('Expected a single, standalone userscript');
}
const script = result.outputFiles[0];
if (!script.text.startsWith(header + '\n')) throw new Error('Userscript header changed during bundling');
new Script(script.text, { filename: outfile });
// Userscripts 4.x injects granted scripts with Function('{...apis}', code).
new Function('{GM, GM_info, GM_xmlhttpRequest, GM_getValue, GM_setValue}', script.text);
await writeFile(script.path, script.contents);
console.log(`Built ${outfile} (${version})`);
