import { BrotliDecompress } from 'brotli/dec/decode.js';
import { BrotliInput, BrotliOutput } from 'brotli/dec/streams.js';

// Reject a stream that tries to grow the directory-sized output buffer.
self.decodeTables = (input, length) => {
  const output = new BrotliOutput(new Uint8Array(length));
  const buffer = output.buffer;
  Object.defineProperty(output, 'buffer', { get: () => buffer, set() { throw new RangeError(); } });
  BrotliDecompress(new BrotliInput(input), output);
  if (output.pos !== length) throw new RangeError();
  return output.buffer;
};
