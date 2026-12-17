import { storageFailure } from '../platform/public-store.js';
import { trace } from '../diagnostics.js';
import { checkAbort, shareRead } from '../platform/abort.js';
import { readResponse, CHAPTER_TIMEOUT } from '../platform/request.js';

const tablePath = '/assets/js/chinese_convert.js';
const tableCacheKey = 'esj-helper-conversion-tables';
const tableCacheVersion = 1;
const tableRetryKey = `${tableCacheKey}-retry-${tableCacheVersion}`;
const day = 24 * 60 * 60 * 1000;
const tableMaxAge = 7 * day;
const tableStaleLimit = 30 * day;
const tableRetryDelay = 60 * 1000;
let cachedTables;
let pendingTables;
let retryAt = 0;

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

export function inspectSiteTables() {
  const now = Date.now();
  if (cachedTables && now - cachedTables.savedAt < tableMaxAge) return 'memory';
  return readCachedTables(now, true);
}

function readCachedTables(now, inspect = false) {
  try {
    const raw = localStorage.getItem(tableCacheKey);
    if (inspect && raw === null) return 'missing';
    const cache = JSON.parse(raw);
    if (cache?.version !== tableCacheVersion || cache.source !== tablePath ||
        !Number.isFinite(cache.savedAt) || cache.savedAt > now ||
        !tableEntries(cache.simplified) || !tableEntries(cache.traditional)) return inspect ? 'corrupt' : undefined;
    if (inspect) return now - cache.savedAt >= tableMaxAge ? 'expired' : 'hit';
    if (now - cache.savedAt >= tableStaleLimit) return;
    return {
      savedAt: cache.savedAt,
      tables: { simplified: new Map(cache.simplified), traditional: new Map(cache.traditional) }
    };
  } catch (error) {
    if (inspect) return error instanceof SyntaxError ? 'corrupt' : storageFailure(error);
  }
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
  if (typeof simplified !== 'string' || typeof traditional !== 'string' || !simplified.length || simplified.length !== traditional.length) {
    throw new Error('無法讀取站內簡繁字表');
  }
  return {
    simplified: makeConversionMap(traditional, simplified),
    traditional: makeConversionMap(simplified, traditional)
  };
}

async function fetchConversionTables(revalidate, signal) {
  const script = await readResponse(new URL(tablePath, location.origin), {
    credentials: 'same-origin', cache: revalidate ? 'no-cache' : 'default', signal
  }, CHAPTER_TIMEOUT, response => response.text());
  // 只读取网页转换脚本里的字符表，兼容无法访问网页变量的脚本管理器。
  const simplified = /\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
  const traditional = /\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
  return buildTables(simplified, traditional);
}

function remember(tables) {
  const savedAt = Date.now();
  cachedTables = { tables, savedAt };
  writeCachedTables(tables, savedAt);
  return tables;
}

function nativeSite() {
  return typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
}

function readPageTables() {
  const site = nativeSite();
  try {
    if (typeof site.JTPYStr === 'function' && typeof site.FTPYStr === 'function') {
      return buildTables(site.JTPYStr(), site.FTPYStr());
    }
  } catch { /* An isolated userscript may expose only part of the page's window. */ }
  if (typeof document === 'undefined' || !document.head || !document.querySelector('script[src*="/assets/js/chinese_convert.js"]')) return;
  const bridge = document.createElement('script');
  bridge.textContent = `(${function copyPageTables() {
    try {
      const target = document.currentScript;
      target.dataset.simplified = window.JTPYStr();
      target.dataset.traditional = window.FTPYStr();
    } catch { /* Use the HTTPS asset when the page dictionary is unavailable. */ }
  }.toString()})();`;
  try {
    document.head.appendChild(bridge);
    return buildTables(bridge.dataset.simplified, bridge.dataset.traditional);
  } catch { /* A page policy may block inline scripts. */ }
  finally { bridge.remove(); }
}

function nextRetry(now) {
  try {
    const saved = Number(localStorage.getItem(tableRetryKey));
    if (saved > now && saved <= now + tableRetryDelay) return Math.max(retryAt, saved);
  } catch { /* This page still has its own retry time. */ }
  return retryAt;
}

function saveRetry(until) {
  retryAt = until;
  try {
    if (until) localStorage.setItem(tableRetryKey, String(until));
    else localStorage.removeItem(tableRetryKey);
  } catch { /* This page still has its own retry time. */ }
}

function refreshTables(revalidate, signal) {
  if (!pendingTables) {
    const read = shareRead(async requestSignal => {
      checkAbort(requestSignal);
      // Record the attempt before navigation can interrupt the request.
      saveRetry(Date.now() + tableRetryDelay);
      try {
        const tables = await fetchConversionTables(revalidate, requestSignal);
        checkAbort(requestSignal);
        saveRetry(0);
        return remember(tables);
      } catch (error) {
        if (!requestSignal.aborted) saveRetry(Date.now() + tableRetryDelay);
        throw error;
      } finally {
        if (pendingTables === read) pendingTables = undefined;
      }
    }, () => {
      // An explicitly canceled read is distinct from a failed server request.
      if (pendingTables === read) {
        pendingTables = undefined;
        saveRetry(0);
      }
    });
    pendingTables = read;
  }
  return pendingTables(signal);
}

export async function getConversionTables(signal) {
  checkAbort(signal);
  const now = Date.now();
  // Recheck storage after expiry in case a different tab finished revalidating.
  if (!cachedTables || (now >= cachedTables.savedAt + tableMaxAge && now >= nextRetry(now))) {
    const saved = readCachedTables(now);
    if (saved && (!cachedTables || saved.savedAt > cachedTables.savedAt)) cachedTables = saved;
  }
  if (cachedTables && now < cachedTables.savedAt + tableStaleLimit) {
    if (now >= cachedTables.savedAt + tableMaxAge && now >= nextRetry(now)) void refreshTables(true).catch(() => {});
    return cachedTables.tables;
  }
  if (pendingTables) {
    trace(signal, 'dependency', 'site', 'loading', 1);
    return pendingTables(signal);
  }
  const native = readPageTables();
  if (native) return remember(native);
  if (now < nextRetry(now)) throw new Error('站內簡繁字表暫時無法取得');
  trace(signal, 'dependency', 'site', 'loading', 1);
  return refreshTables(false, signal);
}

export async function getSiteConverter(mode, signal) {
  try {
    const map = (await getConversionTables(signal))[mode];
    trace(signal, 'dependency', 'site', 'ready');
    return text => {
      let result = '';
      for (let i = 0; i < text.length; i++) result += map.get(text[i]) ?? text[i];
      return result;
    };
  } catch (error) {
    checkAbort(signal);
    const site = nativeSite();
    const convert = mode === 'simplified' ? site.Simplified ?? site.Simplized : site.Traditionalized;
    if (typeof convert === 'function') {
      trace(signal, 'dependency', 'site', 'fallback');
      return text => convert.call(site, text);
    }
    throw error;
  }
}
