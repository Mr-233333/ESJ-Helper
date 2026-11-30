import { getOpenCCConverter } from './opencc.js';
import { getSiteConverter } from './site.js';

export async function getConverter(mode, engine, idioms, unavailableMessage) {
  if (mode === 'original') return null;
  try {
    if (engine === 'opencc') return await getOpenCCConverter(mode, idioms);
    return await getSiteConverter(mode);
  } catch {
    throw new Error(unavailableMessage);
  }
}
