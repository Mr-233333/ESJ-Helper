import { inflateSync } from 'fflate';
import { ConverterBuilder } from 'opencc-js/core';

const names = 'CJK_Compatibility_Ideographs STCharacters STPhrases STPhrases_GeneratedFromRegionalPhrases TSCharacters TSPhrases TWPhrases TWPhrasesRev TWVariants TWVariantsPhrases TWVariantsRev TWVariantsRevPhrases'.split(' ');
const modes = ['s2tw', 's2twp', 'tw2s', 'tw2sp'];
const root = 'opencc_data/data/';
const paths = new Set([...names.map(name => root + name + '.txt'), ...modes.map(mode => root + 'config/' + mode + '.json')]);
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function ensure(value) {
  if (!value) throw new Error('Invalid OpenCC data');
}

// Only called with a verified Wheel. This fixed upstream ZIP has no extra
// fields, descriptors, comment, encryption, ZIP64 or split volumes.
export function indexWheel(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const u16 = p => data.getUint16(p, true);
  const u32 = p => data.getUint32(p, true);
  const end = bytes.length - 22;
  ensure(end >= 0 && bytes.length <= 1572864 && u32(end) === 0x06054b50 && !u32(end + 4) && !u16(end + 20));
  const count = u16(end + 10), directory = u32(end + 16);
  ensure(count <= 256 && count === u16(end + 8) && directory + u32(end + 12) === end);
  const selected = new Map();
  let total = 0, p = directory, previous = 0;
  for (let i = 0; i < count; i++) {
    ensure(p + 46 <= end && u32(p) === 0x02014b50 && !u16(p + 8) && !u32(p + 30) && !u16(p + 34));
    const method = u16(p + 10), size = u32(p + 20), length = u32(p + 24);
    const n = u16(p + 28), local = u32(p + 42), start = local + 30 + n;
    ensure(n && p + 46 + n <= end && local === previous && start + size <= directory &&
      u32(local) === 0x04034b50 && !u16(local + 6) && u16(local + 8) === method &&
      u32(local + 14) === u32(p + 16) && u32(local + 18) === size && u32(local + 22) === length &&
      u32(local + 26) === n && length !== 0xffffffff && (method === 8 || (method === 0 && length === size)));
    const name = utf8.decode(bytes.subarray(p + 46, p + 46 + n));
    ensure(name === utf8.decode(bytes.subarray(local + 30, start)));
    if (paths.has(name)) {
      total += length;
      ensure(!selected.has(name) && size && length && length <= 1310720 && total <= 1572864);
      selected.set(name, () => {
        const input = bytes.subarray(start, start + size);
        const output = method ? inflateSync(input, { out: new Uint8Array(length + 1) }) : input;
        ensure(output.length === length);
        return output;
      });
    }
    previous = start + size;
    p += 46 + n;
  }
  ensure(previous === directory && p === end && selected.size === paths.size);
  return selected;
}

function dictionary(source) {
  const words = [];
  for (const row of source.split('\n')) {
    const line = row.trim();
    if (!line || line.startsWith('#')) continue;
    const tab = line.indexOf('\t');
    const key = line.slice(0, tab);
    const space = line.indexOf(' ', tab);
    const value = line.slice(tab + 1, space < 0 ? undefined : space);
    ensure(tab > 0 && value);
    if (key !== value || key.length > 1) words.push([key, value]);
  }
  return words;
}

export function wheelConverter(bytes) {
  const files = indexWheel(bytes);
  const parsed = new Map();
  function group(node, segmentation = false) {
    if (!segmentation && node.may_output_tofu) return [];
    if (node.type === 'group') return node.dicts.flatMap(child => group(child, segmentation));
    const path = root + node.file;
    ensure(node.type === 'text' && files.has(path) && path.endsWith('.txt'));
    if (!parsed.has(path)) parsed.set(path, dictionary(utf8.decode(files.get(path)())));
    return [parsed.get(path)];
  }
  const chain = stages => stages.map(stage => group(stage.dict)).filter(dicts => dicts.length);
  // ConverterBuilder looks up just the requested configuration. Keep the
  // opposite direction compressed until it is actually used.
  const configs = {};
  function prepare(mode) {
    ensure(modes.includes(mode));
    if (configs[mode]) return;
    const config = JSON.parse(utf8.decode(files.get(root + 'config/' + mode + '.json')()));
    // core accepts a single array of pairs for segmentation. Preserve
    // loadDictGroup's reverse priority without rebuilding large strings.
    const groups = group(config.segmentation.dict, true);
    configs[mode] = { normalizationChain: chain(config.normalization || []),
      segmentation: groups.length === 1 ? groups[0] : groups.reverse().flat(), conversionChain: chain(config.conversion_chain) };
  }
  const locales = { cn: [], tw: [], twp: [] };
  const build = ConverterBuilder({ from: locales, to: locales, configs });
  return async ({ from, to }) => {
    const mode = from === 'cn' ? 's2' + to : from === 'twp' ? 'tw2sp' : 'tw2s';
    if (!configs[mode]) {
      prepare(mode);
      // Give pending input a turn between the large STPhrases parse and Trie construction.
      if (from === 'cn') await (globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)));
    }
    return build({ from, to });
  };
}
