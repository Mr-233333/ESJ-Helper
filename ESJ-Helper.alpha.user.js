// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.2-alpha.1
// @homepageURL  https://github.com/Mr-233333/ESJ-Helper
// @supportURL   https://github.com/Mr-233333/ESJ-Helper/issues
// @description  从 ESJ Zone 小说详情页导出 TXT 或带封面、插图的 EPUB。可修改书名、作者，选择章节范围和简繁体。
// @description:zh-TW    從 ESJ Zone 小說詳細頁面匯出 TXT 或含封面與插圖的 EPUB。可編輯書名及作者、選擇章節範圍，並指定繁體或簡體中文。
// @description:en       Export ESJ Zone novels to TXT or EPUB with cover and illustrations. Edit the title and author, choose a chapter range, and select Simplified or Traditional Chinese.
// @license      CC-BY-NC-ND-4.0
// @match        *://www.esjzone.one/*
// @match        *://esjzone.one/*
// @match        *://www.esjzone.cc/*
// @match        *://esjzone.cc/*
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        unsafeWindow
// @connect      *
// @run-at       document-idle
// @noframes
// ==/UserScript==

/*
 * ESJ Helper is a modified version of ESJ Zone Novel Exporter (TXT/EPUB) v2.0.1.
 * Original script by kaimenzzz: https://greasyfork.org/scripts/592759
 * Generative AI assisted the fork's development, testing, and documentation.
 * OpenCC conversion uses opencc-js by the nk2028 Project (MIT), including
 * OpenCC dictionary data (Apache-2.0). https://github.com/nk2028/opencc-js
 *
 * Copyright (c) 2026 Mr_233333 (ESJ Helper contributions)
 * As of version 2.2.7, the maintainer's copyrightable contributions are
 * licensed under CC BY-NC-ND 4.0 International, to the extent the maintainer
 * holds the relevant rights. https://creativecommons.org/licenses/by-nc-nd/4.0/
 * Upstream material and versions previously released under MIT retain their
 * existing MIT license. See the upstream notice below.
 *
 * The MIT License (MIT)
 *
 * Copyright (c) 2026 kaimenzzz (original script)
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

(function () {
'use strict';
(() => {
  // src/site/language.js
  var siteLanguageControls = document.querySelector(".customizer-text-switch");
  function restoreSiteLanguage() {
    if (!siteLanguageControls) return;
    const site = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
    const prefix = `${site.targetEncodingCookie || "targetEncodingwwwesjzonecc2"}=`;
    const cookies = document.cookie.split(/;\s*/);
    const index = cookies.findIndex((cookie) => cookie.startsWith(prefix));
    const saved = cookies[index]?.slice(prefix.length);
    const choice = saved === "2" ? "1" : saved === "1" ? "2" : void 0;
    if (!choice || index > 0 && activeSiteEncoding() === choice) return;
    const control = siteLanguageControls.querySelector(`.trans[data-encode="${choice}"]`);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    click.preventDefault();
    control?.dispatchEvent(click);
  }
  function activeSiteEncoding() {
    return siteLanguageControls?.querySelector(".trans.active[data-encode]")?.dataset.encode;
  }
  function readInterfaceLanguage() {
    const active = activeSiteEncoding();
    if (active !== void 0) return active === "1" ? "zh-Hans" : "zh-Hant";
    const site = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
    const encoding = Number(site.targetEncoding);
    if (encoding === 1 || encoding === 2) return encoding === 2 ? "zh-Hans" : "zh-Hant";
    return /^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement.lang) ? "zh-Hans" : "zh-Hant";
  }
  function observeInterfaceLanguage(refresh) {
    if (siteLanguageControls) {
      new MutationObserver(refresh).observe(siteLanguageControls, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["class", "data-encode"]
      });
    }
    window.addEventListener("pageshow", refresh);
    refresh();
  }

  // src/platform/request.js
  var CHAPTER_TIMEOUT = 2e4;
  var SAMPLE_TIMEOUT = 6e3;
  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
  async function readResponse(url, options, timeout, readBody) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await readBody(response);
    } catch (error) {
      if (controller.signal.aborted) throw new Error("请求超时");
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  function requestExternalImage(url, timeout) {
    const sendRequest = typeof GM_xmlhttpRequest === "function" ? GM_xmlhttpRequest : typeof GM !== "undefined" && typeof GM.xmlHttpRequest === "function" ? GM.xmlHttpRequest.bind(GM) : null;
    if (!sendRequest) return Promise.reject(new Error("脚本管理器不支持跨域图片请求"));
    return new Promise((resolve, reject) => {
      let request;
      const timer = setTimeout(() => {
        reject(new Error("图片请求超时"));
        request?.abort?.();
      }, timeout);
      function fail(error) {
        clearTimeout(timer);
        reject(error);
      }
      function loaded(response) {
        if (response.status < 200 || response.status >= 300) {
          fail(new Error("图片请求失败：HTTP " + response.status));
          return;
        }
        const image = response.response;
        const mediaType = image?.type?.split(";")[0].trim();
        if (!image?.size || mediaType && !mediaType.startsWith("image/") && mediaType !== "application/octet-stream") {
          fail(new Error("图床未返回图片数据"));
          return;
        }
        clearTimeout(timer);
        resolve(image);
      }
      try {
        request = sendRequest({
          method: "GET",
          url,
          anonymous: true,
          timeout,
          responseType: "blob",
          onload: loaded,
          onerror: () => fail(new Error("图片请求失败")),
          ontimeout: () => fail(new Error("图片请求超时")),
          onabort: () => fail(new Error("图片请求已取消"))
        });
        if (typeof request?.then === "function") request.then(loaded, fail);
      } catch (error) {
        fail(error);
      }
    });
  }

  // src/updates.js
  var SCRIPT_VERSION = "2.5.2-alpha.1";
  var RELEASE_META_URL = "https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js";
  var UPDATE_CACHE_KEY = "esj-helper-release-check";
  var UPDATE_CHECK_INTERVAL = 6 * 60 * 60 * 1e3;
  var UPDATE_RETRY_INTERVAL = 15 * 60 * 1e3;
  function compareVersions(a, b) {
    const parse = (value) => {
      const match = /^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(value);
      if (!match) throw new Error("Invalid script version");
      const stage = match[4] === "alpha" ? 0 : match[4] === "beta" ? 1 : 2;
      return [Number(match[1]), Number(match[2]), Number(match[3]), stage, Number(match[5] ?? 0)];
    };
    const current = parse(a);
    const latest = parse(b);
    const index = current.findIndex((component, i) => component !== latest[i]);
    return index === -1 ? 0 : Math.sign(current[index] - latest[index]);
  }
  function readUpdateCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(UPDATE_CACHE_KEY));
      if (cached && Number.isFinite(cached.nextCheck)) {
        if (cached.version !== null) compareVersions(SCRIPT_VERSION, cached.version);
        return cached;
      }
    } catch {
    }
    return { version: null, nextCheck: 0 };
  }
  function createUpdateChecker() {
    let updateState = readUpdateCache();
    let updateRequest;
    const listeners = /* @__PURE__ */ new Set();
    function notify() {
      for (const listener of listeners) listener();
    }
    function saveUpdateCheck(version, interval) {
      updateState = { version, nextCheck: Date.now() + interval };
      notify();
      try {
        localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(updateState));
      } catch {
      }
    }
    async function fetchPublishedVersion() {
      const source = await readResponse(RELEASE_META_URL, {
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer"
      }, SAMPLE_TIMEOUT, (response) => response.text());
      const version = /^\/\/ @version\s+([^\s]+)\s*$/m.exec(source)?.[1];
      const comparison = compareVersions(SCRIPT_VERSION, version);
      return { version, comparison };
    }
    function checkPublishedVersion() {
      updateRequest || (updateRequest = fetchPublishedVersion().then((release) => {
        saveUpdateCheck(release.version, UPDATE_CHECK_INTERVAL);
        return release;
      }, (error) => {
        saveUpdateCheck(updateState.version, UPDATE_RETRY_INTERVAL);
        throw error;
      }).finally(() => {
        updateRequest = void 0;
      }));
      return updateRequest;
    }
    function autoCheckUpdate() {
      const cached = readUpdateCache();
      if (cached.nextCheck > updateState.nextCheck) updateState = cached;
      notify();
      if (!document.hidden && Date.now() >= updateState.nextCheck) checkPublishedVersion().catch(() => {
      });
    }
    function hasUpdate() {
      return !!updateState.version && compareVersions(SCRIPT_VERSION, updateState.version) < 0;
    }
    return { checkPublishedVersion, autoCheckUpdate, hasUpdate, subscribe: (listener) => listeners.add(listener) };
  }

  // src/conversion/opencc.js
  var OPENCC_URL = "https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js";
  var OPENCC_INTEGRITY = "sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";
  var OPENCC_TIMEOUT = 12e3;
  var openCCConverters = /* @__PURE__ */ new Map();
  var openCCLibrary;
  var openCCLoad;
  function openCCPageBridge() {
    const library = window.OpenCC;
    if (typeof library?.Converter !== "function") return;
    const bridge = document.currentScript;
    const converters = /* @__PURE__ */ new Map();
    bridge.addEventListener("esj-opencc-convert", () => {
      const { from, to, input } = bridge.dataset;
      const key = from + ":" + to;
      if (!converters.has(key)) converters.set(key, library.Converter({ from, to }));
      bridge.dataset.output = converters.get(key)(input);
    });
    bridge.dataset.ready = "";
  }
  function getBridgedOpenCC() {
    const bridge = document.createElement("script");
    bridge.textContent = `(${openCCPageBridge.toString()})();`;
    document.head.appendChild(bridge);
    bridge.remove();
    if (!bridge.hasAttribute("data-ready")) throw new Error("OpenCC unavailable");
    return {
      Converter: ({ from, to }) => (input) => {
        Object.assign(bridge.dataset, { from, to, input });
        try {
          bridge.dispatchEvent(new Event("esj-opencc-convert"));
          if (!bridge.hasAttribute("data-output")) throw new Error("OpenCC conversion failed");
          return bridge.dataset.output;
        } finally {
          delete bridge.dataset.input;
          delete bridge.dataset.output;
        }
      }
    };
  }
  function loadOpenCC() {
    openCCLoad || (openCCLoad = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const finish = (error, library) => {
        clearTimeout(timer);
        script.onload = script.onerror = null;
        script.remove();
        if (error) reject(error);
        else resolve(library);
      };
      const timer = setTimeout(() => finish(new Error("OpenCC load timed out")), OPENCC_TIMEOUT);
      script.onload = () => {
        try {
          const page = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
          const library = page.OpenCC;
          finish(null, typeof library?.Converter === "function" ? library : getBridgedOpenCC());
        } catch (error) {
          finish(error);
        }
      };
      script.onerror = () => finish(new Error("OpenCC load failed"));
      script.async = true;
      script.crossOrigin = "anonymous";
      script.referrerPolicy = "no-referrer";
      script.integrity = OPENCC_INTEGRITY;
      try {
        script.src = OPENCC_URL;
        document.head.appendChild(script);
      } catch (error) {
        finish(error);
      }
    }).then((library) => {
      openCCLibrary = library;
      return library;
    }).catch((error) => {
      openCCLoad = void 0;
      throw error;
    }));
    return openCCLoad;
  }
  async function getOpenCCConverter(mode, idioms) {
    const library = await loadOpenCC();
    const key = mode + ":" + idioms;
    if (!openCCConverters.has(key)) {
      const taiwan = idioms ? "twp" : "tw";
      const options = mode === "simplified" ? { from: taiwan, to: "cn" } : { from: "cn", to: taiwan };
      openCCConverters.set(key, library.Converter(options));
    }
    return openCCConverters.get(key);
  }
  function isOpenCCLoaded() {
    return Boolean(openCCLibrary);
  }

  // src/ui/messages.js
  var translations = {
    download: ["下載", "下载"],
    close: ["關閉", "关闭"],
    moreSettings: ["更多設定", "更多设置"],
    title: ["書名", "书名"],
    author: ["作者", "作者"],
    unknownAuthor: ["未標示", "未标注"],
    missingTitle: ["請輸入書名。", "请输入书名。"],
    chapters: ["章節", "章节"],
    start: ["起始章節", "起始章节"],
    end: ["結束章節", "结束章节"],
    script: ["簡繁轉換", "简繁转换"],
    original: ["不轉換", "不转换"],
    originalPending: ["不轉換（偵測中…）", "不转换（检测中…）"],
    originalSimplified: ["不轉換（簡體）", "不转换（简体）"],
    originalTraditional: ["不轉換（繁體）", "不转换（繁体）"],
    originalMixed: ["不轉換（簡繁混排）", "不转换（简繁混排）"],
    originalUnknown: ["不轉換（未能判斷）", "不转换（未能判断）"],
    simplified: ["簡體中文", "简体中文"],
    traditional: ["繁體中文", "繁体中文"],
    engines: ["轉換引擎", "转换引擎"],
    siteEngine: ["預設轉換引擎", "默认转换引擎"],
    fanhuajiEngine: ["繁化姬（實驗性選項，未實作）", "繁化姬（实验性选项，未实现）"],
    convertIdioms: ["轉換慣用語", "转换惯用语"],
    txt: ["匯出 TXT", "导出 TXT"],
    epub: ["匯出 EPUB", "导出 EPUB"],
    range: ["共 {0} 章，按目前目錄順序編號。", "共 {0} 章，按当前目录顺序编号。"],
    extras: ["另含 {0} 項附錄。", "另含 {0} 项附录。"],
    invalidRange: ["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。", "请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],
    noChapters: ["找不到章節，請先登入後重試。", "找不到章节，请先登录后重试。"],
    loadingOriginal: ["正在讀取原始書名與目錄…", "正在读取原始书名和目录…"],
    originalUnavailable: ["部分原始標題無法取得，將使用目前網頁標題。", "部分原始标题无法获取，将使用当前网页标题。"],
    noConverter: ["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。", "暂时无法使用站内简繁转换，请刷新页面后再试。"],
    loadingOpenCC: ["正在載入 OpenCC…", "正在加载 OpenCC…"],
    detectingPreferences: ["正在偵測原文簡繁…", "正在检测原文简繁…"],
    noOpenCC: ["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。", "无法加载 OpenCC，请重试导出或改用默认转换引擎。"],
    preparing: ["準備下載…", "准备下载…"],
    chapterProgress: ["正在下載章節（已處理 {0} / {1}）", "正在下载章节（已处理 {0} / {1}）"],
    images: ["正在下載插圖（已處理 {0} / {1}）", "正在下载插图（已处理 {0} / {1}）"],
    cover: ["正在處理封面…", "正在处理封面…"],
    packing: ["正在打包 EPUB…", "正在打包 EPUB…"],
    doneTxt: ["TXT 已匯出。", "TXT 已导出。"],
    doneEpub: ["EPUB 已匯出，含 {0} 張正文圖片。", "EPUB 已导出，含 {0} 张正文图片。"],
    failedChapters: ["有 {0} 章下載失敗，已在檔案內標註。", "有 {0} 章下载失败，已在文件内标注。"],
    failedImages: ["有 {0} 張插圖未能下載，已在正文標註。", "有 {0} 张插图未能下载，已在正文标注。"],
    coverIncluded: ["已嵌入封面。", "已嵌入封面。"],
    coverFailed: ["封面下載失敗。", "封面下载失败。"],
    coverMissing: ["詳情頁未找到封面。", "详情页未找到封面。"],
    exportError: ["匯出失敗：{0}", "导出失败：{0}"]
  };

  // src/preferences.js
  var storageKey = "esj-helper-preferences";
  var downloadConcurrencyTiers = {
    chapterConcurrency: [2, 4, 6],
    imageConcurrency: [1, 3, 4]
  };
  var defaultPreferences = Object.freeze({
    embedSynopsis: true,
    embedContents: true,
    exportMode: "default",
    script: "original",
    engine: "site",
    idioms: false,
    hideComments: false,
    hideSocialIcons: false,
    readingScope: "default",
    readingMode: "auto",
    readingScript: "simplified",
    readingIdioms: false,
    chapterConcurrency: downloadConcurrencyTiers.chapterConcurrency[1],
    imageConcurrency: downloadConcurrencyTiers.imageConcurrency[1]
  });
  function userscriptStorage() {
    if (typeof GM !== "undefined" && typeof GM?.getValue === "function" && typeof GM?.setValue === "function") {
      return { read: () => GM.getValue(storageKey, null), write: (value) => GM.setValue(storageKey, value) };
    }
    if (typeof GM_getValue === "function" && typeof GM_setValue === "function") {
      return { read: () => GM_getValue(storageKey, null), write: (value) => GM_setValue(storageKey, value) };
    }
  }
  var sharedStorage = userscriptStorage();
  var preferenceChanges = new EventTarget();
  var hasSharedPreferenceStorage = Boolean(sharedStorage);
  var unsavedPreferences;
  var preferenceQueue = Promise.resolve();
  function queuePreferenceAction(action) {
    const result = preferenceQueue.then(action);
    preferenceQueue = result.catch(() => {
    });
    return result;
  }
  function readConcurrency(value, name) {
    const fallback = defaultPreferences[name];
    if (!Number.isInteger(value) || value < 1 || value > 6) return fallback;
    return downloadConcurrencyTiers[name].reduce((nearest, tier) => Math.abs(tier - value) < Math.abs(nearest - value) ? tier : nearest, fallback);
  }
  function parsePreferences(value) {
    try {
      const data = JSON.parse(value ?? "null");
      if (!data || typeof data !== "object" || Array.isArray(data)) return null;
      const legacyReading = data.readingScope === void 0 && ["auto", "override"].includes(data.readingMode);
      return {
        embedSynopsis: data.embedSynopsis !== false,
        embedContents: data.embedContents !== false,
        exportMode: ["override", "auto"].includes(data.exportMode) ? data.exportMode : defaultPreferences.exportMode,
        script: ["simplified", "traditional"].includes(data.script) ? data.script : defaultPreferences.script,
        engine: data.engine === "opencc" ? "opencc" : defaultPreferences.engine,
        idioms: data.idioms === true,
        hideComments: data.hideComments === true,
        hideSocialIcons: data.hideSocialIcons === true,
        readingScope: legacyReading ? "chapter" : ["chapter", "site"].includes(data.readingScope) ? data.readingScope : defaultPreferences.readingScope,
        readingMode: data.readingMode === "override" ? "override" : "auto",
        readingScript: ["simplified", "traditional"].includes(data.readingScript) ? data.readingScript : defaultPreferences.readingScript,
        readingIdioms: data.readingIdioms === true,
        chapterConcurrency: readConcurrency(data.chapterConcurrency, "chapterConcurrency"),
        imageConcurrency: readConcurrency(data.imageConcurrency, "imageConcurrency")
      };
    } catch {
      return null;
    }
  }
  function readLocalPreferences() {
    try {
      return parsePreferences(localStorage.getItem(storageKey));
    } catch {
      return null;
    }
  }
  function readPreferences() {
    return queuePreferenceAction(async () => {
      if (unsavedPreferences) return unsavedPreferences;
      if (sharedStorage) {
        try {
          const shared = parsePreferences(await sharedStorage.read());
          if (shared) return shared;
          const legacy = readLocalPreferences();
          if (legacy) await sharedStorage.write(JSON.stringify(legacy));
          return legacy ?? defaultPreferences;
        } catch {
        }
      }
      return readLocalPreferences() ?? defaultPreferences;
    });
  }
  function savePreferences(preferences) {
    return queuePreferenceAction(async () => {
      try {
        const value = JSON.stringify(preferences);
        if (sharedStorage) await sharedStorage.write(value);
        else localStorage.setItem(storageKey, value);
        unsavedPreferences = void 0;
        return sharedStorage ? "shared" : "local";
      } catch {
        unsavedPreferences = preferences;
        return "temporary";
      }
    }).then((status) => {
      preferenceChanges.dispatchEvent(new Event("change"));
      return status;
    });
  }
  function observePreferenceChanges(refresh) {
    preferenceChanges.addEventListener("change", refresh);
  }

  // src/ui/update-status.js
  var updatePending = ["正在檢查更新…", "正在检查更新…"];
  function updatePageUrl(simplified) {
    return `https://sleazyfork.org/${simplified ? "zh-CN" : "zh-TW"}/scripts/606727`;
  }
  async function checkForUpdate(updates) {
    try {
      const { version, comparison } = await updates.checkPublishedVersion();
      if (comparison < 0) {
        return { message: [`發現新版本 V${version}。`, `发现新版本 V${version}。`], available: true };
      }
      if (comparison > 0) {
        return { message: [`最新發佈版為 V${version}，目前版本較新。`, `最新发布版为 V${version}，当前版本较新。`] };
      }
      return { message: ["目前已是最新版本。", "当前已是最新版本。"] };
    } catch {
      return { message: ["無法檢查更新，請稍後重試。", "无法检查更新，请稍后重试。"] };
    }
  }

  // src/ui/settings-controls.js
  var labels = {
    ...translations,
    exportSection: ["下載匯出", "下载导出"],
    embedSynopsis: ["嵌入簡介頁", "嵌入简介页"],
    synopsisHint: ["在 EPUB 中加入保留原排版的簡介頁", "在 EPUB 中加入保留原排版的简介页"],
    embedContents: ["嵌入目錄頁", "嵌入目录页"],
    contentsHint: ["在 EPUB 中加入可跳轉的目錄頁", "在 EPUB 中加入可跳转的目录页"],
    exportPreferences: ["匯出偏好", "导出偏好"],
    defaultMode: ["預設", "默认"],
    overrideMode: ["覆寫", "覆盖"],
    autoMode: ["自動偵測", "自动检测"],
    defaultHint: ["使用下載視窗的預設選項", "使用下载窗口的默认选项"],
    overrideHint: ["每次開啟下載視窗時套用下方選項", "每次打开下载窗口时应用下方选项"],
    autoHint: ["原文的簡繁與網站目前的語言不同時，套用下方選項", "原文的简繁与网站当前的语言不同时，应用下方选项"],
    exportLanguage: ["匯出語言", "导出语言"],
    readingSection: ["線上閱讀", "在线阅读"],
    readingMode: ["簡繁轉換", "简繁转换"],
    chapterMode: ["僅正文", "仅正文"],
    siteMode: ["全站覆寫", "全站覆盖"],
    defaultScopeHint: ["沿用網站原有的簡繁設定", "沿用网站原有的简繁设置"],
    chapterScopeHint: ["只轉換小說章節正文", "只转换小说章节正文"],
    siteScopeHint: ["轉換網頁文字與瀏覽器分頁標題", "转换网页文字和浏览器标签页标题"],
    hideComments: ["隱藏留言區", "屏蔽评论区"],
    hideCommentsHint: ["隱藏小說詳情頁與章節頁的留言和回應", "隐藏小说详情页和章节页的评论及回复"],
    hideSocialIcons: ["隱藏社群圖示", "屏蔽社群图标"],
    hideSocialIconsHint: ["隱藏網站頂欄的 Discord 與 QQ 入口", "隐藏网站顶栏的 Discord 和 QQ 入口"],
    readingLanguage: ["閱讀語言", "阅读语言"],
    readingAutoHint: ["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換", "识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],
    readingOverrideHint: ["用 OpenCC 將每章正文轉為下方設定的語言", "用 OpenCC 将每章正文转为下方设置的语言"],
    networkSection: ["網路效能", "网络性能"],
    chapterConcurrency: ["章節並發數", "章节并发数"],
    chapterConcurrencyHint: ["匯出 TXT 或 EPUB 時同時下載的章節數", "导出 TXT 或 EPUB 时同时下载的章节数"],
    imageConcurrency: ["圖片並發數", "图片并发数"],
    imageConcurrencyHint: ["匯出 EPUB 時同時下載的封面及插圖數", "导出 EPUB 时同时下载的封面和插图数"],
    updateSection: ["檢查更新", "检查更新"],
    resetPreferences: ["恢復預設設定", "恢复默认设置"],
    resetWarning: ["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定", "这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],
    resetLocalWarning: ["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定", "这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],
    resetCancel: ["取消", "取消"],
    resetConfirm: ["確認", "确认"],
    resetDone: ["已恢復預設設定", "已恢复默认设置"],
    resetLocal: ["已恢復本站的預設設定", "已恢复本站的默认设置"],
    installed: ["目前版本", "当前版本"],
    viewUpdate: ["查看新版", "查看新版"],
    saveLocal: ["此腳本管理器的偏好目前僅保存在本站", "此脚本管理器的偏好目前仅保存在本站"],
    saveFailed: ["無法儲存偏好，目前只在這個頁面生效", "无法保存偏好，目前只在这个页面生效"]
  };
  function modeOptions(name, modes = ["default", "auto", "override"]) {
    return modes.map((mode, index) => `<label>
    <input name="${name}" type="radio" value="${mode}" ${index === 0 ? "checked" : ""}>
    <span data-label="${mode}Mode"></span>
  </label>`).join("");
  }
  function concurrencyOptions(name) {
    return downloadConcurrencyTiers[name].map((value) => `<option value="${value}">${value}</option>`).join("");
  }
  function mountSettingsControls(container, updates) {
    container.innerHTML = `
    <section class="card esj-settings-card" aria-labelledby="esj-export-heading">
      <div class="card-header"><h2 class="h6" id="esj-export-heading" data-label="exportSection"></h2></div>
      <div class="card-body">
        <form id="esj-export-preferences">
          <fieldset data-preference-fields disabled>
            <div class="esj-setting-options esj-embed-options">
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="embedSynopsis"></strong><small data-label="synopsisHint"></small></span>
                <input name="embedSynopsis" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="embedContents"></strong><small data-label="contentsHint"></small></span>
                <input name="embedContents" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
            </div>
            <fieldset class="esj-export-choices" aria-describedby="esj-export-mode-hint">
              <legend data-label="exportPreferences"></legend>
              <div class="esj-setting-modes">${modeOptions("exportMode")}</div>
              <p class="esj-setting-hint" id="esj-export-mode-hint"></p>
              <fieldset class="esj-setting-options" aria-label="" data-option-group>
                <label class="esj-setting-row">
                  <span data-label="exportLanguage"></span>
                  <select class="form-control" name="script">
                    <option value="original" data-label="original"></option>
                    <option value="simplified" data-label="simplified"></option>
                    <option value="traditional" data-label="traditional"></option>
                  </select>
                </label>
                <label class="esj-setting-row">
                  <span data-label="engines"></span>
                  <select class="form-control" name="engine">
                    <option value="site" data-label="siteEngine"></option>
                    <option value="opencc">OpenCC</option>
                    <option value="fanhuaji" data-label="fanhuajiEngine" disabled></option>
                  </select>
                </label>
                <label class="esj-setting-row" data-idioms-row>
                  <span data-label="convertIdioms"></span>
                  <input name="idioms" class="esj-setting-switch" type="checkbox" role="switch">
                </label>
              </fieldset>
            </fieldset>
          </fieldset>
          <p class="esj-setting-hint" role="status" data-save-status></p>
        </form>
      </div>
    </section>
    <section class="card esj-settings-card" aria-labelledby="esj-reading-heading">
      <div class="card-header"><h2 class="h6" id="esj-reading-heading" data-label="readingSection"></h2></div>
      <div class="card-body">
        <form id="esj-reading-preferences">
          <fieldset data-preference-fields disabled>
            <div class="esj-setting-options esj-embed-options">
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="hideComments"></strong><small data-label="hideCommentsHint"></small></span>
                <input name="hideComments" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="hideSocialIcons"></strong><small data-label="hideSocialIconsHint"></small></span>
                <input name="hideSocialIcons" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
            </div>
            <fieldset class="esj-reading-choices" aria-describedby="esj-reading-scope-hint">
              <legend data-label="readingMode"></legend>
              <div class="esj-setting-modes">${modeOptions("readingScope", ["default", "chapter", "site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${modeOptions("readingMode", ["auto", "override"])}</div>
                <p class="esj-setting-hint" id="esj-reading-mode-hint"></p>
              </div>
              <fieldset class="esj-setting-options esj-reading-details" data-reading-options hidden>
                <label class="esj-setting-row">
                  <span data-label="readingLanguage"></span>
                  <select class="form-control" name="readingScript">
                    <option value="simplified" data-label="simplified"></option>
                    <option value="traditional" data-label="traditional"></option>
                  </select>
                </label>
                <label class="esj-setting-row">
                  <span data-label="convertIdioms"></span>
                  <input name="readingIdioms" class="esj-setting-switch" type="checkbox" role="switch">
                </label>
              </fieldset>
            </fieldset>
          </fieldset>
          <p class="esj-setting-hint" role="status" data-save-status></p>
        </form>
      </div>
    </section>
    <section class="card esj-settings-card" aria-labelledby="esj-network-heading">
      <div class="card-header"><h2 class="h6" id="esj-network-heading" data-label="networkSection"></h2></div>
      <div class="card-body">
        <form id="esj-network-preferences">
          <fieldset class="esj-setting-options" data-preference-fields disabled>
            <label class="esj-setting-row">
              <span><strong data-label="chapterConcurrency"></strong><small data-label="chapterConcurrencyHint"></small></span>
              <select class="form-control" name="chapterConcurrency">${concurrencyOptions("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${concurrencyOptions("imageConcurrency")}</select>
            </label>
          </fieldset>
          <p class="esj-setting-hint" role="status" data-save-status></p>
        </form>
      </div>
    </section>
    <section class="card esj-settings-card" aria-labelledby="esj-updates-heading">
      <div class="card-header"><h2 class="h6" id="esj-updates-heading" data-label="updateSection"></h2></div>
      <div class="card-body">
        <div class="esj-setting-row">
          <span><span data-label="installed"></span> <strong>V${SCRIPT_VERSION}</strong></span>
          <button class="btn btn-primary btn-sm" type="button" data-check-updates data-label="updateSection"></button>
        </div>
        <div class="esj-setting-hint" role="status" data-update-result hidden>
          <span data-update-status></span>
          <a target="_blank" rel="noopener noreferrer" data-update-link data-label="viewUpdate" hidden></a>
        </div>
      </div>
    </section>
    <div class="esj-reset-footer">
      <button class="btn btn-danger btn-sm" type="button" aria-haspopup="dialog" data-reset-preferences data-label="resetPreferences" disabled></button>
      <p class="esj-setting-hint mb-0" role="status" data-reset-status></p>
    </div>
    <dialog class="card esj-reset-dialog" aria-labelledby="esj-reset-title" aria-describedby="esj-reset-warning">
      <div class="card-header"><h2 class="h6" id="esj-reset-title" data-label="resetPreferences"></h2></div>
      <div class="card-body">
        <p class="mb-0" id="esj-reset-warning" data-label="${hasSharedPreferenceStorage ? "resetWarning" : "resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;
    const form = container.querySelector("#esj-export-preferences");
    const { embedSynopsis, embedContents, exportMode, script, engine, idioms } = form.elements;
    const readingForm = container.querySelector("#esj-reading-preferences");
    const { hideComments, hideSocialIcons, readingScope, readingMode, readingScript, readingIdioms } = readingForm.elements;
    const networkForm = container.querySelector("#esj-network-preferences");
    const { chapterConcurrency, imageConcurrency } = networkForm.elements;
    const preferenceFields = container.querySelectorAll("[data-preference-fields]");
    const modeHint = form.querySelector("#esj-export-mode-hint");
    const options = form.querySelector("[data-option-group]");
    const readingHint = readingForm.querySelector("#esj-reading-mode-hint");
    const scopeHint = readingForm.querySelector("#esj-reading-scope-hint");
    const readingModes = readingForm.querySelector("[data-reading-modes]");
    const readingOptions = readingForm.querySelector("[data-reading-options]");
    let saveStatus = form.querySelector("[data-save-status]");
    const resetStatus = container.querySelector("[data-reset-status]");
    const resetButton = container.querySelector("[data-reset-preferences]");
    const resetDialog = container.querySelector(".esj-reset-dialog");
    const checkButton = container.querySelector("[data-check-updates]");
    const updateResult = container.querySelector("[data-update-result]");
    const updateStatus = container.querySelector("[data-update-status]");
    const updateLink = container.querySelector("[data-update-link]");
    let languageIndex = 0;
    let saveMessage;
    let resetMessage;
    let loadRevision = 0;
    let saveRevision = 0;
    let updateMessage;
    function refreshOptions() {
      const original = script.value === "original";
      options.disabled = exportMode.value === "default";
      engine.disabled = original;
      idioms.closest("[data-idioms-row]").hidden = engine.value !== "opencc" || original;
      modeHint.textContent = labels[exportMode.value + "Hint"][languageIndex];
      readingModes.hidden = readingScope.value !== "chapter";
      readingOptions.hidden = readingScope.value === "default";
      scopeHint.textContent = labels[readingScope.value + "ScopeHint"][languageIndex];
      readingHint.textContent = labels[readingMode.value === "override" ? "readingOverrideHint" : "readingAutoHint"][languageIndex];
    }
    function refreshPreferenceStatus() {
      saveStatus.textContent = labels[saveMessage]?.[languageIndex] ?? "";
      resetStatus.textContent = labels[resetMessage]?.[languageIndex] ?? "";
    }
    async function persistPreferences(preferences, reset = false) {
      const revision = ++saveRevision;
      saveMessage = resetMessage = void 0;
      refreshPreferenceStatus();
      const result = await savePreferences(preferences);
      if (revision !== saveRevision) return;
      const message = result === "temporary" ? "saveFailed" : result === "local" ? "saveLocal" : void 0;
      if (reset) resetMessage = result === "shared" ? "resetDone" : result === "local" ? "resetLocal" : message;
      else saveMessage = message;
      refreshPreferenceStatus();
    }
    function saveForm(event) {
      saveStatus.textContent = "";
      saveStatus = event.currentTarget.querySelector("[data-save-status]");
      void persistPreferences({
        embedSynopsis: embedSynopsis.checked,
        embedContents: embedContents.checked,
        exportMode: exportMode.value,
        script: script.value,
        engine: engine.value,
        idioms: idioms.checked,
        hideComments: hideComments.checked,
        hideSocialIcons: hideSocialIcons.checked,
        readingScope: readingScope.value,
        readingMode: readingMode.value,
        readingScript: readingScript.value,
        readingIdioms: readingIdioms.checked,
        chapterConcurrency: Number(chapterConcurrency.value),
        imageConcurrency: Number(imageConcurrency.value)
      });
      refreshOptions();
    }
    form.addEventListener("change", saveForm);
    readingForm.addEventListener("change", saveForm);
    networkForm.addEventListener("change", saveForm);
    function refreshUpdateResult() {
      updateStatus.textContent = updateMessage?.message[languageIndex]?.replace(/。/g, "") ?? "";
      updateLink.href = updatePageUrl(languageIndex === 1);
      updateLink.hidden = updateMessage?.available !== true;
      updateResult.hidden = !updateMessage;
    }
    checkButton.addEventListener("click", async () => {
      checkButton.disabled = true;
      updateMessage = { message: updatePending };
      refreshUpdateResult();
      updateMessage = await checkForUpdate(updates);
      checkButton.disabled = false;
      refreshUpdateResult();
    });
    function applyPreferences(preferences) {
      embedSynopsis.checked = preferences.embedSynopsis;
      embedContents.checked = preferences.embedContents;
      exportMode.value = preferences.exportMode;
      script.value = preferences.script;
      engine.value = preferences.engine;
      idioms.checked = preferences.idioms;
      hideComments.checked = preferences.hideComments;
      hideSocialIcons.checked = preferences.hideSocialIcons;
      readingScope.value = preferences.readingScope;
      readingMode.value = preferences.readingMode;
      readingScript.value = preferences.readingScript;
      readingIdioms.checked = preferences.readingIdioms;
      chapterConcurrency.value = preferences.chapterConcurrency;
      imageConcurrency.value = preferences.imageConcurrency;
      refreshOptions();
    }
    resetButton.addEventListener("click", () => {
      resetDialog.showModal();
    });
    resetDialog.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!resetDialog.open) return;
      resetDialog.close();
      if (event.submitter?.value !== "reset") return;
      applyPreferences(defaultPreferences);
      void persistPreferences(defaultPreferences, true);
    });
    async function loadPreferences() {
      const revision = ++loadRevision;
      resetButton.disabled = true;
      for (const fieldset of preferenceFields) fieldset.disabled = true;
      const preferences = await readPreferences();
      if (revision !== loadRevision) return;
      applyPreferences(preferences);
      resetButton.disabled = false;
      for (const fieldset of preferenceFields) fieldset.disabled = false;
    }
    observeInterfaceLanguage(() => {
      languageIndex = readInterfaceLanguage() === "zh-Hans" ? 1 : 0;
      for (const node of container.querySelectorAll("[data-label]")) node.textContent = labels[node.dataset.label][languageIndex];
      for (const select of [chapterConcurrency, imageConcurrency]) {
        const recommended = select.options[1];
        recommended.textContent = `${recommended.value}（${labels.defaultMode[languageIndex]}）`;
      }
      options.setAttribute("aria-label", labels.exportPreferences[languageIndex]);
      refreshOptions();
      refreshPreferenceStatus();
      refreshUpdateResult();
    });
    return { loadPreferences, closeResetDialog: () => resetDialog.close() };
  }

  // src/ui/settings-page.js
  var settingsHash = "#esj-helper-settings-view";
  var settingsPageId = "esj-helper-settings-page";
  var settingsOpen = "esj-helper-settings-open";
  var compactNavigation = "esj-helper-compact-nav";
  function getSettingsUrl() {
    return new URL(settingsHash, location.href).href;
  }
  function closeMobileMenu() {
    document.querySelector("body.offcanvas-open > .site-backdrop")?.click();
  }
  function addSettingsEntry(menu, mobile) {
    if (!menu) return null;
    const nativeLinks = menu.querySelectorAll(":scope > li > a, :scope > li > span > a");
    const announcement = [...nativeLinks].find((link2) => link2.textContent.trim() === "站方公告");
    announcement?.querySelector(":scope > span")?.style.removeProperty("font-size");
    const activeItems = menu.querySelectorAll(":scope > li.active");
    const item = document.createElement("li");
    const link = document.createElement("a");
    const span = document.createElement("span");
    link.href = getSettingsUrl();
    link.className = "esj-helper-settings-link";
    if (mobile) {
      span.append(link);
      item.append(span);
      link.addEventListener("click", closeMobileMenu);
    } else {
      link.append(span);
      item.append(link);
    }
    menu.append(item);
    new MutationObserver(() => {
      if (item.parentElement === menu && menu.lastElementChild !== item) menu.append(item);
    }).observe(menu, { childList: true });
    return { item, link, label: mobile ? link : span, activeItems };
  }
  function mountResponsiveNavigation(menu) {
    const navbar = menu.closest(".navbar");
    const branding = navbar.querySelector(".site-branding");
    const toggle = branding?.querySelector('.menu-toggle[href="#mobile-menu"]');
    const toolbar = navbar.querySelector(".toolbar");
    if (!toggle || !toolbar) return;
    function update() {
      const { width, left, right } = menu.getBoundingClientRect();
      const logoRight = branding.getBoundingClientRect().right - toggle.getBoundingClientRect().width;
      const toolbarLeft = toolbar.getBoundingClientRect().left;
      navbar.classList.toggle(compactNavigation, width > 0 && (left < logoRight + 8 || right > toolbarLeft - 8));
    }
    if (typeof ResizeObserver === "function") {
      const resize = new ResizeObserver(update);
      for (const element of [navbar, branding, menu, toolbar]) resize.observe(element);
    } else {
      window.addEventListener("resize", update);
    }
    update();
  }
  function mountSettingsPage(updates, pageTitle) {
    const content = document.querySelector("body > .offcanvas-wrapper");
    if (!content || document.getElementById(settingsPageId)) return;
    const mobileMenu = document.querySelector("#mobile-menu .offcanvas-menu > ul.menu");
    const desktopMenu = document.querySelector(".navbar .site-menu > ul");
    const entries = [addSettingsEntry(mobileMenu, true), addSettingsEntry(desktopMenu, false)].filter(Boolean);
    const copyright = content.querySelector(".site-footer .footer-copyright");
    if (copyright) {
      const link = document.createElement("a");
      link.className = "esj-footer-settings-link";
      link.href = getSettingsUrl();
      link.textContent = `ESJ Helper V${SCRIPT_VERSION}`;
      copyright.prepend(link, document.createElement("br"));
    }
    const page = document.createElement("main");
    page.id = settingsPageId;
    page.hidden = true;
    page.innerHTML = `
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`;
    page.setAttribute("aria-labelledby", "esj-helper-settings-title");
    content.append(page);
    const css = document.createElement("style");
    css.textContent = `
    body.${settingsOpen} > .offcanvas-wrapper > :not(#${settingsPageId}),
    body.${settingsOpen} > .navbar > .customizer,
    body.${settingsOpen} > .navbar > .customizer-backdrop,
    body.${settingsOpen} > .scroll-to-top-btn,
    body.${settingsOpen} > .scroll-to-end-btn,
    #${settingsPageId}[hidden],
    #${settingsPageId} [hidden] { display: none !important; }

    #${settingsPageId} .page-title { margin-bottom: 32px; }
    #${settingsPageId} .esj-settings-panels { max-width: 830px; }
    #${settingsPageId} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${settingsPageId} .card-body { padding: 1rem 1.25rem; }
    #${settingsPageId} .esj-settings-card fieldset { min-width: 0; }
    #${settingsPageId} .esj-setting-options:disabled { color: #677580; }
    #${settingsPageId} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${settingsPageId} .esj-embed-row { align-items: flex-end; }
    #${settingsPageId} .esj-reset-footer,
    #${settingsPageId} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${settingsPageId} .esj-reset-dialog form { justify-content: flex-end; }
    #${settingsPageId} .esj-reset-footer .btn,
    #${settingsPageId} .esj-reset-dialog .btn { margin: 0; }
    #${settingsPageId} .esj-reset-dialog:not([open]) { display: none; }
    #${settingsPageId} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${settingsPageId} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${settingsPageId} .esj-setting-row small { display: block; color: #677580; }
    #${settingsPageId} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${settingsPageId} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${settingsPageId} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${settingsPageId} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${settingsPageId} .esj-reading-details { margin-top: 12px; }
    #${settingsPageId} .esj-setting-options { display: grid; gap: 10px; }
    #${settingsPageId} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${settingsPageId} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${settingsPageId} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${settingsPageId} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${settingsPageId} .esj-setting-modes input:disabled { opacity: .45; }
    #${settingsPageId} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${settingsPageId} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${settingsPageId} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${settingsPageId} .esj-setting-hint:empty { display: none; }
    #${settingsPageId} [data-update-result] { margin-bottom: 0; }
    #${settingsPageId} [data-update-link] { margin-inline-start: .5em; }
    #${settingsPageId} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${settingsPageId} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${settingsPageId} .esj-setting-switch:checked { background: #087dab; }
    #${settingsPageId} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${settingsPageId} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${settingsPageId} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
    .navbar.${compactNavigation} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${compactNavigation} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link {
      text-transform: none;
      white-space: nowrap;
    }
  `;
    document.head.append(css);
    const heading = page.querySelector("h1");
    const { loadPreferences, closeResetDialog } = mountSettingsControls(page.querySelector(".esj-settings-panels"), updates);
    observeInterfaceLanguage(() => {
      const language = readInterfaceLanguage();
      const simplified = language === "zh-Hans";
      page.lang = language;
      heading.textContent = simplified ? "ESJ Helper 设置" : "ESJ Helper 設定";
      for (const { link, label } of entries) {
        link.lang = language;
        label.textContent = heading.textContent;
      }
      if (!page.hidden) pageTitle.setViewTitle(heading.textContent + " - ESJ Zone");
    });
    if (mobileMenu && desktopMenu) mountResponsiveNavigation(desktopMenu);
    function showRoute() {
      const showSettings = location.hash === settingsHash;
      if (showSettings === !page.hidden) return;
      if (!showSettings) closeResetDialog();
      document.body.classList.toggle(settingsOpen, showSettings);
      page.hidden = !showSettings;
      for (const { item, link, activeItems } of entries) {
        item.classList.toggle("active", showSettings);
        for (const activeItem of activeItems) activeItem.classList.toggle("active", !showSettings);
        if (showSettings) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
      if (showSettings) {
        void loadPreferences();
        pageTitle.setViewTitle(heading.textContent + " - ESJ Zone");
        closeMobileMenu();
        document.querySelector(".customizer.open > .customizer-toggle")?.click();
        window.scrollTo(0, 0);
        heading.focus({ preventScroll: true });
      } else {
        pageTitle.setViewTitle(void 0);
      }
    }
    document.addEventListener("click", (event) => {
      if (page.hidden || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);
      if (!link || link.hasAttribute("download") || link.target && link.target !== "_self") return;
      const currentPage = new URL(location.href);
      currentPage.hash = "";
      if (link.href !== currentPage.href) return;
      event.preventDefault();
      history.pushState(history.state, "", link.href);
      showRoute();
      closeMobileMenu();
    });
    window.addEventListener("hashchange", showRoute);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted && !page.hidden) void loadPreferences();
      showRoute();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !page.hidden) void loadPreferences();
    });
    showRoute();
  }

  // src/ui/settings.js
  var panelFont = '"Maven Pro", Helvetica, Arial, sans-serif';
  function mountSettingsFooter(updates) {
    const panel = document.querySelector(".customizer .customizer-body");
    const toggle = panel?.parentElement.querySelector(".customizer-toggle");
    if (!toggle || document.getElementById("esj-helper-settings")) return;
    const languageSwitch = panel.querySelector(".customizer-text-switch > .trans[data-encode]")?.parentElement;
    const updateDot = document.createElement("span");
    updateDot.className = "esj-helper-update-dot";
    updateDot.hidden = true;
    updateDot.setAttribute("role", "img");
    updateDot.setAttribute("aria-label", "有新版本");
    toggle.appendChild(updateDot);
    const panelStyle = document.createElement("style");
    panelStyle.textContent = `
      .customizer .customizer-body.esj-helper-customizer {
        box-sizing: border-box;
        max-height: calc(100vh - 85px);
        max-height: calc(100dvh - 85px);
        overflow-y: auto;
      }
      .esj-helper-customizer .esj-customizer-reading-hint {
        margin: -8px 0 12px;
        color: #c2cdd8;
        font-size: 13px;
        line-height: 1.5;
      }
      .esj-helper-customizer .esj-customizer-reading-hint[hidden] { display: none; }
      .customizer-toggle > .esj-helper-update-dot:not([hidden]) {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 7px;
        height: 7px;
        box-sizing: border-box;
        border: 1px solid #374250;
        border-radius: 50%;
        background: #ff5151;
        pointer-events: none;
      }
    `;
    document.head.appendChild(panelStyle);
    panel.classList.add("esj-helper-customizer");
    const readingHint = document.createElement("p");
    readingHint.className = "esj-customizer-reading-hint";
    readingHint.hidden = true;
    const readingHintText = document.createElement("span");
    readingHintText.style.fontFamily = panelFont;
    readingHint.attachShadow({ mode: "open" }).append(readingHintText);
    languageSwitch?.after(readingHint);
    const footer = document.createElement("div");
    footer.id = "esj-helper-settings";
    const root = footer.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${panelFont}; }
        p { margin: 0; font-size: 13px; line-height: 1.5; }
        .version { border-top: 1px solid rgba(255,255,255,.16); padding-top: 12px; font-weight: 600; }
        .actions {
          display: flex; align-items: center; gap: 6px; margin: 2px 0;
          -webkit-text-size-adjust: 100%; text-size-adjust: 100%;
        }
        .actions button, .actions a {
          display: inline-flex; align-items: center; box-sizing: border-box;
          flex: none; padding: 5px 0; min-height: 32px; border: 0; background: none;
          color: inherit; font: inherit; font-size: 13px; white-space: nowrap; text-decoration: none; cursor: pointer;
        }
        .separator { flex: 0 0 1px; height: 13px; background: #c2cdd8; }
        #check-update { gap: 4px; text-align: left; }
        .update-action-dot { flex: 0 0 7px; height: 7px; border-radius: 50%; background: #ff5151; }
        .actions button:hover, .actions a:hover, .result a:hover { text-decoration: underline; }
        button:focus-visible, a:focus-visible { outline: 2px solid #cfdeed; outline-offset: 3px; }
        button:disabled { opacity: .6; cursor: wait; }
        .result { color: #c2cdd8; }
        .result:not([hidden]) { margin-top: 3px; }
        .result span { white-space: pre-line; }
        [hidden] { display: none; }
        .result a:not([hidden]) { display: inline-block; margin-inline-start: 6px; color: #e5effb; }
      </style>
      <p class="version">ESJ Helper V${SCRIPT_VERSION}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`;
    panel.appendChild(footer);
    const diagnostics = root.getElementById("diagnostics");
    const checkUpdate = root.getElementById("check-update");
    const moreSettings = root.getElementById("more-settings");
    moreSettings.href = getSettingsUrl();
    const updateLabel = checkUpdate.querySelector(".update-label");
    const updateActionDot = checkUpdate.querySelector(".update-action-dot");
    const result = root.querySelector(".result");
    const resultText = result.querySelector("span");
    const updateLink = result.querySelector("a");
    const controls = [diagnostics, checkUpdate];
    let renderResult;
    let showUpdateLink = false;
    updates.subscribe(refreshUpdateIndicators);
    function refreshUpdateIndicators() {
      const hasUpdate = updates.hasUpdate();
      const simplified = footer.lang === "zh-Hans";
      const label = simplified ? "检查更新" : "檢查更新";
      const notice = simplified ? "[发现新版本]" : "[發現新版本]";
      updateLabel.textContent = hasUpdate ? label + notice : label;
      updateDot.hidden = updateActionDot.hidden = !hasUpdate;
    }
    function refresh() {
      const lang = readInterfaceLanguage();
      const simplified = lang === "zh-Hans";
      footer.lang = readingHint.lang = lang;
      diagnostics.textContent = simplified ? "诊断" : "診斷";
      moreSettings.textContent = translations.moreSettings[Number(simplified)];
      readingHintText.textContent = simplified ? "简繁转换已由插件接管" : "簡繁轉換已由外掛接管";
      refreshUpdateIndicators();
      if (renderResult) resultText.textContent = renderResult(simplified);
      updateLink.href = updatePageUrl(simplified);
      updateLink.hidden = !showUpdateLink;
    }
    async function runCheck(pending, work) {
      showUpdateLink = false;
      renderResult = pending;
      controls.forEach((control) => {
        control.disabled = true;
      });
      result.hidden = false;
      refresh();
      try {
        renderResult = await work();
      } finally {
        refresh();
        controls.forEach((control) => {
          control.disabled = false;
        });
      }
    }
    diagnostics.addEventListener("click", () => runCheck(
      (simple) => simple ? "正在诊断…" : "正在診斷…",
      async () => {
        const available = await loadOpenCC().then(() => true, () => false);
        return (simple) => simple ? `网页注入已加载
OpenCC依赖库${available ? "已加载" : "加载失败"}` : `網頁注入已載入
OpenCC依賴庫${available ? "已載入" : "載入失敗"}`;
      }
    ));
    checkUpdate.addEventListener("click", () => runCheck(
      (simple) => updatePending[Number(simple)],
      async () => {
        const { message, available } = await checkForUpdate(updates);
        showUpdateLink = available === true;
        return (simple) => message[Number(simple)];
      }
    ));
    observeInterfaceLanguage(refresh);
    window.addEventListener("pageshow", updates.autoCheckUpdate);
    document.addEventListener("visibilitychange", updates.autoCheckUpdate);
    updates.autoCheckUpdate();
    return (scope) => {
      readingHint.hidden = scope === "default";
    };
  }

  // src/ui/dialog-view.js
  function createDialogView(actions) {
    const triggerStyle = document.createElement("style");
    triggerStyle.textContent = `
    #esj-download-trigger.btn { color: #fff; background-color: #4f755d; border-color: #4f755d; }
    #esj-download-trigger.btn:hover { background-color: #40614d; border-color: #40614d; }
    #esj-download-trigger.btn:focus-visible { outline: 2px solid #4f755d; outline-offset: 3px; }
    @media (max-width: 400px) {
      #esj-download-trigger.btn { padding-inline: 12px; }
    }
  `;
    (document.head || document.documentElement).appendChild(triggerStyle);
    const trigger = document.createElement("button");
    trigger.id = "esj-download-trigger";
    trigger.type = "button";
    trigger.className = "btn btn-success m-b-10";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.innerHTML = '<i class="icon-download" aria-hidden="true"></i> <span></span>';
    const triggerLabel = trigger.querySelector("span");
    actions.appendChild(trigger);
    const panel = document.createElement("div");
    panel.id = "esj-download-panel";
    const root = panel.attachShadow({ mode: "open" });
    root.innerHTML = `
    <style>
      dialog, *, *::before, *::after { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: min(420px, calc(100% - 28px));
        max-height: calc(100% - 28px); max-height: calc(100dvh - 28px);
        margin: auto; padding: clamp(16px, 5vw, 24px); border: 1px solid #e3e3e3; border-radius: 16px;
        background: #fff; color: #242424; font: inherit; line-height: 1.45; color-scheme: light;
        box-shadow: 0 16px 48px rgb(0 0 0 / 16%); overflow: auto; overscroll-behavior: contain;
      }
      dialog::backdrop { background: rgb(0 0 0 / 30%); }
      :focus-visible { outline: 2px solid #4f755d; outline-offset: 2px; }
      header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      h2 { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 650; }
      #esj-dialog-title:focus { outline: none; }
      button, input, select { font: inherit; }
      .esj-close {
        position: relative; display: grid; place-items: center; flex: 0 0 38px; width: 38px; height: 36px;
        padding: 0; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #46564c; cursor: pointer;
      }
      .esj-close::before { content: ""; position: absolute; inset: -5px -4px; }
      .esj-close-icon { position: relative; width: 16px; height: 16px; }
      .esj-close-icon::before, .esj-close-icon::after {
        content: ""; position: absolute; inset: 7px 1px auto; height: 2px;
        border-top: 2px solid currentColor; border-radius: 2px;
      }
      .esj-close-icon::before { transform: rotate(45deg); }
      .esj-close-icon::after { transform: rotate(-45deg); }
      @media (hover: hover) {
        .esj-close:hover:not(:disabled) { background: #f4f4f4; }
      }
      .esj-close:active:not(:disabled) { background: #e8eee9; }
      .esj-meta { display: grid; gap: 8px; margin: 0 0 16px; padding: 12px 0; border-block: 1px solid #e8e8e8; }
      .esj-meta-row { display: grid; grid-template-columns: 3em minmax(0, 1fr); gap: 12px; align-items: center; }
      .esj-meta-row label { color: #5b5b5b; font-size: 14px; }
      fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
      .esj-section + .esj-section { margin-top: 16px; }
      .esj-label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 650; }
      .esj-range { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; }
      .esj-separator { color: #5b5b5b; font-size: 14px; }
      input, select {
        width: 100%; min-width: 0; height: 42px; margin: 0; padding: 0 10px;
        border: 1px solid #d6d6d6; border-radius: 9px; background: #fff; color: #242424; font-size: 16px;
      }
      [hidden] { display: none !important; }
      .esj-engine { margin-top: 10px; padding: 6px 12px; border: 1px solid #e8e8e8; border-radius: 9px; }
      .esj-choice, .esj-idioms { display: flex; align-items: center; gap: 9px; min-height: 34px; font-size: 14px; }
      .esj-choice input { width: 16px; height: 16px; accent-color: #4f755d; }
      .esj-choice input:disabled + span { color: #767676; }
      .esj-idioms { justify-content: space-between; border-top: 1px solid #e8e8e8; margin-top: 5px; padding: 7px 0 1px; }
      .esj-switch { position: relative; flex: 0 0 36px; height: 22px; }
      .esj-switch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
      .esj-switch-track { display: block; height: 100%; padding: 2px; border-radius: 11px; background: #767676; }
      .esj-switch-track::before {
        display: block; width: 18px; height: 18px; border-radius: 50%; background: #fff; content: "";
      }
      .esj-switch input:focus-visible + .esj-switch-track { outline: 2px solid #4f755d; outline-offset: 2px; }
      .esj-switch input:checked + .esj-switch-track { background: #4f755d; }
      .esj-switch input:checked + .esj-switch-track::before { transform: translateX(14px); }
      .esj-hint, .esj-preview, .esj-status {
        margin: 6px 0 0; color: #5b5b5b; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere;
      }
      .esj-preview { margin-top: 2px; }
      .esj-preview:empty, .esj-status:empty { display: none; }
      .esj-status { margin-top: 10px; }
      .esj-status[data-error] { color: #a43131; }
      .esj-formats { display: grid; grid-template-columns: auto repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 18px; }
      .esj-more-settings {
        display: grid; place-items: center; padding-inline: 4px;
        color: inherit; font-size: 14px; text-decoration: none; white-space: nowrap;
      }
      .esj-more-settings[aria-disabled="true"] { opacity: .55; cursor: default; }
      .esj-formats button {
        height: 42px; padding: 0 8px; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #333; font-size: 14px; font-weight: 650; white-space: nowrap; cursor: pointer;
      }
      @media (max-width: 360px) {
        .esj-formats { gap: 8px; }
        .esj-formats button { padding-inline: 4px; }
      }
      .esj-formats .esj-epub { background: #46614f; border-color: #46614f; color: #fff; }
      .esj-formats button:hover:not(:disabled) { background: #f4f4f4; }
      .esj-formats .esj-epub:hover:not(:disabled) { background: #384f40; border-color: #384f40; }
      button:disabled { opacity: .55; cursor: default; }
    </style>
    <dialog id="esj-download-dialog" aria-labelledby="esj-dialog-title">
      <header>
        <h2 id="esj-dialog-title" data-text="download" tabindex="-1" autofocus></h2>
        <button class="esj-close" type="button" data-aria="close"><span class="esj-close-icon" aria-hidden="true"></span></button>
      </header>
      <form novalidate>
        <fieldset>
          <div class="esj-meta">
            <div class="esj-meta-row">
              <label for="esj-export-title" data-text="title"></label>
              <input id="esj-export-title" name="title" type="text" required>
            </div>
            <div class="esj-meta-row">
              <label for="esj-export-author" data-text="author"></label>
              <input id="esj-export-author" name="author" type="text" data-placeholder="unknownAuthor">
            </div>
          </div>
          <div class="esj-section" role="group" aria-labelledby="esj-range-label">
            <span class="esj-label" id="esj-range-label" data-text="chapters"></span>
            <div class="esj-range">
              <input name="start" type="number" inputmode="numeric" data-aria="start" aria-describedby="esj-range-hint esj-range-preview" min="1" step="1" required>
              <span class="esj-separator" aria-hidden="true">至</span>
              <input name="end" type="number" inputmode="numeric" data-aria="end" aria-describedby="esj-range-hint esj-range-preview" min="1" step="1" required>
            </div>
            <p class="esj-hint" id="esj-range-hint"></p>
            <p class="esj-preview" id="esj-range-preview"></p>
          </div>
          <div class="esj-section">
            <label class="esj-label" for="esj-export-script" data-text="script"></label>
            <select id="esj-export-script" name="script">
              <option value="original" data-text="original"></option>
              <option value="simplified" data-text="simplified"></option>
              <option value="traditional" data-text="traditional"></option>
            </select>
            <div class="esj-engine" role="group" data-aria="engines" hidden>
              <label class="esj-choice">
                <input type="radio" name="engine" value="site" checked>
                <span data-text="siteEngine"></span>
              </label>
              <label class="esj-choice">
                <input type="radio" name="engine" value="opencc">
                <span>OpenCC</span>
              </label>
              <label class="esj-choice">
                <input type="radio" name="engine" value="fanhuaji" disabled>
                <span data-text="fanhuajiEngine"></span>
              </label>
              <label class="esj-idioms" hidden>
                <span data-text="convertIdioms"></span>
                <span class="esj-switch">
                  <input type="checkbox" name="idioms" role="switch">
                  <span class="esj-switch-track" aria-hidden="true"></span>
                </span>
              </label>
            </div>
          </div>
          <div class="esj-formats">
            <a class="esj-more-settings" data-text="moreSettings"></a>
            <button type="submit" value="txt" data-text="txt"></button>
            <button class="esj-epub" type="submit" value="epub" data-text="epub"></button>
          </div>
        </fieldset>
        <p class="esj-status" role="status" aria-live="polite"></p>
      </form>
    </dialog>`;
    document.body.appendChild(panel);
    const dialog = root.querySelector("dialog");
    const dialogTitle = root.querySelector("#esj-dialog-title");
    const form = dialog.querySelector("form");
    const fields = dialog.querySelector("fieldset");
    const close = dialog.querySelector(".esj-close");
    const moreSettings = dialog.querySelector(".esj-more-settings");
    const titleInput = form.elements.namedItem("title");
    const authorInput = form.elements.namedItem("author");
    const rangeHint = dialog.querySelector("#esj-range-hint");
    const rangePreview = dialog.querySelector("#esj-range-preview");
    const status = dialog.querySelector(".esj-status");
    const from = form.elements.namedItem("start");
    const to = form.elements.namedItem("end");
    const scriptOption = form.elements.namedItem("script");
    const engineOptions = form.elements.namedItem("engine");
    const enginePanel = form.querySelector(".esj-engine");
    const idiomsOption = form.elements.namedItem("idioms");
    const originalOption = scriptOption.querySelector('[value="original"]');
    return {
      trigger,
      triggerLabel,
      root,
      dialog,
      dialogTitle,
      form,
      fields,
      close,
      moreSettings,
      titleInput,
      authorInput,
      rangeHint,
      rangePreview,
      status,
      from,
      to,
      scriptOption,
      engineOptions,
      enginePanel,
      idiomsOption,
      originalOption
    };
  }

  // src/site/catalog.js
  var SITE_HOSTS = /* @__PURE__ */ new Set(["www.esjzone.one", "esjzone.one", "www.esjzone.cc", "esjzone.cc"]);
  function getBookInfo(page = document) {
    const heading = page.querySelector(".book-detail h2")?.textContent.trim();
    const title = heading || (page.title || "").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i, "").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i, "").trim() || "esjzone_novel";
    const authorLabel = /^作者\s*[:：]\s*/;
    const authorRow = Array.from(page.querySelectorAll("ul.book-detail > li")).map((row) => row.textContent.replace(/\s+/g, " ").trim()).find((text) => authorLabel.test(text));
    const author = authorRow?.replace(authorLabel, "") || "";
    const synopsis = page.querySelector("#details .description");
    return { title, author, synopsis };
  }
  function collectChapters(page = document, originals = /* @__PURE__ */ new Map()) {
    const chapters = [];
    const extras = [];
    const chapterList = page.getElementById("chapterList");
    if (!chapterList) return { chapters, extras };
    const sectionPaths = /* @__PURE__ */ new Map();
    function getSectionPath(details) {
      if (!details || !chapterList.contains(details)) return [];
      if (!sectionPaths.has(details)) {
        const ancestors = getSectionPath(details.parentElement.closest("details"));
        const title = details.querySelector(":scope > summary")?.textContent.trim();
        sectionPaths.set(details, title ? [...ancestors, { title }] : ancestors);
      }
      return sectionPaths.get(details);
    }
    const extraTitle = /^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;
    chapterList.querySelectorAll('a[href*="/forum/"]').forEach((a, position) => {
      let url;
      try {
        url = new URL(a.getAttribute("href"), location.href);
      } catch {
        return;
      }
      url.hash = "";
      const chapterUrl = SITE_HOSTS.has(url.hostname) && ["https:", "http:"].includes(url.protocol) ? location.origin + url.pathname + url.search : url.href;
      const original = originals.get(chapterUrl);
      const title = original?.title || (a.textContent.trim() || a.getAttribute("data-title") || "").trim();
      if (!title) return;
      const sections = original?.sections ?? getSectionPath(a.closest("details"));
      const entry = { title, url: chapterUrl, sections, position };
      const group = extraTitle.test(title) ? extras : chapters;
      group.push(entry);
    });
    return chapters.length ? { chapters, extras } : { chapters: extras, extras: [] };
  }
  var originalDetail;
  function readOriginalDetail() {
    originalDetail || (originalDetail = readResponse(location.href, { credentials: "same-origin" }, SAMPLE_TIMEOUT, (response) => response.text()).then((html) => {
      const page = new DOMParser().parseFromString(html, "text/html");
      const { chapters, extras } = collectChapters(page);
      if (!(chapters.length || extras.length) || !page.querySelector(".book-detail h2")) {
        throw new Error("Original book details unavailable");
      }
      return { book: getBookInfo(page), chapters: new Map([...chapters, ...extras].map((chapter) => [chapter.url, chapter])) };
    }).catch(() => {
      originalDetail = void 0;
      return null;
    }));
    return originalDetail;
  }
  function selectChapters(catalog, range, format) {
    const chapters = catalog.chapters.slice(range.start - 1, range.end);
    const wholeBook = range.start === 1 && range.end === catalog.chapters.length;
    const extras = wholeBook ? catalog.extras : [];
    const selection = [...extras, ...chapters];
    if (format === "epub" && extras.length && selection.some((chapter) => chapter.sections.length)) {
      selection.sort((a, b) => a.position - b.position);
    }
    return { selection, chapterCount: chapters.length, extraCount: extras.length };
  }

  // src/conversion/site.js
  var conversionTables;
  function makeConversionMap(source, target) {
    const map = /* @__PURE__ */ new Map();
    for (let i = 0; i < source.length; i++) {
      if (source.charCodeAt(i) > 1e4 && !map.has(source[i])) map.set(source[i], target[i]);
    }
    return map;
  }
  async function loadConversionTables() {
    const script = await readResponse(new URL("/assets/js/chinese_convert.js", location.origin), {
      credentials: "same-origin"
    }, CHAPTER_TIMEOUT, (response) => response.text());
    const simplified = /\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
    const traditional = /\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(script)?.[2];
    if (!simplified || simplified.length !== traditional?.length) throw new Error("無法讀取站內簡繁字表");
    return {
      simplified: makeConversionMap(traditional, simplified),
      traditional: makeConversionMap(simplified, traditional)
    };
  }
  function getConversionTables() {
    conversionTables || (conversionTables = loadConversionTables().catch((error) => {
      conversionTables = void 0;
      throw error;
    }));
    return conversionTables;
  }
  async function getSiteConverter(mode) {
    const site = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
    const convert = mode === "simplified" ? site.Simplified : site.Traditionalized;
    if (typeof convert === "function") return (text) => convert.call(site, text);
    const map = (await getConversionTables())[mode];
    return (text) => Array.from(text, (char) => map.get(char) ?? char).join("");
  }

  // src/conversion/converter.js
  async function getConverter(mode, engine, idioms, unavailableMessage) {
    if (mode === "original") return null;
    try {
      if (engine === "opencc") return await getOpenCCConverter(mode, idioms);
      return await getSiteConverter(mode);
    } catch {
      throw new Error(unavailableMessage);
    }
  }

  // src/conversion/detect.js
  function classifyChapterScript(html, tables) {
    const content = new DOMParser().parseFromString(html, "text/html").querySelector(".forum-content");
    if (!content) return "originalUnknown";
    content.querySelectorAll("script, style, noscript").forEach((node) => node.remove());
    return classifyTextScript(content.textContent, tables);
  }
  function classifyTextScript(text, tables) {
    const sample = text.slice(0, 6e3);
    const kana = sample.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length || 0;
    if (kana >= 5 && kana * 4 >= (sample.match(/\p{Script=Han}/gu)?.length || 0)) return "originalUnknown";
    let simplified = 0;
    let traditional = 0;
    for (const char of new Set(sample)) {
      const toSimplified = tables.simplified.get(char) || char;
      const toTraditional = tables.traditional.get(char) || char;
      if (toSimplified === char && toTraditional !== char) simplified++;
      if (toTraditional === char && toSimplified !== char) traditional++;
    }
    const majority = Math.max(simplified, traditional);
    const minority = Math.min(simplified, traditional);
    if (minority >= 3 && minority * 4 >= majority) return "originalMixed";
    if (majority < 3 || majority < minority * 3) return "originalUnknown";
    return simplified > traditional ? "originalSimplified" : "originalTraditional";
  }
  async function detectTextScript(text) {
    try {
      return classifyTextScript(text, await getConversionTables());
    } catch {
      return "originalUnknown";
    }
  }
  var chapterScriptSamples = /* @__PURE__ */ new Map();
  async function detectOriginalScript(chapters, runChapterTask) {
    try {
      const tables = await getConversionTables();
      const results = await Promise.all(chapters.map(({ url }) => {
        if (new URL(url).origin !== location.origin) return "originalUnknown";
        if (!chapterScriptSamples.has(url)) {
          const sample = runChapterTask(() => readResponse(url, { credentials: "same-origin" }, SAMPLE_TIMEOUT, (response) => response.text())).then((html) => classifyChapterScript(html, tables)).catch(() => {
            chapterScriptSamples.delete(url);
            return "originalUnknown";
          });
          chapterScriptSamples.set(url, sample);
        }
        return chapterScriptSamples.get(url);
      }));
      const detected = new Set(results.filter((result) => result !== "originalUnknown"));
      return detected.size > 1 ? "originalMixed" : detected.values().next().value || "originalUnknown";
    } catch {
      return "originalUnknown";
    }
  }

  // src/platform/task-pool.js
  function createTaskPool(getConcurrency) {
    const pending = [];
    let active = 0;
    function startNext() {
      while (pending.length && active < getConcurrency()) {
        active++;
        pending.shift()();
      }
    }
    return (task) => new Promise((resolve, reject) => {
      pending.push(async () => {
        try {
          resolve(await task());
        } catch (error) {
          reject(error);
        } finally {
          active--;
          startNext();
        }
      });
      startNext();
    });
  }
  function runPool(items, runTask, worker, onProgress) {
    let done = 0;
    onProgress(done, items.length);
    return Promise.all(items.map((item) => runTask(async () => {
      const result = await worker(item);
      onProgress(++done, items.length);
      return result;
    })));
  }

  // src/site/chapters.js
  var RETRY = 3;
  async function fetchRaw(ch) {
    for (let i = 0; i < RETRY; i++) {
      try {
        return await readResponse(ch.url, { credentials: "include" }, CHAPTER_TIMEOUT, (response) => response.text());
      } catch (e) {
        if (i === RETRY - 1) throw e;
        await sleep(1500 * (i + 1));
      }
    }
  }

  // src/platform/download.js
  function downloadFile(filename, blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename.replace(/[\x00-\x1f\\/:*?"<>|]/g, "_");
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1e3);
  }

  // src/export/txt.js
  function parseText(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const el = doc.querySelector(".forum-content");
    if (!el) return null;
    const chunks = [];
    el.querySelectorAll("p").forEach((p) => {
      const clone = p.cloneNode(true);
      clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
      clone.querySelectorAll("img").forEach((img) => img.replaceWith("[图]"));
      const t = clone.textContent.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").trim();
      chunks.push(t);
    });
    return chunks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  async function exportTxt(chapters, book, realCount, pinnedCount, convert, setProgress, runChapterTask) {
    const head = [
      book.title,
      ...book.author ? ["作者：" + book.author] : [],
      "共 " + realCount + " 章" + (pinnedCount ? "，附录 " + pinnedCount + " 个（图片/公告）" : ""),
      "来源：" + location.href,
      "".padEnd(40, "=")
    ].join("\n");
    let failedChapters = 0;
    const parts = await runPool(chapters, runChapterTask, async (ch) => {
      const title = convert ? convert(ch.title) : ch.title;
      try {
        const html = await fetchRaw(ch);
        const text = parseText(html);
        if (text === null) throw new Error("未找到正文");
        return title + "\n\n" + (convert ? convert(text) : text);
      } catch (e) {
        failedChapters++;
        return title + "\n\n[抓取失败: " + (e && e.message) + " " + ch.url + "]";
      }
    }, setProgress);
    const body = parts.filter(Boolean).join("\n\n\n");
    downloadFile(book.title + ".txt", new Blob(["\uFEFF" + head + "\n\n" + body], { type: "text/plain;charset=utf-8" }));
    return { failedChapters };
  }

  // src/conversion/text.js
  function alignConvertedText(before, after) {
    const anchors = [[0, 0]];
    let start = 0;
    let endBefore = before.length, endAfter = after.length;
    while (start < endBefore && start < endAfter && before[start] === after[start]) start++;
    if (start) anchors.push([start, start]);
    while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
      endBefore--;
      endAfter--;
    }
    const width = endAfter - start + 1, height = endBefore - start + 1;
    if (width > 1 && height > 1 && width * height <= 32768) {
      const common = new Uint16Array(width * height);
      for (let row = height - 2; row >= 0; row--) {
        for (let column = width - 2; column >= 0; column--) {
          const cell = row * width + column;
          common[cell] = before[start + row] === after[start + column] ? common[cell + width + 1] + 1 : Math.max(common[cell + 1], common[cell + width]);
        }
      }
      for (let row = 0, column = 0; row < height - 1 && column < width - 1; ) {
        const cell = row * width + column;
        if (before[start + row] === after[start + column]) {
          anchors.push([start + ++row, start + ++column]);
        } else if (common[cell + 1] > common[cell + width]) {
          column++;
        } else {
          row++;
        }
      }
    }
    anchors.push([endBefore, endAfter], [before.length, after.length]);
    return anchors;
  }
  function convertTextRun(text, convert) {
    if (text.length === 1) return [convert(text[0])];
    const parts = text.map((value) => Array.from(convert(value)));
    const before = parts.flat();
    const after = Array.from(convert(text.join("")));
    const anchors = before.length === after.length ? [[0, 0], [before.length, after.length]] : alignConvertedText(before, after);
    let inputOffset = 0, outputOffset = 0, anchor = 0;
    return parts.map((part, index) => {
      inputOffset += part.length;
      while (anchor + 1 < anchors.length - 1 && inputOffset >= anchors[anchor + 1][0]) anchor++;
      const [left, leftOut] = anchors[anchor];
      const [right, rightOut] = anchors[anchor + 1];
      const boundary = index === text.length - 1 || right === left ? rightOut : leftOut + Math.round((inputOffset - left) * (rightOut - leftOut) / (right - left));
      const converted = after.slice(outputOffset, boundary).join("");
      outputOffset = boundary;
      return converted;
    });
  }
  function chapterTextRuns(element, extraExcluded) {
    const inline = "a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr";
    const baseExcluded = 'code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]';
    const excluded2 = extraExcluded ? `${baseExcluded},${extraExcluded}` : baseExcluded;
    const runs = [];
    let nodes = [];
    function flush() {
      if (nodes.length) runs.push(nodes);
      nodes = [];
    }
    function visit(container) {
      for (const node of container.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          nodes.push(node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.matches(excluded2)) {
            flush();
          } else if (node.matches(inline)) {
            visit(node);
          } else {
            flush();
            visit(node);
            flush();
          }
        }
      }
    }
    if (!element.matches(excluded2)) visit(element);
    flush();
    return runs;
  }
  function convertChapterText(element, convert) {
    for (const nodes of chapterTextRuns(element)) {
      const values = convertTextRun(nodes.map((node) => node.data), convert);
      nodes.forEach((node, index) => {
        node.data = values[index];
      });
    }
  }

  // src/export/epub/chapter.js
  var XML_NAME = /^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u;
  var XMLNS = "http://www.w3.org/2000/xmlns/";
  function chapterHtml(element) {
    for (const node of element.querySelectorAll("*")) {
      if (!XML_NAME.test(node.localName)) {
        node.replaceWith(...node.childNodes);
        continue;
      }
      for (const attr of Array.from(node.attributes)) {
        if (!XML_NAME.test(attr.localName) || attr.name === "xmlns" || attr.namespaceURI === XMLNS) {
          node.removeAttributeNode(attr);
        }
      }
    }
    const doc = element.ownerDocument;
    const comments = doc.createTreeWalker(element, NodeFilter.SHOW_COMMENT);
    for (let comment = comments.nextNode(); comment; ) {
      const next = comments.nextNode();
      comment.remove();
      comment = next;
    }
    for (const rule of element.querySelectorAll("hr")) {
      if (rule.parentElement.matches("em,strong,b,i,s,span,a,p")) {
        const separator = doc.createElement("span");
        separator.setAttribute("role", "separator");
        separator.style.cssText = "display:block;border-top:1px solid";
        rule.replaceWith(separator);
      }
    }
    trimChapterEnd(element);
    const chapter = doc.createElement("div");
    chapter.className = "chapter";
    while (element.firstChild) chapter.appendChild(element.firstChild);
    return new XMLSerializer().serializeToString(chapter).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "");
  }
  function trimChapterEnd(container) {
    while (container.lastChild) {
      const node = container.lastChild;
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.data.replace(/[\s\u200b]+$/, "");
        if (text) {
          node.data = text;
          return;
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (!node.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")) return;
        trimChapterEnd(node);
        if (node.hasChildNodes()) return;
      } else if (node.nodeType !== Node.COMMENT_NODE) {
        return;
      }
      node.remove();
    }
  }
  function parseHtml(html, imgCounter, imgMap, convert) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const el = doc.querySelector(".forum-content");
    return el ? prepareContent(el, imgCounter, imgMap, convert) : null;
  }
  function prepareContent(el, imgCounter, imgMap, convert, preserveImageStyle = false) {
    const doc = el.ownerDocument;
    el.querySelectorAll("script,style").forEach((n) => n.remove());
    if (convert) convertChapterText(el, convert);
    const images = [];
    el.querySelectorAll("img").forEach((img) => {
      const source = img.closest("picture") || img;
      const src = img.getAttribute("src") || img.getAttribute("data-src") || img.getAttribute("data-original");
      if (!src) {
        source.remove();
        return;
      }
      let abs;
      try {
        abs = new URL(src, location.href).href;
      } catch (e) {
        source.remove();
        return;
      }
      const id = imgMap[abs] || (imgMap[abs] = "img" + ++imgCounter.n);
      images.push({ url: abs, id });
      const illustration = doc.createElement("img");
      illustration.setAttribute("src", "images/" + id);
      illustration.setAttribute("alt", img.getAttribute("alt") ?? "");
      if (preserveImageStyle) {
        for (const attr of ["style", "width", "height"]) {
          if (img.hasAttribute(attr)) illustration.setAttribute(attr, img.getAttribute(attr));
        }
      }
      source.replaceWith(illustration);
    });
    return { html: chapterHtml(el), images };
  }

  // src/export/epub/synopsis.js
  var readingTags = new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/));
  var legacyTags = /* @__PURE__ */ new Map([["center", "div"], ["font", "span"], ["strike", "s"], ["tt", "span"]]);
  var formattingProperties = `background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/);
  var numericAttributes = { img: ["width", "height"], ol: ["start"], li: ["value"], th: ["rowspan", "colspan"], td: ["rowspan", "colspan"] };
  function resolveUrl(value, protocols) {
    if (!value?.trim()) return;
    try {
      const url = new URL(value, document.baseURI);
      if (protocols.includes(url.protocol) && !url.username && !url.password) return url.href;
    } catch {
    }
  }
  function copyFormatting(source, target) {
    const style = target.style;
    const align = source.getAttribute("align");
    if (source.localName === "center") style.textAlign = "center";
    if (align) style.textAlign = align;
    if (source.localName === "tt") style.fontFamily = "monospace";
    if (source.localName === "font") {
      const size = Number(source.getAttribute("size"));
      if (size >= 1 && size <= 7 && Number.isInteger(size)) style.fontSize = `${[10, 13, 16, 18, 24, 32, 48][size - 1]}px`;
      style.fontFamily = source.getAttribute("face") || "";
      style.color = source.getAttribute("color") || "";
    }
    for (const property of formattingProperties) {
      const value = source.style.getPropertyValue(property);
      if (value && !/\b(?:url|var)\s*\(/i.test(value)) style.setProperty(property, value);
    }
  }
  function appendReadingNode(source, parent) {
    const doc = parent.ownerDocument;
    if (source.nodeType === Node.TEXT_NODE) {
      parent.append(doc.createTextNode(source.data));
      return;
    }
    if (source.nodeType !== Node.ELEMENT_NODE || source.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]")) return;
    const tag = legacyTags.get(source.localName) ?? source.localName;
    if (!readingTags.has(tag)) {
      for (const child of source.childNodes) appendReadingNode(child, parent);
      return;
    }
    const node = doc.createElement(tag);
    copyFormatting(source, node);
    for (const attr of ["lang", "dir"]) {
      if (source.hasAttribute(attr)) node.setAttribute(attr, source.getAttribute(attr));
    }
    if (tag === "a") {
      const href = resolveUrl(source.getAttribute("href"), ["http:", "https:", "mailto:"]);
      if (href) node.setAttribute("href", href);
    }
    if (tag === "img") {
      const src = ["data-original", "data-src", "src"].map((attr) => resolveUrl(source.getAttribute(attr), ["http:", "https:"])).find(Boolean);
      if (!src) return;
      node.setAttribute("src", src);
      node.setAttribute("alt", source.getAttribute("alt") ?? "");
    }
    for (const attr of numericAttributes[tag] ?? []) {
      const value = source.getAttribute(attr);
      if (/^\d+$/.test(value)) node.setAttribute(attr, value);
    }
    for (const child of source.childNodes) appendReadingNode(child, node);
    parent.append(node);
  }
  function prepareSynopsis(source, imgCounter, imgMap, convert) {
    if (!source) return null;
    const doc = document.implementation.createHTMLDocument();
    appendReadingNode(source, doc.body);
    if (!doc.body.textContent.replace(/[\s\u200b]/g, "") && !doc.body.querySelector("img")) return null;
    return prepareContent(doc.body, imgCounter, imgMap, convert, true);
  }

  // src/export/epub/documents.js
  var COVER_IMAGE = { id: "cover-image", href: "images/cover.jpg", type: "image/jpeg" };
  var COVER_PAGE = { id: "cover-page", href: "cover.xhtml", title: "封面" };
  var CONTENTS = { id: "contents", href: "contents.xhtml" };
  var SYNOPSIS = { id: "synopsis", href: "synopsis.xhtml" };
  var NAVIGATION = { id: "navigation", href: "navigation.xhtml" };
  function tocXhtml(navigation, title, language, { navigationDocument = false } = {}) {
    function list(items) {
      return "<ol>" + items.map(
        (item) => `<li><a href="${escapeXml(item.href)}">${escapeXml(item.title)}</a>` + (item.children ? list(item.children) : "") + "</li>"
      ).join("") + "</ol>";
    }
    const entries = navigationDocument ? navigation : navigation.filter((item) => item.id !== CONTENTS.id);
    const content = `<h1>${escapeXml(title)}</h1>${list(entries)}`;
    const body = navigationDocument ? `<nav epub:type="toc">${content}</nav>` : content;
    const style = navigationDocument ? "" : `
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;
    return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(language)}">
