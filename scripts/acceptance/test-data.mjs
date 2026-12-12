import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openccData, brotliData, readBinary, verifyData } from '../../src/platform/data-sources.js';

const directory = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'esj-data');
const path = spec => join(directory, spec.sha);
export async function offlineBytes(spec) {
  return verifyData(spec, await readFile(path(spec)));
}

// Network access is confined to the explicit dependency setup step.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await mkdir(directory, { recursive: true });
  for (const spec of [openccData, brotliData]) {
    try { await offlineBytes(spec); continue; } catch { /* Cold or corrupt cache. */ }
    for (const url of spec.sources) {
      try {
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
        const bytes = await verifyData(spec, await readBinary(response, url, spec.size));
        await writeFile(path(spec), bytes);
        break;
      } catch { /* Try another pinned source. */ }
    }
    await offlineBytes(spec);
  }
}
