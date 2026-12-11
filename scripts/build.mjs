import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const prereleaseVersions = { '--alpha': '2.6.1-alpha.1', '--beta': '2.6.0-beta.2' };
const prereleaseVersion = args.length === 1 && Object.hasOwn(prereleaseVersions, args[0]) ? prereleaseVersions[args[0]] : null;
if (args.length && !prereleaseVersion) throw new Error('Usage: node scripts/build.mjs [--alpha|--beta]');

let header = (await readFile(new URL('../src/userscript-header.txt', import.meta.url), 'utf8')).trimEnd();
const versionLine = /^(\/\/ @version[ \t]+)(\S+)$/m;
const stableVersion = header.match(versionLine)?.[2];
if (!stableVersion || !header.startsWith('// ==UserScript==\n')) throw new Error('Invalid userscript header');

const version = prereleaseVersion ?? stableVersion;
if (prereleaseVersion) header = header.replace(versionLine, (_, prefix) => prefix + version);
const outfile = prereleaseVersion ? `ESJ-Helper.${args[0].slice(2)}.user.js` : 'ESJ-Helper.user.js';

const fflateLicense = (await readFile(new URL('../node_modules/fflate/LICENSE', import.meta.url), 'utf8')).trim();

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
  banner: { js: header + "\n\n/*! fflate 0.8.3\n" + fflateLicense + "\n*/\n\n(function () {\n'use strict';" },
  footer: { js: '})();' },
  define: { __ESJ_VERSION__: JSON.stringify(version) },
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
