import { nativeBrotli, nativeDecode, sample, checkSample } from '../../platform/brotli.js';
import { unzlibSync, zlibSync } from 'fflate';
import { view, tag, limit, requireFont, fontDirectory, embeddingRights } from './font-tables.js';

function checksum(bytes) {
  const v = view(bytes);
  let sum = 0;
  let i = 0;
  for (; i + 4 <= bytes.length; i += 4) sum += v.getUint32(i);
  for (; i < bytes.length; i++) sum += bytes[i] << (24 - (i % 4) * 8);
  return sum >>> 0;
}

function permission(name) {
  const v = view(name);
  const count = v.getUint16(2);
  const storage = v.getUint16(4);
  // Installable embedding alone does not authorize modification. Require
  // an explicit, permissive license in the font's license/name records.
  for (let i = 6; i < 6 + count * 12; i += 12) {
    if (![13, 14].includes(v.getUint16(i + 6))) continue;
    const start = storage + v.getUint16(i + 10);
    const end = start + v.getUint16(i + 8);
    requireFont(end <= name.length);
    const license = new TextDecoder('utf-16be').decode(name.subarray(start, end)).trim();
    if (/^(?:CC0(?: 1\.0)?|https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?)$/i.test(license)) return true;
  }
  return false;
}

// Rewrite only instruction lengths, composite instruction flags and padding.
// Preserve glyph order, component references, transform bytes and all points.
function stripGlyphs(tables) {
  const glyf = tables.get('glyf');
  const offsets = tables.get('loca').slice();
  const loca = view(offsets);
  const header = view(tables.get('head'));
  const format = header.getInt16(50);
  const count = view(tables.get('maxp')).getUint16(4);
  requireFont((format === 0 || format === 1) && offsets.length === (count + 1) * (format ? 4 : 2));
  const read = i => format ? loca.getUint32(i * 4) : loca.getUint16(i * 2) * 2;
  let cursor = 0;
  const out = new Uint8Array(glyf.length);
  for (let i = 0; i <= count; i++) {
    const start = read(i);
    if (format) loca.setUint32(i * 4, cursor);
    else loca.setUint16(i * 2, cursor / 2);
    if (i === count) break;
    const end = read(i + 1);
    requireFont(start <= end && end <= glyf.length);
    if (start === end) continue;
    const glyph = glyf.subarray(start, end);
    const v = view(glyph);
    const contours = v.getInt16(0);
    let p = 10;
    let hasInstructions = contours >= 0;
    if (contours >= 0) {
      p += 2 * contours;
    } else {
      requireFont(contours === -1);
      let flags;
      do {
        flags = v.getUint16(p);
        requireFont(v.getUint16(p + 2) < count);
        if (flags & 256) {
          hasInstructions = true;
          v.setUint16(p, flags & ~256);
        }
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0);
      } while (flags & 32);
    }
    const tail = p + (hasInstructions ? 2 + v.getUint16(p) : 0);
    requireFont(tail <= glyph.length);
    out.set(glyph.subarray(0, p), cursor);
    cursor += p + (contours >= 0 ? 2 : 0);
    out.set(glyph.subarray(tail), cursor);
    cursor += glyph.length - tail;
    if (!format) cursor += cursor & 1;
  }
  tables.set('loca', offsets);
  tables.set('glyf', out.subarray(0, cursor));
  header.setUint16(16, header.getUint16(16) & ~0x14);
  const maxp = view(tables.get('maxp'));
  maxp.setUint16(14, 1);
  for (let i = 16; i <= 26; i += 2) maxp.setUint16(i, 0);
  for (const key of ['cvt ', 'fpgm', 'prep', 'hdmx', 'VDMX', 'LTSH']) tables.delete(key);
}

const pad = n => (n + 3) & ~3;

function rebuild(tables, original, woff) {
  const n = tables.size;
  let offset = 12 + n * 16;
  const sfnt = new Uint8Array(offset + [...tables.values()].reduce((sum, table) => sum + pad(table.length), 0));
  const v = view(sfnt);
  v.setUint32(0, view(original).getUint32(woff ? 4 : 0));
  v.setUint16(4, n);
  const power = Math.floor(Math.log2(n));
  v.setUint16(6, 16 << power);
  v.setUint16(8, power);
  v.setUint16(10, n * 16 - (16 << power));
  const entries = [];
  for (const name of [...tables.keys()].sort()) {
    const table = tables.get(name);
    const i = 12 + 16 * entries.length;
    for (let j = 0; j < 4; j++) sfnt[i+j] = name.charCodeAt(j);
    v.setUint32(i+4, checksum(table));
    v.setUint32(i+8, offset);
    v.setUint32(i+12, table.length);
    sfnt.set(table, offset);
    entries.push({ name, i, bytes: sfnt.subarray(offset, offset + table.length) });
    offset += pad(table.length);
  }
  const head = entries.find(entry => entry.name === 'head');
  view(head.bytes).setUint32(8, 0xb1b0afba - checksum(sfnt));
  if (!woff) return sfnt;
  offset = 44 + 20 * n;
  const result = new Uint8Array(offset + sfnt.length);
  const header = view(result);
  result.set(original.subarray(0, 24));
  header.setUint16(12, n);
  header.setUint32(16, sfnt.length);
  for (const [index, { i, bytes }] of entries.entries()) {
    const packed = zlibSync(bytes, { level: 3 });
    const stored = packed.length < bytes.length ? packed : bytes;
    const j = 44 + index * 20;
    header.setUint32(j, v.getUint32(i));
    header.setUint32(j+4, offset);
    header.setUint32(j+8, stored.length);
    header.setUint32(j+12, bytes.length);
    header.setUint32(j+16, v.getUint32(i+4));
    result.set(stored, offset);
    offset += pad(stored.length);
  }
  header.setUint32(8, offset);
  return result.slice(0, offset);
}

