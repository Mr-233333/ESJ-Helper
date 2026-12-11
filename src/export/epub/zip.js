import { createCompressor, shouldDeflate } from './compression.js';
import { checkAbort } from '../../platform/abort.js';
import { createCheckpoint } from '../../platform/checkpoint.js';

const ZIP32_MAX = 0xffffffff;
const ZIP32_ENTRIES = 0xffff;
const BLOCK = 128 * 1024;
const STORE = 0;
const DEFLATE = 8;
export const utf8 = new TextEncoder();

const crcTable = new Uint32Array(256);
for (let i = 0; i < crcTable.length; i++) {
  let value = i;
  for (let k = 0; k < 8; k++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  crcTable[i] = value;
}

async function crc32(data, checkpoint) {
  let state = 0xffffffff;
  for (let start = 0; start < data.length; start += BLOCK) {
    const end = Math.min(start + BLOCK, data.length);
    for (let i = start; i < end; i++) state = crcTable[(state ^ data[i]) & 0xff] ^ (state >>> 8);
    const pause = checkpoint();
    if (pause) await pause;
  }
  return (state ^ 0xffffffff) >>> 0;
}

function dosDateTime() {
  const d = new Date();
  const year = Math.max(1980, Math.min(2107, d.getFullYear()));
  return [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];
}

function pushU16(arr, v) { arr.push(v & 255, (v >>> 8) & 255); }
function pushU32(arr, v) { arr.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255); }

function headers(name, method, crc, size, packedSize, offset, time, date) {
  const file = [];
  pushU16(file, 20);
  pushU16(file, 0x0800);
  pushU16(file, method);
  pushU16(file, time); pushU16(file, date);
  pushU32(file, crc); pushU32(file, packedSize); pushU32(file, size);
  pushU16(file, name.length); pushU16(file, 0);

  const local = [];
  pushU32(local, 0x04034b50);
  local.push(...file);

  const central = [];
  pushU32(central, 0x02014b50);
  pushU16(central, 20);
  central.push(...file);
  pushU16(central, 0); pushU16(central, 0); pushU16(central, 0);
  pushU32(central, 0); pushU32(central, offset);
  return [new Uint8Array(local), new Uint8Array(central)];
}

function checkSize(size) {
  // The all-ones ZIP32 values are reserved for ZIP64.
  if (size >= ZIP32_MAX) throw new RangeError('EPUB 超出 ZIP32 容量限制');
}

async function fileBlob(header, name, contents, checkpoint) {
  const parts = [header, name];
  for (const bytes of contents) {
    // Snapshot bounded chunks. The final EPUB Blob then composes file Blobs
    // instead of copying a whole book's worth of typed arrays in one turn.
    for (let offset = 0; offset < bytes.length; offset += BLOCK) {
      parts.push(new Blob([bytes.subarray(offset, offset + BLOCK)]));
      const pause = checkpoint();
      if (pause) await pause;
    }
  }
  return new Blob(parts);
}

export class ZipWriter {
  constructor() { this.entries = []; }

  add(path, data, { type, compression = 'auto' } = {}) {
    if (this.entries.length >= ZIP32_ENTRIES - 1) throw new RangeError('EPUB 超出 ZIP32 文件数量限制');
    if (!(data instanceof Uint8Array)) throw new TypeError('Expected Uint8Array for EPUB resource');
    if (!['auto', 'store', 'deflate'].includes(compression)) throw new TypeError('Invalid ZIP compression policy');
    const name = utf8.encode(path);
    if (!name.length || name.length > ZIP32_ENTRIES) throw new RangeError('EPUB 资源路径超出 ZIP32 限制');
    checkSize(data.length);
    this.entries.push({ path, name, data, type, compression });
  }

  clear() { this.entries.length = 0; }

  async generate({ compress = true, signal, onProgress } = {}) {
    const resources = this.entries;
    this.entries = [];
    const checkpoint = createCheckpoint(signal);
    const encode = createCompressor(signal, checkpoint);
    const files = [];
    const directory = [];
    const headersBatch = [];
    const filesBatch = [];
    let offset = 0;
    let directorySize = 0;
    const [time, date] = dosDateTime();
    const total = resources.length;

    try {
      if (resources[0]?.path !== 'mimetype') throw new Error('EPUB mimetype 必须是第一个资源');
      checkAbort(signal);
      onProgress?.(0, total);
      await checkpoint(true);
      for (let index = 0; index < total; index++) {
        const { path, name, data, type, compression } = resources[index];
        checkAbort(signal);
        let packed;
        if (compress && data.length && shouldDeflate(path, type, compression)) {
          try {
            packed = await encode(data);
          } catch (error) {
            checkAbort(signal);
            if (error?.name === 'AbortError') throw error;
          }
        }
        const deflated = packed && packed.size < data.length;
        const size = deflated ? packed.size : data.length;
        const end = offset + 30 + name.length + size;
        directorySize += 46 + name.length;
        checkSize(end + directorySize + 22);
        const crc = await crc32(data, checkpoint);
        const [local, central] = headers(name, deflated ? DEFLATE : STORE, crc, data.length, size, offset, time, date);
        filesBatch.push(await fileBlob(local, name, deflated ? packed.parts : [data], checkpoint));
        headersBatch.push(central, name);
        if (filesBatch.length === 128 || index + 1 === total) {
          files.push(new Blob(filesBatch));
          directory.push(new Blob(headersBatch));
          filesBatch.length = headersBatch.length = 0;
        }
        offset = end;
        resources[index] = null;
        onProgress?.(index + 1, total);
        const pause = checkpoint();
        if (pause) await pause;
      }

      const end = [];
      pushU32(end, 0x06054b50);
      pushU16(end, 0); pushU16(end, 0);
      pushU16(end, total); pushU16(end, total);
      pushU32(end, directorySize); pushU32(end, offset);
      pushU16(end, 0);
      return new Blob([...files, ...directory, new Uint8Array(end)], { type: 'application/epub+zip' });
    } finally {
      resources.length = 0;
    }
  }
}
