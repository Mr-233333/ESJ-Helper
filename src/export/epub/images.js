import { checkAbort } from '../../platform/abort.js';
import { readResponse, requestExternalImage } from '../../platform/request.js';
import { COVER_IMAGE } from './documents.js';

const IMAGE_TIMEOUT = 15000;
const MAX_CHAPTER_IMAGE_PIXELS = 5_600_000;
const COVER_TIMEOUT = 8000; // 单次封面请求的超时时间(毫秒)

export const MIME = {
  jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', svg: 'image/svg+xml'
};

const IMAGE_SIGNATURES = {
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  gif: [0x47, 0x49, 0x46, 0x38]
};

export async function downloadImage(absUrl, signal) {
  try {
    return await readResponse(absUrl, { credentials: 'omit', signal }, IMAGE_TIMEOUT, response => response.blob());
  } catch (error) {
    // 外链图可能允许页面显示，但不允许 fetch 读取图片数据。
    checkAbort(signal);
    if (error.name !== 'TypeError') throw error;
    const url = new URL(absUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin === location.origin || url.username || url.password) {
      throw error;
    }
    return requestExternalImage(url.href, IMAGE_TIMEOUT, signal);
  }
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

async function fetchCover(url, signal) {
  const sameOrigin = new URL(url).origin === location.origin;
  try {
    return await readResponse(url, {
      credentials: sameOrigin ? 'same-origin' : 'omit',
      referrerPolicy: 'no-referrer', signal
    }, COVER_TIMEOUT, response => response.blob());
  } catch (error) {
    checkAbort(signal);
    if (sameOrigin) throw error;
    return requestExternalImage(url, COVER_TIMEOUT, signal);
  }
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

export async function prepareChapterImage(blob, url, signal) {
  const header = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  checkAbort(signal);
  const extension = Object.keys(IMAGE_SIGNATURES).find(ext =>
    IMAGE_SIGNATURES[ext].every((byte, i) => header[i] === byte));

  if (!extension && (blob.type === MIME.svg || /\.svg$/i.test(new URL(url).pathname))) {
    const vector = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml').documentElement;
    checkAbort(signal);
    if (vector.localName === 'svg' && vector.namespaceURI === 'http://www.w3.org/2000/svg' && !vector.querySelector('parsererror')) {
      return { blob, extension: 'svg' };
    }
  }

  // Apple Books 对正文插图的像素面积有限制。小图保留原文件，避免重复压缩。
  const input = extension ? blob.slice(0, blob.size, MIME[extension]) : blob;
  const image = await createImageBitmap(input);
  try {
    checkAbort(signal);
    const scale = Math.min(1, Math.sqrt(MAX_CHAPTER_IMAGE_PIXELS / (image.width * image.height)));
    if (extension && scale === 1) return { blob, extension };
    const output = extension === 'jpg' ? 'jpg' : 'png';
    const width = Math.floor(image.width * scale);
    const height = Math.floor(image.height * scale);
    return { blob: await encodeImage(image, MIME[output], width, height, signal), extension: output };
  } finally {
    image.close();
  }
}

async function coverAsJpeg(blob, signal) {
  const image = await createImageBitmap(blob);
  try {
    checkAbort(signal);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const jpeg = await encodeImage(image, COVER_IMAGE.type, Math.round(image.width * scale), Math.round(image.height * scale), signal);
    return new Uint8Array(await jpeg.arrayBuffer());
  } finally {
    image.close();
  }
}

export async function loadBookCover(signal) {
  const urls = coverCandidates();
  for (const url of urls) {
    try {
      const data = await coverAsJpeg(await fetchCover(url, signal), signal);
      return { data, status: 'coverIncluded' };
    } catch (e) {
      checkAbort(signal);
      console.warn('[ESJ Zone EPUB] 封面下载或转换失败', url, e);
    }
  }
  return { data: null, status: urls.size ? 'coverFailed' : 'coverMissing' };
}
