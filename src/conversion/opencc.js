import { checkAbort, waitWithSignal } from '../platform/abort.js';
import { getData } from '../platform/data-cache.js';
import { openccData } from '../platform/data-sources.js';
import { createS2Cache } from './s2-cache.js';
import { indexWheel, wheelConverter } from './wheel.js';

const converters = new Map();
let factory, s2;

export async function loadOpenCC(signal) {
  const bytes = await getData(openccData, signal);
  checkAbort(signal);
  if (!factory) {
    const files = indexWheel(bytes);
    factory = wheelConverter(files);
    s2 = createS2Cache(files);
  }
  return factory;
}

export async function getOpenCCConverter(mode, idioms, signal) {
  const build = await loadOpenCC(signal);
  checkAbort(signal);
  const traditional = mode === 'traditional';
  if (traditional) await s2.prepare(signal);
  checkAbort(signal);
  const key = mode + ':' + idioms;
  if (!converters.has(key)) {
    const taiwan = idioms ? 'twp' : 'tw';
    const task = build(mode === 'simplified' ? { from: taiwan, to: 'cn' } : { from: 'cn', to: taiwan });
    converters.set(key, task);
    task.catch(() => converters.delete(key));
  }
  const convert = await waitWithSignal(converters.get(key), signal);
  if (traditional) s2.afterBuild(signal);
  return convert;
}

export function isOpenCCLoaded() {
  return Boolean(factory);
}
