import { checkAbort, waitWithSignal } from '../platform/abort.js';
import { getData } from '../platform/data-cache.js';
import { openccData } from '../platform/data-sources.js';
import { wheelConverter } from './wheel.js';

const converters = new Map();
let factory;

export async function loadOpenCC(signal) {
  const bytes = await getData(openccData, signal);
  checkAbort(signal);
  factory ||= wheelConverter(bytes);
  return factory;
}

export async function getOpenCCConverter(mode, idioms, signal) {
  const build = await loadOpenCC(signal);
  checkAbort(signal);
  const key = mode + ':' + idioms;
  if (!converters.has(key)) {
    const taiwan = idioms ? 'twp' : 'tw';
    const task = build(mode === 'simplified' ? { from: taiwan, to: 'cn' } : { from: 'cn', to: taiwan });
    converters.set(key, task);
    task.catch(() => converters.delete(key));
  }
  return waitWithSignal(converters.get(key), signal);
}

export function isOpenCCLoaded() {
  return Boolean(factory);
}
