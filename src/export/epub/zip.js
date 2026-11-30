// 纯 JS 手写 ZIP 写入器（store 无压缩），不依赖任何外部库/CDN
const CRC_TABLE = (function () {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dosDateTime() {
  const d = new Date();
  const t = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
  const dt = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
  return [t, dt];
}
export const utf8 = new TextEncoder();
function pushU16(arr, v) { arr.push(v & 255, (v >>> 8) & 255); }
function pushU32(arr, v) { arr.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255); }

export class ZipWriter {
  constructor() { this.entries = []; }
  add(name, data) { this.entries.push({ name, data }); } // data: Uint8Array
  generate() {
    const chunks = [];
    const central = [];
    let offset = 0;
    const [dosT, dosD] = dosDateTime();
    for (const e of this.entries) {
      const nameBytes = utf8.encode(e.name);
      const crc = crc32(e.data);
      const size = e.data.length;
      // local file header
      const lh = [];
      pushU32(lh, 0x04034b50);
      pushU16(lh, 20); pushU16(lh, 0x0800); pushU16(lh, 0); // ver, utf8, method=store
      pushU16(lh, dosT); pushU16(lh, dosD);
      pushU32(lh, crc); pushU32(lh, size); pushU32(lh, size);
      pushU16(lh, nameBytes.length); pushU16(lh, 0);
      chunks.push(new Uint8Array(lh), nameBytes, e.data);
      // central directory entry
      pushU32(central, 0x02014b50);
      pushU16(central, 20); pushU16(central, 20); pushU16(central, 0x0800); pushU16(central, 0);
      pushU16(central, dosT); pushU16(central, dosD);
      pushU32(central, crc); pushU32(central, size); pushU32(central, size);
      pushU16(central, nameBytes.length); pushU16(central, 0); pushU16(central, 0);
      pushU16(central, 0); pushU16(central, 0); pushU32(central, 0);
      pushU32(central, offset);
      for (let i = 0; i < nameBytes.length; i++) central.push(nameBytes[i]);
      offset += 30 + nameBytes.length + size;
    }
    const cdSize = central.length;
    const cdOffset = offset;
    chunks.push(new Uint8Array(central));
    // end of central directory
    const end = [];
    pushU32(end, 0x06054b50);
    pushU16(end, 0); pushU16(end, 0);
    pushU16(end, this.entries.length); pushU16(end, this.entries.length);
    pushU32(end, cdSize); pushU32(end, cdOffset);
    pushU16(end, 0);
    chunks.push(new Uint8Array(end));
    return new Blob(chunks, { type: 'application/epub+zip' });
  }
}