<head><title>${escapeXml(title)}</title>${style}</head>
<body>${body}</body>
</html>`;
  }
  function containerXml() {
    return `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;
  }
  function chapterXhtml(title, bodyHtml) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${escapeXml(title)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${escapeXml(title)}</h1>
${bodyHtml}
</body>
</html>`;
  }
  function coverXhtml(bookTitle) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${COVER_IMAGE.href}" alt="${escapeXml(bookTitle)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`;
  }
  function opfXml(uid, book, documents, images, hasCover) {
    const manifest = [
      '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
      `<item id="${NAVIGATION.id}" href="${NAVIGATION.href}" media-type="application/xhtml+xml" properties="nav"/>`,
      ...documents.map((c) => `<item id="${c.id}" href="${c.href}" media-type="application/xhtml+xml"/>`),
      ...images.map((im) => `<item id="${im.id}" href="${im.href}" media-type="${im.type}"${im.id === COVER_IMAGE.id ? ' properties="cover-image"' : ""}/>`)
    ].join("\n    ");
    const spine = documents.map((c) => `<itemref idref="${c.id}"/>`).join("\n    ");
    const authorMeta = book.author ? `
    <dc:creator id="creator">${escapeXml(book.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>` : "";
    const coverMeta = hasCover ? `
    <meta name="cover" content="${COVER_IMAGE.id}"/>` : "";
    const modified = (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, "Z");
    return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${modified}</meta>
    <dc:title>${escapeXml(book.title)}</dc:title>${authorMeta}
    <dc:language>${book.language}</dc:language>
    <dc:identifier id="uid">${escapeXml(uid)}</dc:identifier>${coverMeta}
  </metadata>
  <manifest>
    ${manifest}
  </manifest>
  <spine toc="ncx">
    ${spine}
  </spine>
</package>`;
  }
  function buildEpubNavigation(documents, convert) {
    const navigation = [];
    for (const document2 of documents) {
      let siblings = navigation;
      for (const section of document2.sections || []) {
        let parent = siblings[siblings.length - 1];
        if (parent?.section !== section) {
          const title = convert ? convert(section.title) : section.title;
          parent = { section, title, href: document2.href, children: [] };
          siblings.push(parent);
        }
        siblings = parent.children;
      }
      siblings.push(document2);
    }
    return navigation;
  }
  function ncxXml(uid, bookTitle, navigation) {
    const playOrders = /* @__PURE__ */ new Map();
    let id = 0;
    let depth = 1;
    function navPoint(item, level) {
      depth = Math.max(depth, level);
      if (!playOrders.has(item.href)) playOrders.set(item.href, playOrders.size + 1);
      const nodeId = "nc" + ++id;
      const indent = "  ".repeat(level + 1);
      const children = item.children?.map((child) => navPoint(child, level + 1)).join("") || "";
      return `${indent}<navPoint id="${nodeId}" playOrder="${playOrders.get(item.href)}">
${indent}  <navLabel><text>${escapeXml(item.title)}</text></navLabel>
${indent}  <content src="${escapeXml(item.href)}"/>
${children}${indent}</navPoint>
`;
    }
    const navPoints = navigation.map((item) => navPoint(item, 1)).join("");
    return `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${escapeXml(uid)}"/>
    <meta name="dtb:depth" content="${depth}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${escapeXml(bookTitle)}</text></docTitle>
  <navMap>
${navPoints}  </navMap>
</ncx>`;
  }
  function escapeXml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
  }

  // src/export/epub/images.js
  var IMAGE_TIMEOUT = 15e3;
  var MAX_CHAPTER_IMAGE_PIXELS = 56e5;
  var COVER_TIMEOUT = 8e3;
  var MIME = {
    jpg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    svg: "image/svg+xml"
  };
  var IMAGE_SIGNATURES = {
    jpg: [255, 216, 255],
    png: [137, 80, 78, 71, 13, 10, 26, 10],
    gif: [71, 73, 70, 56]
  };
  async function downloadImage(absUrl) {
    try {
      return await readResponse(absUrl, { credentials: "omit" }, IMAGE_TIMEOUT, (response) => response.blob());
    } catch (error) {
      if (error.name !== "TypeError") throw error;
      const url = new URL(absUrl);
      if (!["http:", "https:"].includes(url.protocol) || url.origin === location.origin || url.username || url.password) {
        throw error;
      }
      return requestExternalImage(url.href, IMAGE_TIMEOUT);
    }
  }
  function coverCandidates() {
    const urls = /* @__PURE__ */ new Set();
    function add(value) {
      if (!value?.trim()) return;
      let url;
      try {
        url = new URL(value.trim(), document.baseURI);
      } catch (e) {
        return;
      }
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return;
      const filename = url.pathname.split("/").pop();
      if (/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(filename)) return;
      url.hash = "";
      urls.add(url.href);
    }
    function addImage(img) {
      add(img.getAttribute("data-original"));
      add(img.getAttribute("data-src"));
      add(img.currentSrc);
      add(img.getAttribute("src"));
    }
    document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(addImage);
    for (const selector of [
      'meta[property="og:image:secure_url"]',
      'meta[property="og:image"]',
      'meta[name="twitter:image"], meta[property="twitter:image"]',
      'meta[itemprop="image"]'
    ]) {
      document.querySelectorAll(selector).forEach((meta) => add(meta.getAttribute("content")));
    }
    document.querySelectorAll("#details .description img").forEach((img) => {
      const label = [img.getAttribute("alt"), img.getAttribute("title")].filter(Boolean).join(" ");
      if (/封面|表紙|\bcover\b/i.test(label)) addImage(img);
    });
    return urls;
  }
  async function fetchCover(url) {
    const sameOrigin = new URL(url).origin === location.origin;
    try {
      return await readResponse(url, {
        credentials: sameOrigin ? "same-origin" : "omit",
        referrerPolicy: "no-referrer"
      }, COVER_TIMEOUT, (response) => response.blob());
    } catch (error) {
      if (sameOrigin) throw error;
      return requestExternalImage(url, COVER_TIMEOUT);
    }
  }
  async function encodeImage(image, type, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    try {
      const jpeg = type === MIME.jpg;
      const context = canvas.getContext("2d", { alpha: !jpeg });
      if (jpeg) {
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
      if (!blob || blob.type !== type) throw new Error("无法生成 EPUB 图片");
      return blob;
    } finally {
      canvas.width = canvas.height = 1;
    }
  }
  async function prepareChapterImage(blob, url) {
    const header = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    const extension = Object.keys(IMAGE_SIGNATURES).find((ext) => IMAGE_SIGNATURES[ext].every((byte, i) => header[i] === byte));
    if (!extension && (blob.type === MIME.svg || /\.svg$/i.test(new URL(url).pathname))) {
      const vector = new DOMParser().parseFromString(await blob.text(), "image/svg+xml").documentElement;
      if (vector.localName === "svg" && vector.namespaceURI === "http://www.w3.org/2000/svg" && !vector.querySelector("parsererror")) {
        return { blob, extension: "svg" };
      }
    }
    const input = extension ? blob.slice(0, blob.size, MIME[extension]) : blob;
    const image = await createImageBitmap(input);
    try {
      const scale = Math.min(1, Math.sqrt(MAX_CHAPTER_IMAGE_PIXELS / (image.width * image.height)));
      if (extension && scale === 1) return { blob, extension };
      const output = extension === "jpg" ? "jpg" : "png";
      const width = Math.floor(image.width * scale);
      const height = Math.floor(image.height * scale);
      return { blob: await encodeImage(image, MIME[output], width, height), extension: output };
    } finally {
      image.close();
    }
  }
  async function coverAsJpeg(blob) {
    const image = await createImageBitmap(blob);
    try {
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const jpeg = await encodeImage(image, COVER_IMAGE.type, Math.round(image.width * scale), Math.round(image.height * scale));
      return new Uint8Array(await jpeg.arrayBuffer());
    } finally {
      image.close();
    }
  }
  async function loadBookCover() {
    const urls = coverCandidates();
    for (const url of urls) {
      try {
        const data = await coverAsJpeg(await fetchCover(url));
        return { data, status: "coverIncluded" };
      } catch (e) {
        console.warn("[ESJ Zone EPUB] 封面下载或转换失败", url, e);
      }
    }
    return { data: null, status: urls.size ? "coverFailed" : "coverMissing" };
  }

  // src/export/epub/zip.js
  var CRC_TABLE = (function() {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 4294967295;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }
  function dosDateTime() {
    const d = /* @__PURE__ */ new Date();
    const t = (d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1) & 65535;
    const dt = (d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate()) & 65535;
    return [t, dt];
  }
  var utf8 = new TextEncoder();
  function pushU16(arr, v) {
    arr.push(v & 255, v >>> 8 & 255);
  }
  function pushU32(arr, v) {
    arr.push(v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255);
  }
  var ZipWriter = class {
    constructor() {
      this.entries = [];
    }
    add(name, data) {
      this.entries.push({ name, data });
    }
    // data: Uint8Array
    generate() {
      const chunks = [];
      const central = [];
      let offset = 0;
      const [dosT, dosD] = dosDateTime();
      for (const e of this.entries) {
        const nameBytes = utf8.encode(e.name);
        const crc = crc32(e.data);
        const size = e.data.length;
        const lh = [];
        pushU32(lh, 67324752);
        pushU16(lh, 20);
        pushU16(lh, 2048);
        pushU16(lh, 0);
        pushU16(lh, dosT);
        pushU16(lh, dosD);
        pushU32(lh, crc);
        pushU32(lh, size);
        pushU32(lh, size);
        pushU16(lh, nameBytes.length);
        pushU16(lh, 0);
        chunks.push(new Uint8Array(lh), nameBytes, e.data);
        pushU32(central, 33639248);
        pushU16(central, 20);
        pushU16(central, 20);
        pushU16(central, 2048);
        pushU16(central, 0);
        pushU16(central, dosT);
        pushU16(central, dosD);
        pushU32(central, crc);
        pushU32(central, size);
        pushU32(central, size);
        pushU16(central, nameBytes.length);
        pushU16(central, 0);
        pushU16(central, 0);
        pushU16(central, 0);
        pushU16(central, 0);
        pushU32(central, 0);
        pushU32(central, offset);
        for (let i = 0; i < nameBytes.length; i++) central.push(nameBytes[i]);
        offset += 30 + nameBytes.length + size;
      }
      const cdSize = central.length;
      const cdOffset = offset;
      chunks.push(new Uint8Array(central));
      const end = [];
      pushU32(end, 101010256);
      pushU16(end, 0);
      pushU16(end, 0);
      pushU16(end, this.entries.length);
      pushU16(end, this.entries.length);
      pushU32(end, cdSize);
      pushU32(end, cdOffset);
      pushU16(end, 0);
      chunks.push(new Uint8Array(end));
      return new Blob(chunks, { type: "application/epub+zip" });
    }
  };

  // src/export/epub/index.js
  function resolveImages({ html, images }, imageAssets) {
    if (!images?.length) return html;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const chapter = doc.body.firstElementChild;
    chapter.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src") || "";
      if (!src.startsWith("images/")) return;
      const im = imageAssets.get(src.slice("images/".length));
      if (im) img.setAttribute("src", im.href);
      else img.replaceWith("[图片下载失败]");
    });
    return chapterHtml(chapter);
  }
  async function exportEpub(chapters, book, convert, setProgress, {
    contentsLanguage,
    embedContents,
    synopsis,
    runChapterTask,
    imageConcurrency
  }) {
    const runImageTask = createTaskPool(() => imageConcurrency);
    const coverPromise = runImageTask(loadBookCover);
    const imgCounter = { n: 0 };
    const imgMap = {};
    const introduction = prepareSynopsis(synopsis, imgCounter, imgMap, convert);
    const allImages = [...introduction?.images ?? []];
    let failedChapters = 0;
    const episodes = await runPool(chapters, runChapterTask, async (ch) => {
      const title = convert ? convert(ch.title) : ch.title;
      try {
        const html = await fetchRaw(ch);
        const parsed = parseHtml(html, imgCounter, imgMap, convert);
        if (parsed === null) throw new Error("未找到正文");
        parsed.images.forEach((im) => allImages.push(im));
        return { title, ...parsed };
      } catch (e) {
        failedChapters++;
        return {
          title,
          html: '<div class="chapter"><p>[抓取失败: ' + escapeXml(e && e.message) + " " + escapeXml(ch.url) + "]</p></div>"
        };
      }
    }, setProgress);
    const uniqueImages = [];
    const seen = /* @__PURE__ */ new Set();
    allImages.forEach((im) => {
      if (!seen.has(im.url)) {
        seen.add(im.url);
        uniqueImages.push(im);
      }
    });
    const downloadedImages = await runPool(uniqueImages, runImageTask, async (im) => {
      try {
        const { blob: blob2, extension } = await prepareChapterImage(await downloadImage(im.url), im.url);
        const href = `images/${im.id}.${extension}`;
        return { id: im.id, href, type: MIME[extension], data: new Uint8Array(await blob2.arrayBuffer()) };
      } catch (e) {
      }
    }, (done, total) => {
      if (total) setProgress(done, total, "images");
    });
    const imgItems = downloadedImages.filter(Boolean);
    const imageAssets = new Map(imgItems.map((im) => [im.id, im]));
    setProgress(0, 0, "cover");
    const cover = await coverPromise;
    setProgress(0, 0, "packing");
    await sleep(0);
    const zip = new ZipWriter();
    zip.add("mimetype", utf8.encode("application/epub+zip"));
    zip.add("META-INF/container.xml", utf8.encode(containerXml()));
    const uid = "esj-" + Date.now();
    if (cover.data) {
      zip.add("OEBPS/" + COVER_IMAGE.href, cover.data);
      zip.add("OEBPS/" + COVER_PAGE.href, utf8.encode(coverXhtml(book.title)));
    }
    imgItems.forEach((im) => zip.add("OEBPS/" + im.href, im.data));
    const chapterItems = [];
    episodes.forEach((ep, i) => {
      const fname = "chapter" + (i + 1) + ".xhtml";
      zip.add("OEBPS/" + fname, utf8.encode(chapterXhtml(ep.title, resolveImages(ep, imageAssets))));
      chapterItems.push({ id: "chapter" + (i + 1), href: fname, title: ep.title, sections: chapters[i].sections });
    });
    const documents = cover.data ? [COVER_PAGE] : [];
    const traditional = await contentsLanguage === "zh-Hant";
    const contentsTitle = traditional ? "目錄" : "目录";
    if (introduction) {
      const title = traditional ? "簡介" : "简介";
      documents.push({ ...SYNOPSIS, title });
      zip.add("OEBPS/" + SYNOPSIS.href, utf8.encode(chapterXhtml(title, resolveImages(introduction, imageAssets))));
    }
    if (embedContents) documents.push({ ...CONTENTS, title: contentsTitle });
    documents.push(...chapterItems);
    const resources = cover.data ? [COVER_IMAGE, ...imgItems] : imgItems;
    const navigation = buildEpubNavigation(documents, convert);
    if (embedContents) zip.add("OEBPS/" + CONTENTS.href, utf8.encode(tocXhtml(navigation, contentsTitle, book.language)));
    zip.add("OEBPS/" + NAVIGATION.href, utf8.encode(tocXhtml(navigation, contentsTitle, book.language, { navigationDocument: true })));
    zip.add("OEBPS/toc.ncx", utf8.encode(ncxXml(uid, book.title, navigation)));
    zip.add("OEBPS/package.opf", utf8.encode(opfXml(uid, book, documents, resources, Boolean(cover.data))));
    const blob = zip.generate();
    downloadFile(book.title + ".epub", blob);
    return { images: imgItems.length, coverStatus: cover.status, failedChapters, failedImages: uniqueImages.length - imgItems.length };
  }

  // src/ui/dialog.js
  var languageCodes = { original: "zh", simplified: "zh-Hans", traditional: "zh-Hant" };
  var detectedLanguageCodes = { originalSimplified: "zh-Hans", originalTraditional: "zh-Hant" };
  function mountDownloadDialog(actions) {
    const {
      trigger,
      triggerLabel,
      root,
      dialog,
      dialogTitle,
      form,
      fields,
      close,
      moreSettings,
      titleInput,
      authorInput,
      rangeHint,
      rangePreview,
      status,
      from,
      to,
      scriptOption,
      engineOptions,
      enginePanel,
      idiomsOption,
      originalOption
    } = createDialogView(actions);
    let catalog;
    let bookSynopsis;
    let titleDraft;
    let lastPreviewedTitle;
    let previewRequest = 0;
    let detectionRequest = 0;
    let detectionTimer;
    let preferences = defaultPreferences;
    let manualConversion;
    let busy = false;
    let locale;
    let statusMessage = () => "";
    const runChapterTask = createTaskPool(() => preferences.chapterConcurrency);
    function confirmLeavingDuringExport(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    function text(key, ...values) {
      return translations[key][locale === "zh-Hans" ? 1 : 0].replace(/\{(\d+)\}/g, (_, index) => values[index]);
    }
    function syncInterface() {
      locale = readInterfaceLanguage();
      if (triggerLabel.textContent !== text("download")) triggerLabel.textContent = text("download");
      trigger.lang = locale;
      if (dialog.lang === locale) return;
      dialog.lang = locale;
      for (const label of dialog.querySelectorAll("[data-text]")) label.textContent = text(label.dataset.text);
      for (const label of dialog.querySelectorAll("[data-aria]")) label.setAttribute("aria-label", text(label.dataset.aria));
      authorInput.placeholder = text(authorInput.dataset.placeholder);
      if (dialog.open) {
        updateRangeHint();
        status.textContent = statusMessage();
      }
    }
    observeInterfaceLanguage(syncInterface);
    function setStatus(render = () => "", error = false) {
      statusMessage = render;
      status.textContent = render();
      status.toggleAttribute("data-error", error);
    }
    function readRange() {
      const start = from.valueAsNumber;
      const end = to.valueAsNumber;
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || start > end || end > catalog.chapters.length) {
        return null;
      }
      return { start, end };
    }
    function updateRangeHint() {
      const total = catalog.chapters.length;
      const range = readRange();
      const wholeBook = range?.start === 1 && range.end === total;
      const extra = wholeBook && catalog.extras.length ? text("extras", catalog.extras.length) : "";
      rangeHint.textContent = text("range", total) + extra;
      rangePreview.textContent = "";
      if (!range) return;
      const first = catalog.chapters[range.start - 1].title;
      const last = catalog.chapters[range.end - 1].title;
      rangePreview.textContent = range.start === range.end ? `「${first}」` : `「${first}」至「${last}」`;
    }
    function setOriginalLabel(key) {
      originalOption.dataset.text = key;
      originalOption.textContent = text(key);
    }
    function detectRangeScript({ start, end }) {
      const indices = /* @__PURE__ */ new Set([start - 1, Math.floor((start + end) / 2) - 1, end - 1]);
      return detectOriginalScript(Array.from(indices, (index) => catalog.chapters[index]), runChapterTask);
    }
    function detectSelectedRange() {
      clearTimeout(detectionTimer);
      const request = ++detectionRequest;
      const range = readRange();
      if (!range) {
        setOriginalLabel("original");
        return;
      }
      setOriginalLabel("originalPending");
      detectionTimer = setTimeout(async () => {
        const result = await detectRangeScript(range);
        if (!dialog.open || request !== detectionRequest) return;
        setOriginalLabel(result);
        if (!busy && applyAutomaticPreferences(result)) void previewTitle();
      }, 250);
    }
    function showBookDetails(book) {
      const total = catalog.chapters.length;
      from.max = to.max = String(total || 1);
      from.value = total ? "1" : "";
      to.value = total ? String(total) : "";
      fields.disabled = !total;
      titleInput.value = titleDraft = lastPreviewedTitle = book.title;
      authorInput.value = book.author;
      bookSynopsis = book.synopsis;
      updateRangeHint();
    }
    function updateEngineControls() {
      enginePanel.hidden = scriptOption.value === "original";
      idiomsOption.closest("label").hidden = engineOptions.value !== "opencc";
    }
    function applyConversionOptions({ script, engine, idioms }) {
      const changed = scriptOption.value !== script || engineOptions.value !== engine || idiomsOption.checked !== idioms;
      scriptOption.value = script;
      engineOptions.value = engine;
      idiomsOption.checked = idioms;
      updateEngineControls();
      return changed;
    }
    function applyAutomaticPreferences(result) {
      if (preferences.exportMode !== "auto" || manualConversion) return false;
      const detectedLanguage = detectedLanguageCodes[result];
      return applyConversionOptions(detectedLanguage && detectedLanguage !== locale ? preferences : defaultPreferences);
    }
    function readSelectedConverter() {
      const engine = engineOptions.value;
      return getConverter(
        scriptOption.value,
        engine,
        idiomsOption.checked,
        text(engine === "opencc" ? "noOpenCC" : "noConverter")
      );
    }
    trigger.addEventListener("click", async () => {
      const request = ++previewRequest;
      syncInterface();
      catalog = collectChapters();
      form.reset();
      manualConversion = false;
      applyConversionOptions(defaultPreferences);
      showBookDetails(getBookInfo());
      const total = catalog.chapters.length;
      const needsOriginal = total && activeSiteEncoding() !== "0";
      fields.disabled = true;
      setStatus(total ? needsOriginal ? () => text("loadingOriginal") : void 0 : () => text("noChapters"), !total);
      dialog.showModal();
      if (root.activeElement !== dialogTitle) dialogTitle.focus({ preventScroll: true });
      if (!total) return;
      const [saved, original] = await Promise.all([readPreferences(), needsOriginal ? readOriginalDetail() : null]);
      if (!dialog.open || previewRequest !== request) return;
      preferences = saved;
      applyConversionOptions(preferences.exportMode === "override" ? preferences : defaultPreferences);
      if (needsOriginal) {
        const missing = !original || [...catalog.chapters, ...catalog.extras].some((chapter) => !original.chapters.has(chapter.url));
        if (original) {
          catalog = collectChapters(document, original.chapters);
          showBookDetails(original.book);
        }
        setStatus(missing ? () => text("originalUnavailable") : void 0);
      }
      fields.disabled = !catalog.chapters.length;
      if (preferences.exportMode === "override" && scriptOption.value !== "original") void previewTitle();
      detectSelectedRange();
    });
    close.addEventListener("click", () => dialog.close());
    moreSettings.href = getSettingsUrl();
    moreSettings.addEventListener("click", (event) => {
      if (busy) {
        event.preventDefault();
        return;
      }
      if (!event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
    });
    dialog.addEventListener("cancel", (event) => {
      if (busy) event.preventDefault();
    });
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      clearTimeout(detectionTimer);
      detectionRequest++;
    });
    for (const input of [from, to]) {
      input.addEventListener("input", () => {
        updateRangeHint();
        detectSelectedRange();
        setStatus();
      });
    }
    for (const input of [titleInput, authorInput]) {
      input.addEventListener("input", () => setStatus());
    }
    async function previewTitle() {
      updateEngineControls();
      const request = ++previewRequest;
      const needsOpenCC = scriptOption.value !== "original" && engineOptions.value === "opencc" && !isOpenCCLoaded();
      setStatus(needsOpenCC ? () => text("loadingOpenCC") : void 0);
      try {
        const convert = await readSelectedConverter();
        if (!dialog.open || busy || request !== previewRequest) return;
        if (titleInput.value !== lastPreviewedTitle) titleDraft = titleInput.value;
        titleInput.value = lastPreviewedTitle = convert ? convert(titleDraft) : titleDraft;
        setStatus();
      } catch (error) {
        if (dialog.open && !busy && request === previewRequest) setStatus(() => error.message, true);
      }
    }
    form.addEventListener("change", (event) => {
      if (["script", "engine", "idioms"].includes(event.target.name)) {
        manualConversion = true;
        void previewTitle();
      }
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy || fields.disabled || !catalog.chapters.length) return;
      const title = (titleInput.value === lastPreviewedTitle ? titleDraft : titleInput.value).trim();
      if (!title) {
        setStatus(() => text("missingTitle"), true);
        titleInput.focus();
        return;
      }
      const range = readRange();
      if (!range) {
        setStatus(() => text("invalidRange", catalog.chapters.length), true);
        return;
      }
      busy = true;
      previewRequest++;
      fields.disabled = true;
      close.disabled = true;
      moreSettings.setAttribute("aria-disabled", "true");
      setStatus(() => text("preparing"));
      window.addEventListener("beforeunload", confirmLeavingDuringExport);
      try {
        let detected;
        if (preferences.exportMode === "auto" && !manualConversion) {
          setStatus(() => text("detectingPreferences"));
          detected = await detectRangeScript(range);
          setOriginalLabel(detected);
          applyAutomaticPreferences(detected);
          setStatus(() => text("preparing"));
        }
        const script = scriptOption.value;
        const convert = await readSelectedConverter();
        const exportBook = { title: convert ? convert(title) : title, author: authorInput.value.trim(), language: languageCodes[script] };
        const setProgress = (done, total, stage = "chapterProgress") => setStatus(() => text(stage, done, total));
        const txt = event.submitter?.value === "txt";
        const { selection, chapterCount, extraCount } = selectChapters(catalog, range, txt ? "txt" : "epub");
        const interfaceLanguage = locale;
        const contentsLanguage = !txt && script === "original" ? Promise.resolve(detected ?? detectRangeScript(range)).then((result) => detectedLanguageCodes[result] ?? interfaceLanguage) : exportBook.language;
        const info = txt ? await exportTxt(selection, exportBook, chapterCount, extraCount, convert, setProgress, runChapterTask) : await exportEpub(selection, exportBook, convert, setProgress, {
          contentsLanguage,
          embedContents: preferences.embedContents,
          synopsis: preferences.embedSynopsis ? bookSynopsis : null,
          runChapterTask,
          imageConcurrency: preferences.imageConcurrency
        });
        setStatus(() => [
          txt ? text("doneTxt") : text("doneEpub", info.images),
          !txt && text(info.coverStatus),
          info.failedChapters && text("failedChapters", info.failedChapters),
          info.failedImages && text("failedImages", info.failedImages)
        ].filter(Boolean).join(" "));
      } catch (error) {
        setStatus(() => text("exportError", error.message), true);
      } finally {
        window.removeEventListener("beforeunload", confirmLeavingDuringExport);
        fields.disabled = false;
        close.disabled = false;
        moreSettings.removeAttribute("aria-disabled");
        busy = false;
      }
    });
  }

  // src/site/page-text.js
  var excluded = [
    "input",
    "textarea",
    '[contenteditable]:not([contenteditable="false"])',
    "noscript",
    "#esj-helper-settings",
    "#esj-helper-settings-page",
    "#esj-download-panel",
    "#esj-download-trigger",
    ".esj-helper-settings-link",
    ".esj-footer-settings-link"
  ].join(",");
  var hasChinese = /\p{Script=Han}/u;
  async function readNativeTextSources(readPage, encoding) {
    if (encoding !== "1" && encoding !== "2") return;
    const [page, tables] = await Promise.all([readPage(), getConversionTables()]);
    const table = encoding === "1" ? tables.simplified : tables.traditional;
    const sources = /* @__PURE__ */ new Map();
    for (const nodes of chapterTextRuns(page.body, excluded)) {
      const text = nodes.map((node) => node.data);
      if (!text.some((value) => hasChinese.test(value))) continue;
      const display = text.map((value) => Array.from(value, (char) => table.get(char) ?? char).join(""));
      const key = JSON.stringify(display);
      if (!sources.has(key)) sources.set(key, text);
      else if (JSON.stringify(sources.get(key)) !== JSON.stringify(text)) sources.set(key, null);
    }
    return sources;
  }
  function preparePageTextChanges(body, convert, sources) {
    const changes = [];
    for (const nodes of chapterTextRuns(body, excluded)) {
      const text = nodes.map((node) => node.data);
      if (!text.some((value) => hasChinese.test(value))) continue;
      const original = sources?.get(JSON.stringify(text)) ?? text;
      const values = convertTextRun(original, convert);
      for (const [index, node] of nodes.entries()) {
        if (node.data !== values[index]) changes.push({ node, before: node.data, after: values[index] });
      }
    }
    return changes;
  }

  // src/site/reading.js
  var chapterBodySelector = ".offcanvas-wrapper .forum-content";
  var socialShortcut = '.discord, .qq, a[href*="discord.gg/"], a[href*="discord.com/invite/"], a[href*="qq.com/"], a[href^="mqqapi:"]';
  function markSocialShortcuts() {
    for (const item of document.querySelectorAll(".navbar .toolbar .tools > *")) {
      if (item.matches(socialShortcut) || item.querySelector(":scope > a")?.matches(socialShortcut)) {
        item.classList.add("esj-community-shortcut");
      }
    }
  }
  function isNovelChapter() {
    const bookId = /^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];
    const book = document.querySelector(".offcanvas-wrapper .entry-navigation a.view-all[href]");
    return Boolean(bookId && book?.pathname === `/detail/${bookId}.html`);
  }
  async function fetchOriginalPage() {
    const url = new URL(location.pathname + location.search, location.origin);
    return readResponse(url, { credentials: "same-origin" }, SAMPLE_TIMEOUT, async (response) => {
      if (response.url && new URL(response.url).pathname !== url.pathname) throw new Error("Unexpected page URL");
      return new DOMParser().parseFromString(await response.text(), "text/html");
    });
  }
  function prepareTextChanges(body, original, convert) {
    const translated = convert ? original.cloneNode(true) : original;
    if (convert) convertChapterText(translated, convert);
    const liveRuns = chapterTextRuns(body);
    const outputRuns = chapterTextRuns(translated);
    if (liveRuns.length !== outputRuns.length) throw new Error("Chapter text structure changed");
    const changes = [];
    for (const [index, live] of liveRuns.entries()) {
      const output = outputRuns[index];
      if (live.length !== output.length) throw new Error("Chapter text structure changed");
      for (const [offset, node] of live.entries()) {
        const converted = output[offset];
        if (node.parentElement.localName !== converted.parentElement.localName) throw new Error("Chapter text structure changed");
        if (node.data !== converted.data) changes.push({ node, before: node.data, after: converted.data });
      }
    }
    return changes;
  }
  function mountOnlineReading(pageTitle, setReadingScope) {
    const isChapter = isNovelChapter();
    const chapter = isChapter ? document.querySelector(chapterBodySelector) : null;
    const body = chapter?.querySelector("#oops") ? null : chapter;
    const hasNovelComments = isChapter || Boolean(document.querySelector(".offcanvas-wrapper .book-detail"));
    const css = document.createElement("style");
    css.textContent = `
    body.esj-hide-novel-comments > .offcanvas-wrapper :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ),
    body.esj-hide-community-shortcuts .navbar .toolbar .esj-community-shortcut {
      display: none !important;
    }
  `;
    document.head.append(css);
    markSocialShortcuts();
    let preferences = defaultPreferences;
    let originalPage;
    let originalBody;
    let readingKey;
    let revision = 0;
    let changes = [];
    function restoreText() {
      for (const { node, before, after } of changes) {
        if (node.data === after) node.data = before;
      }
      changes = [];
    }
    function getOriginalPage() {
      originalPage || (originalPage = fetchOriginalPage().catch((error) => {
        originalPage = void 0;
        throw error;
      }));
      return originalPage;
    }
    function getOriginalBody() {
      originalBody || (originalBody = activeSiteEncoding() === "0" ? Promise.resolve(body.cloneNode(true)) : getOriginalPage().then((page) => {
        const original = page.querySelector(chapterBodySelector);
        if (!original || original.querySelector("#oops")) throw new Error("Original chapter unavailable");
        return original;
      }).catch((error) => {
        originalBody = void 0;
        throw error;
      }));
      return originalBody;
    }
    async function updateReading() {
      const { readingScope, readingMode, readingScript, readingIdioms } = preferences;
      const encoding = activeSiteEncoding();
      const key = `${readingScope}:${readingMode}:${readingScript}:${encoding}:${readingIdioms}`;
      if (readingKey === key) return;
      readingKey = key;
      const request = ++revision;
      restoreText();
      if (readingScope !== "site") pageTitle.setConverter(void 0);
      if (readingScope === "default" || readingScope === "chapter" && !body?.isConnected) return;
      try {
        if (readingScope === "site") {
          const [convert, sources] = await Promise.all([
            getOpenCCConverter(readingScript, readingIdioms),
            readNativeTextSources(getOriginalPage, encoding).catch(() => void 0)
          ]);
          if (request !== revision) return;
          changes = preparePageTextChanges(document.body, convert, sources);
          pageTitle.setConverter(convert);
        } else {
          const original = await getOriginalBody();
          if (request !== revision) return;
          let needsConversion = true;
          if (readingMode === "auto") {
            const detected = await detectTextScript(original.textContent);
            if (request !== revision || !["originalSimplified", "originalTraditional"].includes(detected)) return;
            const originalScript = detected === "originalSimplified" ? "simplified" : "traditional";
            needsConversion = originalScript !== readingScript;
          }
          const convert = needsConversion ? await getOpenCCConverter(readingScript, readingIdioms) : null;
          if (request !== revision || !body.isConnected) return;
          changes = prepareTextChanges(body, original, convert);
        }
        for (const { node, after } of changes) node.data = after;
      } catch (error) {
        if (request !== revision) return;
        readingKey = void 0;
        pageTitle.setConverter(void 0);
        console.warn("ESJ Helper: online reading conversion unavailable", error);
      }
    }
    async function refreshPreferences() {
      preferences = await readPreferences();
      setReadingScope?.(preferences.readingScope);
      document.body.classList.toggle("esj-hide-novel-comments", hasNovelComments && preferences.hideComments);
      document.body.classList.toggle("esj-hide-community-shortcuts", preferences.hideSocialIcons);
      void updateReading();
    }
    document.querySelector(".customizer-text-switch")?.addEventListener("click", (event) => {
      if (!event.target.closest?.(".trans[data-encode]") || preferences.readingScope === "default") return;
      revision++;
      readingKey = void 0;
      restoreText();
      setTimeout(updateReading, 0);
    }, true);
    observeInterfaceLanguage(updateReading);
    observePreferenceChanges(refreshPreferences);
    window.addEventListener("pageshow", refreshPreferences);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) void refreshPreferences();
    });
    void refreshPreferences();
  }

  // src/site/page-title.js
  function createPageTitle() {
    let original = document.title;
    let rendered = original;
    let viewTitle;
    let convert;
    function render() {
      if (document.title !== rendered) original = document.title;
      let title = viewTitle ?? original;
      try {
        if (viewTitle === void 0 && convert) title = convert(original);
      } catch {
      }
      rendered = title;
      if (document.title !== rendered) document.title = rendered;
    }
    const element = document.querySelector("title");
    if (element) new MutationObserver(render).observe(element, { childList: true, characterData: true, subtree: true });
    return {
      setViewTitle(title) {
        viewTitle = title;
        render();
      },
      setConverter(converter) {
        convert = converter;
        render();
      }
    };
  }

  // src/main.js
  function main() {
    if (window.self !== window.top) return;
    restoreSiteLanguage();
    const updates = createUpdateChecker();
    const pageTitle = createPageTitle();
    const setReadingScope = mountSettingsFooter(updates);
    mountSettingsPage(updates, pageTitle);
    mountOnlineReading(pageTitle, setReadingScope);
    if (!location.pathname.startsWith("/detail/")) return;
    const actions = document.querySelector(".book-detail .sp-buttons");
    if (!actions) return;
    mountDownloadDialog(actions);
    loadOpenCC().catch(() => {
    });
  }
  main();
})();
})();
