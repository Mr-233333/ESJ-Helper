import { readResponse, CHAPTER_TIMEOUT } from '../platform/request.js';

let conversionTables;

function makeConversionMap(source, target) {
  const map = new Map();
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) > 10000 && !map.has(source[i])) map.set(source[i], target[i]);
  }
  return map;
}

async function loadConversionTables() {
  const script = await readResponse(new URL('/assets/js/chinese_convert.js', location.origin), {
    credentials: 'same-origin'
  }, CHAPTER_TIMEOUT, response => response.text());
  // 只读取网页转换脚本里的字符表，兼容无法访问网页变量的脚本管理器。
  const simplified = /\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
  const traditional = /\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
  if (!simplified || simplified.length !== traditional?.length) throw new Error('無法讀取站內簡繁字表');
  return {
    simplified: makeConversionMap(traditional, simplified),
    traditional: makeConversionMap(simplified, traditional)
  };
}

export function getConversionTables() {
  conversionTables ||= loadConversionTables().catch(error => {
    conversionTables = undefined;
    throw error;
  });
  return conversionTables;
}

export async function getSiteConverter(mode) {
  const site = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
  const convert = mode === 'simplified' ? site.Simplified : site.Traditionalized;
  if (typeof convert === 'function') return text => convert.call(site, text);
  const map = (await getConversionTables())[mode];
  return text => Array.from(text, char => map.get(char) ?? char).join('');
}
