import { decode, encode } from 'fast-png';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const assetDir = new URL('../assets/badges/', import.meta.url);
const templateDir = new URL('./badges/', import.meta.url);
const header = new URL('../src/userscript-header.txt', import.meta.url);
const installsUrl = 'https://sleazyfork.org/zh-CN/scripts/606727.json';
const digits = '0123456789.';
const glyphWidth = 23;
const glyphHeight = 24;
const baseline = 48;

const badges = {
  version: {
    value: '2.4.1',
    center: 254,
    numberArea: [194, 20, 312, 53],
    originalNumber: [206, 20, 304, 53],
    background: [220, 230, 239],
    ink: [48, 68, 85],
  },
  installs: {
    value: '4',
    center: 228.5,
    numberArea: [203, 22, 254, 49],
    originalNumber: [218, 22, 239, 49],
    background: [215, 232, 220],
    ink: [53, 91, 68],
  },
};

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { 'output-dir': { type: 'string' } },
});
const [target = 'all'] = positionals;
if (positionals.length > 1 || !['all', 'version', 'installs'].includes(target)) {
  throw new Error('Usage: node scripts/update-badges.mjs [all|version|installs] [--output-dir directory]');
}

function at(image, x, y) {
  return (y * image.width + x) * 4;
}

function includesPixel([left, top, right, bottom], x, y) {
  return x >= left && x < right && y >= top && y < bottom;
}

function readRgba(bytes) {
  const image = decode(bytes, { checkCrc: true });
  if (image.depth !== 8 || image.channels !== 4) throw new Error('Expected an 8-bit RGBA badge');
  return { ...image, data: Buffer.from(image.data) };
}

function eraseNumber(image, [left, top, right, bottom], background) {
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const offset = at(image, x, y);
      if (image.data[offset + 3] !== 255) throw new Error('The number overlaps a transparent pixel');
      image.data.set(background, offset);
    }
  }
}

function advance(character) {
  // DejaVu Sans Bold at 33 px, in units of 1/64 px. The original uses no added tracking.
  return character === '.' ? 802 : 1470;
}

function drawNumber(image, atlas, value, left, area, ink) {
  let pen = 0;
  for (const character of value) {
    const glyph = digits.indexOf(character);
    const start = left + Math.round(pen / 64);
    for (let row = 0; row < glyphHeight; row++) {
      for (let col = 0; col < glyphWidth; col++) {
        const opacity = atlas.data[row * atlas.width + glyph * glyphWidth + col];
        if (!opacity) continue;
        const x = start + col;
        const y = baseline - glyphHeight + row;
        const offset = at(image, x, y);
        if (!includesPixel(area, x, y) || image.data[offset + 3] !== 255) {
          throw new Error(`Value "${value}" does not fit the badge's original number area`);
        }
        for (let channel = 0; channel < 3; channel++) {
          const background = image.data[offset + channel];
          image.data[offset + channel] = Math.round((background * (255 - opacity) + ink[channel] * opacity) / 255);
        }
      }
    }
    pen += advance(character);
  }
}

function verifyFrame(template, result, numberArea, label) {
  if (template.width !== result.width || template.height !== result.height) {
    throw new Error(`${label} dimensions differ from the original template`);
  }
  for (let y = 0; y < template.height; y++) {
    for (let x = 0; x < template.width; x++) {
      const offset = at(template, x, y);
      const alphaChanged = template.data[offset + 3] !== result.data[offset + 3];
      const outsideNumber = !includesPixel(numberArea, x, y);
      if (alphaChanged || (outsideNumber && template.data.readUInt32BE(offset) !== result.data.readUInt32BE(offset))) {
        throw new Error(`${label} changed a fixed pixel at (${x}, ${y})`);
      }
    }
  }
}

function pngChunks(bytes) {
  const chunks = [];
  for (let start = 8; start < bytes.length;) {
    const end = start + bytes.readUInt32BE(start) + 12;
    chunks.push({ type: bytes.toString('ascii', start + 4, start + 8), bytes: bytes.subarray(start, end) });
    start = end;
  }
  return chunks;
}