function unpack({ bytes, length }) {
  const table = bytes.length === length ? bytes : unzlibSync(bytes, { out: new Uint8Array(length) });
  requireFont(table.length === length);
  return table;
}

function optimize(data, directory) {
  const woff = tag(data) === 'wOFF';
  if (!directory.has('glyf') || !directory.has('loca') || tag(data, woff ? 4 : 0) === 'OTTO' ||
      ['fvar', 'gvar', 'DSIG', 'CFF ', 'CFF2', 'cvar'].some(key => directory.has(key)) ||
      (woff && (view(data).getUint32(24) || view(data).getUint32(36))) ||
      !permission(unpack(directory.get('name')))) return;
  const tables = new Map();
  for (const [name, record] of directory) {
    const bytes = unpack(record);
    if (name === 'head') view(bytes).setUint32(8, 0);
    requireFont(checksum(bytes) === record.checksum);
    tables.set(name, bytes);
  }
  stripGlyphs(tables);
  const result = rebuild(tables, data, woff);
  if (result.length < data.length) return result;
}

// WOFF2 table directory (UIntBase128). OS/2 is untransformed. Never
// reconstruct transformed glyphs or change the WOFF2 payload.
async function checkWoff2(data) {
  const v = view(data);
  const n = v.getUint16(12);
  const size = v.getUint32(20);
  let p = 48, total = 0;
  const tables = new Map();
  let sfntSize = 12 + 16 * n;
  function number() {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = v.getUint8(p++);
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
    throw new Error();
  }
  requireFont(n <= 256 && v.getUint32(16) <= limit);
  for (let i = 0; i < n; i++) {
    const flags = v.getUint8(p++);
    const index = flags & 63;
    let name;
    if (index === 63) { name = tag(data, p); p += 4; }
    const version = flags >> 6;
    const transformed = index === 10 || index === 11 || name === 'glyf' || name === 'loca' ? version !== 3 : version !== 0;
    const original = number();
    requireFont(original <= limit);
    sfntSize += pad(original);
    const key = name ?? ({ 0: 'cmap', 4: 'maxp', 6: 'OS/2' })[index];
    if (['cmap', 'maxp', 'OS/2'].includes(key)) {
      requireFont(!transformed && !tables.has(key));
      tables.set(key, [total, total + original]);
    }
    total += transformed ? number() : original;
  }
  requireFont(tables.size === 3 && p + size <= data.length && total <= limit && sfntSize <= limit);
  const input = data.subarray(p, p + size);
  const raw = native ? await nativeDecode(input, total) : self.decodeTables(input, total);
  embeddingRights(raw.subarray(...tables.get('OS/2')));
  return { cmap: raw.slice(...tables.get('cmap')), glyphCount: view(raw.subarray(...tables.get('maxp'))).getUint16(4) };
}

let native = false;
self.onmessage = async ({ data: { bytes, optimizeFont, probe, dictionary } }) => {
  try {
    if (probe) {
      native = await nativeBrotli();
      self.postMessage({ native });
      return;
    }
    if (dictionary) {
      requireFont(dictionary instanceof Uint8Array && dictionary.length === 122784);
      self.installDictionary(dictionary);
      self.postMessage({ valid: checkSample(self.decodeTables(sample, 10)) });
      return;
    }
    let result, coverage;
    if (tag(bytes) === 'wOF2') coverage = await checkWoff2(bytes);
    else {
      const directory = fontDirectory(bytes);
      const rights = embeddingRights(unpack(directory.get('OS/2')));
      coverage = { cmap: unpack(directory.get('cmap')).slice(), glyphCount: view(unpack(directory.get('maxp'))).getUint16(4) };
      if (optimizeFont && !rights) {
        try { result = optimize(bytes, directory); } catch { /* retain validated original */ }
      }
    }
    self.postMessage({ valid: true, result, ...coverage }, [coverage.cmap.buffer, ...(result ? [result.buffer] : [])]);
  } catch {
    self.postMessage({ valid: false });
  }
};
