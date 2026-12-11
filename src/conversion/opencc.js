import { checkAbort, waitWithSignal } from '../platform/abort.js';

const OPENCC_URL = 'https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js';
const OPENCC_INTEGRITY = 'sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN';
const OPENCC_TIMEOUT = 12000;

const openCCConverters = new Map();
let openCCLibrary;
let openCCLoad;

function openCCPageBridge() {
  const library = window.OpenCC;
  if (typeof library?.Converter !== 'function') return;
  const bridge = document.currentScript;
  const converters = new Map();

  bridge.addEventListener('esj-opencc-convert', () => {
    const { from, to, input } = bridge.dataset;
    const key = from + ':' + to;
    if (!converters.has(key)) converters.set(key, library.Converter({ from, to }));
    bridge.dataset.output = converters.get(key)(input);
  });
  bridge.dataset.ready = '';
}

function getBridgedOpenCC() {
  // Safari Userscripts 的隔离环境可能无法直接读取页面全局变量。
  // 桥接节点初始化后立即移出页面，转换数据只在这个节点上同步传递。
  const bridge = document.createElement('script');
  bridge.textContent = `(${openCCPageBridge.toString()})();`;
  document.head.appendChild(bridge);
  bridge.remove();
  if (!bridge.hasAttribute('data-ready')) throw new Error('OpenCC unavailable');
  return {
    Converter: ({ from, to }) => input => {
      Object.assign(bridge.dataset, { from, to, input });
      try {
        bridge.dispatchEvent(new Event('esj-opencc-convert'));
        if (!bridge.hasAttribute('data-output')) throw new Error('OpenCC conversion failed');
        return bridge.dataset.output;
      } finally {
        delete bridge.dataset.input;
        delete bridge.dataset.output;
      }
    }
  };
}

export function loadOpenCC() {
  openCCLoad ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const finish = (error, library) => {
      clearTimeout(timer);
      script.onload = script.onerror = null;
      script.remove();
      if (error) reject(error);
      else resolve(library);
    };
    const timer = setTimeout(() => finish(new Error('OpenCC load timed out')), OPENCC_TIMEOUT);

    script.onload = () => {
      try {
        const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
        const library = page.OpenCC;
        finish(null, typeof library?.Converter === 'function' ? library : getBridgedOpenCC());
      } catch (error) {
        finish(error);
      }
    };
    script.onerror = () => finish(new Error('OpenCC load failed'));
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.referrerPolicy = 'no-referrer';
    script.integrity = OPENCC_INTEGRITY;
    try {
      script.src = OPENCC_URL;
      document.head.appendChild(script);
    } catch (error) {
      finish(error);
    }
  }).then(library => {
    openCCLibrary = library;
    return library;
  }).catch(error => {
    openCCLoad = undefined;
    throw error;
  });
  return openCCLoad;
}

export async function getOpenCCConverter(mode, idioms, signal) {
  const library = await waitWithSignal(loadOpenCC(), signal);
  checkAbort(signal);
  const key = mode + ':' + idioms;
  if (!openCCConverters.has(key)) {
    const taiwan = idioms ? 'twp' : 'tw';
    const options = mode === 'simplified' ? { from: taiwan, to: 'cn' } : { from: 'cn', to: taiwan };
    openCCConverters.set(key, library.Converter(options));
  }
  return openCCConverters.get(key);
}

export function isOpenCCLoaded() {
  return Boolean(openCCLibrary);
}
