import { checkAbort, shareRead } from '../platform/abort.js';
import { openccData, verifyData } from '../platform/data-sources.js';
import { readVerified, putVerified } from '../platform/public-store.js';
import { deferLocalWrite } from '../platform/data-idle.js';

const prefix = 'esj:derived:opencc:s2tw:';
export const c2 = {
  key: prefix + 'c2-v1:' + openccData.version + ':' + openccData.sha,
  size: 1089022,
  sha: '6f5ba2e68f870f04d791b55c5270c456f8a2665c9a0dd982249f4093bac88015',
  entries: [
    ['CJK_Compatibility_Ideographs.txt', 8834],
    ['STCharacters.txt', 34935],
    ['STPhrases.txt', 1006430],
    ['STPhrases_GeneratedFromRegionalPhrases.txt', 15522],
    ['TWPhrases.txt', 19326],
    ['TWVariants.txt', 482],
    ['TWVariantsPhrases.txt', 417],
    ['config/s2tw.json', 1483],
    ['config/s2twp.json', 1593]
  ].map(([name, length]) => ['opencc_data/data/' + name, length])
};

// Called only with the index of the verified official Wheel.
export async function assembleC2(files) {
  const bytes = new Uint8Array(c2.size);
  let offset = 0;
  for (const [path, length] of c2.entries) {
    const part = files.get(path)();
    if (part.length !== length) throw new Error('Unexpected OpenCC file size');
    bytes.set(part, offset);
    offset += length;
  }
  if (offset !== bytes.length) throw new Error('Unexpected C2 size');
  return verifyData(c2, bytes);
}

// Scan keys only, within this direction family and only when replacing a record.
// Pruning and the new record commit together or not at all.
function pruneOld(store) {
  const cursor = store.openKeyCursor(IDBKeyRange.bound(prefix, prefix + '\uffff'));
  cursor.onsuccess = () => {
    const item = cursor.result;
    if (!item) return;
    const suffix = item.key.slice(prefix.length);
    const match = /^c2-v[01]:(\d+\.\d+\.\d+):[a-f0-9]{64}$/.exec(suffix);
    if (match && item.key !== c2.key &&
        match[1].localeCompare(openccData.version, 'en', { numeric: true }) <= 0) store.delete(item.key);
    item.continue();
  };
}

// The converter memoizes parsed dictionaries and configurations. Release the
// large view on first use, retaining only small slices for the other mode.
export function installC2(files, verified) {
  let offset = 0;
  for (const [path, length] of c2.entries) {
    const extract = files.get(path);
    const start = offset;
    offset += length;
    const part = path.endsWith('/STPhrases.txt') ? verified.subarray(start, offset) : verified.slice(start, offset);
    files.set(path, () => {
      files.set(path, extract);
      return part;
    });
  }
}

export function createS2Cache(files) {
  let pending = false, release;
  const prepare = shareRead(async signal => {
    const record = await readVerified(c2.key, c2, signal, 60);
    checkAbort(signal);
    if (record.status === 'hit') {
      installC2(files, record.bytes);
    } else if (record.status === 'missing' || record.status === 'corrupt') {
      // Retain just the files requested by the current conversion. The idle
      // writer fills the gaps without building the other mode's converter.
      pending = true;
      for (const [path] of c2.entries) {
        const extract = files.get(path);
        if (path.endsWith('/STPhrases.txt')) release = () => files.set(path, extract);
        let bytes;
        files.set(path, () => bytes ||= extract());
      }
    }
  });

  async function write(signal) {
    const commit = async () => {
      checkAbort(signal);
      const packed = await assembleC2(files);
      checkAbort(signal);
      await putVerified(c2.key, packed, signal, pruneOld);
    };
    try {
      if (navigator.locks?.request) {
        await navigator.locks.request(c2.key, { ifAvailable: true }, lock => lock && commit());
      } else await commit();
    } finally {
      if (!signal.aborted) {
        release();
        pending = false;
      }
    }
  }

  return {
    prepare,
    afterBuild(signal) {
      if (pending) deferLocalWrite(write, signal);
    }
  };
}
