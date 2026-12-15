import { get } from 'node:https';
import { blocked } from './reader.mjs';

// Only image paths found inside an approved chapter. Match the established
// reviewed host exactly, without redirects, query strings or session headers.
export function imageAddress(value) {
  let url;
  try { url = new URL(value); } catch { throw blocked(); }
  if (url.hostname !== 'images.novelpia.com') {
    const error = blocked();
    if (safeHost(url.hostname)) error.imageHost = url.hostname;
    throw error;
  }
  if (url.href !== value || url.protocol !== 'https:' || url.username || url.password ||
      url.port || url.search || url.hash || value.length > 1024 || url.pathname === '/') throw blocked();
  return url;
}

export function safeHost(host) {
  return typeof host === 'string' && host.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host);
}

const maxBytes = 12 * 1024 ** 2;
function anonymous(url, timeout) {
  return new Promise((resolve, reject) => {
    const fail = () => reject(Object.assign(new Error(), { network: true }));
    const req = get(url, { method: 'GET', agent: false, rejectUnauthorized: true, signal: AbortSignal.timeout(timeout),
      headers: { Accept: 'image/png,image/jpeg,image/gif,image/webp', 'Accept-Encoding': 'identity' } }, res => {
      const mime = res.headers['content-type']?.split(';')[0];
      if (res.statusCode !== 200 || !/^image\/(png|jpeg|gif|webp)$/.test(mime) ||
          Number(res.headers['content-length']) > maxBytes || res.headers['content-encoding']) {
        res.destroy();
        return res.statusCode >= 500 ? fail() : reject(blocked());
      }
      const chunks = [];
      let size = 0;
      res.on('error', fail);
      res.on('data', chunk => {
        size += chunk.length;
        if (size > maxBytes) { reject(blocked()); res.destroy(); }
        else chunks.push(chunk);
      });
      res.on('end', () => res.complete && size ? resolve({ mime, bytes: Buffer.concat(chunks) }) : reject(blocked()));
    });
    req.on('error', fail);
  });
}

export async function illustrations(addresses, read = anonymous) {
  if (addresses.size > 36) throw blocked();
  const urls = [...addresses].map(imageAddress);
  const images = [];
  let total = 0;
  const deadline = Date.now() + 180000;
  for (const url of urls) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw blocked();
    const { mime, bytes } = await read(url, Math.min(30000, remaining));
    total += bytes.length;
    if (total > 96 * 1024 ** 2 || !bytes.length || bytes.length > maxBytes) throw blocked();
    images.push({ url: url.href, mime, payload: bytes.toString('base64') });
  }
  return images;
}
