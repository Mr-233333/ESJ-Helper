import assert from 'node:assert/strict';
import { get } from 'node:https';
import { origin } from './plan.mjs';

const target = new URL(origin).hostname;
export const blocked = (reason = 'RESPONSE') => Object.assign(new Error(), { status: 'BLOCKED', reason });
// Stop dispatching on failure, drain outstanding reads, then report the
// earliest failed manifest slot. Completion order never changes the result.
export async function mapThree(items, task, onFailure) {
  const results = [];
  let cursor = 0, failure;
  async function worker() {
    while (!failure && cursor < items.length) {
      const index = cursor++;
      try { results[index] = await task(items[index]); }
      catch (error) {
        if (!failure || index < failure.index) failure = { index, error };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, items.length) }, worker));
  if (failure) {
    onFailure?.(items[failure.index]);
    throw failure.error;
  }
  return results;
}

export function readOnly(state, allowed, send = request) {
  let cookies;
  try {
    const value = JSON.parse(state);
    assert(Array.isArray(value.origins) && !value.origins.length && Array.isArray(value.cookies) && value.cookies.length);
    cookies = value.cookies.filter(c => c.expires === -1 || c.expires > Date.now() / 1000);
    assert(cookies.length && cookies.every(c => [target, '.' + target].includes(c.domain) &&
      typeof c.name === 'string' && /^[A-Za-z0-9_.-]+$/.test(c.name) &&
      typeof c.value === 'string' && /^[\x21-\x3a\x3c-\x7e]*$/.test(c.value) &&
      typeof c.path === 'string' && c.path.startsWith('/')));
  } catch { throw Object.assign(new Error(), { status: 'AUTH_REQUIRED' }); }
  const cache = new Map();
  const start = Date.now();
  let total = 0;
  return async url => {
    const path = url.slice(origin.length);
    if (url !== origin + path || !allowed.has(path) || Date.now() - start > 300000) throw blocked();
    if (cache.has(path)) return cache.get(path);
    if (cache.size >= allowed.size) throw blocked();
    const header = cookies.filter(c => path === c.path || path.startsWith(c.path.endsWith('/') ? c.path : c.path + '/'))
      .map(c => c.name + '=' + c.value).join('; ');
    const pending = send(path, header).then(result => {
      if (result.redirect && !(path === '/my' && result.redirect === origin + '/my/') &&
          !result.redirect.startsWith(origin + '/my/login')) throw blocked();
      total += Buffer.byteLength(result.html || '');
      if (total > 80 * 1024 ** 2) throw blocked();
      return result;
    });
    cache.set(path, pending);
    return pending;
  };
}
function request(path, cookie) {
  return new Promise((resolve, reject) => {
    const req = get({ hostname: target, port: 443, path, rejectUnauthorized: true, agent: false,
      headers: { Cookie: cookie, Accept: 'text/html', 'Accept-Encoding': 'identity' },
      signal: AbortSignal.timeout(30000) }, res => {
      const { statusCode: status, headers } = res;
      const result = { status, challenge: headers['cf-mitigated'] === 'challenge' };
      if (status !== 200 || result.challenge) {
        try { if (headers.location) result.redirect = new URL(headers.location, origin + path).href; }
        catch { reject(blocked()); }
        res.destroy();
        return resolve(result);
      }
      const limit = (path.startsWith('/forum/') ? 8 : 4) * 1024 ** 2;
      if (!/^text\/html\b/i.test(headers['content-type']) || Number(headers['content-length']) > limit) {
        res.destroy();
        return reject(blocked());
      }
      const chunks = [];
      let size = 0;
      res.on('data', chunk => {
        size += chunk.length;
        if (size > limit) { reject(blocked()); res.destroy(); }
        else chunks.push(chunk);
      });
      res.on('error', () => reject(Object.assign(new Error(), { network: true })));
      res.on('end', () => {
        if (!res.complete) return reject(blocked());
        try { resolve({ ...result, html: new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)) }); }
        catch { reject(blocked()); }
      });
    });
    req.on('error', () => reject(Object.assign(new Error(), { network: true })));
  });
}
