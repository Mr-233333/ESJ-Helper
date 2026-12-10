import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { accessIssue, guestBook, guestHost, publicAddress } from './mirrors.mjs';

const coverHost = 'img.ketiv.net';
const maxImageBytes = 12 * 1024 * 1024;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function installGmRequest() {
  function request(details, promiseForm) {
    const id = crypto.randomUUID();
    const callbacks = { success: details.onload, timeout: details.ontimeout, abort: details.onabort, error: details.onerror };
    let settled = false;
    let reject;
    const finish = (kind, response, resolve) => {
      if (settled) return;
      settled = true;
      try { callbacks[kind]?.(response); }
      finally {
        if (kind === 'success') resolve(response);
        else reject(new Error('GM image request: ' + kind));
      }
    };
    const task = new Promise((resolve, fail) => {
      reject = fail;
      window.__esjAcceptanceImage({ id, url: details.url, method: details.method, timeout: details.timeout,
        anonymous: details.anonymous, type: details.responseType }).then(result => {
        if (result.kind !== 'success') {
          finish(result.kind, { status: result.status ?? 0 }, resolve);
          return;
        }
        const buffer = Uint8Array.from(atob(result.payload), char => char.charCodeAt(0)).buffer;
        finish('success', {
          status: result.status, statusText: result.statusText, finalUrl: result.finalUrl,
          responseHeaders: 'content-type: ' + result.mime + '\r\n',
          response: details.responseType === 'blob' ? new Blob([buffer], { type: result.mime }) : buffer,
        }, resolve);
      }, () => finish('error', { status: 0 }, resolve));
    });
    const abort = () => {
      if (settled) return;
      void window.__esjAcceptanceImage({ cancel: id }).catch(() => {});
      finish('abort', { status: 0 });
    };
    if (promiseForm) return Object.assign(task, { abort });
    void task.catch(() => {});
    return { abort };
  }
  window.GM_xmlhttpRequest = details => request(details, false);
  window.GM.xmlHttpRequest = details => request(details, true);
}

function allowedUrl(value) {
  const url = new URL(value);
  return url.protocol === 'https:' && url.host === coverHost && !url.username && !url.password &&
    /^\/image\/[\w-]+$/.test(url.pathname);
}

async function imageBody(response) {
  const parts = [];
  let size = 0;
  for await (const bytes of response.body ?? []) {
    size += bytes.length;
    if (size > maxImageBytes) throw new Error('Image response exceeded the byte limit');
    parts.push(bytes);
  }
  return Buffer.concat(parts, size);
}

export async function registerImageBridge(context, fetchImage = fetch) {
  const pages = new WeakMap();
  const pending = new Map();
  await context.exposeBinding('__esjAcceptanceImage', async ({ page, frame }, input) => {
    const state = pages.get(page);
    if (!state || frame !== page.mainFrame()) return { kind: 'error' };
    const source = new URL(frame.url());
    if (source.protocol !== 'https:' || source.host !== guestHost || source.pathname !== guestBook.detail) return { kind: 'error' };
    if (input?.cancel) {
      const running = pending.get(input.cancel);
      if (running?.page === page) running.controller.abort();
      return { kind: 'abort' };
    }
    if (!state.urls.has(input?.url) || !allowedUrl(input.url) || input.method !== 'GET' || !input.anonymous ||
        !['blob', 'arraybuffer'].includes(input.type) || pending.has(input.id)) return { kind: 'error' };
    const record = { route: 'GM', url: publicAddress(input.url) };
    state.evidence.requests.push(record);
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(Math.min(15_000, Math.max(1, Number(input.timeout) || 8000)))]);
    pending.set(input.id, { page, controller });
    try {
      let url = new URL(input.url);
      for (let hops = 0; hops <= 3; hops++) {
        const response = await fetchImage(url.href, { credentials: 'omit', redirect: 'manual', signal });
        record.finalUrl = publicAddress(url);
        record.httpStatus = response.status;
        record.mime = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
        const issue = accessIssue(response.status, url, { challenge: response.headers.get('cf-mitigated') === 'challenge' });
        if (response.status >= 300 && response.status < 400 && issue?.code !== 'challenge') {
          const target = new URL(response.headers.get('location') ?? '', url);
          await response.body?.cancel();
          if (hops === 3 || !allowedUrl(target.href)) {
            record.failure = 'Unapproved or excessive image redirect';
            return { kind: 'error' };
          }
          (record.redirects ??= []).push({ status: response.status, url: publicAddress(target) });
          url = target;
          continue;
        }
        if (issue) {
          await response.body?.cancel();
          record.external = issue.reason;
          return { kind: 'success', status: response.status, statusText: response.statusText,
            finalUrl: url.href, mime: record.mime, payload: '' };
        }
        const bytes = await imageBody(response);
        record.bytes = bytes.length;
        record.sha256 = digest(bytes);
        if (!bytes.length || (!record.mime.startsWith('image/') && record.mime !== 'application/octet-stream')) {
          record.external = 'Image host returned an empty or non-image response';
        } else state.bodies.push({ bytes, record });
        return { kind: 'success', status: response.status, statusText: response.statusText, finalUrl: url.href,
          mime: record.mime, payload: bytes.toString('base64') };
      }
    } catch (error) {
      const kind = controller.signal.aborted ? 'abort' : signal.aborted ? 'timeout' : 'error';
      if (kind === 'timeout' || error instanceof TypeError) record.external = kind === 'timeout' ? 'Image host timed out' : 'Image network request failed';
      else record.failure = kind === 'abort' ? 'Image request canceled' : 'Unable to read image response within the bridge limits';
      return { kind };
    } finally {
      pending.delete(input.id);
    }
  });
  return async (page, detailHtml) => {
    const urls = await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return [...new Set([...doc.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]')]
        .flatMap(node => ['data-original', 'data-src', 'src'].map(attr => node.getAttribute(attr)))
        .filter(Boolean).map(url => new URL(url, location.href).href))];
    }, detailHtml);
    const evidence = { candidates: urls.map(publicAddress), requests: [] };
    const state = { urls: new Set(urls), evidence, bodies: [], readings: [] };
    pages.set(page, state);
    const requests = new Map();
    page.on('request', request => {
      if (request.resourceType() !== 'fetch') return;
      const prior = requests.get(request.redirectedFrom());
      if (!prior && !state.urls.has(request.url())) return;
      const record = { route: 'fetch', url: prior?.url ?? publicAddress(request.url()), finalUrl: publicAddress(request.url()) };
      requests.set(request, record);
      evidence.requests.push(record);
    });
    page.on('requestfailed', request => {
      const record = requests.get(request);
      if (record) record.failure = request.failure()?.errorText.match(/net::ERR_[A-Z_]+/)?.[0] ?? 'Browser image request failed';
    });
    page.on('console', message => {
      if (message.type() === 'error' && /CORS policy/i.test(message.text()) && urls.some(url => message.text().includes(url))) {
        evidence.cors = true;
      }
    });
    page.on('response', response => {
      const record = requests.get(response.request());
      if (!record) return;
      record.httpStatus = response.status();
      record.mime = response.headers()['content-type']?.split(';')[0].trim();
      if (record.httpStatus >= 300 && record.httpStatus < 400) return;
      const issue = accessIssue(record.httpStatus, new URL(response.url()), { challenge: response.headers()['cf-mitigated'] === 'challenge' });
      if (issue) record.external = issue.reason;
      if (!response.ok() || !record.mime?.startsWith('image/') || !allowedUrl(response.url())) return;
      state.readings.push(response.body().then(bytes => {
        record.bytes = bytes.length;
        record.sha256 = digest(bytes);
        state.bodies.push({ bytes, record });
      }).catch(() => { record.failure = 'Browser response body unavailable'; }));
    });
    return state;
  };
}

