import { readResponse, CHAPTER_TIMEOUT } from '../platform/request.js';

const tablePath = '/assets/js/chinese_convert.js';
const tableCacheKey = 'esj-helper-conversion-tables';
const tableCacheVersion = 1;
const day = 24 * 60 * 60 * 1000;
const tableMaxAge = 7 * day;
const tableStaleLimit = 30 * day;
const tableRetryDelay = 60 * 1000;
let cachedTables;
let tablesUntil = 0;
let pendingTables;

function makeConversionMap(source, target) {
  const map = new Map();
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) > 10000 && !map.has(source[i])) map.set(source[i], target[i]);
  }
  return map;
}

function tableEntries(entries) {
  return Array.isArray(entries) && entries.length > 0 && entries.length <= 65536 &&
    entries.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(char => typeof char === 'string' && char.length === 1));
}

function readCachedTables(now) {
  try {
    const cache = JSON.parse(localStorage.getItem(tableCacheKey));
    if (cache?.version !== tableCacheVersion || cache.source !== tablePath ||
        !Number.isFinite(cache.savedAt) || cache.savedAt > now || now - cache.savedAt >= tableStaleLimit ||
        !tableEntries(cache.simplified) || !tableEntries(cache.traditional)) return;
    return {
      savedAt: cache.savedAt,
      tables: { simplified: new Map(cache.simplified), traditional: new Map(cache.traditional) }
    };
  } catch { /* Unavailable or corrupt storage can be replaced by the network response. */ }
}

function writeCachedTables(tables, savedAt) {
  try {
    localStorage.setItem(tableCacheKey, JSON.stringify({
      version: tableCacheVersion, source: tablePath, savedAt,
      simplified: [...tables.simplified], traditional: [...tables.traditional]
    }));
  } catch { /* Keep the in-memory tables if site storage is unavailable. */ }
}

function buildTables(simplified, traditional) {
  if (typeof simplified !== 'string' || !simplified.length || simplified.length !== traditional?.length) {
    throw new Error('無法讀取站內簡繁字表');
  }
  return {
    simplified: makeConversionMap(traditional, simplified),
    traditional: makeConversionMap(simplified, traditional)
  };
}

async function fetchConversionTables(revalidate) {
  const script = await readResponse(new URL(tablePath, location.origin), {
    credentials: 'same-origin', cache: revalidate ? 'no-cache' : 'default'
  }, CHAPTER_TIMEOUT, response => response.text());
  // 只读取网页转换脚本里的字符表，兼容无法访问网页变量的脚本管理器。
  const simplified = /\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
  const traditional = /\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
  return buildTables(simplified, traditional);
}

function remember(tables, until) {
  cachedTables = tables;
  tablesUntil = until;
  return tables;
}

function nativeSite() {
  return typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
}

async function loadConversionTables() {
  const now = Date.now();
  const saved = readCachedTables(now);
  if (saved && now < saved.savedAt + tableMaxAge) return remember(saved.tables, saved.savedAt + tableMaxAge);
  try {
    const tables = await fetchConversionTables(Boolean(saved));
    const savedAt = Date.now();
    writeCachedTables(tables, savedAt);
    return remember(tables, savedAt + tableMaxAge);
  } catch (error) {
    if (saved && Date.now() < saved.savedAt + tableStaleLimit) {
      return remember(saved.tables, Math.min(Date.now() + tableRetryDelay, saved.savedAt + tableStaleLimit));
    }
    try {
      const site = nativeSite();
      return remember(buildTables(site.JTPYStr(), site.FTPYStr()), Date.now() + tableRetryDelay);
    } catch { throw error; }
  }
}

export function getConversionTables() {
  if (Date.now() < tablesUntil) return Promise.resolve(cachedTables);
  pendingTables ||= loadConversionTables().finally(() => { pendingTables = undefined; });
  return pendingTables;
}

export async function getSiteConverter(mode) {
  try {
    const map = (await getConversionTables())[mode];
    return text => {
      let result = '';
      for (let i = 0; i < text.length; i++) result += map.get(text[i]) ?? text[i];
      return result;
    };
  } catch (error) {
    const site = nativeSite();
    const convert = mode === 'simplified' ? site.Simplified ?? site.Simplized : site.Traditionalized;
    if (typeof convert === 'function') return text => convert.call(site, text);
    throw error;
  }
}
