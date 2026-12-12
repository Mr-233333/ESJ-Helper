// Container bounds are independent of the browser's own font sanitizer.
export const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
export const tag = (bytes, offset = 0) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
export const limit = 16 * 1024 * 1024;
export function requireFont(condition) {
  if (!condition) throw new Error('字体结构或授权不支持');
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
  return tables;
}

export function embeddingRights(os2) {
  requireFont(os2.length >= 78);
  const flags = view(os2).getUint16(8);
  // No restricted, bitmap-only, preview/print-only or unknown permissions.
  requireFont(!(flags & ~0x108));
  return flags;
}
