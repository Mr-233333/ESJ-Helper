import { get } from 'node:https';
import { blocked, mapThree } from './reader.mjs';

// Approved chapter illustrations may also come from Image Chest. The fixed synopsis
// remains restricted to Novelpia. Image requests are anonymous and never follow redirects.
export function imageAddress(value, { chapter = false } = {}) {
  let url;
  try { url = new URL(value); } catch { throw blocked('IMAGE_URL'); }
  if (url.hostname !== 'images.novelpia.com' && !(chapter && url.hostname === 'cdn.imgchest.com')) {
    const error = blocked('IMAGE_HOST');
    if (safeHost(url.hostname)) error.imageHost = url.hostname;
    throw error;
  }
  if (url.href !== value || url.protocol !== 'https:' || url.username || url.password ||
      url.port || url.search || url.hash || value.length > 1024 || url.pathname === '/') throw blocked('IMAGE_URL');
  return url;
}

export function safeHost(host) {
  return typeof host === 'string' && host.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host);
}

const maxBytes = 12 * 1024 ** 2;
// Generic responses must identify as a supported raster format first.
// The isolated verifier still decodes and compares the packaged image.
export function rasterType(bytes) {
  const tag = (start, end) => bytes.toString('latin1', start, end);
  if (bytes.length >= 45 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
      tag(12, 16) === 'IHDR' && tag(bytes.length - 8, bytes.length - 4) === 'IEND') return 'image/png';
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
      bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9) return 'image/jpeg';
  if (bytes.length > 13 && ['GIF87a', 'GIF89a'].includes(tag(0, 6)) && bytes.at(-1) === 0x3b) return 'image/gif';
  if (bytes.length >= 20 && tag(0, 4) === 'RIFF' && bytes.readUInt32LE(4) === bytes.length - 8 &&
      tag(8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(tag(12, 16))) return 'image/webp';
  throw blocked('IMAGE_SIGNATURE');
}

// AUTH12 sample fingerprint. The isolated decoder and EPUB byte comparison still run.
export function approvedAnimation(record) {
  if (record?.mime !== 'image/webp') return false;
  const bytes = Buffer.from(record.payload, 'base64');
  if (bytes.length !== 359028 || bytes.toString('latin1', 0, 4) !== 'RIFF' ||
      bytes.readUInt32LE(4) !== bytes.length - 8 || bytes.toString('latin1', 8, 16) !== 'WEBPVP8X' ||
      !(bytes[20] & 2) || bytes.readUIntLE(24, 3) !== 599 || bytes.readUIntLE(27, 3) !== 199) return false;
  let offset = 12, frames = 0;
  while (offset + 8 <= bytes.length) {
    if (bytes.toString('latin1', offset, offset + 4) === 'ANMF') frames++;
    const size = bytes.readUInt32LE(offset + 4);
    offset += 8 + size + (size & 1);
  }
  return offset === bytes.length && frames === 46;
}

function anonymous(url, timeout) {
  return new Promise((resolve, reject) => {
    const fail = () => reject(Object.assign(new Error(), { network: true }));
    const req = get(url, { method: 'GET', agent: false, rejectUnauthorized: true, signal: AbortSignal.timeout(timeout),
      headers: { Accept: 'image/png,image/jpeg,image/gif,image/webp', 'Accept-Encoding': 'identity' } }, res => {
      const mime = res.headers['content-type']?.split(';')[0].trim().toLowerCase();
      if (res.statusCode !== 200 || (mime !== 'application/octet-stream' && !/^image\/(png|jpeg|gif|webp)$/.test(mime)) ||
          Number(res.headers['content-length']) > maxBytes || res.headers['content-encoding']) {
        res.destroy();
        return res.statusCode >= 500 ? fail() : reject(blocked(res.statusCode !== 200 ? 'IMAGE_HTTP' :
          Number(res.headers['content-length']) > maxBytes ? 'IMAGE_SIZE' : 'IMAGE_TYPE'));
      }
      const chunks = [];
      let size = 0;
      res.on('error', fail);
      res.on('data', chunk => {
        size += chunk.length;
        if (size > maxBytes) { reject(blocked('IMAGE_SIZE')); res.destroy(); }
        else chunks.push(chunk);
      });
      res.on('end', () => res.complete && size ? resolve({ mime, bytes: Buffer.concat(chunks) }) : reject(blocked('IMAGE_BODY')));
    });
    req.on('error', fail);
  });
}

export async function illustrations(addresses, read = anonymous) {
  if (addresses.size > 36) throw blocked('IMAGE_COUNT');
  // The synopsis URL is checked with the stricter host rule before joining this queue.
  const urls = [...addresses].map(address => imageAddress(address, { chapter:true }));
  let total = 0;
  const deadline = Date.now() + 180000;
  return mapThree(urls, async url => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw blocked('IMAGE_TIME');
    const { mime, bytes } = await read(url, Math.min(30000, remaining));
    total += bytes.length;
    if (total > 96 * 1024 ** 2 || !bytes.length || bytes.length > maxBytes) throw blocked('IMAGE_TOTAL');
    const type = mime === 'application/octet-stream' ? rasterType(bytes) : mime;
    return { url: url.href, mime: type, payload: bytes.toString('base64') };
  });
}