function encodeBadge(template, image) {
  // Replace only the image data, retaining the original PNG colour and background metadata.
  const encoded = pngChunks(Buffer.from(encode({
    width: image.width, height: image.height, data: image.data, depth: 8, channels: 4,
  })));
  const chunks = pngChunks(template);
  const index = chunks.findIndex(({ type }) => type === 'IDAT');
  const idat = encoded.filter(({ type }) => type === 'IDAT');
  return Buffer.concat([
    template.subarray(0, 8),
    ...chunks.slice(0, index).map(({ bytes }) => bytes),
    ...idat.map(({ bytes }) => bytes),
    ...chunks.slice(index).filter(({ type }) => type !== 'IDAT').map(({ bytes }) => bytes),
  ]);
}

async function loadAtlas() {
  const atlas = decode(await readFile(new URL('digits.png', templateDir)), { checkCrc: true });
  if (atlas.width !== glyphWidth * digits.length || atlas.height !== glyphHeight || atlas.channels !== 1 || atlas.depth !== 8) {
    throw new Error('Unexpected badge digit atlas');
  }
  const license = readRgba(await readFile(new URL('license.png', assetDir)));
  const rendered = { ...license, data: Buffer.from(license.data) };
  const sample = [441, 24, 502, 48];
  eraseNumber(rendered, sample, [232, 223, 240]);
  drawNumber(rendered, atlas, '4.0', 443, sample, [74, 58, 92]);
  if (!rendered.data.equals(license.data)) throw new Error('Badge glyphs no longer match LICENSE 4.0');
  return atlas;
}

async function loadVersion() {
  const text = await readFile(header, 'utf8');
  const values = [...text.matchAll(/^\/\/ @version[ \t]+(\S+)[ \t]*\r?$/gm)];
  const version = values[0]?.[1];
  if (values.length !== 1 || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error('Expected one numeric release @version in src/userscript-header.txt');
  }
  return version;
}

async function loadInstalls() {
  let response;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(installsUrl, {
        headers: { Accept: 'application/json', 'User-Agent': 'ESJ Helper badge updater' },
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok || attempt === 1 || (response.status < 500 && response.status !== 429)) break;
      await response.body?.cancel();
    } catch (error) {
      if (attempt === 1) throw error;
    }
    await delay(1500);
  }
  if (!response.ok) throw new Error(`Sleazy Fork returned HTTP ${response.status}`);
  const { total_installs: installs } = await response.json();
  if (!Number.isSafeInteger(installs) || installs < 0) {
    throw new Error('Invalid total_installs from Sleazy Fork');
  }
  return String(installs);
}

async function readIfPresent(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function prepareBadge(name, atlas, outputDir) {
  const badge = badges[name];
  const filename = `${name}.png`;
  const path = join(outputDir, filename);
  const [value, templateBytes, currentBytes] = await Promise.all([
    name === 'version' ? loadVersion() : loadInstalls(),
    readFile(new URL(filename, templateDir)),
    readIfPresent(path),
  ]);
  const template = readRgba(templateBytes);
  const image = { ...template, data: Buffer.from(template.data) };
  if (value !== badge.value) {
    eraseNumber(image, badge.originalNumber, badge.background);
    const width = [...value].reduce((total, character) => total + advance(character), 0) / 64;
    const left = Math.round(badge.center - width / 2);
    drawNumber(image, atlas, value, left, badge.numberArea, badge.ink);
  }

  const original = currentBytes && readRgba(currentBytes);
  if (original) verifyFrame(template, original, badge.numberArea, filename);
  const bytes = value === badge.value ? templateBytes : encodeBadge(templateBytes, image);
  const result = readRgba(bytes);
  verifyFrame(template, result, badge.numberArea, filename);
  if (!result.data.equals(image.data)) throw new Error(`PNG encoding changed the pixels of ${filename}`);
  return { path, filename, value, bytes, changed: !original?.data.equals(result.data) };
}

const outputDir = values['output-dir'] ?? fileURLToPath(assetDir);
const atlas = await loadAtlas();
const names = target === 'all' ? Object.keys(badges) : [target];
const updates = await Promise.all(names.map((name) => prepareBadge(name, atlas, outputDir)));
if (updates.some(({ changed }) => changed)) await mkdir(outputDir, { recursive: true });

for (const { path, filename, value, bytes, changed } of updates) {
  if (changed) {
    const temp = `${path}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, bytes, { flag: 'wx' });
      await rename(temp, path);
    } finally {
      await rm(temp, { force: true });
    }
  }
  console.log(`${filename}: ${value} (${changed ? 'updated' : 'unchanged'})`);
}
