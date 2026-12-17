import { charge } from '../debug/session.js';

const wheel = 'packages/91/30/6a07c72c8215ad065bd4dbeb22d40575daba0109d44a18899a0d4e421677/opencc_data-1.4.2-py3-none-any.whl';
const revision = 'db24a98aed38a16de78cc05ca15cdd8dc2a0d92d';
const dictionary = revision + '/c/common/dictionary.bin';

export const openccData = {
  id: 'opencc', version: '1.4.2', format: 'wheel', size: 553157,
  sha: '60aa561acd3f0a122fad71ba141356a877bb3305c72573177c76ecb0b26e26ef',
  sources: ['https://files.pythonhosted.org/', 'https://mirrors.aliyun.com/pypi/',
    'https://pypi.tuna.tsinghua.edu.cn/'].map(base => base + wheel),
  gmOnly: true
};
export const brotliData = {
  id: 'brotli', version: '1.3.3-' + revision, format: 'bin', size: 122784,
  sha: '20e42eb1b511c21806d4d227d07e5dd06877d8ce7b3a817f378f313653f35c70',
  sources: ['https://cdn.jsdelivr.net/gh/google/brotli@', 'https://cdn.jsdmirror.com/gh/google/brotli@',
    'https://raw.githubusercontent.com/google/brotli/'].map(base => base + dictionary)
};

export async function verifyData(spec, bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== spec.size || bytes.length > 1572864) throw new Error('Data size');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') !== spec.sha) throw new Error('Data hash');
  return bytes;
}

export async function readBinary(response, url, size) {
  if (response.status !== 200 || response.url !== url || !response.body?.getReader) {
    void response.body?.cancel().catch(() => {});
    throw new Error('Data unavailable');
  }
  const reader = response.body.getReader();
  const bytes = new Uint8Array(size);
  let pos = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (pos + value.length > size) throw new Error('Data overflow');
      bytes.set(value, pos);
      pos += value.length;
    }
    if (pos !== size) throw new Error('Data truncated');
    return bytes;
  } finally { void reader.cancel().catch(() => {}); }
}

function managerRequest(send, url, size, signal) {
  return new Promise((resolve, reject) => {
    let request;
    const fail = () => reject(new Error('Binary request unavailable'));
    const abort = () => { fail(); request?.abort?.(); };
    function accept(reply) {
      const data = reply?.response;
      if (reply?.status !== 200 || reply.finalUrl !== url || !(data instanceof ArrayBuffer) || data.byteLength !== size) return fail();
      resolve(new Uint8Array(data));
    }
    request = send({
      method: 'GET', url, anonymous: true, redirect: 'error', responseType: 'arraybuffer',
      headers: { Referer: '' }, timeout: 6000,
      onload: accept, onabort: fail, onerror: fail, ontimeout: fail,
      onprogress: event => { if (event.loaded > size + 4096) abort(); }
    });
    request?.then?.(accept, fail);
    if (typeof request?.abort !== 'function') return fail();
    signal.addEventListener('abort', abort, { once: true });
  });
}

// Each source gets one attempt. A foreground subscriber can promote a pending
// idle read. Only a verified response can win or change the preferred source.
export function downloadData(spec, preferred, job) {
  const send = typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest :
    typeof GM !== 'undefined' && GM.xmlHttpRequest?.bind(GM);
  const queue = spec.sources.map((url, i) => ({ url, gm: spec.gmOnly && i > 0, i }))
    .filter(item => !item.gm || send).sort((a, b) => Number(b.i === preferred) - Number(a.i === preferred));
  return new Promise((resolve, reject) => {
    const active = new Set();
    const signal = job.controller.signal;
    let timer, settled = false;
    function end(result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      job.promote = undefined;
      for (const controller of active) controller.abort();
      if (result) resolve(result);
      else reject(new Error('No verified resource'));
    }
    const abort = () => end();
    signal.addEventListener('abort', abort, { once: true });
    function schedule() {
      if (settled) return;
      if (!queue.length) {
        if (!active.size) end();
        return;
      }
      if (!active.size) start();
      if (job.foreground && queue.length && active.size === 1) {
        clearTimeout(timer);
        timer = setTimeout(start, 900);
      }
    }
    async function start() {
      if (settled || !queue.length || active.size >= 2) return;
      const { url, gm, i } = queue.shift();
      job.attempts = (job.attempts || 0) + 1;
      const controller = new AbortController();
      active.add(controller);
      const timeout = setTimeout(() => controller.abort(), job.foreground ? 5200 : 3600);
      try {
        charge();
        const bytes = gm ? await managerRequest(send, url, spec.size, controller.signal) :
          await readBinary(await fetch(url, {
            credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: controller.signal
          }), url, spec.size);
        await verifyData(spec, bytes);
        if (!controller.signal.aborted) end({ bytes, source: i });
      } catch { /* Try the next eligible mirror. */ }
      finally {
        clearTimeout(timeout);
        active.delete(controller);
        schedule();
      }
    }
    job.promote = schedule;
    schedule();
  });
}
