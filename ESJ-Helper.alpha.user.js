// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.2-alpha.2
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
(()=>{var Me=document.querySelector(".customizer-text-switch");function ht(){if(!Me)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(c=>c.startsWith(t)),o=n[r]?.slice(t.length),i=o==="2"?"1":o==="1"?"2":void 0;if(!i||r>0&&ce()===i)return;let a=Me.querySelector(`.trans[data-encode="${i}"]`),s=new MouseEvent("click",{bubbles:!0,cancelable:!0});s.preventDefault(),a?.dispatchEvent(s)}function ce(){return Me?.querySelector(".trans.active[data-encode]")?.dataset.encode}function re(){let e=ce();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement.lang)?"zh-Hans":"zh-Hant"}function Y(e){Me&&new MutationObserver(e).observe(Me,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),window.addEventListener("pageshow",e),e()}function Le(e){return new Promise(t=>setTimeout(t,e))}async function _(e,t,n,r){let o=new AbortController,i=setTimeout(()=>o.abort(),n);try{let a=await fetch(e,{...t,signal:o.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await r(a)}catch(a){throw o.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(i)}}function We(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((r,o)=>{let i,a=setTimeout(()=>{o(new Error("图片请求超时")),i?.abort?.()},t);function s(l){clearTimeout(a),o(l)}function c(l){if(l.status<200||l.status>=300){s(new Error("图片请求失败：HTTP "+l.status));return}let d=l.response,u=d?.type?.split(";")[0].trim();if(!d?.size||u&&!u.startsWith("image/")&&u!=="application/octet-stream"){s(new Error("图床未返回图片数据"));return}clearTimeout(a),r(d)}try{i=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:c,onerror:()=>s(new Error("图片请求失败")),ontimeout:()=>s(new Error("图片请求超时")),onabort:()=>s(new Error("图片请求已取消"))}),typeof i?.then=="function"&&i.then(c,s)}catch(l){s(l)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var te="2.5.2-alpha.2",$n="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",xt="esj-helper-release-check",In=360*60*1e3,An=900*1e3;function Ke(e,t){let n=a=>{let s=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!s)throw new Error("Invalid script version");let c=s[4]==="alpha"?0:s[4]==="beta"?1:2;return[Number(s[1]),Number(s[2]),Number(s[3]),c,Number(s[5]??0)]},r=n(e),o=n(t),i=r.findIndex((a,s)=>a!==o[s]);return i===-1?0:Math.sign(r[i]-o[i])}function bt(){try{let e=JSON.parse(localStorage.getItem(xt));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&Ke(te,e.version),e}catch{}return{version:null,nextCheck:0}}function yt(){let e=bt(),t,n=new Set;function r(){for(let l of n)l()}function o(l,d){e={version:l,nextCheck:Date.now()+d},r();try{localStorage.setItem(xt,JSON.stringify(e))}catch{}}async function i(){let l=await _($n,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,g=>g.text()),d=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(l)?.[1],u=Ke(te,d);return{version:d,comparison:u}}function a(){return t||(t=i().then(l=>(o(l.version,In),l),l=>{throw o(e.version,An),l}).finally(()=>{t=void 0})),t}function s(){let l=bt();l.nextCheck>e.nextCheck&&(e=l),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function c(){return!!e.version&&Ke(te,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:s,hasUpdate:c,subscribe:l=>n.add(l)}}var Ln="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",qn="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var Ye=new Map,wt,Qe;function Nn(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:o,input:i}=t.dataset,a=r+":"+o;n.has(a)||n.set(a,e.Converter({from:r,to:o})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function Un(){let e=document.createElement("script");if(e.textContent=`(${Nn.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function Oe(){return Qe||(Qe=new Promise((e,t)=>{let n=document.createElement("script"),r=(i,a)=>{clearTimeout(o),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},o=setTimeout(()=>r(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:Un())}catch(i){r(i)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=qn;try{n.src=Ln,document.head.appendChild(n)}catch(i){r(i)}}).then(e=>(wt=e,e)).catch(e=>{throw Qe=void 0,e})),Qe}async function $e(e,t){let n=await Oe(),r=e+":"+t;if(!Ye.has(r)){let o=t?"twp":"tw",i=e==="simplified"?{from:o,to:"cn"}:{from:"cn",to:o};Ye.set(r,n.Converter(i))}return Ye.get(r)}function vt(){return!!wt}var he={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};var be="esj-helper-preferences",Ie={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},R=Object.freeze({embedSynopsis:!0,embedContents:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:Ie.chapterConcurrency[1],imageConcurrency:Ie.imageConcurrency[1]});function Rn(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(be,null),write:e=>GM.setValue(be,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(be,null),write:e=>GM_setValue(be,e)}}var de=Rn(),Et=new EventTarget,kt=!!de,qe,jt=Promise.resolve();function Tt(e){let t=jt.then(e);return jt=t.catch(()=>{}),t}function Ct(e,t){let n=R[t];return!Number.isInteger(e)||e<1||e>6?n:Ie[t].reduce((r,o)=>Math.abs(o-e)<Math.abs(r-e)?o:r,n)}function Pt(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:R.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:R.script,engine:t.engine==="opencc"?"opencc":R.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:R.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:R.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Ct(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Ct(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function St(){try{return Pt(localStorage.getItem(be))}catch{return null}}function xe(){return Tt(async()=>{if(qe)return qe;if(de)try{let e=Pt(await de.read());if(e)return e;let t=St();return t&&await de.write(JSON.stringify(t)),t??R}catch{}return St()??R})}function Mt(e){return Tt(async()=>{try{let t=JSON.stringify(e);return de?await de.write(t):localStorage.setItem(be,t),qe=void 0,de?"shared":"local"}catch{return qe=e,"temporary"}}).then(t=>(Et.dispatchEvent(new Event("change")),t))}function Ot(e){Et.addEventListener("change",e)}var Ne=["正在檢查更新…","正在检查更新…"];function Ue(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function Re(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var ie={...he,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Ze(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function $t(e){return Ie[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function It(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${Ze("exportMode")}</div>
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
              <div class="esj-setting-modes">${Ze("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${Ze("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${$t("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${$t("imageConcurrency")}</select>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${kt?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:o,exportMode:i,script:a,engine:s,idioms:c}=n.elements,l=e.querySelector("#esj-reading-preferences"),{hideComments:d,hideSocialIcons:u,readingScope:g,readingMode:p,readingScript:b,readingIdioms:E}=l.elements,$=e.querySelector("#esj-network-preferences"),{chapterConcurrency:T,imageConcurrency:v}=$.elements,L=e.querySelectorAll("[data-preference-fields]"),P=n.querySelector("#esj-export-mode-hint"),H=n.querySelector("[data-option-group]"),y=l.querySelector("#esj-reading-mode-hint"),O=l.querySelector("#esj-reading-scope-hint"),w=l.querySelector("[data-reading-modes]"),j=l.querySelector("[data-reading-options]"),S=n.querySelector("[data-save-status]"),V=e.querySelector("[data-reset-status]"),D=e.querySelector("[data-reset-preferences]"),q=e.querySelector(".esj-reset-dialog"),X=e.querySelector("[data-check-updates]"),G=e.querySelector("[data-update-result]"),x=e.querySelector("[data-update-status]"),N=e.querySelector("[data-update-link]"),M=0,J,k,Se=0,U=0,Q;function se(){let C=a.value==="original";H.disabled=i.value==="default",s.disabled=C,c.closest("[data-idioms-row]").hidden=s.value!=="opencc"||C,P.textContent=ie[i.value+"Hint"][M],w.hidden=g.value!=="chapter",j.hidden=g.value==="default",O.textContent=ie[g.value+"ScopeHint"][M],y.textContent=ie[p.value==="override"?"readingOverrideHint":"readingAutoHint"][M]}function ne(){S.textContent=ie[J]?.[M]??"",V.textContent=ie[k]?.[M]??""}async function ue(C,Z=!1){let ee=++U;J=k=void 0,ne();let f=await Mt(C);if(ee!==U)return;let m=f==="temporary"?"saveFailed":f==="local"?"saveLocal":void 0;Z?k=f==="shared"?"resetDone":f==="local"?"resetLocal":m:J=m,ne()}function fe(C){S.textContent="",S=C.currentTarget.querySelector("[data-save-status]"),ue({embedSynopsis:r.checked,embedContents:o.checked,exportMode:i.value,script:a.value,engine:s.value,idioms:c.checked,hideComments:d.checked,hideSocialIcons:u.checked,readingScope:g.value,readingMode:p.value,readingScript:b.value,readingIdioms:E.checked,chapterConcurrency:Number(T.value),imageConcurrency:Number(v.value)}),se()}n.addEventListener("change",fe),l.addEventListener("change",fe),$.addEventListener("change",fe);function ge(){x.textContent=Q?.message[M]?.replace(/。/g,"")??"",N.href=Ue(M===1),N.hidden=Q?.available!==!0,G.hidden=!Q}X.addEventListener("click",async()=>{X.disabled=!0,Q={message:Ne},ge(),Q=await Re(t),X.disabled=!1,ge()});function Ee(C){r.checked=C.embedSynopsis,o.checked=C.embedContents,i.value=C.exportMode,a.value=C.script,s.value=C.engine,c.checked=C.idioms,d.checked=C.hideComments,u.checked=C.hideSocialIcons,g.value=C.readingScope,p.value=C.readingMode,b.value=C.readingScript,E.checked=C.readingIdioms,T.value=C.chapterConcurrency,v.value=C.imageConcurrency,se()}D.addEventListener("click",()=>{q.showModal()}),q.addEventListener("submit",C=>{C.preventDefault(),q.open&&(q.close(),C.submitter?.value==="reset"&&(Ee(R),ue(R,!0)))});async function ke(){let C=++Se;D.disabled=!0;for(let ee of L)ee.disabled=!0;let Z=await xe();if(C===Se){Ee(Z),D.disabled=!1;for(let ee of L)ee.disabled=!1}}return Y(()=>{M=re()==="zh-Hans"?1:0;for(let C of e.querySelectorAll("[data-label]"))C.textContent=ie[C.dataset.label][M];for(let C of[T,v]){let Z=C.options[1];Z.textContent=`${Z.value}（${ie.defaultMode[M]}）`}H.setAttribute("aria-label",ie.exportPreferences[M]),se(),ne(),ge()}),{loadPreferences:ke,closeResetDialog:()=>q.close()}}var Lt="#esj-helper-settings-view",h="esj-helper-settings-page",ye="esj-helper-settings-open",et="esj-helper-compact-nav";function we(){return new URL(Lt,location.href).href}function tt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function At(e,t){if(!e)return null;[...e.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(c=>c.textContent.trim()==="站方公告")?.querySelector(":scope > span")?.style.removeProperty("font-size");let o=e.querySelectorAll(":scope > li.active"),i=document.createElement("li"),a=document.createElement("a"),s=document.createElement("span");return a.href=we(),a.className="esj-helper-settings-link",t?(s.append(a),i.append(s),a.addEventListener("click",tt)):(a.append(s),i.append(a)),e.append(i),new MutationObserver(()=>{i.parentElement===e&&e.lastElementChild!==i&&e.append(i)}).observe(e,{childList:!0}),{item:i,link:a,label:t?a:s,activeItems:o}}function zn(e){let t=e.closest(".navbar"),n=t.querySelector(".site-branding"),r=n?.querySelector('.menu-toggle[href="#mobile-menu"]'),o=t.querySelector(".toolbar");if(!r||!o)return;function i(){let{width:a,left:s,right:c}=e.getBoundingClientRect(),l=n.getBoundingClientRect().right-r.getBoundingClientRect().width,d=o.getBoundingClientRect().left;t.classList.toggle(et,a>0&&(s<l+8||c>d-8))}if(typeof ResizeObserver=="function"){let a=new ResizeObserver(i);for(let s of[t,n,e,o])a.observe(s)}else window.addEventListener("resize",i);i()}function qt(e,t){let n=document.querySelector("body > .offcanvas-wrapper");if(!n||document.getElementById(h))return;let r=document.querySelector("#mobile-menu .offcanvas-menu > ul.menu"),o=document.querySelector(".navbar .site-menu > ul"),i=[At(r,!0),At(o,!1)].filter(Boolean),a=n.querySelector(".site-footer .footer-copyright");if(a){let p=document.createElement("a");p.className="esj-footer-settings-link",p.href=we(),p.textContent=`ESJ Helper V${te}`,a.prepend(p,document.createElement("br"))}let s=document.createElement("main");s.id=h,s.hidden=!0,s.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,s.setAttribute("aria-labelledby","esj-helper-settings-title"),n.append(s);let c=document.createElement("style");c.textContent=`
    body.${ye} > .offcanvas-wrapper > :not(#${h}),
    body.${ye} > .navbar > .customizer,
    body.${ye} > .navbar > .customizer-backdrop,
    body.${ye} > .scroll-to-top-btn,
    body.${ye} > .scroll-to-end-btn,
    #${h}[hidden],
    #${h} [hidden] { display: none !important; }

    #${h} .page-title { margin-bottom: 32px; }
    #${h} .esj-settings-panels { max-width: 830px; }
    #${h} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${h} .card-body { padding: 1rem 1.25rem; }
    #${h} .esj-settings-card fieldset { min-width: 0; }
    #${h} .esj-setting-options:disabled { color: #677580; }
    #${h} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${h} .esj-embed-row { align-items: flex-end; }
    #${h} .esj-reset-footer,
    #${h} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${h} .esj-reset-dialog form { justify-content: flex-end; }
    #${h} .esj-reset-footer .btn,
    #${h} .esj-reset-dialog .btn { margin: 0; }
    #${h} .esj-reset-dialog:not([open]) { display: none; }
    #${h} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${h} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${h} .esj-setting-row small { display: block; color: #677580; }
    #${h} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${h} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${h} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${h} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${h} .esj-reading-details { margin-top: 12px; }
    #${h} .esj-setting-options { display: grid; gap: 10px; }
    #${h} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${h} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${h} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${h} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${h} .esj-setting-modes input:disabled { opacity: .45; }
    #${h} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${h} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${h} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${h} .esj-setting-hint:empty { display: none; }
    #${h} [data-update-result] { margin-bottom: 0; }
    #${h} [data-update-link] { margin-inline-start: .5em; }
    #${h} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${h} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${h} .esj-setting-switch:checked { background: #087dab; }
    #${h} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${h} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${h} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
    .navbar.${et} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${et} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link {
      text-transform: none;
      white-space: nowrap;
    }
  `,document.head.append(c);let l=s.querySelector("h1"),{loadPreferences:d,closeResetDialog:u}=It(s.querySelector(".esj-settings-panels"),e);Y(()=>{let p=re(),b=p==="zh-Hans";s.lang=p,l.textContent=b?"ESJ Helper 设置":"ESJ Helper 設定";for(let{link:E,label:$}of i)E.lang=p,$.textContent=l.textContent;s.hidden||t.setViewTitle(l.textContent+" - ESJ Zone")}),r&&o&&zn(o);function g(){let p=location.hash===Lt;if(p!==!s.hidden){p||u(),document.body.classList.toggle(ye,p),s.hidden=!p;for(let{item:b,link:E,activeItems:$}of i){b.classList.toggle("active",p);for(let T of $)T.classList.toggle("active",!p);p?E.setAttribute("aria-current","page"):E.removeAttribute("aria-current")}p?(d(),t.setViewTitle(l.textContent+" - ESJ Zone"),tt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),l.focus({preventScroll:!0})):t.setViewTitle(void 0)}}document.addEventListener("click",p=>{if(s.hidden||p.defaultPrevented||p.button!==0||p.ctrlKey||p.metaKey||p.shiftKey||p.altKey)return;let b=p.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!b||b.hasAttribute("download")||b.target&&b.target!=="_self")return;let E=new URL(location.href);E.hash="",b.href===E.href&&(p.preventDefault(),history.pushState(history.state,"",b.href),g(),tt())}),window.addEventListener("hashchange",g),window.addEventListener("pageshow",p=>{p.persisted&&!s.hidden&&d(),g()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!s.hidden&&d()}),g()}var ve='"Maven Pro", Helvetica, Arial, sans-serif';function Nt(){let e=document.createElement("style");e.textContent=`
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
  `,document.head.append(e)}function Ut(e){let t=document.querySelector(".customizer .customizer-body"),n=t?.parentElement.querySelector(".customizer-toggle");if(!n||document.getElementById("esj-helper-settings"))return;let r=t.querySelector(".customizer-text-switch > .trans[data-encode]")?.parentElement,o=document.createElement("span");o.className="esj-helper-update-dot",o.hidden=!0,o.setAttribute("role","img"),o.setAttribute("aria-label","有新版本"),n.appendChild(o);let i=document.createElement("style");i.textContent=`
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
    `,document.head.appendChild(i),t.classList.add("esj-helper-customizer");let a=document.createElement("p");a.className="esj-customizer-reading-hint",a.hidden=!0;let s=document.createElement("span");s.style.fontFamily=ve,a.attachShadow({mode:"open"}).append(s),r?.after(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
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
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),u=l.getElementById("check-update"),g=l.getElementById("more-settings");g.href=we();let p=u.querySelector(".update-label"),b=u.querySelector(".update-action-dot"),E=l.querySelector(".result"),$=E.querySelector("span"),T=E.querySelector("a"),v=[d,u],L,P=!1;e.subscribe(H);function H(){let w=e.hasUpdate(),j=c.lang==="zh-Hans",S=j?"检查更新":"檢查更新",V=j?"[发现新版本]":"[發現新版本]";p.textContent=w?S+V:S,o.hidden=b.hidden=!w}function y(){let w=re(),j=w==="zh-Hans";c.lang=a.lang=w,d.textContent=j?"诊断":"診斷",g.textContent=he.moreSettings[Number(j)],s.textContent=j?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",H(),L&&($.textContent=L(j)),T.href=Ue(j),T.hidden=!P}async function O(w,j){P=!1,L=w,v.forEach(S=>{S.disabled=!0}),E.hidden=!1,y();try{L=await j()}finally{y(),v.forEach(S=>{S.disabled=!1})}}return d.addEventListener("click",()=>O(w=>w?"正在诊断…":"正在診斷…",async()=>{let w=await Oe().then(()=>!0,()=>!1);return j=>j?`网页注入已加载
OpenCC依赖库${w?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${w?"已載入":"載入失敗"}`})),u.addEventListener("click",()=>O(w=>Ne[Number(w)],async()=>{let{message:w,available:j}=await Re(e);return P=j===!0,S=>w[Number(S)]})),Y(y),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),w=>{a.hidden=w==="default"}}function Rt(e){let t=document.createElement("style");t.textContent=`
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
    </dialog>`,document.body.appendChild(o);let a=i.querySelector("dialog"),s=i.querySelector("#esj-dialog-title"),c=a.querySelector("form"),l=a.querySelector("fieldset"),d=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),g=c.elements.namedItem("title"),p=c.elements.namedItem("author"),b=a.querySelector("#esj-range-hint"),E=a.querySelector("#esj-range-preview"),$=a.querySelector(".esj-status"),T=c.elements.namedItem("start"),v=c.elements.namedItem("end"),L=c.elements.namedItem("script"),P=c.elements.namedItem("engine"),H=c.querySelector(".esj-engine"),y=c.elements.namedItem("idioms"),O=L.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:i,dialog:a,dialogTitle:s,form:c,fields:l,close:d,moreSettings:u,titleInput:g,authorInput:p,rangeHint:b,rangePreview:E,status:$,from:T,to:v,scriptOption:L,engineOptions:P,enginePanel:H,idiomsOption:y,originalOption:O}}var Hn=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function ot(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(s=>s.textContent.replace(/\s+/g," ").trim()).find(s=>r.test(s))?.replace(r,"")||"",a=e.querySelector("#details .description");return{title:n,author:i,synopsis:a}}function ze(e=document,t=new Map){let n=[],r=[],o=e.getElementById("chapterList");if(!o)return{chapters:n,extras:r};let i=new Map;function a(c){if(!c||!o.contains(c))return[];if(!i.has(c)){let l=a(c.parentElement.closest("details")),d=c.querySelector(":scope > summary")?.textContent.trim();i.set(c,d?[...l,{title:d}]:l)}return i.get(c)}let s=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return o.querySelectorAll('a[href*="/forum/"]').forEach((c,l)=>{let d;try{d=new URL(c.getAttribute("href"),location.href)}catch{return}d.hash="";let u=Hn.has(d.hostname)&&["https:","http:"].includes(d.protocol)?location.origin+d.pathname+d.search:d.href,g=t.get(u),p=g?.title||(c.textContent.trim()||c.getAttribute("data-title")||"").trim();if(!p)return;let b=g?.sections??a(c.closest("details")),E={title:p,url:u,sections:b,position:l};(s.test(p)?r:n).push(E)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var nt;function zt(){return nt||(nt=_(location.href,{credentials:"same-origin"},6e3,e=>e.text()).then(e=>{let t=new DOMParser().parseFromString(e,"text/html"),{chapters:n,extras:r}=ze(t);if(!(n.length||r.length)||!t.querySelector(".book-detail h2"))throw new Error("Original book details unavailable");return{book:ot(t),chapters:new Map([...n,...r].map(o=>[o.url,o]))}}).catch(()=>(nt=void 0,null))),nt}function Ht(e,t,n){let r=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...r];return n==="epub"&&i.length&&a.some(s=>s.sections.length)&&a.sort((s,c)=>s.position-c.position),{selection:a,chapterCount:r.length,extraCount:i.length}}var rt;function Bt(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}async function Bn(){let e=await _(new URL("/assets/js/chinese_convert.js",location.origin),{credentials:"same-origin"},2e4,r=>r.text()),t=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2],n=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2];if(!t||t.length!==n?.length)throw new Error("無法讀取站內簡繁字表");return{simplified:Bt(n,t),traditional:Bt(t,n)}}function je(){return rt||(rt=Bn().catch(e=>{throw rt=void 0,e})),rt}async function _t(e){let t=typeof unsafeWindow>"u"?window:unsafeWindow,n=e==="simplified"?t.Simplified:t.Traditionalized;if(typeof n=="function")return o=>n.call(t,o);let r=(await je())[e];return o=>Array.from(o,i=>r.get(i)??i).join("")}async function Dt(e,t,n,r){if(e==="original")return null;try{return t==="opencc"?await $e(e,n):await _t(e)}catch{throw new Error(r)}}function _n(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return n?(n.querySelectorAll("script, style, noscript").forEach(r=>r.remove()),Ft(n.textContent,t)):"originalUnknown"}function Ft(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let o=0,i=0;for(let c of new Set(n)){let l=t.simplified.get(c)||c,d=t.traditional.get(c)||c;l===c&&d!==c&&o++,d===c&&l!==c&&i++}let a=Math.max(o,i),s=Math.min(o,i);return s>=3&&s*4>=a?"originalMixed":a<3||a<s*3?"originalUnknown":o>i?"originalSimplified":"originalTraditional"}async function Vt(e){try{return Ft(e,await je())}catch{return"originalUnknown"}}var He=new Map;async function Xt(e,t){try{let n=await je(),r=await Promise.all(e.map(({url:i})=>{if(new URL(i).origin!==location.origin)return"originalUnknown";if(!He.has(i)){let a=t(()=>_(i,{credentials:"same-origin"},6e3,s=>s.text())).then(s=>_n(s,n)).catch(()=>(He.delete(i),"originalUnknown"));He.set(i,a)}return He.get(i)})),o=new Set(r.filter(i=>i!=="originalUnknown"));return o.size>1?"originalMixed":o.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function Be(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return o=>new Promise((i,a)=>{t.push(async()=>{try{i(await o())}catch(s){a(s)}finally{n--,r()}}),r()})}function Ae(e,t,n,r){let o=0;return r(o,e.length),Promise.all(e.map(i=>t(async()=>{let a=await n(i);return r(++o,e.length),a})))}var Gt=3;async function _e(e){for(let t=0;t<Gt;t++)try{return await _(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===Gt-1)throw n;await Le(1500*(t+1))}}function De(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function Dn(e){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!n)return null;let r=[];return n.querySelectorAll("p").forEach(o=>{let i=o.cloneNode(!0);i.querySelectorAll("br").forEach(s=>s.replaceWith(`
`)),i.querySelectorAll("img").forEach(s=>s.replaceWith("[图]"));let a=i.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();r.push(a)}),r.join(`

`).replace(/\n{3,}/g,`

`).trim()}async function Jt(e,t,n,r,o,i,a){let s=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),c=0,d=(await Ae(e,a,async u=>{let g=o?o(u.title):u.title;try{let p=await _e(u),b=Dn(p);if(b===null)throw new Error("未找到正文");return g+`

`+(o?o(b):b)}catch(p){return c++,g+`

[抓取失败: `+(p&&p.message)+" "+u.url+"]"}},i)).filter(Boolean).join(`


`);return De(t.title+".txt",new Blob(["\uFEFF"+s+`

`+d],{type:"text/plain;charset=utf-8"})),{failedChapters:c}}function Fn(e,t){let n=[[0,0]],r=0,o=e.length,i=t.length;for(;r<o&&r<i&&e[r]===t[r];)r++;for(r&&n.push([r,r]);o>r&&i>r&&e[o-1]===t[i-1];)o--,i--;let a=i-r+1,s=o-r+1;if(a>1&&s>1&&a*s<=32768){let c=new Uint16Array(a*s);for(let l=s-2;l>=0;l--)for(let d=a-2;d>=0;d--){let u=l*a+d;c[u]=e[r+l]===t[r+d]?c[u+a+1]+1:Math.max(c[u+1],c[u+a])}for(let l=0,d=0;l<s-1&&d<a-1;){let u=l*a+d;e[r+l]===t[r+d]?n.push([r+ ++l,r+ ++d]):c[u+1]>c[u+a]?d++:l++}}return n.push([o,i],[e.length,t.length]),n}function at(e,t){if(e.length===1)return[t(e[0])];let n=e.map(l=>Array.from(t(l))),r=n.flat(),o=Array.from(t(e.join(""))),i=r.length===o.length?[[0,0],[r.length,o.length]]:Fn(r,o),a=0,s=0,c=0;return n.map((l,d)=>{for(a+=l.length;c+1<i.length-1&&a>=i[c+1][0];)c++;let[u,g]=i[c],[p,b]=i[c+1],E=d===e.length-1||p===u?b:g+Math.round((a-u)*(b-g)/(p-u)),$=o.slice(s,E).join("");return s=E,$})}function pe(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',o=t?`${r},${t}`:r,i=[],a=[];function s(){a.length&&i.push(a),a=[]}function c(l){for(let d of l.childNodes)d.nodeType===Node.TEXT_NODE?a.push(d):d.nodeType===Node.ELEMENT_NODE&&(d.matches(o)?s():d.matches(n)?c(d):(s(),c(d),s()))}return e.matches(o)||c(e),s(),i}function Fe(e,t){for(let n of pe(e)){let r=at(n.map(o=>o.data),t);n.forEach((o,i)=>{o.data=r[i]})}}var Wt=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,Vn="http://www.w3.org/2000/xmlns/";function st(e){for(let o of e.querySelectorAll("*")){if(!Wt.test(o.localName)){o.replaceWith(...o.childNodes);continue}for(let i of Array.from(o.attributes))(!Wt.test(i.localName)||i.name==="xmlns"||i.namespaceURI===Vn)&&o.removeAttributeNode(i)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let o=n.nextNode();o;){let i=n.nextNode();o.remove(),o=i}for(let o of e.querySelectorAll("hr"))if(o.parentElement.matches("em,strong,b,i,s,span,a,p")){let i=t.createElement("span");i.setAttribute("role","separator"),i.style.cssText="display:block;border-top:1px solid",o.replaceWith(i)}Kt(e);let r=t.createElement("div");for(r.className="chapter";e.firstChild;)r.appendChild(e.firstChild);return new XMLSerializer().serializeToString(r).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function Kt(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(Kt(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function Yt(e,t,n,r){let i=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return i?ct(i,t,n,r):null}function ct(e,t,n,r,o=!1){let i=e.ownerDocument;e.querySelectorAll("script,style").forEach(s=>s.remove()),r&&Fe(e,r);let a=[];return e.querySelectorAll("img").forEach(s=>{let c=s.closest("picture")||s,l=s.getAttribute("src")||s.getAttribute("data-src")||s.getAttribute("data-original");if(!l){c.remove();return}let d;try{d=new URL(l,location.href).href}catch{c.remove();return}let u=n[d]||(n[d]="img"+ ++t.n);a.push({url:d,id:u});let g=i.createElement("img");if(g.setAttribute("src","images/"+u),g.setAttribute("alt",s.getAttribute("alt")??""),o)for(let p of["style","width","height"])s.hasAttribute(p)&&g.setAttribute(p,s.getAttribute(p));c.replaceWith(g)}),{html:st(e),images:a}}var Xn=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),Gn=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),Jn=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),Wn={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function Qt(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function Kn(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let o=Number(e.getAttribute("size"));o>=1&&o<=7&&Number.isInteger(o)&&(n.fontSize=`${[10,13,16,18,24,32,48][o-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let o of Jn){let i=e.style.getPropertyValue(o);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(o,i)}}function lt(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let r=Gn.get(e.localName)??e.localName;if(!Xn.has(r)){for(let i of e.childNodes)lt(i,t);return}let o=n.createElement(r);Kn(e,o);for(let i of["lang","dir"])e.hasAttribute(i)&&o.setAttribute(i,e.getAttribute(i));if(r==="a"){let i=Qt(e.getAttribute("href"),["http:","https:","mailto:"]);i&&o.setAttribute("href",i)}if(r==="img"){let i=["data-original","data-src","src"].map(a=>Qt(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!i)return;o.setAttribute("src",i),o.setAttribute("alt",e.getAttribute("alt")??"")}for(let i of Wn[r]??[]){let a=e.getAttribute(i);/^\d+$/.test(a)&&o.setAttribute(i,a)}for(let i of e.childNodes)lt(i,o);t.append(o)}function Zt(e,t,n,r){if(!e)return null;let o=document.implementation.createHTMLDocument();return lt(e,o.body),!o.body.textContent.replace(/[\s\u200b]/g,"")&&!o.body.querySelector("img")?null:ct(o.body,t,n,r,!0)}var ae={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},dt={id:"cover-page",href:"cover.xhtml",title:"封面"},Xe={id:"contents",href:"contents.xhtml"},pt={id:"synopsis",href:"synopsis.xhtml"},Ve={id:"navigation",href:"navigation.xhtml"};function ut(e,t,n,{navigationDocument:r=!1}={}){function o(l){return"<ol>"+l.map(d=>`<li><a href="${z(d.href)}">${z(d.title)}</a>`+(d.children?o(d.children):"")+"</li>").join("")+"</ol>"}let i=r?e:e.filter(l=>l.id!==Xe.id),a=`<h1>${z(t)}</h1>${o(i)}`,s=r?`<nav epub:type="toc">${a}</nav>`:a,c=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${z(n)}">
<head><title>${z(t)}</title>${c}</head>
<body>${s}</body>
</html>`}function en(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function ft(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${z(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${z(e)}</h1>
${t}
</body>
</html>`}function tn(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${ae.href}" alt="${z(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function nn(e,t,n,r,o){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Ve.id}" href="${Ve.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(d=>`<item id="${d.id}" href="${d.href}" media-type="application/xhtml+xml"/>`),...r.map(d=>`<item id="${d.id}" href="${d.href}" media-type="${d.type}"${d.id===ae.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(d=>`<itemref idref="${d.id}"/>`).join(`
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
</package>`}function on(e,t){let n=[];for(let r of e){let o=n;for(let i of r.sections||[]){let a=o[o.length-1];if(a?.section!==i){let s=t?t(i.title):i.title;a={section:i,title:s,href:r.href,children:[]},o.push(a)}o=a.children}o.push(r)}return n}function rn(e,t,n){let r=new Map,o=0,i=1;function a(c,l){i=Math.max(i,l),r.has(c.href)||r.set(c.href,r.size+1);let d="nc"+ ++o,u="  ".repeat(l+1),g=c.children?.map(p=>a(p,l+1)).join("")||"";return`${u}<navPoint id="${d}" playOrder="${r.get(c.href)}">
${u}  <navLabel><text>${z(c.title)}</text></navLabel>
${u}  <content src="${z(c.href)}"/>
${g}${u}</navPoint>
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
</ncx>`}function z(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var an=15e3,Yn=56e5,sn=8e3,Ce={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},cn={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function ln(e){try{return await _(e,{credentials:"omit"},an,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return We(n.href,an)}}function Qn(){let e=new Set;function t(r){if(!r?.trim())return;let o;try{o=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(o.protocol)||o.username||o.password)return;let i=o.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(o.hash="",e.add(o.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(o=>t(o.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let o=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(o)&&n(r)}),e}async function Zn(e){let t=new URL(e).origin===location.origin;try{return await _(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},sn,n=>n.blob())}catch(n){if(t)throw n;return We(e,sn)}}async function dn(e,t,n,r){let o=document.createElement("canvas");o.width=Math.max(1,n),o.height=Math.max(1,r);try{let i=t===Ce.jpg,a=o.getContext("2d",{alpha:!i});i&&(a.fillStyle="#fff",a.fillRect(0,0,o.width,o.height)),a.drawImage(e,0,0,o.width,o.height);let s=await new Promise(c=>o.toBlob(c,t,.92));if(!s||s.type!==t)throw new Error("无法生成 EPUB 图片");return s}finally{o.width=o.height=1}}async function pn(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),r=Object.keys(cn).find(a=>cn[a].every((s,c)=>n[c]===s));if(!r&&(e.type===Ce.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let o=r?e.slice(0,e.size,Ce[r]):e,i=await createImageBitmap(o);try{let a=Math.min(1,Math.sqrt(Yn/(i.width*i.height)));if(r&&a===1)return{blob:e,extension:r};let s=r==="jpg"?"jpg":"png",c=Math.floor(i.width*a),l=Math.floor(i.height*a);return{blob:await dn(i,Ce[s],c,l),extension:s}}finally{i.close()}}async function eo(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),r=await dn(t,ae.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await r.arrayBuffer())}finally{t.close()}}async function un(){let e=Qn();for(let t of e)try{return{data:await eo(await Zn(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var to=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let r=0;r<8;r++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function no(e){let t=4294967295;for(let n=0;n<e.length;n++)t=to[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function oo(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var K=new TextEncoder;function A(e,t){e.push(t&255,t>>>8&255)}function F(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var Ge=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],r=0,[o,i]=oo();for(let l of this.entries){let d=K.encode(l.name),u=no(l.data),g=l.data.length,p=[];F(p,67324752),A(p,20),A(p,2048),A(p,0),A(p,o),A(p,i),F(p,u),F(p,g),F(p,g),A(p,d.length),A(p,0),t.push(new Uint8Array(p),d,l.data),F(n,33639248),A(n,20),A(n,20),A(n,2048),A(n,0),A(n,o),A(n,i),F(n,u),F(n,g),F(n,g),A(n,d.length),A(n,0),A(n,0),A(n,0),A(n,0),F(n,0),F(n,r);for(let b=0;b<d.length;b++)n.push(d[b]);r+=30+d.length+g}let a=n.length,s=r;t.push(new Uint8Array(n));let c=[];return F(c,101010256),A(c,0),A(c,0),A(c,this.entries.length),A(c,this.entries.length),F(c,a),F(c,s),A(c,0),t.push(new Uint8Array(c)),new Blob(t,{type:"application/epub+zip"})}};function fn({html:e,images:t},n){if(!t?.length)return e;let o=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return o.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let s=n.get(a.slice(7));s?i.setAttribute("src",s.href):i.replaceWith("[图片下载失败]")}),st(o)}async function gn(e,t,n,r,{contentsLanguage:o,embedContents:i,synopsis:a,runChapterTask:s,imageConcurrency:c}){let l=Be(()=>c),d=l(un),u={n:0},g={},p=Zt(a,u,g,n),b=[...p?.images??[]],E=0,$=await Ae(e,s,async x=>{let N=n?n(x.title):x.title;try{let M=await _e(x),J=Yt(M,u,g,n);if(J===null)throw new Error("未找到正文");return J.images.forEach(k=>b.push(k)),{title:N,...J}}catch(M){return E++,{title:N,html:'<div class="chapter"><p>[抓取失败: '+z(M&&M.message)+" "+z(x.url)+"]</p></div>"}}},r),T=[],v=new Set;b.forEach(x=>{v.has(x.url)||(v.add(x.url),T.push(x))});let P=(await Ae(T,l,async x=>{try{let{blob:N,extension:M}=await pn(await ln(x.url),x.url),J=`images/${x.id}.${M}`;return{id:x.id,href:J,type:Ce[M],data:new Uint8Array(await N.arrayBuffer())}}catch{}},(x,N)=>{N&&r(x,N,"images")})).filter(Boolean),H=new Map(P.map(x=>[x.id,x]));r(0,0,"cover");let y=await d;r(0,0,"packing"),await Le(0);let O=new Ge;O.add("mimetype",K.encode("application/epub+zip")),O.add("META-INF/container.xml",K.encode(en()));let w="esj-"+Date.now();y.data&&(O.add("OEBPS/"+ae.href,y.data),O.add("OEBPS/"+dt.href,K.encode(tn(t.title)))),P.forEach(x=>O.add("OEBPS/"+x.href,x.data));let j=[];$.forEach((x,N)=>{let M="chapter"+(N+1)+".xhtml";O.add("OEBPS/"+M,K.encode(ft(x.title,fn(x,H)))),j.push({id:"chapter"+(N+1),href:M,title:x.title,sections:e[N].sections})});let S=y.data?[dt]:[],V=await o==="zh-Hant",D=V?"目錄":"目录";if(p){let x=V?"簡介":"简介";S.push({...pt,title:x}),O.add("OEBPS/"+pt.href,K.encode(ft(x,fn(p,H))))}i&&S.push({...Xe,title:D}),S.push(...j);let q=y.data?[ae,...P]:P,X=on(S,n);i&&O.add("OEBPS/"+Xe.href,K.encode(ut(X,D,t.language))),O.add("OEBPS/"+Ve.href,K.encode(ut(X,D,t.language,{navigationDocument:!0}))),O.add("OEBPS/toc.ncx",K.encode(rn(w,t.title,X))),O.add("OEBPS/package.opf",K.encode(nn(w,t,S,q,!!y.data)));let G=O.generate();return De(t.title+".epub",G),{images:P.length,coverStatus:y.status,failedChapters:E,failedImages:T.length-P.length}}var ro={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},mn={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function hn(e){let{trigger:t,triggerLabel:n,root:r,dialog:o,dialogTitle:i,form:a,fields:s,close:c,moreSettings:l,titleInput:d,authorInput:u,rangeHint:g,rangePreview:p,status:b,from:E,to:$,scriptOption:T,engineOptions:v,enginePanel:L,idiomsOption:P,originalOption:H}=Rt(e),y,O,w,j,S=0,V=0,D,q=R,X,G=!1,x,N=()=>"",M=Be(()=>q.chapterConcurrency);function J(f){f.preventDefault(),f.returnValue=!0}function k(f,...m){return he[f][x==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(I,B)=>m[B])}function Se(){if(x=re(),n.textContent!==k("download")&&(n.textContent=k("download")),t.lang=x,o.lang!==x){o.lang=x;for(let f of o.querySelectorAll("[data-text]"))f.textContent=k(f.dataset.text);for(let f of o.querySelectorAll("[data-aria]"))f.setAttribute("aria-label",k(f.dataset.aria));u.placeholder=k(u.dataset.placeholder),o.open&&(se(),b.textContent=N())}}Y(Se);function U(f=()=>"",m=!1){N=f,b.textContent=f(),b.toggleAttribute("data-error",m)}function Q(){let f=E.valueAsNumber,m=$.valueAsNumber;return!Number.isInteger(f)||!Number.isInteger(m)||f<1||f>m||m>y.chapters.length?null:{start:f,end:m}}function se(){let f=y.chapters.length,m=Q(),B=m?.start===1&&m.end===f&&y.extras.length?k("extras",y.extras.length):"";if(g.textContent=k("range",f)+B,p.textContent="",!m)return;let W=y.chapters[m.start-1].title,oe=y.chapters[m.end-1].title;p.textContent=m.start===m.end?`「${W}」`:`「${W}」至「${oe}」`}function ne(f){H.dataset.text=f,H.textContent=k(f)}function ue({start:f,end:m}){let I=new Set([f-1,Math.floor((f+m)/2)-1,m-1]);return Xt(Array.from(I,B=>y.chapters[B]),M)}function fe(){clearTimeout(D);let f=++V,m=Q();if(!m){ne("original");return}ne("originalPending"),D=setTimeout(async()=>{let I=await ue(m);!o.open||f!==V||(ne(I),!G&&C(I)&&ee())},250)}function ge(f){let m=y.chapters.length;E.max=$.max=String(m||1),E.value=m?"1":"",$.value=m?String(m):"",s.disabled=!m,d.value=w=j=f.title,u.value=f.author,O=f.synopsis,se()}function Ee(){L.hidden=T.value==="original",P.closest("label").hidden=v.value!=="opencc"}function ke({script:f,engine:m,idioms:I}){let B=T.value!==f||v.value!==m||P.checked!==I;return T.value=f,v.value=m,P.checked=I,Ee(),B}function C(f){if(q.exportMode!=="auto"||X)return!1;let m=mn[f];return ke(m&&m!==x?q:R)}function Z(){let f=v.value;return Dt(T.value,f,P.checked,k(f==="opencc"?"noOpenCC":"noConverter"))}t.addEventListener("click",async()=>{let f=++S;Se(),y=ze(),a.reset(),X=!1,ke(R),ge(ot());let m=y.chapters.length,I=m&&ce()!=="0";if(s.disabled=!0,U(m?I?()=>k("loadingOriginal"):void 0:()=>k("noChapters"),!m),o.showModal(),r.activeElement!==i&&i.focus({preventScroll:!0}),!m)return;let[B,W]=await Promise.all([xe(),I?zt():null]);if(!(!o.open||S!==f)){if(q=B,ke(q.exportMode==="override"?q:R),I){let oe=!W||[...y.chapters,...y.extras].some(Te=>!W.chapters.has(Te.url));W&&(y=ze(document,W.chapters),ge(W.book)),U(oe?()=>k("originalUnavailable"):void 0)}s.disabled=!y.chapters.length,q.exportMode==="override"&&T.value!=="original"&&ee(),fe()}}),c.addEventListener("click",()=>o.close()),l.href=we(),l.addEventListener("click",f=>{if(G){f.preventDefault();return}!f.defaultPrevented&&f.button===0&&!f.ctrlKey&&!f.metaKey&&!f.shiftKey&&!f.altKey&&o.close()}),o.addEventListener("cancel",f=>{G&&f.preventDefault()}),o.addEventListener("close",()=>{o.open||(clearTimeout(D),V++)});for(let f of[E,$])f.addEventListener("input",()=>{se(),fe(),U()});for(let f of[d,u])f.addEventListener("input",()=>U());async function ee(){Ee();let f=++S,m=T.value!=="original"&&v.value==="opencc"&&!vt();U(m?()=>k("loadingOpenCC"):void 0);try{let I=await Z();if(!o.open||G||f!==S)return;d.value!==j&&(w=d.value),d.value=j=I?I(w):w,U()}catch(I){o.open&&!G&&f===S&&U(()=>I.message,!0)}}a.addEventListener("change",f=>{["script","engine","idioms"].includes(f.target.name)&&(X=!0,ee())}),a.addEventListener("submit",async f=>{if(f.preventDefault(),G||s.disabled||!y.chapters.length)return;let m=(d.value===j?w:d.value).trim();if(!m){U(()=>k("missingTitle"),!0),d.focus();return}let I=Q();if(!I){U(()=>k("invalidRange",y.chapters.length),!0);return}G=!0,S++,s.disabled=!0,c.disabled=!0,l.setAttribute("aria-disabled","true"),U(()=>k("preparing")),window.addEventListener("beforeunload",J);try{let B;q.exportMode==="auto"&&!X&&(U(()=>k("detectingPreferences")),B=await ue(I),ne(B),C(B),U(()=>k("preparing")));let W=T.value,oe=await Z(),Te={title:oe?oe(m):m,author:u.value.trim(),language:ro[W]},gt=(Je,Mn,On="chapterProgress")=>U(()=>k(On,Je,Mn)),Pe=f.submitter?.value==="txt",{selection:mt,chapterCount:En,extraCount:kn}=Ht(y,I,Pe?"txt":"epub"),Tn=x,Pn=!Pe&&W==="original"?Promise.resolve(B??ue(I)).then(Je=>mn[Je]??Tn):Te.language,me=Pe?await Jt(mt,Te,En,kn,oe,gt,M):await gn(mt,Te,oe,gt,{contentsLanguage:Pn,embedContents:q.embedContents,synopsis:q.embedSynopsis?O:null,runChapterTask:M,imageConcurrency:q.imageConcurrency});U(()=>[Pe?k("doneTxt"):k("doneEpub",me.images),!Pe&&k(me.coverStatus),me.failedChapters&&k("failedChapters",me.failedChapters),me.failedImages&&k("failedImages",me.failedImages)].filter(Boolean).join(" "))}catch(B){U(()=>k("exportError",B.message),!0)}finally{window.removeEventListener("beforeunload",J),s.disabled=!1,c.disabled=!1,l.removeAttribute("aria-disabled"),G=!1}})}var bn=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link"].join(","),xn=/\p{Script=Han}/u;async function yn(e,t){if(t!=="1"&&t!=="2")return;let[n,r]=await Promise.all([e(),je()]),o=t==="1"?r.simplified:r.traditional,i=new Map;for(let a of pe(n.body,bn)){let s=a.map(d=>d.data);if(!s.some(d=>xn.test(d)))continue;let c=s.map(d=>Array.from(d,u=>o.get(u)??u).join("")),l=JSON.stringify(c);i.has(l)?JSON.stringify(i.get(l))!==JSON.stringify(s)&&i.set(l,null):i.set(l,s)}return i}function wn(e,t,n){let r=[];for(let o of pe(e,bn)){let i=o.map(c=>c.data);if(!i.some(c=>xn.test(c)))continue;let a=n?.get(JSON.stringify(i))??i,s=at(a,t);for(let[c,l]of o.entries())l.data!==s[c]&&r.push({node:l,before:l.data,after:s[c]})}return r}var vn=".offcanvas-wrapper .forum-content",jn='.discord, .qq, a[href*="discord.gg/"], a[href*="discord.com/invite/"], a[href*="qq.com/"], a[href^="mqqapi:"]';function io(){for(let e of document.querySelectorAll(".navbar .toolbar .tools > *"))(e.matches(jn)||e.querySelector(":scope > a")?.matches(jn))&&e.classList.add("esj-community-shortcut")}function ao(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1],t=document.querySelector(".offcanvas-wrapper .entry-navigation a.view-all[href]");return!!(e&&t?.pathname===`/detail/${e}.html`)}async function so(){let e=new URL(location.pathname+location.search,location.origin);return _(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")})}function co(e,t,n){let r=n?t.cloneNode(!0):t;n&&Fe(r,n);let o=pe(e),i=pe(r);if(o.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[s,c]of o.entries()){let l=i[s];if(c.length!==l.length)throw new Error("Chapter text structure changed");for(let[d,u]of c.entries()){let g=l[d];if(u.parentElement.localName!==g.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==g.data&&a.push({node:u,before:u.data,after:g.data})}}return a}function Cn(e,t){let n=ao(),r=n?document.querySelector(vn):null,o=r?.querySelector("#oops")?null:r,i=n||!!document.querySelector(".offcanvas-wrapper .book-detail"),a=document.createElement("style");a.textContent=`
    body.esj-hide-novel-comments > .offcanvas-wrapper :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ),
    body.esj-hide-community-shortcuts .navbar .toolbar .esj-community-shortcut {
      display: none !important;
    }
  `,document.head.append(a),io();let s=R,c,l,d,u=0,g=[];function p(){for(let{node:v,before:L,after:P}of g)v.data===P&&(v.data=L);g=[]}function b(){return c||(c=so().catch(v=>{throw c=void 0,v})),c}function E(){return l||(l=ce()==="0"?Promise.resolve(o.cloneNode(!0)):b().then(v=>{let L=v.querySelector(vn);if(!L||L.querySelector("#oops"))throw new Error("Original chapter unavailable");return L}).catch(v=>{throw l=void 0,v})),l}async function $(){let{readingScope:v,readingMode:L,readingScript:P,readingIdioms:H}=s,y=ce(),O=`${v}:${L}:${P}:${y}:${H}`;if(d===O)return;d=O;let w=++u;if(p(),v!=="site"&&e.setConverter(void 0),!(v==="default"||v==="chapter"&&!o?.isConnected))try{if(v==="site"){let[j,S]=await Promise.all([$e(P,H),yn(b,y).catch(()=>{})]);if(w!==u)return;g=wn(document.body,j,S),e.setConverter(j)}else{let j=await E();if(w!==u)return;let S=!0;if(L==="auto"){let D=await Vt(j.textContent);if(w!==u||!["originalSimplified","originalTraditional"].includes(D))return;S=(D==="originalSimplified"?"simplified":"traditional")!==P}let V=S?await $e(P,H):null;if(w!==u||!o.isConnected)return;g=co(o,j,V)}for(let{node:j,after:S}of g)j.data=S}catch(j){if(w!==u)return;d=void 0,e.setConverter(void 0),console.warn("ESJ Helper: online reading conversion unavailable",j)}}async function T(){s=await xe(),t?.(s.readingScope),document.body.classList.toggle("esj-hide-novel-comments",i&&s.hideComments),document.body.classList.toggle("esj-hide-community-shortcuts",s.hideSocialIcons),$()}document.querySelector(".customizer-text-switch")?.addEventListener("click",v=>{!v.target.closest?.(".trans[data-encode]")||s.readingScope==="default"||(u++,d=void 0,p(),setTimeout($,0))},!0),Y($),Ot(T),window.addEventListener("pageshow",T),document.addEventListener("visibilitychange",()=>{document.hidden||T()}),T()}function Sn(){let e=document.title,t=e,n,r;function o(){document.title!==t&&(e=document.title);let a=n??e;try{n===void 0&&r&&(a=r(e))}catch{}t=a,document.title!==t&&(document.title=t)}let i=document.querySelector("title");return i&&new MutationObserver(o).observe(i,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(a){n=a,o()},setConverter(a){r=a,o()}}}function lo(){if(window.self!==window.top)return;Nt(),ht();let e=yt(),t=Sn(),n=Ut(e);if(qt(e,t),Cn(t,n),!location.pathname.startsWith("/detail/"))return;let r=document.querySelector(".book-detail .sp-buttons");r&&(hn(r),Oe().catch(()=>{}))}lo();})();
})();
