// This stream uses a reference to the RFC 7932 standard dictionary.
export const sample = new Uint8Array([27, 9, 0, 248, 37, 0, 2, 152, 40, 133]);
export function checkSample(bytes) {
  return new TextDecoder().decode(bytes) === 'dictionary';
}

export async function nativeDecode(input, length) {
  const reader = new Blob([input]).stream().pipeThrough(new DecompressionStream('brotli')).getReader();
  const output = new Uint8Array(length);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > length) throw new RangeError();
      output.set(value, offset);
      offset += value.length;
    }
    if (offset !== length) throw new RangeError();
    return output;
  } finally { void reader.cancel().catch(() => {}); }
}

let probe;
export function nativeBrotli() {
  if (!probe) {
    let timer;
    probe = Promise.race([nativeDecode(sample, 10).then(checkSample, () => false),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), 1200); })]).finally(() => clearTimeout(timer));
  }
  return probe;
}
