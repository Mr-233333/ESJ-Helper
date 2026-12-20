import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const prereleaseVersions = { '--alpha': '2.7.2-alpha.10', '--beta': '2.7.1-beta.1' };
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

async function pinned(name, version, file, sha) {
  const base = new URL('../node_modules/' + name + '/', import.meta.url);
  const source = await readFile(new URL(file, base), 'utf8');
  if (JSON.parse(await readFile(new URL('package.json', base))).version !== version ||
    createHash('sha256').update(source).digest('hex') !== sha) throw new Error('Review upstream ' + name + ' changes');
  return source;
}
const mit = await pinned('opencc-js', '1.4.2', 'LICENSE', '960f7fc16d8baa126802316a7df9078a383af4fb6bc60033adb28e85c08d5e5e');
for (const notice of [combinedNotices[0], repoLicense]) {
  if (!notice.includes(mit.split('\n')[2]) || !notice.includes('opencc-data 1.4.2') ||
      !notice.replace(/\s+/g, ' ').includes(mit.slice(mit.indexOf('Permission is hereby')).replace(/\s+/g, ' ').trim())) {
    throw new Error('Missing OpenCC license');
  }
}
await pinned('brotli', '1.3.3', 'dec/dictionary.js', 'f7bd7462acad204047edc609009dfeb28239f14fe6f06ca42661f1d751382946');
const dictionaryAdapter = {
  name: 'external-standard-dictionary',
  setup(builder) {
    builder.onResolve({ filter: /^\.\/dictionary-data$/ }, ({ importer }) => {
      if (importer.replaceAll('\\', '/').endsWith('/brotli/dec/dictionary.js')) return { path: 'dictionary', namespace: 'esj' };
    });
    builder.onLoad({ filter: /.*/, namespace: 'esj' }, () => ({ contents: 'exports.init = () => undefined' }));
  }
};

async function workerSource(module) {
  const result = await build({
    plugins: [dictionaryAdapter], metafile: true,
    absWorkingDir: root, entryPoints: ['src/export/epub/' + module + '.js'],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2020', minify: true, write: false
  });
  const source = result.outputFiles[0].text;
  const inputs = Object.keys(result.metafile.inputs);
  if (module === 'font-brotli' && (!inputs.includes('esj:dictionary') ||
      inputs.some(path => /dictionary[.-](bin|data|browser)/.test(path)))) throw new Error('Brotli adapter mismatch');
  console.log(module, result.outputFiles[0].contents.length, 'bytes');
  new Script(source);
  return JSON.stringify(source);
}
const apache = repoLicense.match(/```\s*(Apache License[\s\S]+?END OF TERMS AND CONDITIONS)\s*```/)?.[1];
if (!apache?.includes('END OF TERMS AND CONDITIONS')) throw new Error('Missing Apache-2.0 license');
header += '\n/* Brotli decoder and dictionary, OpenCC data — Apache License 2.0\n' + apache + '\n*/';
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
const components = result.metafile.outputs[outfile].inputs;
if (!Object.keys(components).some(path => path.endsWith('opencc-js/dist/esm-lib/core.js')) ||
    Object.keys(components).some(path => /opencc-js.*(full|preset|dict)\//.test(path)) ||
    /W5\/fcQLn5gKf2XUbAiQ1XULX|opencc-js@[^ ]+\/full\.js/.test(script.text)) throw new Error('Unexpected bundled data or code');
for (const [path, info] of Object.entries(components)) {
  if (/opencc|wheel|data-|s2-cache|public-store|brotli|fonts\.js/.test(path)) console.log(path, info.bytesInOutput, 'bytes');
}
if (!script.text.startsWith(header + '\n')) throw new Error('Userscript header changed during bundling');
new Script(script.text, { filename: outfile });
// Userscripts 4.x injects granted scripts with Function('{...apis}', code).
new Function('{GM, GM_info, GM_xmlhttpRequest, GM_getValue, GM_setValue}', script.text);
await writeFile(script.path, script.contents);
console.log(`Built ${outfile} (${version})`);
