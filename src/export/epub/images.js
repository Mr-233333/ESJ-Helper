import { trace, measure } from '../../diagnostics.js';
import { checkAbort } from '../../platform/abort.js';
import { fetchImage, imageBudget, imageManager, requestExternalImage, sleep } from '../../platform/request.js';
import { COVER_IMAGE } from './documents.js';

const IMAGE_TIMEOUT = 90000;
const MAX_CHAPTER_IMAGE_PIXELS = 5_600_000;

export const MIME = {
  jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml'
};

const IMAGE_SIGNATURES = {
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  gif: [0x47, 0x49, 0x46, 0x38]
};

export async function downloadImage(absUrl, signal, budget = imageBudget(), cover = false) {
  const url = new URL(absUrl);
  const external = url.origin !== location.origin;
  if (!budget.manager) {
    try {
      return await fetchImage(absUrl, {
        credentials: cover && !external ? 'same-origin' : 'omit',
        referrerPolicy: cover ? 'no-referrer' : undefined, signal
      }, IMAGE_TIMEOUT, budget);
    } catch (error) {
      checkAbort(signal);
      // A readable CORS response can still conceal Content-Range. Only
      // change transport for an eligible URL, never bypass an HTTP refusal.
      const rangeFailed = error.ranged && (error.status === 416 ||
        ['range', 'body', 'truncated', 'timeout'].includes(error.kind));
      if (!external || !['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
          (error.kind !== 'network' && !rangeFailed) || !imageManager()) throw error;
      budget.manager = true;
      budget.first = error.kind;
      budget.range = false;
    }
  }
  return requestExternalImage(url.href, IMAGE_TIMEOUT, signal, budget);
}

export function retryImage(error, budget) {
  if (!error?.retryable || budget.retryAt || !budget.requests) return false;
  const delay = Math.max(600, (error.retryAt || 0) - Date.now());
  if (delay >= budget.remaining) return false;
  budget.first = error.kind;
  budget.http = error.status;
  budget.remaining -= delay;
  budget.retryAt = Date.now() + delay;
  return true;
}

function coverCandidates() {
  const urls = new Set();
  function add(value) {
    if (!value?.trim()) return;
    let url;
    try { url = new URL(value.trim(), document.baseURI); } catch (e) { return; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
    const filename = url.pathname.split('/').pop();
    if (/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(filename)) return;
    url.hash = '';
    urls.add(url.href);
  }

  function addImage(img) {
    add(img.getAttribute('data-original'));
    add(img.getAttribute('data-src'));
    add(img.currentSrc);
    add(img.getAttribute('src'));
  }

  document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]')
    .forEach(addImage);
  for (const selector of ['meta[property="og:image:secure_url"]', 'meta[property="og:image"]',
    'meta[name="twitter:image"], meta[property="twitter:image"]', 'meta[itemprop="image"]']) {
    document.querySelectorAll(selector).forEach(meta => add(meta.getAttribute('content')));
  }
  document.querySelectorAll('#details .description img').forEach(img => {
    const label = [img.getAttribute('alt'), img.getAttribute('title')].filter(Boolean).join(' ');
    if (/封面|表紙|\bcover\b/i.test(label)) addImage(img);
  });
  return urls;
}

async function encodeImage(image, type, width, height, signal) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  try {
    const jpeg = type === MIME.jpg;
    const context = canvas.getContext('2d', { alpha: !jpeg });
    if (jpeg) {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.92));
    checkAbort(signal);
    if (!blob || blob.type !== type) throw new Error('无法生成 EPUB 图片');
    return blob;
  } finally {
    canvas.width = canvas.height = 1;
  }
}

async function imageFormat(blob, signal) {
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  checkAbort(signal);
  const magic = String.fromCharCode(...header);
  if (magic.startsWith('RIFF') && magic.slice(8) === 'WEBP') return 'webp';
  return Object.keys(IMAGE_SIGNATURES).find(ext =>
    IMAGE_SIGNATURES[ext].every((byte, i) => header[i] === byte));
}

export async function prepareChapterImage(blob, url, signal) {
  const extension = await imageFormat(blob, signal);

  if (!extension && (blob.type === MIME.svg || /\.svg$/i.test(new URL(url).pathname))) {
    const vector = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml').documentElement;
    checkAbort(signal);
    if (vector.localName === 'svg' && vector.namespaceURI === 'http://www.w3.org/2000/svg' && !vector.querySelector('parsererror')) {
      return { blob, extension: 'svg' };
    }
  }

  // Apple Books 对正文插图的像素面积有限制。小图保留原文件，避免重复压缩。
  const input = extension ? blob.slice(0, blob.size, MIME[extension]) : blob;
  const image = await measure(signal, 'imageDecode', () => createImageBitmap(input));
  try {
    checkAbort(signal);
    if (!(image.width > 0 && image.height > 0)) throw new Error('图片尺寸无效');
    const scale = Math.min(1, Math.sqrt(MAX_CHAPTER_IMAGE_PIXELS / (image.width * image.height)));
    if (extension && scale === 1) return { blob, extension };
    const output = extension === 'jpg' ? 'jpg' : 'png';
    const width = Math.floor(image.width * scale);
    const height = Math.floor(image.height * scale);
    return { blob: await measure(signal, 'imageEncode', () => encodeImage(image, MIME[output], width, height, signal)), extension: output };
  } finally {
    image.close();
  }
}

async function prepareCover(blob, signal) {
  const webp = await imageFormat(blob, signal) === 'webp';
  const input = webp ? blob.slice(0, blob.size, MIME.webp) : blob;
  const image = await measure(signal, 'coverDecode', () => createImageBitmap(input));
  try {
    checkAbort(signal);
    if (!(image.width > 0 && image.height > 0)) throw new Error('封面尺寸无效');
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const keep = webp && scale === 1;
    const asset = keep ? { ...COVER_IMAGE, href:'images/cover.webp', type:MIME.webp } : COVER_IMAGE;
    const output = keep ? blob : await measure(signal, 'coverEncode', () => encodeImage(image, COVER_IMAGE.type,
      Math.round(image.width * scale), Math.round(image.height * scale), signal));
    const data = new Uint8Array(await measure(signal, 'coverBytes', () => output.arrayBuffer()));
    checkAbort(signal);
    return { data, asset };
  } finally {
    image.close();
  }
}

export async function loadBookCover(signal) {
  const urls = coverCandidates();
  let index = 0;
  for (const url of urls) {
    const alias = 'cover' + ++index;
    const budget = imageBudget();
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const cover = await prepareCover(await measure(signal, 'coverRead', () => downloadImage(url, signal, budget, true)), signal);
        trace(signal, 'image', alias, null, budget, null, true);
        return { ...cover, status: 'coverIncluded' };
      } catch (error) {
        checkAbort(signal);
        if (attempt || !retryImage(error, budget)) {
          trace(signal, 'image', alias, error, budget, null, true);
          break;
        }
        await measure(signal, 'coverBackoff', () => sleep(budget.retryAt - Date.now(), signal));
      }
    }
  }
  return { data: null, status: urls.size ? 'coverFailed' : 'coverMissing' };
}
