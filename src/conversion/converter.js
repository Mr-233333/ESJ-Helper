import { trace } from '../diagnostics.js';
import { checkAbort } from '../platform/abort.js';
import { getOpenCCConverter } from './opencc.js';
import { getSiteConverter } from './site.js';

export async function getConverter(mode, engine, idioms, unavailableMessage, signal) {
  checkAbort(signal);
  if (mode === 'original') return null;
  try {
    if (engine === 'opencc') return await getOpenCCConverter(mode, idioms, signal);
    return await getSiteConverter(mode, signal);
  } catch {
    checkAbort(signal);
    trace(signal, 'converterFailed', engine);
    throw new Error(unavailableMessage);
  }
}
