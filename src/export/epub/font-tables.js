// Container bounds are independent of the browser's own font sanitizer.
export const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
export const tag = (bytes, offset = 0) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
export const limit = 16 * 1024 * 1024;
export function requireFont(condition) {
  if (!condition) throw new Error('字体结构不支持');
}

export function fontDirectory(data) {
  const v = view(data);
  const woff = tag(data) === 'wOFF';
  const start = woff ? 44 : 12;
  const stride = woff ? 20 : 16;
  const n = v.getUint16(woff ? 12 : 4);
  let end = start + n * stride;
  requireFont(n && n <= 256 && end <= data.length);
  const tables = new Map();
  let size = 12 + n * 16;
  for (let i = start; i < start + n * stride; i += stride) {
    const name = tag(data, i);
    const offset = v.getUint32(i + (woff ? 4 : 8));
    const stored = v.getUint32(i + (woff ? 8 : 12));
    const length = v.getUint32(i + 12);
    size += Math.ceil(length / 4) * 4;
    requireFont(!tables.has(name) && stored <= length && size <= limit && offset + stored <= data.length);
    tables.set(name, { offset, length, bytes: data.subarray(offset, offset + stored),
      checksum: v.getUint32(i + (woff ? 16 : 4)) });
  }
  for (const entry of [...tables.values()].sort((a, b) => a.offset - b.offset)) {
    requireFont(entry.offset >= end && entry.offset % 4 === 0);
    end = entry.offset + entry.bytes.length;
  }
  requireFont(!woff || v.getUint32(16) === size);
  for (const key of ['head', 'hhea', 'hmtx', 'cmap', 'maxp', 'name', 'OS/2']) requireFont(tables.has(key));
  requireFont(tables.get('OS/2').length >= 78);
  return tables;
}

// Select a Unicode cmap and test the actual glyph index, including holes
// within format 4 segments. A loadable font may still map a code to .notdef.
export function glyphLookup(cmap, glyphCount) {
  const data = view(cmap);
  requireFont(data.getUint16(0) === 0 && glyphCount > 1);
  let best = 0, base, format;
  for (let i = 0; i < data.getUint16(2); i++) {
    const p = 4 + i * 8;
    const platform = data.getUint16(p), encoding = data.getUint16(p + 2);
    if (platform !== 0 && !(platform === 3 && (encoding === 1 || encoding === 10))) continue;
    const offset = data.getUint32(p + 4);
    const kind = data.getUint16(offset);
    const priority = kind === 12 ? 3 : kind === 4 ? 2 : kind === 13 ? 1 : 0;
    if (priority > best) { best = priority; base = offset; format = kind; }
  }
  requireFont(best);
  const short = format === 4;
  const size = short ? data.getUint16(base + 2) : data.getUint32(base + 4);
  const count = short ? data.getUint16(base + 6) / 2 : data.getUint32(base + 12);
  requireFont(count && Number.isInteger(count) && size >= 16 + count * (short ? 8 : 12) && base + size <= cmap.length);
  const u16 = p => data.getUint16(base + p);
  const u32 = p => data.getUint32(base + p);
  // A malformed search index must never look like an ordinary missing character.
  let previous = -1;
  for (let i = 0; i < count; i++) {
    const start = short ? u16(16 + count * 2 + i * 2) : u32(16 + i * 12);
    const end = short ? u16(14 + i * 2) : u32(20 + i * 12);
    requireFont(previous < start && start <= end && end <= 0x10ffff);
    previous = end;
  }
  return code => {
    if (short && code > 65535) return false;
    let lo = 0, hi = count;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const end = short ? u16(14 + mid * 2) : u32(20 + mid * 12);
      if (end < code) lo = mid + 1;
      else hi = mid;
    }
    if (lo === count) return false;
    const start = short ? u16(16 + count * 2 + lo * 2) : u32(16 + lo * 12);
    if (start > code) return false;
    let glyph;
    if (short) {
      const p = 16 + count * 6 + lo * 2;
      const offset = u16(p);
      const address = p + offset + 2 * (code - start);
      requireFont(!offset || (!(offset % 2) && p + offset >= 16 + count * 8 && address + 2 <= size));
      glyph = offset ? u16(address) : code;
      if (offset && !glyph) return false;
      glyph = (glyph + u16(p - 2 * count)) & 65535;
    } else glyph = u32(24 + lo * 12) + (format === 12 ? code - start : 0);
    requireFont(glyph > 0 && glyph < glyphCount);
    return true;
  };
}
