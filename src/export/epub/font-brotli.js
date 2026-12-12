import dictionary from 'brotli/dec/dictionary.js';

import { BrotliDecompress } from 'brotli/dec/decode.js';
import { BrotliInput, BrotliOutput } from 'brotli/dec/streams.js';

// The build aliases dictionary-data.init to an empty initializer. Only the
// verified, transferred RFC dictionary can fill this slot.
self.installDictionary = bytes => { dictionary.dictionary = bytes; };

// Reject a stream that tries to grow the directory-sized output buffer.
self.decodeTables = (input, length) => {
  const output = new BrotliOutput(new Uint8Array(length));
  const buffer = output.buffer;
  Object.defineProperty(output, 'buffer', { get: () => buffer, set() { throw new RangeError(); } });
  BrotliDecompress(new BrotliInput(input), output);
  if (output.pos !== length) throw new RangeError();
  return output.buffer;
};
