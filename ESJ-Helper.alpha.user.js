// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.3-alpha.1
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
// @run-at       document-start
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
(()=>{var Ne,Ae=!1,wt=new Set;function Un(){if(!Ae||!Ne)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(c=>c.startsWith(t)),o=n[r]?.slice(t.length),i=o==="2"?"1":o==="1"?"2":void 0;if(!i||r>0&&ce()===i){Ae=!1;return}let a=Ne.querySelector(`.trans[data-encode="${i}"]`);if(!a)return;Ae=!1;let s=new MouseEvent("click",{bubbles:!0,cancelable:!0});s.preventDefault(),a.dispatchEvent(s)}function Re(){Un();for(let e of wt)e()}function vt(e){Ne=e,new MutationObserver(Re).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Re()}function jt(){Ae=!0,window.addEventListener("pageshow",Re),Re()}function ce(){return Ne?.querySelector(".trans.active[data-encode]")?.dataset.encode}function re(){let e=ce();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function Y(e){wt.add(e),e()}function qe(e){return new Promise(t=>setTimeout(t,e))}async function _(e,t,n,r){let o=new AbortController,i=setTimeout(()=>o.abort(),n);try{let a=await fetch(e,{...t,signal:o.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await r(a)}catch(a){throw o.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(i)}}function Qe(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((r,o)=>{let i,a=setTimeout(()=>{o(new Error("图片请求超时")),i?.abort?.()},t);function s(d){clearTimeout(a),o(d)}function c(d){if(d.status<200||d.status>=300){s(new Error("图片请求失败：HTTP "+d.status));return}let l=d.response,p=l?.type?.split(";")[0].trim();if(!l?.size||p&&!p.startsWith("image/")&&p!=="application/octet-stream"){s(new Error("图床未返回图片数据"));return}clearTimeout(a),r(l)}try{i=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:c,onerror:()=>s(new Error("图片请求失败")),ontimeout:()=>s(new Error("图片请求超时")),onabort:()=>s(new Error("图片请求已取消"))}),typeof i?.then=="function"&&i.then(c,s)}catch(d){s(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var te="2.5.3-alpha.1",zn="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",Ct="esj-helper-release-check",Hn=360*60*1e3,Bn=900*1e3;function Ze(e,t){let n=a=>{let s=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!s)throw new Error("Invalid script version");let c=s[4]==="alpha"?0:s[4]==="beta"?1:2;return[Number(s[1]),Number(s[2]),Number(s[3]),c,Number(s[5]??0)]},r=n(e),o=n(t),i=r.findIndex((a,s)=>a!==o[s]);return i===-1?0:Math.sign(r[i]-o[i])}function St(){try{let e=JSON.parse(localStorage.getItem(Ct));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&Ze(te,e.version),e}catch{}return{version:null,nextCheck:0}}function Et(){let e=St(),t,n=new Set;function r(){for(let d of n)d()}function o(d,l){e={version:d,nextCheck:Date.now()+l},r();try{localStorage.setItem(Ct,JSON.stringify(e))}catch{}}async function i(){let d=await _(zn,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,h=>h.text()),l=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],p=Ze(te,l);return{version:l,comparison:p}}function a(){return t||(t=i().then(d=>(o(d.version,Hn),d),d=>{throw o(e.version,Bn),d}).finally(()=>{t=void 0})),t}function s(){let d=St();d.nextCheck>e.nextCheck&&(e=d),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function c(){return!!e.version&&Ze(te,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:s,hasUpdate:c,subscribe:d=>n.add(d)}}var _n="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",Dn="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var et=new Map,kt,tt;function Fn(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:o,input:i}=t.dataset,a=r+":"+o;n.has(a)||n.set(a,e.Converter({from:r,to:o})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function Vn(){let e=document.createElement("script");if(e.textContent=`(${Fn.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function Pe(){return tt||(tt=new Promise((e,t)=>{let n=document.createElement("script"),r=(i,a)=>{clearTimeout(o),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},o=setTimeout(()=>r(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:Vn())}catch(i){r(i)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=Dn;try{n.src=_n,document.head.appendChild(n)}catch(i){r(i)}}).then(e=>(kt=e,e)).catch(e=>{throw tt=void 0,e})),tt}async function Oe(e,t){let n=await Pe(),r=e+":"+t;if(!et.has(r)){let o=t?"twp":"tw",i=e==="simplified"?{from:o,to:"cn"}:{from:"cn",to:o};et.set(r,n.Converter(i))}return et.get(r)}function Tt(){return!!kt}var me={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};var be="esj-helper-preferences",$e={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},U=Object.freeze({embedSynopsis:!0,embedContents:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:$e.chapterConcurrency[1],imageConcurrency:$e.imageConcurrency[1]});function Xn(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(be,null),write:e=>GM.setValue(be,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(be,null),write:e=>GM_setValue(be,e)}}var de=Xn(),Ot=new EventTarget,$t=!!de,Ue,Lt=Promise.resolve();function It(e){let t=Lt.then(e);return Lt=t.catch(()=>{}),t}function Mt(e,t){let n=U[t];return!Number.isInteger(e)||e<1||e>6?n:$e[t].reduce((r,o)=>Math.abs(o-e)<Math.abs(r-e)?o:r,n)}function At(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:U.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:U.script,engine:t.engine==="opencc"?"opencc":U.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:U.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:U.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Mt(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Mt(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function Pt(){try{return At(localStorage.getItem(be))}catch{return null}}function xe(){return It(async()=>{if(Ue)return Ue;if(de)try{let e=At(await de.read());if(e)return e;let t=Pt();return t&&await de.write(JSON.stringify(t)),t??U}catch{}return Pt()??U})}function Nt(e){return It(async()=>{try{let t=JSON.stringify(e);return de?await de.write(t):localStorage.setItem(be,t),Ue=void 0,de?"shared":"local"}catch{return Ue=e,"temporary"}}).then(t=>(Ot.dispatchEvent(new Event("change")),t))}function Rt(e){Ot.addEventListener("change",e)}var ze=["正在檢查更新…","正在检查更新…"];function He(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function Be(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var ie={...me,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function nt(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function qt(e){return $e[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function Ut(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${nt("exportMode")}</div>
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
              <div class="esj-setting-modes">${nt("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${nt("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${qt("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${qt("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${te}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${$t?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:o,exportMode:i,script:a,engine:s,idioms:c}=n.elements,d=e.querySelector("#esj-reading-preferences"),{hideComments:l,hideSocialIcons:p,readingScope:h,readingMode:g,readingScript:f,readingIdioms:b}=d.elements,m=e.querySelector("#esj-network-preferences"),{chapterConcurrency:v,imageConcurrency:j}=m.elements,N=e.querySelectorAll("[data-preference-fields]"),O=n.querySelector("#esj-export-mode-hint"),H=n.querySelector("[data-option-group]"),C=d.querySelector("#esj-reading-mode-hint"),x=d.querySelector("#esj-reading-scope-hint"),k=d.querySelector("[data-reading-modes]"),$=d.querySelector("[data-reading-options]"),I=n.querySelector("[data-save-status]"),J=e.querySelector("[data-reset-status]"),F=e.querySelector("[data-reset-preferences]"),A=e.querySelector(".esj-reset-dialog"),V=e.querySelector("[data-check-updates]"),X=e.querySelector("[data-update-result]"),S=e.querySelector("[data-update-status]"),R=e.querySelector("[data-update-link]"),L=0,G,T,Ee=0,q=0,Q;function se(){let E=a.value==="original";H.disabled=i.value==="default",s.disabled=E,c.closest("[data-idioms-row]").hidden=s.value!=="opencc"||E,O.textContent=ie[i.value+"Hint"][L],k.hidden=h.value!=="chapter",$.hidden=h.value==="default",x.textContent=ie[h.value+"ScopeHint"][L],C.textContent=ie[g.value==="override"?"readingOverrideHint":"readingAutoHint"][L]}function ne(){I.textContent=ie[G]?.[L]??"",J.textContent=ie[T]?.[L]??""}async function ue(E,Z=!1){let ee=++q;G=T=void 0,ne();let u=await Nt(E);if(ee!==q)return;let y=u==="temporary"?"saveFailed":u==="local"?"saveLocal":void 0;Z?T=u==="shared"?"resetDone":u==="local"?"resetLocal":y:G=y,ne()}function fe(E){I.textContent="",I=E.currentTarget.querySelector("[data-save-status]"),ue({embedSynopsis:r.checked,embedContents:o.checked,exportMode:i.value,script:a.value,engine:s.value,idioms:c.checked,hideComments:l.checked,hideSocialIcons:p.checked,readingScope:h.value,readingMode:g.value,readingScript:f.value,readingIdioms:b.checked,chapterConcurrency:Number(v.value),imageConcurrency:Number(j.value)}),se()}n.addEventListener("change",fe),d.addEventListener("change",fe),m.addEventListener("change",fe);function ge(){S.textContent=Q?.message[L]?.replace(/。/g,"")??"",R.href=He(L===1),R.hidden=Q?.available!==!0,X.hidden=!Q}V.addEventListener("click",async()=>{V.disabled=!0,Q={message:ze},ge(),Q=await Be(t),V.disabled=!1,ge()});function ke(E){r.checked=E.embedSynopsis,o.checked=E.embedContents,i.value=E.exportMode,a.value=E.script,s.value=E.engine,c.checked=E.idioms,l.checked=E.hideComments,p.checked=E.hideSocialIcons,h.value=E.readingScope,g.value=E.readingMode,f.value=E.readingScript,b.checked=E.readingIdioms,v.value=E.chapterConcurrency,j.value=E.imageConcurrency,se()}F.addEventListener("click",()=>{A.showModal()}),A.addEventListener("submit",E=>{E.preventDefault(),A.open&&(A.close(),E.submitter?.value==="reset"&&(ke(U),ue(U,!0)))});async function Te(){let E=++Ee;F.disabled=!0;for(let ee of N)ee.disabled=!0;let Z=await xe();if(E===Ee){ke(Z),F.disabled=!1;for(let ee of N)ee.disabled=!1}}return Y(()=>{L=re()==="zh-Hans"?1:0;for(let E of e.querySelectorAll("[data-label]"))E.textContent=ie[E.dataset.label][L];for(let E of[v,j]){let Z=E.options[1];Z.textContent=`${Z.value}（${ie.defaultMode[L]}）`}H.setAttribute("aria-label",ie.exportPreferences[L]),se(),ne(),ge()}),{loadPreferences:Te,closeResetDialog:()=>A.close()}}var zt="#esj-helper-settings-view",w="esj-helper-settings-page",ye="esj-helper-settings-open",ot="esj-helper-compact-nav";function we(){return new URL(zt,location.href).href}function rt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function Gn(e,t){if(!e)return null;[...e.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(c=>c.textContent.trim()==="站方公告")?.querySelector(":scope > span")?.style.removeProperty("font-size");let o=e.querySelectorAll(":scope > li.active"),i=document.createElement("li"),a=document.createElement("a"),s=document.createElement("span");return a.href=we(),a.className="esj-helper-settings-link",t?(s.append(a),i.append(s),a.addEventListener("click",rt)):(a.append(s),i.append(a)),e.append(i),new MutationObserver(()=>{i.parentElement===e&&e.lastElementChild!==i&&e.append(i)}).observe(e,{childList:!0}),{item:i,link:a,label:t?a:s,activeItems:o}}function Jn(e){let t=e.closest(".navbar"),n=t.querySelector(".site-branding"),r=n?.querySelector('.menu-toggle[href="#mobile-menu"]'),o=t.querySelector(".toolbar");if(!r||!o)return;function i(){let{width:a,left:s,right:c}=e.getBoundingClientRect(),d=n.getBoundingClientRect().right-r.getBoundingClientRect().width,l=o.getBoundingClientRect().left;t.classList.toggle(ot,a>0&&(s<d+8||c>l-8))}if(typeof ResizeObserver=="function"){let a=new ResizeObserver(i);for(let s of[t,n,e,o])a.observe(s)}else window.addEventListener("resize",i);i()}function Ht(e,t,n){let r=[],o=document.createElement("main");o.id=w,o.hidden=!0,o.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,o.setAttribute("aria-labelledby","esj-helper-settings-title"),n.append(o);let i=document.createElement("style");i.textContent=`
    body.${ye} > .offcanvas-wrapper > :not(#${w}),
    body.${ye} > .navbar > .customizer,
    body.${ye} > .navbar > .customizer-backdrop,
    body.${ye} > .scroll-to-top-btn,
    body.${ye} > .scroll-to-end-btn,
    #${w}[hidden],
    #${w} [hidden] { display: none !important; }

    #${w} .page-title { margin-bottom: 32px; }
    #${w} .esj-settings-panels { max-width: 830px; }
    #${w} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${w} .card-body { padding: 1rem 1.25rem; }
    #${w} .esj-settings-card fieldset { min-width: 0; }
    #${w} .esj-setting-options:disabled { color: #677580; }
    #${w} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${w} .esj-embed-row { align-items: flex-end; }
    #${w} .esj-reset-footer,
    #${w} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${w} .esj-reset-dialog form { justify-content: flex-end; }
    #${w} .esj-reset-footer .btn,
    #${w} .esj-reset-dialog .btn { margin: 0; }
    #${w} .esj-reset-dialog:not([open]) { display: none; }
    #${w} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${w} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${w} .esj-setting-row small { display: block; color: #677580; }
    #${w} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${w} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${w} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${w} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${w} .esj-reading-details { margin-top: 12px; }
    #${w} .esj-setting-options { display: grid; gap: 10px; }
    #${w} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${w} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${w} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${w} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${w} .esj-setting-modes input:disabled { opacity: .45; }
    #${w} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${w} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${w} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${w} .esj-setting-hint:empty { display: none; }
    #${w} [data-update-result] { margin-bottom: 0; }
    #${w} [data-update-link] { margin-inline-start: .5em; }
    #${w} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${w} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${w} .esj-setting-switch:checked { background: #087dab; }
    #${w} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${w} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${w} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
    .navbar.${ot} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${ot} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link {
      text-transform: none;
      white-space: nowrap;
    }
  `,document.head.append(i);let a=o.querySelector("h1"),{loadPreferences:s,closeResetDialog:c}=Ut(o.querySelector(".esj-settings-panels"),e);Y(()=>{let f=re(),b=f==="zh-Hans";o.lang=f,a.textContent=b?"ESJ Helper 设置":"ESJ Helper 設定";for(let m of r)d(m);o.hidden||t.setViewTitle(a.textContent+" - ESJ Zone")});function d({link:f,label:b}){f.lang=o.lang,b.textContent=a.textContent}function l({item:f,link:b,activeItems:m}){let v=!o.hidden;f.classList.toggle("active",v);for(let j of m)j.classList.toggle("active",!v);v?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current")}function p(){let f=location.hash===zt;if(f!==!o.hidden){f||c(),document.body.classList.toggle(ye,f),o.hidden=!f;for(let b of r)l(b);f?(s(),t.setViewTitle(a.textContent+" - ESJ Zone"),rt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),a.focus({preventScroll:!0})):t.setViewTitle(void 0)}}document.addEventListener("click",f=>{if(o.hidden||f.defaultPrevented||f.button!==0||f.ctrlKey||f.metaKey||f.shiftKey||f.altKey)return;let b=f.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!b||b.hasAttribute("download")||b.target&&b.target!=="_self")return;let m=new URL(location.href);m.hash="",b.href===m.href&&(f.preventDefault(),history.pushState(history.state,"",b.href),p(),rt())}),window.addEventListener("hashchange",p),window.addEventListener("pageshow",f=>{f.persisted&&!o.hidden&&s(),p()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!o.hidden&&s()}),p();let h,g=!1;return{addNavigation(f,b){let m=Gn(f,b);r.push(m),d(m),l(m),b?g=!0:h=f,g&&h&&Jn(h)},addFooterLink(f){let b=document.createElement("a");b.className="esj-footer-settings-link",b.href=we(),b.textContent=`ESJ Helper V${te}`,f.prepend(b,document.createElement("br"))}}}var ve='"Maven Pro", Helvetica, Arial, sans-serif';function Bt(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
    #esj-helper-settings-page,
    #esj-helper-settings-page :where(:not(i, svg, svg *, [class*="icon-"], [class*="pe-7s-"], [class*="socicon-"], [data-icon])),
    .esj-helper-settings-link,
    .esj-helper-settings-link > span,
    .esj-footer-settings-link,
    #esj-helper-settings,
    .customizer .customizer-body .esj-customizer-reading-hint,
    #esj-download-panel,
    #esj-download-trigger,
    #esj-download-trigger > span {
      font-family: ${ve} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function _t(e,t,n){let r=document.createElement("span");r.className="esj-helper-update-dot",r.hidden=!0,r.setAttribute("role","img"),r.setAttribute("aria-label","有新版本"),n.appendChild(r);let o=document.createElement("style");o.textContent=`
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
    `,document.head.appendChild(o),t.classList.add("esj-helper-customizer");let i=document.createElement("p");i.className="esj-customizer-reading-hint",i.hidden=!0;let a=document.createElement("span");a.style.fontFamily=ve,i.attachShadow({mode:"open"}).append(a);let s=document.createElement("div");s.id="esj-helper-settings";let c=s.attachShadow({mode:"open"});c.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${ve}; }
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
      <p class="version">ESJ Helper V${te}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(s);let d=c.getElementById("diagnostics"),l=c.getElementById("check-update"),p=c.getElementById("more-settings");p.href=we();let h=l.querySelector(".update-label"),g=l.querySelector(".update-action-dot"),f=c.querySelector(".result"),b=f.querySelector("span"),m=f.querySelector("a"),v=[d,l],j,N=!1;e.subscribe(O);function O(){let x=e.hasUpdate(),k=s.lang==="zh-Hans",$=k?"检查更新":"檢查更新",I=k?"[发现新版本]":"[發現新版本]";h.textContent=x?$+I:$,r.hidden=g.hidden=!x}function H(){let x=re(),k=x==="zh-Hans";s.lang=i.lang=x,d.textContent=k?"诊断":"診斷",p.textContent=me.moreSettings[Number(k)],a.textContent=k?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",O(),j&&(b.textContent=j(k)),m.href=He(k),m.hidden=!N}async function C(x,k){N=!1,j=x,v.forEach($=>{$.disabled=!0}),f.hidden=!1,H();try{j=await k()}finally{H(),v.forEach($=>{$.disabled=!1})}}return d.addEventListener("click",()=>C(x=>x?"正在诊断…":"正在診斷…",async()=>{let x=await Pe().then(()=>!0,()=>!1);return k=>k?`网页注入已加载
OpenCC依赖库${x?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${x?"已載入":"載入失敗"}`})),l.addEventListener("click",()=>C(x=>ze[Number(x)],async()=>{let{message:x,available:k}=await Be(e);return N=k===!0,$=>x[Number($)]})),Y(H),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(x){x.after(i)},setReadingScope(x){i.hidden=x==="default"},finishLayout(){s.nextElementSibling&&t.append(s)}}}function Dt(e){let t=document.createElement("style");t.textContent=`
    #esj-download-trigger.btn { color: #fff; background-color: #4f755d; border-color: #4f755d; }
    #esj-download-trigger.btn:hover { background-color: #40614d; border-color: #40614d; }
    #esj-download-trigger.btn:focus-visible { outline: 2px solid #4f755d; outline-offset: 3px; }
    @media (max-width: 400px) {
      #esj-download-trigger.btn { padding-inline: 12px; }
    }
  `,(document.head||document.documentElement).appendChild(t);let n=document.createElement("button");n.id="esj-download-trigger",n.type="button",n.className="btn btn-success m-b-10",n.setAttribute("aria-haspopup","dialog"),n.innerHTML='<i class="icon-download" aria-hidden="true"></i> <span></span>';let r=n.querySelector("span");e.appendChild(n);let o=document.createElement("div");o.id="esj-download-panel";let i=o.attachShadow({mode:"open"});i.innerHTML=`
    <style>
      dialog, *, *::before, *::after { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: min(420px, calc(100% - 28px));
        max-height: calc(100% - 28px); max-height: calc(100dvh - 28px);
        margin: auto; padding: clamp(16px, 5vw, 24px); border: 1px solid #e3e3e3; border-radius: 16px;
        background: #fff; color: #242424; font: inherit; font-family: ${ve};
        line-height: 1.45; color-scheme: light;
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
    </dialog>`,document.body.appendChild(o);let a=i.querySelector("dialog"),s=i.querySelector("#esj-dialog-title"),c=a.querySelector("form"),d=a.querySelector("fieldset"),l=a.querySelector(".esj-close"),p=a.querySelector(".esj-more-settings"),h=c.elements.namedItem("title"),g=c.elements.namedItem("author"),f=a.querySelector("#esj-range-hint"),b=a.querySelector("#esj-range-preview"),m=a.querySelector(".esj-status"),v=c.elements.namedItem("start"),j=c.elements.namedItem("end"),N=c.elements.namedItem("script"),O=c.elements.namedItem("engine"),H=c.querySelector(".esj-engine"),C=c.elements.namedItem("idioms"),x=N.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:i,dialog:a,dialogTitle:s,form:c,fields:d,close:l,moreSettings:p,titleInput:h,authorInput:g,rangeHint:f,rangePreview:b,status:m,from:v,to:j,scriptOption:N,engineOptions:O,enginePanel:H,idiomsOption:C,originalOption:x}}var Wn=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function at(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(s=>s.textContent.replace(/\s+/g," ").trim()).find(s=>r.test(s))?.replace(r,"")||"",a=e.querySelector("#details .description");return{title:n,author:i,synopsis:a}}function _e(e=document,t=new Map){let n=[],r=[],o=e.getElementById("chapterList");if(!o)return{chapters:n,extras:r};let i=new Map;function a(c){if(!c||!o.contains(c))return[];if(!i.has(c)){let d=a(c.parentElement.closest("details")),l=c.querySelector(":scope > summary")?.textContent.trim();i.set(c,l?[...d,{title:l}]:d)}return i.get(c)}let s=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return o.querySelectorAll('a[href*="/forum/"]').forEach((c,d)=>{let l;try{l=new URL(c.getAttribute("href"),location.href)}catch{return}l.hash="";let p=Wn.has(l.hostname)&&["https:","http:"].includes(l.protocol)?location.origin+l.pathname+l.search:l.href,h=t.get(p),g=h?.title||(c.textContent.trim()||c.getAttribute("data-title")||"").trim();if(!g)return;let f=h?.sections??a(c.closest("details")),b={title:g,url:p,sections:f,position:d};(s.test(g)?r:n).push(b)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var it;function Ft(){return it||(it=_(location.href,{credentials:"same-origin"},6e3,e=>e.text()).then(e=>{let t=new DOMParser().parseFromString(e,"text/html"),{chapters:n,extras:r}=_e(t);if(!(n.length||r.length)||!t.querySelector(".book-detail h2"))throw new Error("Original book details unavailable");return{book:at(t),chapters:new Map([...n,...r].map(o=>[o.url,o]))}}).catch(()=>(it=void 0,null))),it}function Vt(e,t,n){let r=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...r];return n==="epub"&&i.length&&a.some(s=>s.sections.length)&&a.sort((s,c)=>s.position-c.position),{selection:a,chapterCount:r.length,extraCount:i.length}}var st;function Xt(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}async function Kn(){let e=await _(new URL("/assets/js/chinese_convert.js",location.origin),{credentials:"same-origin"},2e4,r=>r.text()),t=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2],n=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2];if(!t||t.length!==n?.length)throw new Error("無法讀取站內簡繁字表");return{simplified:Xt(n,t),traditional:Xt(t,n)}}function je(){return st||(st=Kn().catch(e=>{throw st=void 0,e})),st}async function Gt(e){let t=typeof unsafeWindow>"u"?window:unsafeWindow,n=e==="simplified"?t.Simplified:t.Traditionalized;if(typeof n=="function")return o=>n.call(t,o);let r=(await je())[e];return o=>Array.from(o,i=>r.get(i)??i).join("")}async function Jt(e,t,n,r){if(e==="original")return null;try{return t==="opencc"?await Oe(e,n):await Gt(e)}catch{throw new Error(r)}}function Yn(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return n?(n.querySelectorAll("script, style, noscript").forEach(r=>r.remove()),Wt(n.textContent,t)):"originalUnknown"}function Wt(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let o=0,i=0;for(let c of new Set(n)){let d=t.simplified.get(c)||c,l=t.traditional.get(c)||c;d===c&&l!==c&&o++,l===c&&d!==c&&i++}let a=Math.max(o,i),s=Math.min(o,i);return s>=3&&s*4>=a?"originalMixed":a<3||a<s*3?"originalUnknown":o>i?"originalSimplified":"originalTraditional"}async function Kt(e){try{return Wt(e,await je())}catch{return"originalUnknown"}}var De=new Map;async function Yt(e,t){try{let n=await je(),r=await Promise.all(e.map(({url:i})=>{if(new URL(i).origin!==location.origin)return"originalUnknown";if(!De.has(i)){let a=t(()=>_(i,{credentials:"same-origin"},6e3,s=>s.text())).then(s=>Yn(s,n)).catch(()=>(De.delete(i),"originalUnknown"));De.set(i,a)}return De.get(i)})),o=new Set(r.filter(i=>i!=="originalUnknown"));return o.size>1?"originalMixed":o.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function Fe(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return o=>new Promise((i,a)=>{t.push(async()=>{try{i(await o())}catch(s){a(s)}finally{n--,r()}}),r()})}function Ie(e,t,n,r){let o=0;return r(o,e.length),Promise.all(e.map(i=>t(async()=>{let a=await n(i);return r(++o,e.length),a})))}var Qt=3;async function Ve(e){for(let t=0;t<Qt;t++)try{return await _(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===Qt-1)throw n;await qe(1500*(t+1))}}function Xe(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function Qn(e){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!n)return null;let r=[];return n.querySelectorAll("p").forEach(o=>{let i=o.cloneNode(!0);i.querySelectorAll("br").forEach(s=>s.replaceWith(`
`)),i.querySelectorAll("img").forEach(s=>s.replaceWith("[图]"));let a=i.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();r.push(a)}),r.join(`

`).replace(/\n{3,}/g,`

`).trim()}async function Zt(e,t,n,r,o,i,a){let s=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),c=0,l=(await Ie(e,a,async p=>{let h=o?o(p.title):p.title;try{let g=await Ve(p),f=Qn(g);if(f===null)throw new Error("未找到正文");return h+`

`+(o?o(f):f)}catch(g){return c++,h+`

[抓取失败: `+(g&&g.message)+" "+p.url+"]"}},i)).filter(Boolean).join(`


`);return Xe(t.title+".txt",new Blob(["\uFEFF"+s+`

`+l],{type:"text/plain;charset=utf-8"})),{failedChapters:c}}function Zn(e,t){let n=[[0,0]],r=0,o=e.length,i=t.length;for(;r<o&&r<i&&e[r]===t[r];)r++;for(r&&n.push([r,r]);o>r&&i>r&&e[o-1]===t[i-1];)o--,i--;let a=i-r+1,s=o-r+1;if(a>1&&s>1&&a*s<=32768){let c=new Uint16Array(a*s);for(let d=s-2;d>=0;d--)for(let l=a-2;l>=0;l--){let p=d*a+l;c[p]=e[r+d]===t[r+l]?c[p+a+1]+1:Math.max(c[p+1],c[p+a])}for(let d=0,l=0;d<s-1&&l<a-1;){let p=d*a+l;e[r+d]===t[r+l]?n.push([r+ ++d,r+ ++l]):c[p+1]>c[p+a]?l++:d++}}return n.push([o,i],[e.length,t.length]),n}function lt(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),r=n.flat(),o=Array.from(t(e.join(""))),i=r.length===o.length?[[0,0],[r.length,o.length]]:Zn(r,o),a=0,s=0,c=0;return n.map((d,l)=>{for(a+=d.length;c+1<i.length-1&&a>=i[c+1][0];)c++;let[p,h]=i[c],[g,f]=i[c+1],b=l===e.length-1||g===p?f:h+Math.round((a-p)*(f-h)/(g-p)),m=o.slice(s,b).join("");return s=b,m})}function pe(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',o=t?`${r},${t}`:r,i=[],a=[];function s(){a.length&&i.push(a),a=[]}function c(d){for(let l of d.childNodes)l.nodeType===Node.TEXT_NODE?a.push(l):l.nodeType===Node.ELEMENT_NODE&&(l.matches(o)?s():l.matches(n)?c(l):(s(),c(l),s()))}return e.matches(o)||c(e),s(),i}function Ge(e,t){for(let n of pe(e)){let r=lt(n.map(o=>o.data),t);n.forEach((o,i)=>{o.data=r[i]})}}var en=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,eo="http://www.w3.org/2000/xmlns/";function dt(e){for(let o of e.querySelectorAll("*")){if(!en.test(o.localName)){o.replaceWith(...o.childNodes);continue}for(let i of Array.from(o.attributes))(!en.test(i.localName)||i.name==="xmlns"||i.namespaceURI===eo)&&o.removeAttributeNode(i)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let o=n.nextNode();o;){let i=n.nextNode();o.remove(),o=i}for(let o of e.querySelectorAll("hr"))if(o.parentElement.matches("em,strong,b,i,s,span,a,p")){let i=t.createElement("span");i.setAttribute("role","separator"),i.style.cssText="display:block;border-top:1px solid",o.replaceWith(i)}tn(e);let r=t.createElement("div");for(r.className="chapter";e.firstChild;)r.appendChild(e.firstChild);return new XMLSerializer().serializeToString(r).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function tn(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(tn(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function nn(e,t,n,r){let i=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return i?pt(i,t,n,r):null}function pt(e,t,n,r,o=!1){let i=e.ownerDocument;e.querySelectorAll("script,style").forEach(s=>s.remove()),r&&Ge(e,r);let a=[];return e.querySelectorAll("img").forEach(s=>{let c=s.closest("picture")||s,d=s.getAttribute("src")||s.getAttribute("data-src")||s.getAttribute("data-original");if(!d){c.remove();return}let l;try{l=new URL(d,location.href).href}catch{c.remove();return}let p=n[l]||(n[l]="img"+ ++t.n);a.push({url:l,id:p});let h=i.createElement("img");if(h.setAttribute("src","images/"+p),h.setAttribute("alt",s.getAttribute("alt")??""),o)for(let g of["style","width","height"])s.hasAttribute(g)&&h.setAttribute(g,s.getAttribute(g));c.replaceWith(h)}),{html:dt(e),images:a}}var to=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),no=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),oo=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),ro={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function on(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function io(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let o=Number(e.getAttribute("size"));o>=1&&o<=7&&Number.isInteger(o)&&(n.fontSize=`${[10,13,16,18,24,32,48][o-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let o of oo){let i=e.style.getPropertyValue(o);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(o,i)}}function ut(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let r=no.get(e.localName)??e.localName;if(!to.has(r)){for(let i of e.childNodes)ut(i,t);return}let o=n.createElement(r);io(e,o);for(let i of["lang","dir"])e.hasAttribute(i)&&o.setAttribute(i,e.getAttribute(i));if(r==="a"){let i=on(e.getAttribute("href"),["http:","https:","mailto:"]);i&&o.setAttribute("href",i)}if(r==="img"){let i=["data-original","data-src","src"].map(a=>on(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!i)return;o.setAttribute("src",i),o.setAttribute("alt",e.getAttribute("alt")??"")}for(let i of ro[r]??[]){let a=e.getAttribute(i);/^\d+$/.test(a)&&o.setAttribute(i,a)}for(let i of e.childNodes)ut(i,o);t.append(o)}function rn(e,t,n,r){if(!e)return null;let o=document.implementation.createHTMLDocument();return ut(e,o.body),!o.body.textContent.replace(/[\s\u200b]/g,"")&&!o.body.querySelector("img")?null:pt(o.body,t,n,r,!0)}var ae={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},ft={id:"cover-page",href:"cover.xhtml",title:"封面"},We={id:"contents",href:"contents.xhtml"},gt={id:"synopsis",href:"synopsis.xhtml"},Je={id:"navigation",href:"navigation.xhtml"};function ht(e,t,n,{navigationDocument:r=!1}={}){function o(d){return"<ol>"+d.map(l=>`<li><a href="${z(l.href)}">${z(l.title)}</a>`+(l.children?o(l.children):"")+"</li>").join("")+"</ol>"}let i=r?e:e.filter(d=>d.id!==We.id),a=`<h1>${z(t)}</h1>${o(i)}`,s=r?`<nav epub:type="toc">${a}</nav>`:a,c=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${z(n)}">
<head><title>${z(t)}</title>${c}</head>
<body>${s}</body>
</html>`}function an(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function mt(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${z(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${z(e)}</h1>
${t}
</body>
</html>`}function sn(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${ae.href}" alt="${z(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function cn(e,t,n,r,o){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Je.id}" href="${Je.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(l=>`<item id="${l.id}" href="${l.href}" media-type="application/xhtml+xml"/>`),...r.map(l=>`<item id="${l.id}" href="${l.href}" media-type="${l.type}"${l.id===ae.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(l=>`<itemref idref="${l.id}"/>`).join(`
    `),s=t.author?`
    <dc:creator id="creator">${z(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",c=o?`
    <meta name="cover" content="${ae.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${z(t.title)}</dc:title>${s}
    <dc:language>${t.language}</dc:language>
    <dc:identifier id="uid">${z(e)}</dc:identifier>${c}
  </metadata>
  <manifest>
    ${i}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function ln(e,t){let n=[];for(let r of e){let o=n;for(let i of r.sections||[]){let a=o[o.length-1];if(a?.section!==i){let s=t?t(i.title):i.title;a={section:i,title:s,href:r.href,children:[]},o.push(a)}o=a.children}o.push(r)}return n}function dn(e,t,n){let r=new Map,o=0,i=1;function a(c,d){i=Math.max(i,d),r.has(c.href)||r.set(c.href,r.size+1);let l="nc"+ ++o,p="  ".repeat(d+1),h=c.children?.map(g=>a(g,d+1)).join("")||"";return`${p}<navPoint id="${l}" playOrder="${r.get(c.href)}">
${p}  <navLabel><text>${z(c.title)}</text></navLabel>
${p}  <content src="${z(c.href)}"/>
${h}${p}</navPoint>
`}let s=n.map(c=>a(c,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${z(e)}"/>
    <meta name="dtb:depth" content="${i}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${z(t)}</text></docTitle>
  <navMap>
${s}  </navMap>
</ncx>`}function z(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var pn=15e3,ao=56e5,un=8e3,Se={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},fn={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function gn(e){try{return await _(e,{credentials:"omit"},pn,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return Qe(n.href,pn)}}function so(){let e=new Set;function t(r){if(!r?.trim())return;let o;try{o=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(o.protocol)||o.username||o.password)return;let i=o.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(o.hash="",e.add(o.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(o=>t(o.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let o=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(o)&&n(r)}),e}async function co(e){let t=new URL(e).origin===location.origin;try{return await _(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},un,n=>n.blob())}catch(n){if(t)throw n;return Qe(e,un)}}async function hn(e,t,n,r){let o=document.createElement("canvas");o.width=Math.max(1,n),o.height=Math.max(1,r);try{let i=t===Se.jpg,a=o.getContext("2d",{alpha:!i});i&&(a.fillStyle="#fff",a.fillRect(0,0,o.width,o.height)),a.drawImage(e,0,0,o.width,o.height);let s=await new Promise(c=>o.toBlob(c,t,.92));if(!s||s.type!==t)throw new Error("无法生成 EPUB 图片");return s}finally{o.width=o.height=1}}async function mn(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),r=Object.keys(fn).find(a=>fn[a].every((s,c)=>n[c]===s));if(!r&&(e.type===Se.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let o=r?e.slice(0,e.size,Se[r]):e,i=await createImageBitmap(o);try{let a=Math.min(1,Math.sqrt(ao/(i.width*i.height)));if(r&&a===1)return{blob:e,extension:r};let s=r==="jpg"?"jpg":"png",c=Math.floor(i.width*a),d=Math.floor(i.height*a);return{blob:await hn(i,Se[s],c,d),extension:s}}finally{i.close()}}async function lo(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),r=await hn(t,ae.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await r.arrayBuffer())}finally{t.close()}}async function bn(){let e=so();for(let t of e)try{return{data:await lo(await co(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var po=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let r=0;r<8;r++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function uo(e){let t=4294967295;for(let n=0;n<e.length;n++)t=po[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function fo(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var K=new TextEncoder;function P(e,t){e.push(t&255,t>>>8&255)}function D(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var Ke=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],r=0,[o,i]=fo();for(let d of this.entries){let l=K.encode(d.name),p=uo(d.data),h=d.data.length,g=[];D(g,67324752),P(g,20),P(g,2048),P(g,0),P(g,o),P(g,i),D(g,p),D(g,h),D(g,h),P(g,l.length),P(g,0),t.push(new Uint8Array(g),l,d.data),D(n,33639248),P(n,20),P(n,20),P(n,2048),P(n,0),P(n,o),P(n,i),D(n,p),D(n,h),D(n,h),P(n,l.length),P(n,0),P(n,0),P(n,0),P(n,0),D(n,0),D(n,r);for(let f=0;f<l.length;f++)n.push(l[f]);r+=30+l.length+h}let a=n.length,s=r;t.push(new Uint8Array(n));let c=[];return D(c,101010256),P(c,0),P(c,0),P(c,this.entries.length),P(c,this.entries.length),D(c,a),D(c,s),P(c,0),t.push(new Uint8Array(c)),new Blob(t,{type:"application/epub+zip"})}};function xn({html:e,images:t},n){if(!t?.length)return e;let o=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return o.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let s=n.get(a.slice(7));s?i.setAttribute("src",s.href):i.replaceWith("[图片下载失败]")}),dt(o)}async function yn(e,t,n,r,{contentsLanguage:o,embedContents:i,synopsis:a,runChapterTask:s,imageConcurrency:c}){let d=Fe(()=>c),l=d(bn),p={n:0},h={},g=rn(a,p,h,n),f=[...g?.images??[]],b=0,m=await Ie(e,s,async S=>{let R=n?n(S.title):S.title;try{let L=await Ve(S),G=nn(L,p,h,n);if(G===null)throw new Error("未找到正文");return G.images.forEach(T=>f.push(T)),{title:R,...G}}catch(L){return b++,{title:R,html:'<div class="chapter"><p>[抓取失败: '+z(L&&L.message)+" "+z(S.url)+"]</p></div>"}}},r),v=[],j=new Set;f.forEach(S=>{j.has(S.url)||(j.add(S.url),v.push(S))});let O=(await Ie(v,d,async S=>{try{let{blob:R,extension:L}=await mn(await gn(S.url),S.url),G=`images/${S.id}.${L}`;return{id:S.id,href:G,type:Se[L],data:new Uint8Array(await R.arrayBuffer())}}catch{}},(S,R)=>{R&&r(S,R,"images")})).filter(Boolean),H=new Map(O.map(S=>[S.id,S]));r(0,0,"cover");let C=await l;r(0,0,"packing"),await qe(0);let x=new Ke;x.add("mimetype",K.encode("application/epub+zip")),x.add("META-INF/container.xml",K.encode(an()));let k="esj-"+Date.now();C.data&&(x.add("OEBPS/"+ae.href,C.data),x.add("OEBPS/"+ft.href,K.encode(sn(t.title)))),O.forEach(S=>x.add("OEBPS/"+S.href,S.data));let $=[];m.forEach((S,R)=>{let L="chapter"+(R+1)+".xhtml";x.add("OEBPS/"+L,K.encode(mt(S.title,xn(S,H)))),$.push({id:"chapter"+(R+1),href:L,title:S.title,sections:e[R].sections})});let I=C.data?[ft]:[],J=await o==="zh-Hant",F=J?"目錄":"目录";if(g){let S=J?"簡介":"简介";I.push({...gt,title:S}),x.add("OEBPS/"+gt.href,K.encode(mt(S,xn(g,H))))}i&&I.push({...We,title:F}),I.push(...$);let A=C.data?[ae,...O]:O,V=ln(I,n);i&&x.add("OEBPS/"+We.href,K.encode(ht(V,F,t.language))),x.add("OEBPS/"+Je.href,K.encode(ht(V,F,t.language,{navigationDocument:!0}))),x.add("OEBPS/toc.ncx",K.encode(dn(k,t.title,V))),x.add("OEBPS/package.opf",K.encode(cn(k,t,I,A,!!C.data)));let X=x.generate();return Xe(t.title+".epub",X),{images:O.length,coverStatus:C.status,failedChapters:b,failedImages:v.length-O.length}}var go={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},wn={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function vn(e){let{trigger:t,triggerLabel:n,root:r,dialog:o,dialogTitle:i,form:a,fields:s,close:c,moreSettings:d,titleInput:l,authorInput:p,rangeHint:h,rangePreview:g,status:f,from:b,to:m,scriptOption:v,engineOptions:j,enginePanel:N,idiomsOption:O,originalOption:H}=Dt(e),C,x,k,$,I=0,J=0,F,A=U,V,X=!1,S,R=()=>"",L=Fe(()=>A.chapterConcurrency);function G(u){u.preventDefault(),u.returnValue=!0}function T(u,...y){return me[u][S==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(M,B)=>y[B])}function Ee(){if(S=re(),n.textContent!==T("download")&&(n.textContent=T("download")),t.lang=S,o.lang!==S){o.lang=S;for(let u of o.querySelectorAll("[data-text]"))u.textContent=T(u.dataset.text);for(let u of o.querySelectorAll("[data-aria]"))u.setAttribute("aria-label",T(u.dataset.aria));p.placeholder=T(p.dataset.placeholder),o.open&&(se(),f.textContent=R())}}Y(Ee);function q(u=()=>"",y=!1){R=u,f.textContent=u(),f.toggleAttribute("data-error",y)}function Q(){let u=b.valueAsNumber,y=m.valueAsNumber;return!Number.isInteger(u)||!Number.isInteger(y)||u<1||u>y||y>C.chapters.length?null:{start:u,end:y}}function se(){let u=C.chapters.length,y=Q(),B=y?.start===1&&y.end===u&&C.extras.length?T("extras",C.extras.length):"";if(h.textContent=T("range",u)+B,g.textContent="",!y)return;let W=C.chapters[y.start-1].title,oe=C.chapters[y.end-1].title;g.textContent=y.start===y.end?`「${W}」`:`「${W}」至「${oe}」`}function ne(u){H.dataset.text=u,H.textContent=T(u)}function ue({start:u,end:y}){let M=new Set([u-1,Math.floor((u+y)/2)-1,y-1]);return Yt(Array.from(M,B=>C.chapters[B]),L)}function fe(){clearTimeout(F);let u=++J,y=Q();if(!y){ne("original");return}ne("originalPending"),F=setTimeout(async()=>{let M=await ue(y);!o.open||u!==J||(ne(M),!X&&E(M)&&ee())},250)}function ge(u){let y=C.chapters.length;b.max=m.max=String(y||1),b.value=y?"1":"",m.value=y?String(y):"",s.disabled=!y,l.value=k=$=u.title,p.value=u.author,x=u.synopsis,se()}function ke(){N.hidden=v.value==="original",O.closest("label").hidden=j.value!=="opencc"}function Te({script:u,engine:y,idioms:M}){let B=v.value!==u||j.value!==y||O.checked!==M;return v.value=u,j.value=y,O.checked=M,ke(),B}function E(u){if(A.exportMode!=="auto"||V)return!1;let y=wn[u];return Te(y&&y!==S?A:U)}function Z(){let u=j.value;return Jt(v.value,u,O.checked,T(u==="opencc"?"noOpenCC":"noConverter"))}t.addEventListener("click",async()=>{let u=++I;Ee(),C=_e(),a.reset(),V=!1,Te(U),ge(at());let y=C.chapters.length,M=y&&ce()!=="0";if(s.disabled=!0,q(y?M?()=>T("loadingOriginal"):void 0:()=>T("noChapters"),!y),o.showModal(),r.activeElement!==i&&i.focus({preventScroll:!0}),!y)return;let[B,W]=await Promise.all([xe(),M?Ft():null]);if(!(!o.open||I!==u)){if(A=B,Te(A.exportMode==="override"?A:U),M){let oe=!W||[...C.chapters,...C.extras].some(Le=>!W.chapters.has(Le.url));W&&(C=_e(document,W.chapters),ge(W.book)),q(oe?()=>T("originalUnavailable"):void 0)}s.disabled=!C.chapters.length,A.exportMode==="override"&&v.value!=="original"&&ee(),fe()}}),c.addEventListener("click",()=>o.close()),d.href=we(),d.addEventListener("click",u=>{if(X){u.preventDefault();return}!u.defaultPrevented&&u.button===0&&!u.ctrlKey&&!u.metaKey&&!u.shiftKey&&!u.altKey&&o.close()}),o.addEventListener("cancel",u=>{X&&u.preventDefault()}),o.addEventListener("close",()=>{o.open||(clearTimeout(F),J++)});for(let u of[b,m])u.addEventListener("input",()=>{se(),fe(),q()});for(let u of[l,p])u.addEventListener("input",()=>q());async function ee(){ke();let u=++I,y=v.value!=="original"&&j.value==="opencc"&&!Tt();q(y?()=>T("loadingOpenCC"):void 0);try{let M=await Z();if(!o.open||X||u!==I)return;l.value!==$&&(k=l.value),l.value=$=M?M(k):k,q()}catch(M){o.open&&!X&&u===I&&q(()=>M.message,!0)}}a.addEventListener("change",u=>{["script","engine","idioms"].includes(u.target.name)&&(V=!0,ee())}),a.addEventListener("submit",async u=>{if(u.preventDefault(),X||s.disabled||!C.chapters.length)return;let y=(l.value===$?k:l.value).trim();if(!y){q(()=>T("missingTitle"),!0),l.focus();return}let M=Q();if(!M){q(()=>T("invalidRange",C.chapters.length),!0);return}X=!0,I++,s.disabled=!0,c.disabled=!0,d.setAttribute("aria-disabled","true"),q(()=>T("preparing")),window.addEventListener("beforeunload",G);try{let B;A.exportMode==="auto"&&!V&&(q(()=>T("detectingPreferences")),B=await ue(M),ne(B),E(B),q(()=>T("preparing")));let W=v.value,oe=await Z(),Le={title:oe?oe(y):y,author:p.value.trim(),language:go[W]},xt=(Ye,Rn,qn="chapterProgress")=>q(()=>T(qn,Ye,Rn)),Me=u.submitter?.value==="txt",{selection:yt,chapterCount:$n,extraCount:In}=Vt(C,M,Me?"txt":"epub"),An=S,Nn=!Me&&W==="original"?Promise.resolve(B??ue(M)).then(Ye=>wn[Ye]??An):Le.language,he=Me?await Zt(yt,Le,$n,In,oe,xt,L):await yn(yt,Le,oe,xt,{contentsLanguage:Nn,embedContents:A.embedContents,synopsis:A.embedSynopsis?x:null,runChapterTask:L,imageConcurrency:A.imageConcurrency});q(()=>[Me?T("doneTxt"):T("doneEpub",he.images),!Me&&T(he.coverStatus),he.failedChapters&&T("failedChapters",he.failedChapters),he.failedImages&&T("failedImages",he.failedImages)].filter(Boolean).join(" "))}catch(B){q(()=>T("exportError",B.message),!0)}finally{window.removeEventListener("beforeunload",G),s.disabled=!1,c.disabled=!1,d.removeAttribute("aria-disabled"),X=!1}})}var jn=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link"].join(","),Sn=/\p{Script=Han}/u;async function Cn(e,t){if(t!=="1"&&t!=="2")return;let[n,r]=await Promise.all([e(),je()]),o=t==="1"?r.simplified:r.traditional,i=new Map;for(let a of pe(n.body,jn)){let s=a.map(l=>l.data);if(!s.some(l=>Sn.test(l)))continue;let c=s.map(l=>Array.from(l,p=>o.get(p)??p).join("")),d=JSON.stringify(c);i.has(d)?JSON.stringify(i.get(d))!==JSON.stringify(s)&&i.set(d,null):i.set(d,s)}return i}function En(e,t,n){let r=[];for(let o of pe(e,jn)){let i=o.map(c=>c.data);if(!i.some(c=>Sn.test(c)))continue;let a=n?.get(JSON.stringify(i))??i,s=lt(a,t);for(let[c,d]of o.entries())d.data!==s[c]&&r.push({node:d,before:d.data,after:s[c]})}return r}var kn=".offcanvas-wrapper .forum-content",Tn='.discord, .qq, a[href*="discord.gg/"], a[href*="discord.com/invite/"], a[href*="qq.com/"], a[href^="mqqapi:"]';function Ln(e){for(let t of e.children)(t.matches(Tn)||t.querySelector(":scope > a")?.matches(Tn))&&t.classList.add("esj-community-shortcut")}function ho(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1],t=document.querySelector(".offcanvas-wrapper .entry-navigation a.view-all[href]");return!!(e&&t?.pathname===`/detail/${e}.html`)}async function mo(){let e=new URL(location.pathname+location.search,location.origin);return _(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")})}function bo(e,t,n){let r=n?t.cloneNode(!0):t;n&&Ge(r,n);let o=pe(e),i=pe(r);if(o.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[s,c]of o.entries()){let d=i[s];if(c.length!==d.length)throw new Error("Chapter text structure changed");for(let[l,p]of c.entries()){let h=d[l];if(p.parentElement.localName!==h.parentElement.localName)throw new Error("Chapter text structure changed");p.data!==h.data&&a.push({node:p,before:p.data,after:h.data})}}return a}function Mn(e,t){let n=document.createElement("style");n.textContent=`
    body.esj-hide-novel-comments > .offcanvas-wrapper :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ),
    body.esj-hide-community-shortcuts .navbar .toolbar .esj-community-shortcut {
      display: none !important;
    }
  `,document.head.append(n);let r=U,o,i,a,s,c=0,d=[];function l(){for(let{node:m,before:v,after:j}of d)m.data===j&&(m.data=v);d=[]}function p(){return i||(i=mo().catch(m=>{throw i=void 0,m})),i}function h(){return a||(a=ce()==="0"?Promise.resolve(o.cloneNode(!0)):p().then(m=>{let v=m.querySelector(kn);if(!v||v.querySelector("#oops"))throw new Error("Original chapter unavailable");return v}).catch(m=>{throw a=void 0,m})),a}async function g(){let{readingScope:m,readingMode:v,readingScript:j,readingIdioms:N}=r,O=ce(),H=`${m}:${v}:${j}:${O}:${N}`;if(s===H)return;s=H;let C=++c;if(l(),m!=="site"&&e.setConverter(void 0),!(m==="default"||m==="chapter"&&!o?.isConnected))try{if(m==="site"){let[x,k]=await Promise.all([Oe(j,N),Cn(p,O).catch(()=>{})]);if(C!==c)return;d=En(document.body,x,k),e.setConverter(x)}else{let x=o,k=await h();if(C!==c)return;let $=!0;if(v==="auto"){let J=await Kt(k.textContent);if(C!==c||!["originalSimplified","originalTraditional"].includes(J))return;$=(J==="originalSimplified"?"simplified":"traditional")!==j}let I=$?await Oe(j,N):null;if(C!==c||!x.isConnected)return;d=bo(x,k,I)}for(let{node:x,after:k}of d)x.data=k}catch(x){if(C!==c)return;s=void 0,e.setConverter(void 0),console.warn("ESJ Helper: online reading conversion unavailable",x)}}async function f(){r=await xe(),t?.(r.readingScope),document.body.classList.toggle("esj-hide-community-shortcuts",r.hideSocialIcons),b()}function b(){let m=ho(),v=m?document.querySelector(kn):null,j=v?.querySelector("#oops")?null:v;j!==o&&(o=j,a=void 0,s=void 0);let N=m||!!document.querySelector(".offcanvas-wrapper .book-detail");document.body.classList.toggle("esj-hide-novel-comments",N&&r.hideComments),g()}return document.addEventListener("click",m=>{!m.target.closest?.(".customizer-text-switch > .trans[data-encode]")||r.readingScope==="default"||(c++,s=void 0,l(),setTimeout(g,0))},!0),Y(g),Rt(f),window.addEventListener("pageshow",f),document.addEventListener("visibilitychange",()=>{document.hidden||f()}),f(),b}function Pn(){let e=document.title,t=e,n,r;function o(){document.title!==t&&(e=document.title);let i=n??e;try{n===void 0&&r&&(i=r(e))}catch{}t=i,document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&o()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(i){n=i,o()},setConverter(i){r=i,o()}}}function bt(e,t){let n=e();if(n){t(n);return}let r=new MutationObserver(()=>{let i=e();i&&(r.disconnect(),t(i))}),o=document.documentElement;r.observe(o||document,{childList:!0,subtree:!o})}function On(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}function Ce(e,t){let n=new Map(t),r=new MutationObserver(c=>{for(let{addedNodes:d}of c)for(let l of d)if(!(l.nodeType!==Node.ELEMENT_NODE||!e.contains(l))&&(i(p=>l.matches(p)?l:l.querySelector(p)),!n.size))return});function o(){r.disconnect()}function i(c){for(let[d,l]of n){let p=c(d);p&&(n.delete(d),l(p))}n.size||(o(),window.removeEventListener("load",a),window.removeEventListener("pageshow",s),window.removeEventListener("pagehide",o))}function a(){i(c=>e.querySelector(c))}function s(c){c.persisted&&(r.observe(e,{childList:!0,subtree:!0}),a())}a(),n.size&&(r.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",o),window.addEventListener("pageshow",s),document.readyState!=="complete"&&window.addEventListener("load",a,{once:!0}))}function xo(){if(!Bt())return;let e=Et(),t=Pn(),n=location.pathname.startsWith("/detail/"),r,o,i,a,s="default",c;function d(){!r||!o||(i=_t(e,r,o),i.setReadingScope(s),a&&i.attachReadingHint(a))}function l(p){Ce(p,[[".customizer-body",h=>{r=h,d()}],[".customizer-toggle",h=>{o=h,d()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",h=>{a=h.parentElement,vt(a),i?.attachReadingHint(a)}]])}bt(()=>document.body,p=>{let h=[[".customizer",l]];n&&h.push([".book-detail .sp-buttons",g=>{c=g,vn(g),Pe().catch(()=>{})}]),Ce(p,h),On(()=>{jt(),i?.finishLayout();let g=document.getElementById("esj-download-trigger");g?.nextElementSibling&&c.append(g),Ce(p,[[".navbar .toolbar .tools",Ln],["body > .offcanvas-wrapper",f=>{let b=Ht(e,t,f),m=Mn(t,j=>{s=j,i?.setReadingScope(j)});Ce(p,[["#mobile-menu .offcanvas-menu > ul.menu",j=>b.addNavigation(j,!0)],[".navbar .site-menu > ul",j=>b.addNavigation(j,!1)]]);let v=[[".site-footer .footer-copyright",b.addFooterLink]];n&&v.push([".book-detail",m]),/^\/forum\/\d+\/\d+\.html$/.test(location.pathname)&&v.push([".entry-navigation a.view-all[href]",m],[".forum-content",m]),Ce(f,v)}]])})})}window.self===window.top&&bt(()=>document.head,xo);})();
})();