async function pixels(page, bytes, mime) {
  return page.evaluate(async ({ payload, mime }) => {
    const data = Uint8Array.from(atob(payload), char => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([data], { type: mime }));
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const context = canvas.getContext('2d', { alpha: false });
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 32, 32);
      context.drawImage(image, 0, 0, 32, 32);
      return { width: image.width, height: image.height, sample: [...context.getImageData(0, 0, 32, 32).data] };
    } finally { image.close(); }
  }, { payload: bytes.toString('base64'), mime });
}

export async function verifyCover(page, state, archive, pkg, status, details) {
  assert(state?.evidence.candidates.length, 'The fixed online sample no longer exposes its expected cover candidate');
  await Promise.all(state.readings);
  if (!state.bodies.length && status !== 'included' && state.evidence.requests.some(request => request.external)) {
    details.coverStage = 'remote-image-response';
    return { status: 'BLOCKED', reason: 'The public cover service did not deliver usable image data' };
  }
  assert(state.bodies.length, 'No real source cover bytes were captured by the acceptance harness');
  details.coverStage = 'source-decode';
  let validSource = false;
  for (const { bytes: input, record } of state.bodies) {
    let original;
    try { original = await pixels(page, input, record.mime); }
    catch { record.decode = 'invalid'; continue; }
    record.decode = 'ok';
    validSource = true;
    details.coverStage = 'epub-cover';
    assert.equal(status, 'included', 'The candidate retrieved a decodable cover but did not embed it');
    const cover = pkg.manifest.find(item => item.properties.includes('cover-image'));
    assert(cover?.id === 'cover-image' && cover.type === 'image/jpeg' && pkg.coverMeta === cover.id &&
      pkg.links.some(link => link.path === 'OEBPS/cover.xhtml' && link.resource && link.href === cover.href),
    'Cover metadata or cover XHTML does not point to the embedded JPEG');
    const output = archive.entry('OEBPS/' + cover.href);
    assert(output.length > 3 && output[0] === 255 && output[1] === 216 && output[2] === 255, 'Invalid cover JPEG signature');
    let packaged;
    try { packaged = await pixels(page, output, cover.type); } catch { assert.fail('Embedded cover JPEG could not be decoded'); }
    const scale = Math.min(1, 1600 / Math.max(original.width, original.height));
    if (packaged.width !== Math.round(original.width * scale) || packaged.height !== Math.round(original.height * scale)) continue;
    const difference = packaged.sample.reduce((sum, pixel, index) => sum + Math.abs(pixel - original.sample[index]), 0) / packaged.sample.length;
    if (difference > 12) continue;
    details.coverStage = 'verified';
    details.cover = { source: record.finalUrl ?? record.url, sourceSha256: record.sha256, sourceBytes: input.length,
      path: cover.href, sha256: digest(output), bytes: output.length, width: packaged.width, height: packaged.height,
      meanPixelDifference: Number(difference.toFixed(3)) };
    return;
  }
  if (!validSource && status !== 'included') return { status: 'BLOCKED', reason: 'The public cover response could not be decoded as an image' };
  assert.fail('Embedded cover does not match the decoded sample image');
}
