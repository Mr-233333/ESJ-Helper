// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.3-alpha.2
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
(()=>{var Re,qe=!1,$t=new Set;function Jn(){if(!qe||!Re)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(c=>c.startsWith(t)),i=n[r]?.slice(t.length),o=i==="2"?"1":i==="1"?"2":void 0;if(!o||r>0&&fe()===o){qe=!1;return}let a=Re.querySelector(`.trans[data-encode="${o}"]`);if(!a)return;qe=!1;let s=new MouseEvent("click",{bubbles:!0,cancelable:!0});s.preventDefault(),a.dispatchEvent(s)}function Ue(){Jn();for(let e of $t)e()}function Ot(e){Re=e,new MutationObserver(Ue).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Ue()}function At(){qe=!0,window.addEventListener("pageshow",Ue),Ue()}function fe(){return Re?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ie(){let e=fe();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function K(e){$t.add(e),e()}function ze(e){return new Promise(t=>setTimeout(t,e))}async function _(e,t,n,r){let i=new AbortController,o=setTimeout(()=>i.abort(),n);try{let a=await fetch(e,{...t,signal:i.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await r(a)}catch(a){throw i.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(o)}}function ot(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((r,i)=>{let o,a=setTimeout(()=>{i(new Error("图片请求超时")),o?.abort?.()},t);function s(d){clearTimeout(a),i(d)}function c(d){if(d.status<200||d.status>=300){s(new Error("图片请求失败：HTTP "+d.status));return}let l=d.response,p=l?.type?.split(";")[0].trim();if(!l?.size||p&&!p.startsWith("image/")&&p!=="application/octet-stream"){s(new Error("图床未返回图片数据"));return}clearTimeout(a),r(l)}try{o=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:c,onerror:()=>s(new Error("图片请求失败")),ontimeout:()=>s(new Error("图片请求超时")),onabort:()=>s(new Error("图片请求已取消"))}),typeof o?.then=="function"&&o.then(c,s)}catch(d){s(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var Q="2.5.3-alpha.2",Kn="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",Nt="esj-helper-release-check",Yn=360*60*1e3,Qn=900*1e3;function rt(e,t){let n=a=>{let s=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!s)throw new Error("Invalid script version");let c=s[4]==="alpha"?0:s[4]==="beta"?1:2;return[Number(s[1]),Number(s[2]),Number(s[3]),c,Number(s[5]??0)]},r=n(e),i=n(t),o=r.findIndex((a,s)=>a!==i[s]);return o===-1?0:Math.sign(r[o]-i[o])}function It(){try{let e=JSON.parse(localStorage.getItem(Nt));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&rt(Q,e.version),e}catch{}return{version:null,nextCheck:0}}function qt(){let e=It(),t,n=new Set;function r(){for(let d of n)d()}function i(d,l){e={version:d,nextCheck:Date.now()+l},r();try{localStorage.setItem(Nt,JSON.stringify(e))}catch{}}async function o(){let d=await _(Kn,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,m=>m.text()),l=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],p=rt(Q,l);return{version:l,comparison:p}}function a(){return t||(t=o().then(d=>(i(d.version,Yn),d),d=>{throw i(e.version,Qn),d}).finally(()=>{t=void 0})),t}function s(){let d=It();d.nextCheck>e.nextCheck&&(e=d),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function c(){return!!e.version&&rt(Q,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:s,hasUpdate:c,subscribe:d=>n.add(d)}}var Zn="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",eo="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var it=new Map,Rt,at;function to(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:i,input:o}=t.dataset,a=r+":"+i;n.has(a)||n.set(a,e.Converter({from:r,to:i})),t.dataset.output=n.get(a)(o)}),t.dataset.ready=""}function no(){let e=document.createElement("script");if(e.textContent=`(${to.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function Pe(){return at||(at=new Promise((e,t)=>{let n=document.createElement("script"),r=(o,a)=>{clearTimeout(i),n.onload=n.onerror=null,n.remove(),o?t(o):e(a)},i=setTimeout(()=>r(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:no())}catch(o){r(o)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=eo;try{n.src=Zn,document.head.appendChild(n)}catch(o){r(o)}}).then(e=>(Rt=e,e)).catch(e=>{throw at=void 0,e})),at}async function $e(e,t){let n=await Pe(),r=e+":"+t;if(!it.has(r)){let i=t?"twp":"tw",o=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};it.set(r,n.Converter(o))}return it.get(r)}function Ut(){return!!Rt}var ye={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};var we="esj-helper-preferences",st="esj-helper-early-styles";var Ae={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},N=Object.freeze({embedSynopsis:!0,embedContents:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:Ae.chapterConcurrency[1],imageConcurrency:Ae.imageConcurrency[1]});function oo(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(we,null),write:e=>GM.setValue(we,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(we,null),write:e=>GM_setValue(we,e)}}var Z=oo(),He=new EventTarget,Bt=!!Z,Be,zt=Promise.resolve();function _t(e){let t=zt.then(e);return zt=t.catch(()=>{}),t}function Ht(e,t){let n=N[t];return!Number.isInteger(e)||e<1||e>6?n:Ae[t].reduce((r,i)=>Math.abs(i-e)<Math.abs(r-e)?i:r,n)}function Dt(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:N.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:N.script,engine:t.engine==="opencc"?"opencc":N.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:N.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:N.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Ht(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Ht(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function ct(){try{return Dt(localStorage.getItem(we))}catch{return null}}function Oe(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function Ft(){if(!Z)return Oe(ct()??N);try{let e=JSON.parse(localStorage.getItem(st)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...Oe(e),expiresAt:e.expiresAt}}catch{}return Oe(N)}function _e(e){if(Z)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(st,JSON.stringify({...Oe(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(st)}catch{}}function ae(){return _t(async()=>{if(Be)return Be;if(Z)try{let e=Dt(await Z.read()),t=e?null:ct();t&&await Z.write(JSON.stringify(t));let n=e??t??N;return _e(n),n}catch{_e()}return ct()??N})}function Vt(e){return He.dispatchEvent(new CustomEvent("early-styles",{detail:Oe(e)})),_t(async()=>{try{let t=JSON.stringify(e);return Z?await Z.write(t):localStorage.setItem(we,t),Be=void 0,_e(e),Z?"shared":"local"}catch{return Be=e,_e(),"temporary"}}).then(t=>(He.dispatchEvent(new Event("change")),t))}function Xt(e){He.addEventListener("change",e)}function Gt(e){He.addEventListener("early-styles",t=>e(t.detail))}var De=["正在檢查更新…","正在检查更新…"];function Fe(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function Ve(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var se={...ye,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function lt(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function Wt(e){return Ae[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function Jt(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${lt("exportMode")}</div>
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
              <div class="esj-setting-modes">${lt("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${lt("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${Wt("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${Wt("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${Q}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${Bt?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:i,exportMode:o,script:a,engine:s,idioms:c}=n.elements,d=e.querySelector("#esj-reading-preferences"),{hideComments:l,hideSocialIcons:p,readingScope:m,readingMode:h,readingScript:u,readingIdioms:f}=d.elements,x=e.querySelector("#esj-network-preferences"),{chapterConcurrency:S,imageConcurrency:j}=x.elements,A=e.querySelectorAll("[data-preference-fields]"),T=n.querySelector("#esj-export-mode-hint"),I=n.querySelector("[data-option-group]"),k=d.querySelector("#esj-reading-mode-hint"),b=d.querySelector("#esj-reading-scope-hint"),L=d.querySelector("[data-reading-modes]"),q=d.querySelector("[data-reading-options]"),U=n.querySelector("[data-save-status]"),D=e.querySelector("[data-reset-status]"),X=e.querySelector("[data-reset-preferences]"),G=e.querySelector(".esj-reset-dialog"),z=e.querySelector("[data-check-updates]"),ee=e.querySelector("[data-update-result]"),v=e.querySelector("[data-update-status]"),P=e.querySelector("[data-update-link]"),M=0,F,te,E=0,ke=0,R;function le(){let C=a.value==="original";I.disabled=o.value==="default",s.disabled=C,c.closest("[data-idioms-row]").hidden=s.value!=="opencc"||C,T.textContent=se[o.value+"Hint"][M],L.hidden=m.value!=="chapter",q.hidden=m.value==="default",b.textContent=se[m.value+"ScopeHint"][M],k.textContent=se[h.value==="override"?"readingOverrideHint":"readingAutoHint"][M]}function de(){U.textContent=se[F]?.[M]??"",D.textContent=se[te]?.[M]??""}async function pe(C,Y=!1){let ne=++ke;F=te=void 0,de();let oe=await Vt(C);if(ne!==ke)return;let g=oe==="temporary"?"saveFailed":oe==="local"?"saveLocal":void 0;Y?te=oe==="shared"?"resetDone":oe==="local"?"resetLocal":g:F=g,de()}function ue(C){U.textContent="",U=C.currentTarget.querySelector("[data-save-status]"),pe({embedSynopsis:r.checked,embedContents:i.checked,exportMode:o.value,script:a.value,engine:s.value,idioms:c.checked,hideComments:l.checked,hideSocialIcons:p.checked,readingScope:m.value,readingMode:h.value,readingScript:u.value,readingIdioms:f.checked,chapterConcurrency:Number(S.value),imageConcurrency:Number(j.value)}),le()}n.addEventListener("change",ue),d.addEventListener("change",ue),x.addEventListener("change",ue);function be(){v.textContent=R?.message[M]?.replace(/。/g,"")??"",P.href=Fe(M===1),P.hidden=R?.available!==!0,ee.hidden=!R}z.addEventListener("click",async()=>{z.disabled=!0,R={message:De},be(),R=await Ve(t),z.disabled=!1,be()});function Te(C){r.checked=C.embedSynopsis,i.checked=C.embedContents,o.value=C.exportMode,a.value=C.script,s.value=C.engine,c.checked=C.idioms,l.checked=C.hideComments,p.checked=C.hideSocialIcons,m.value=C.readingScope,h.value=C.readingMode,u.value=C.readingScript,f.checked=C.readingIdioms,S.value=C.chapterConcurrency,j.value=C.imageConcurrency,le()}X.addEventListener("click",()=>{G.showModal()}),G.addEventListener("submit",C=>{C.preventDefault(),G.open&&(G.close(),C.submitter?.value==="reset"&&(Te(N),pe(N,!0)))});async function Ne(){let C=++E;X.disabled=!0;for(let ne of A)ne.disabled=!0;let Y=await ae();if(C===E){Te(Y),X.disabled=!1;for(let ne of A)ne.disabled=!1}}return K(()=>{M=ie()==="zh-Hans"?1:0;for(let C of e.querySelectorAll("[data-label]"))C.textContent=se[C.dataset.label][M];for(let C of[S,j]){let Y=C.options[1];Y.textContent=`${Y.value}（${se.defaultMode[M]}）`}I.setAttribute("aria-label",se.exportPreferences[M]),le(),de(),be()}),{loadPreferences:Ne,closeResetDialog:()=>G.close()}}var Kt="#esj-helper-settings-view",w="esj-helper-settings-page",ve="esj-helper-settings-open",dt="esj-helper-compact-nav";function Se(){return new URL(Kt,location.href).href}function pt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function ro(e,t){if(!e)return null;[...e.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(c=>c.textContent.trim()==="站方公告")?.querySelector(":scope > span")?.style.removeProperty("font-size");let i=e.querySelectorAll(":scope > li.active"),o=document.createElement("li"),a=document.createElement("a"),s=document.createElement("span");return a.href=Se(),a.className="esj-helper-settings-link",t?(s.append(a),o.append(s),a.addEventListener("click",pt)):(a.append(s),o.append(a)),e.append(o),new MutationObserver(()=>{o.parentElement===e&&e.lastElementChild!==o&&e.append(o)}).observe(e,{childList:!0}),{item:o,link:a,label:t?a:s,activeItems:i}}function io(e){let t=e.closest(".navbar"),n=t.querySelector(".site-branding"),r=n?.querySelector('.menu-toggle[href="#mobile-menu"]'),i=t.querySelector(".toolbar");if(!r||!i)return;function o(){let{width:a,left:s,right:c}=e.getBoundingClientRect(),d=n.getBoundingClientRect().right-r.getBoundingClientRect().width,l=i.getBoundingClientRect().left;t.classList.toggle(dt,a>0&&(s<d+8||c>l-8))}if(typeof ResizeObserver=="function"){let a=new ResizeObserver(o);for(let s of[t,n,e,i])a.observe(s)}else window.addEventListener("resize",o);o()}function Yt(e,t,n){let r=[],i=document.createElement("main");i.id=w,i.hidden=!0,i.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,i.setAttribute("aria-labelledby","esj-helper-settings-title"),n.append(i);let o=document.createElement("style");o.textContent=`
    body.${ve} > .offcanvas-wrapper > :not(#${w}),
    body.${ve} > .navbar > .customizer,
    body.${ve} > .navbar > .customizer-backdrop,
    body.${ve} > .scroll-to-top-btn,
    body.${ve} > .scroll-to-end-btn,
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
    .navbar.${dt} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${dt} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link {
      text-transform: none;
      white-space: nowrap;
    }
  `,document.head.append(o);let a=i.querySelector("h1"),{loadPreferences:s,closeResetDialog:c}=Jt(i.querySelector(".esj-settings-panels"),e);K(()=>{let u=ie(),f=u==="zh-Hans";i.lang=u,a.textContent=f?"ESJ Helper 设置":"ESJ Helper 設定";for(let x of r)d(x);i.hidden||t.setViewTitle(a.textContent+" - ESJ Zone")});function d({link:u,label:f}){u.lang=i.lang,f.textContent=a.textContent}function l({item:u,link:f,activeItems:x}){let S=!i.hidden;u.classList.toggle("active",S);for(let j of x)j.classList.toggle("active",!S);S?f.setAttribute("aria-current","page"):f.removeAttribute("aria-current")}function p(){let u=location.hash===Kt;if(u!==!i.hidden){u||c(),document.body.classList.toggle(ve,u),i.hidden=!u;for(let f of r)l(f);u?(s(),t.setViewTitle(a.textContent+" - ESJ Zone"),pt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),a.focus({preventScroll:!0})):t.setViewTitle(void 0)}}document.addEventListener("click",u=>{if(i.hidden||u.defaultPrevented||u.button!==0||u.ctrlKey||u.metaKey||u.shiftKey||u.altKey)return;let f=u.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!f||f.hasAttribute("download")||f.target&&f.target!=="_self")return;let x=new URL(location.href);x.hash="",f.href===x.href&&(u.preventDefault(),history.pushState(history.state,"",f.href),p(),pt())}),window.addEventListener("hashchange",p),window.addEventListener("pageshow",u=>{u.persisted&&!i.hidden&&s(),p()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!i.hidden&&s()}),p();let m,h=!1;return{addNavigation(u,f){let x=ro(u,f);r.push(x),d(x),l(x),f?h=!0:m=u,h&&m&&io(m)},addFooterLink(u){let f=document.createElement("a");f.className="esj-footer-settings-link",f.href=Se(),f.textContent=`ESJ Helper V${Q}`,u.prepend(f,document.createElement("br"))}}}var Ce='"Maven Pro", Helvetica, Arial, sans-serif';function Qt(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${Ce} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function Zt(e,t,n){let r=document.createElement("span");r.className="esj-helper-update-dot",r.hidden=!0,r.setAttribute("role","img"),r.setAttribute("aria-label","有新版本"),n.appendChild(r);let i=document.createElement("style");i.textContent=`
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
    `,document.head.appendChild(i),t.classList.add("esj-helper-customizer");let o=document.createElement("p");o.className="esj-customizer-reading-hint",o.hidden=!0;let a=document.createElement("span");a.style.fontFamily=Ce,o.attachShadow({mode:"open"}).append(a);let s=document.createElement("div");s.id="esj-helper-settings";let c=s.attachShadow({mode:"open"});c.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${Ce}; }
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
      <p class="version">ESJ Helper V${Q}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(s);let d=c.getElementById("diagnostics"),l=c.getElementById("check-update"),p=c.getElementById("more-settings");p.href=Se();let m=l.querySelector(".update-label"),h=l.querySelector(".update-action-dot"),u=c.querySelector(".result"),f=u.querySelector("span"),x=u.querySelector("a"),S=[d,l],j,A=!1;e.subscribe(T);function T(){let b=e.hasUpdate(),L=s.lang==="zh-Hans",q=L?"检查更新":"檢查更新",U=L?"[发现新版本]":"[發現新版本]";m.textContent=b?q+U:q,r.hidden=h.hidden=!b}function I(){let b=ie(),L=b==="zh-Hans";s.lang=o.lang=b,d.textContent=L?"诊断":"診斷",p.textContent=ye.moreSettings[Number(L)],a.textContent=L?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",T(),j&&(f.textContent=j(L)),x.href=Fe(L),x.hidden=!A}async function k(b,L){A=!1,j=b,S.forEach(q=>{q.disabled=!0}),u.hidden=!1,I();try{j=await L()}finally{I(),S.forEach(q=>{q.disabled=!1})}}return d.addEventListener("click",()=>k(b=>b?"正在诊断…":"正在診斷…",async()=>{let b=await Pe().then(()=>!0,()=>!1);return L=>L?`网页注入已加载
OpenCC依赖库${b?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${b?"已載入":"載入失敗"}`})),l.addEventListener("click",()=>k(b=>De[Number(b)],async()=>{let{message:b,available:L}=await Ve(e);return A=L===!0,q=>b[Number(q)]})),K(I),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(b){b.after(o)},setReadingScope(b){o.hidden=b==="default"},finishLayout(){s.nextElementSibling&&t.append(s)}}}function en(e){let t=document.createElement("style");t.textContent=`
    #esj-download-trigger.btn { color: #fff; background-color: #4f755d; border-color: #4f755d; }
    #esj-download-trigger.btn:hover { background-color: #40614d; border-color: #40614d; }
    #esj-download-trigger.btn:focus-visible { outline: 2px solid #4f755d; outline-offset: 3px; }
    @media (max-width: 400px) {
      #esj-download-trigger.btn { padding-inline: 12px; }
    }
  `,(document.head||document.documentElement).appendChild(t);let n=document.createElement("button");n.id="esj-download-trigger",n.type="button",n.className="btn btn-success m-b-10",n.setAttribute("aria-haspopup","dialog"),n.innerHTML='<i class="icon-download" aria-hidden="true"></i> <span></span>';let r=n.querySelector("span");e.appendChild(n);let i=document.createElement("div");i.id="esj-download-panel";let o=i.attachShadow({mode:"open"});o.innerHTML=`
    <style>
      dialog, *, *::before, *::after { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: min(420px, calc(100% - 28px));
        max-height: calc(100% - 28px); max-height: calc(100dvh - 28px);
        margin: auto; padding: clamp(16px, 5vw, 24px); border: 1px solid #e3e3e3; border-radius: 16px;
        background: #fff; color: #242424; font: inherit; font-family: ${Ce};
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
    </dialog>`,document.body.appendChild(i);let a=o.querySelector("dialog"),s=o.querySelector("#esj-dialog-title"),c=a.querySelector("form"),d=a.querySelector("fieldset"),l=a.querySelector(".esj-close"),p=a.querySelector(".esj-more-settings"),m=c.elements.namedItem("title"),h=c.elements.namedItem("author"),u=a.querySelector("#esj-range-hint"),f=a.querySelector("#esj-range-preview"),x=a.querySelector(".esj-status"),S=c.elements.namedItem("start"),j=c.elements.namedItem("end"),A=c.elements.namedItem("script"),T=c.elements.namedItem("engine"),I=c.querySelector(".esj-engine"),k=c.elements.namedItem("idioms"),b=A.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:o,dialog:a,dialogTitle:s,form:c,fields:d,close:l,moreSettings:p,titleInput:m,authorInput:h,rangeHint:u,rangePreview:f,status:x,from:S,to:j,scriptOption:A,engineOptions:T,enginePanel:I,idiomsOption:k,originalOption:b}}var ao=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function ft(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,o=Array.from(e.querySelectorAll("ul.book-detail > li")).map(s=>s.textContent.replace(/\s+/g," ").trim()).find(s=>r.test(s))?.replace(r,"")||"",a=e.querySelector("#details .description");return{title:n,author:o,synopsis:a}}function Xe(e=document,t=new Map){let n=[],r=[],i=e.getElementById("chapterList");if(!i)return{chapters:n,extras:r};let o=new Map;function a(c){if(!c||!i.contains(c))return[];if(!o.has(c)){let d=a(c.parentElement.closest("details")),l=c.querySelector(":scope > summary")?.textContent.trim();o.set(c,l?[...d,{title:l}]:d)}return o.get(c)}let s=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return i.querySelectorAll('a[href*="/forum/"]').forEach((c,d)=>{let l;try{l=new URL(c.getAttribute("href"),location.href)}catch{return}l.hash="";let p=ao.has(l.hostname)&&["https:","http:"].includes(l.protocol)?location.origin+l.pathname+l.search:l.href,m=t.get(p),h=m?.title||(c.textContent.trim()||c.getAttribute("data-title")||"").trim();if(!h)return;let u=m?.sections??a(c.closest("details")),f={title:h,url:p,sections:u,position:d};(s.test(h)?r:n).push(f)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var ut;function tn(){return ut||(ut=_(location.href,{credentials:"same-origin"},6e3,e=>e.text()).then(e=>{let t=new DOMParser().parseFromString(e,"text/html"),{chapters:n,extras:r}=Xe(t);if(!(n.length||r.length)||!t.querySelector(".book-detail h2"))throw new Error("Original book details unavailable");return{book:ft(t),chapters:new Map([...n,...r].map(i=>[i.url,i]))}}).catch(()=>(ut=void 0,null))),ut}function nn(e,t,n){let r=e.chapters.slice(t.start-1,t.end),o=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...o,...r];return n==="epub"&&o.length&&a.some(s=>s.sections.length)&&a.sort((s,c)=>s.position-c.position),{selection:a,chapterCount:r.length,extraCount:o.length}}var gt;function on(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}async function so(){let e=await _(new URL("/assets/js/chinese_convert.js",location.origin),{credentials:"same-origin"},2e4,r=>r.text()),t=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2],n=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2];if(!t||t.length!==n?.length)throw new Error("無法讀取站內簡繁字表");return{simplified:on(n,t),traditional:on(t,n)}}function je(){return gt||(gt=so().catch(e=>{throw gt=void 0,e})),gt}async function rn(e){let t=typeof unsafeWindow>"u"?window:unsafeWindow,n=e==="simplified"?t.Simplified:t.Traditionalized;if(typeof n=="function")return i=>n.call(t,i);let r=(await je())[e];return i=>Array.from(i,o=>r.get(o)??o).join("")}async function an(e,t,n,r){if(e==="original")return null;try{return t==="opencc"?await $e(e,n):await rn(e)}catch{throw new Error(r)}}function co(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return n?(n.querySelectorAll("script, style, noscript").forEach(r=>r.remove()),sn(n.textContent,t)):"originalUnknown"}function sn(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let i=0,o=0;for(let c of new Set(n)){let d=t.simplified.get(c)||c,l=t.traditional.get(c)||c;d===c&&l!==c&&i++,l===c&&d!==c&&o++}let a=Math.max(i,o),s=Math.min(i,o);return s>=3&&s*4>=a?"originalMixed":a<3||a<s*3?"originalUnknown":i>o?"originalSimplified":"originalTraditional"}async function cn(e){try{return sn(e,await je())}catch{return"originalUnknown"}}var Ge=new Map;async function ln(e,t){try{let n=await je(),r=await Promise.all(e.map(({url:o})=>{if(new URL(o).origin!==location.origin)return"originalUnknown";if(!Ge.has(o)){let a=t(()=>_(o,{credentials:"same-origin"},6e3,s=>s.text())).then(s=>co(s,n)).catch(()=>(Ge.delete(o),"originalUnknown"));Ge.set(o,a)}return Ge.get(o)})),i=new Set(r.filter(o=>o!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function We(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return i=>new Promise((o,a)=>{t.push(async()=>{try{o(await i())}catch(s){a(s)}finally{n--,r()}}),r()})}function Ie(e,t,n,r){let i=0;return r(i,e.length),Promise.all(e.map(o=>t(async()=>{let a=await n(o);return r(++i,e.length),a})))}var dn=3;async function Je(e){for(let t=0;t<dn;t++)try{return await _(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===dn-1)throw n;await ze(1500*(t+1))}}function Ke(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function lo(e){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!n)return null;let r=[];return n.querySelectorAll("p").forEach(i=>{let o=i.cloneNode(!0);o.querySelectorAll("br").forEach(s=>s.replaceWith(`
`)),o.querySelectorAll("img").forEach(s=>s.replaceWith("[图]"));let a=o.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();r.push(a)}),r.join(`

`).replace(/\n{3,}/g,`

`).trim()}async function pn(e,t,n,r,i,o,a){let s=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),c=0,l=(await Ie(e,a,async p=>{let m=i?i(p.title):p.title;try{let h=await Je(p),u=lo(h);if(u===null)throw new Error("未找到正文");return m+`

`+(i?i(u):u)}catch(h){return c++,m+`

[抓取失败: `+(h&&h.message)+" "+p.url+"]"}},o)).filter(Boolean).join(`


`);return Ke(t.title+".txt",new Blob(["\uFEFF"+s+`

`+l],{type:"text/plain;charset=utf-8"})),{failedChapters:c}}function po(e,t){let n=[[0,0]],r=0,i=e.length,o=t.length;for(;r<i&&r<o&&e[r]===t[r];)r++;for(r&&n.push([r,r]);i>r&&o>r&&e[i-1]===t[o-1];)i--,o--;let a=o-r+1,s=i-r+1;if(a>1&&s>1&&a*s<=32768){let c=new Uint16Array(a*s);for(let d=s-2;d>=0;d--)for(let l=a-2;l>=0;l--){let p=d*a+l;c[p]=e[r+d]===t[r+l]?c[p+a+1]+1:Math.max(c[p+1],c[p+a])}for(let d=0,l=0;d<s-1&&l<a-1;){let p=d*a+l;e[r+d]===t[r+l]?n.push([r+ ++d,r+ ++l]):c[p+1]>c[p+a]?l++:d++}}return n.push([i,o],[e.length,t.length]),n}function mt(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),r=n.flat(),i=Array.from(t(e.join(""))),o=r.length===i.length?[[0,0],[r.length,i.length]]:po(r,i),a=0,s=0,c=0;return n.map((d,l)=>{for(a+=d.length;c+1<o.length-1&&a>=o[c+1][0];)c++;let[p,m]=o[c],[h,u]=o[c+1],f=l===e.length-1||h===p?u:m+Math.round((a-p)*(u-m)/(h-p)),x=i.slice(s,f).join("");return s=f,x})}function he(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',i=t?`${r},${t}`:r,o=[],a=[];function s(){a.length&&o.push(a),a=[]}function c(d){for(let l of d.childNodes)l.nodeType===Node.TEXT_NODE?a.push(l):l.nodeType===Node.ELEMENT_NODE&&(l.matches(i)?s():l.matches(n)?c(l):(s(),c(l),s()))}return e.matches(i)||c(e),s(),o}function Ye(e,t){for(let n of he(e)){let r=mt(n.map(i=>i.data),t);n.forEach((i,o)=>{i.data=r[o]})}}var un=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,uo="http://www.w3.org/2000/xmlns/";function bt(e){for(let i of e.querySelectorAll("*")){if(!un.test(i.localName)){i.replaceWith(...i.childNodes);continue}for(let o of Array.from(i.attributes))(!un.test(o.localName)||o.name==="xmlns"||o.namespaceURI===uo)&&i.removeAttributeNode(o)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let i=n.nextNode();i;){let o=n.nextNode();i.remove(),i=o}for(let i of e.querySelectorAll("hr"))if(i.parentElement.matches("em,strong,b,i,s,span,a,p")){let o=t.createElement("span");o.setAttribute("role","separator"),o.style.cssText="display:block;border-top:1px solid",i.replaceWith(o)}fn(e);let r=t.createElement("div");for(r.className="chapter";e.firstChild;)r.appendChild(e.firstChild);return new XMLSerializer().serializeToString(r).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function fn(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(fn(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function gn(e,t,n,r){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return o?xt(o,t,n,r):null}function xt(e,t,n,r,i=!1){let o=e.ownerDocument;e.querySelectorAll("script,style").forEach(s=>s.remove()),r&&Ye(e,r);let a=[];return e.querySelectorAll("img").forEach(s=>{let c=s.closest("picture")||s,d=s.getAttribute("src")||s.getAttribute("data-src")||s.getAttribute("data-original");if(!d){c.remove();return}let l;try{l=new URL(d,location.href).href}catch{c.remove();return}let p=n[l]||(n[l]="img"+ ++t.n);a.push({url:l,id:p});let m=o.createElement("img");if(m.setAttribute("src","images/"+p),m.setAttribute("alt",s.getAttribute("alt")??""),i)for(let h of["style","width","height"])s.hasAttribute(h)&&m.setAttribute(h,s.getAttribute(h));c.replaceWith(m)}),{html:bt(e),images:a}}var fo=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),go=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),ho=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),mo={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function hn(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function bo(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let i=Number(e.getAttribute("size"));i>=1&&i<=7&&Number.isInteger(i)&&(n.fontSize=`${[10,13,16,18,24,32,48][i-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let i of ho){let o=e.style.getPropertyValue(i);o&&!/\b(?:url|var)\s*\(/i.test(o)&&n.setProperty(i,o)}}function yt(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let r=go.get(e.localName)??e.localName;if(!fo.has(r)){for(let o of e.childNodes)yt(o,t);return}let i=n.createElement(r);bo(e,i);for(let o of["lang","dir"])e.hasAttribute(o)&&i.setAttribute(o,e.getAttribute(o));if(r==="a"){let o=hn(e.getAttribute("href"),["http:","https:","mailto:"]);o&&i.setAttribute("href",o)}if(r==="img"){let o=["data-original","data-src","src"].map(a=>hn(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!o)return;i.setAttribute("src",o),i.setAttribute("alt",e.getAttribute("alt")??"")}for(let o of mo[r]??[]){let a=e.getAttribute(o);/^\d+$/.test(a)&&i.setAttribute(o,a)}for(let o of e.childNodes)yt(o,i);t.append(i)}function mn(e,t,n,r){if(!e)return null;let i=document.implementation.createHTMLDocument();return yt(e,i.body),!i.body.textContent.replace(/[\s\u200b]/g,"")&&!i.body.querySelector("img")?null:xt(i.body,t,n,r,!0)}var ce={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},wt={id:"cover-page",href:"cover.xhtml",title:"封面"},Ze={id:"contents",href:"contents.xhtml"},vt={id:"synopsis",href:"synopsis.xhtml"},Qe={id:"navigation",href:"navigation.xhtml"};function St(e,t,n,{navigationDocument:r=!1}={}){function i(d){return"<ol>"+d.map(l=>`<li><a href="${H(l.href)}">${H(l.title)}</a>`+(l.children?i(l.children):"")+"</li>").join("")+"</ol>"}let o=r?e:e.filter(d=>d.id!==Ze.id),a=`<h1>${H(t)}</h1>${i(o)}`,s=r?`<nav epub:type="toc">${a}</nav>`:a,c=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${H(n)}">
<head><title>${H(t)}</title>${c}</head>
<body>${s}</body>
</html>`}function bn(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Ct(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${H(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${H(e)}</h1>
${t}
</body>
</html>`}function xn(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${ce.href}" alt="${H(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function yn(e,t,n,r,i){let o=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Qe.id}" href="${Qe.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(l=>`<item id="${l.id}" href="${l.href}" media-type="application/xhtml+xml"/>`),...r.map(l=>`<item id="${l.id}" href="${l.href}" media-type="${l.type}"${l.id===ce.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(l=>`<itemref idref="${l.id}"/>`).join(`
    `),s=t.author?`
    <dc:creator id="creator">${H(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",c=i?`
    <meta name="cover" content="${ce.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${H(t.title)}</dc:title>${s}
    <dc:language>${t.language}</dc:language>
    <dc:identifier id="uid">${H(e)}</dc:identifier>${c}
  </metadata>
  <manifest>
    ${o}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function wn(e,t){let n=[];for(let r of e){let i=n;for(let o of r.sections||[]){let a=i[i.length-1];if(a?.section!==o){let s=t?t(o.title):o.title;a={section:o,title:s,href:r.href,children:[]},i.push(a)}i=a.children}i.push(r)}return n}function vn(e,t,n){let r=new Map,i=0,o=1;function a(c,d){o=Math.max(o,d),r.has(c.href)||r.set(c.href,r.size+1);let l="nc"+ ++i,p="  ".repeat(d+1),m=c.children?.map(h=>a(h,d+1)).join("")||"";return`${p}<navPoint id="${l}" playOrder="${r.get(c.href)}">
${p}  <navLabel><text>${H(c.title)}</text></navLabel>
${p}  <content src="${H(c.href)}"/>
${m}${p}</navPoint>
`}let s=n.map(c=>a(c,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${H(e)}"/>
    <meta name="dtb:depth" content="${o}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${H(t)}</text></docTitle>
  <navMap>
${s}  </navMap>
</ncx>`}function H(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var Sn=15e3,xo=56e5,Cn=8e3,Ee={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},jn={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function En(e){try{return await _(e,{credentials:"omit"},Sn,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return ot(n.href,Sn)}}function yo(){let e=new Set;function t(r){if(!r?.trim())return;let i;try{i=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(i.protocol)||i.username||i.password)return;let o=i.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(o)||(i.hash="",e.add(i.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(i=>t(i.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let i=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(i)&&n(r)}),e}async function wo(e){let t=new URL(e).origin===location.origin;try{return await _(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},Cn,n=>n.blob())}catch(n){if(t)throw n;return ot(e,Cn)}}async function kn(e,t,n,r){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,r);try{let o=t===Ee.jpg,a=i.getContext("2d",{alpha:!o});o&&(a.fillStyle="#fff",a.fillRect(0,0,i.width,i.height)),a.drawImage(e,0,0,i.width,i.height);let s=await new Promise(c=>i.toBlob(c,t,.92));if(!s||s.type!==t)throw new Error("无法生成 EPUB 图片");return s}finally{i.width=i.height=1}}async function Tn(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),r=Object.keys(jn).find(a=>jn[a].every((s,c)=>n[c]===s));if(!r&&(e.type===Ee.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=r?e.slice(0,e.size,Ee[r]):e,o=await createImageBitmap(i);try{let a=Math.min(1,Math.sqrt(xo/(o.width*o.height)));if(r&&a===1)return{blob:e,extension:r};let s=r==="jpg"?"jpg":"png",c=Math.floor(o.width*a),d=Math.floor(o.height*a);return{blob:await kn(o,Ee[s],c,d),extension:s}}finally{o.close()}}async function vo(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),r=await kn(t,ce.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await r.arrayBuffer())}finally{t.close()}}async function Ln(){let e=yo();for(let t of e)try{return{data:await vo(await wo(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var So=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let r=0;r<8;r++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function Co(e){let t=4294967295;for(let n=0;n<e.length;n++)t=So[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function jo(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var J=new TextEncoder;function O(e,t){e.push(t&255,t>>>8&255)}function V(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var et=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],r=0,[i,o]=jo();for(let d of this.entries){let l=J.encode(d.name),p=Co(d.data),m=d.data.length,h=[];V(h,67324752),O(h,20),O(h,2048),O(h,0),O(h,i),O(h,o),V(h,p),V(h,m),V(h,m),O(h,l.length),O(h,0),t.push(new Uint8Array(h),l,d.data),V(n,33639248),O(n,20),O(n,20),O(n,2048),O(n,0),O(n,i),O(n,o),V(n,p),V(n,m),V(n,m),O(n,l.length),O(n,0),O(n,0),O(n,0),O(n,0),V(n,0),V(n,r);for(let u=0;u<l.length;u++)n.push(l[u]);r+=30+l.length+m}let a=n.length,s=r;t.push(new Uint8Array(n));let c=[];return V(c,101010256),O(c,0),O(c,0),O(c,this.entries.length),O(c,this.entries.length),V(c,a),V(c,s),O(c,0),t.push(new Uint8Array(c)),new Blob(t,{type:"application/epub+zip"})}};function Mn({html:e,images:t},n){if(!t?.length)return e;let i=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return i.querySelectorAll("img").forEach(o=>{let a=o.getAttribute("src")||"";if(!a.startsWith("images/"))return;let s=n.get(a.slice(7));s?o.setAttribute("src",s.href):o.replaceWith("[图片下载失败]")}),bt(i)}async function Pn(e,t,n,r,{contentsLanguage:i,embedContents:o,synopsis:a,runChapterTask:s,imageConcurrency:c}){let d=We(()=>c),l=d(Ln),p={n:0},m={},h=mn(a,p,m,n),u=[...h?.images??[]],f=0,x=await Ie(e,s,async v=>{let P=n?n(v.title):v.title;try{let M=await Je(v),F=gn(M,p,m,n);if(F===null)throw new Error("未找到正文");return F.images.forEach(te=>u.push(te)),{title:P,...F}}catch(M){return f++,{title:P,html:'<div class="chapter"><p>[抓取失败: '+H(M&&M.message)+" "+H(v.url)+"]</p></div>"}}},r),S=[],j=new Set;u.forEach(v=>{j.has(v.url)||(j.add(v.url),S.push(v))});let T=(await Ie(S,d,async v=>{try{let{blob:P,extension:M}=await Tn(await En(v.url),v.url),F=`images/${v.id}.${M}`;return{id:v.id,href:F,type:Ee[M],data:new Uint8Array(await P.arrayBuffer())}}catch{}},(v,P)=>{P&&r(v,P,"images")})).filter(Boolean),I=new Map(T.map(v=>[v.id,v]));r(0,0,"cover");let k=await l;r(0,0,"packing"),await ze(0);let b=new et;b.add("mimetype",J.encode("application/epub+zip")),b.add("META-INF/container.xml",J.encode(bn()));let L="esj-"+Date.now();k.data&&(b.add("OEBPS/"+ce.href,k.data),b.add("OEBPS/"+wt.href,J.encode(xn(t.title)))),T.forEach(v=>b.add("OEBPS/"+v.href,v.data));let q=[];x.forEach((v,P)=>{let M="chapter"+(P+1)+".xhtml";b.add("OEBPS/"+M,J.encode(Ct(v.title,Mn(v,I)))),q.push({id:"chapter"+(P+1),href:M,title:v.title,sections:e[P].sections})});let U=k.data?[wt]:[],D=await i==="zh-Hant",X=D?"目錄":"目录";if(h){let v=D?"簡介":"简介";U.push({...vt,title:v}),b.add("OEBPS/"+vt.href,J.encode(Ct(v,Mn(h,I))))}o&&U.push({...Ze,title:X}),U.push(...q);let G=k.data?[ce,...T]:T,z=wn(U,n);o&&b.add("OEBPS/"+Ze.href,J.encode(St(z,X,t.language))),b.add("OEBPS/"+Qe.href,J.encode(St(z,X,t.language,{navigationDocument:!0}))),b.add("OEBPS/toc.ncx",J.encode(vn(L,t.title,z))),b.add("OEBPS/package.opf",J.encode(yn(L,t,U,G,!!k.data)));let ee=b.generate();return Ke(t.title+".epub",ee),{images:T.length,coverStatus:k.status,failedChapters:f,failedImages:S.length-T.length}}var Eo={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},$n={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function On(e,t){let{trigger:n,triggerLabel:r,root:i,dialog:o,dialogTitle:a,form:s,fields:c,close:d,moreSettings:l,titleInput:p,authorInput:m,rangeHint:h,rangePreview:u,status:f,from:x,to:S,scriptOption:j,engineOptions:A,enginePanel:T,idiomsOption:I,originalOption:k}=en(e),b,L,q,U,D=0,X=0,G,z=N,ee,v=!1,P,M=()=>"",F=We(()=>z.chapterConcurrency);function te(g){g.preventDefault(),g.returnValue=!0}function E(g,...y){return ye[g][P==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,($,B)=>y[B])}function ke(){if(P=ie(),r.textContent!==E("download")&&(r.textContent=E("download")),n.lang=P,o.lang!==P){o.lang=P;for(let g of o.querySelectorAll("[data-text]"))g.textContent=E(g.dataset.text);for(let g of o.querySelectorAll("[data-aria]"))g.setAttribute("aria-label",E(g.dataset.aria));m.placeholder=E(m.dataset.placeholder),o.open&&(de(),f.textContent=M())}}K(ke);function R(g=()=>"",y=!1){M=g,f.textContent=g(),f.toggleAttribute("data-error",y)}function le(){let g=x.valueAsNumber,y=S.valueAsNumber;return!Number.isInteger(g)||!Number.isInteger(y)||g<1||g>y||y>b.chapters.length?null:{start:g,end:y}}function de(){let g=b.chapters.length,y=le(),B=y?.start===1&&y.end===g&&b.extras.length?E("extras",b.extras.length):"";if(h.textContent=E("range",g)+B,u.textContent="",!y)return;let W=b.chapters[y.start-1].title,re=b.chapters[y.end-1].title;u.textContent=y.start===y.end?`「${W}」`:`「${W}」至「${re}」`}function pe(g){k.dataset.text=g,k.textContent=E(g)}function ue({start:g,end:y}){let $=new Set([g-1,Math.floor((g+y)/2)-1,y-1]);return ln(Array.from($,B=>b.chapters[B]),F)}function be(){clearTimeout(G);let g=++X,y=le();if(!y){pe("original");return}pe("originalPending"),G=setTimeout(async()=>{let $=await ue(y);!o.open||g!==X||(pe($),!v&&Y($)&&oe())},250)}function Te(g){let y=b.chapters.length;x.max=S.max=String(y||1),x.value=y?"1":"",S.value=y?String(y):"",c.disabled=!y,p.value=q=U=g.title,m.value=g.author,L=g.synopsis,de()}function Ne(){T.hidden=j.value==="original",I.closest("label").hidden=A.value!=="opencc"}function C({script:g,engine:y,idioms:$}){let B=j.value!==g||A.value!==y||I.checked!==$;return j.value=g,A.value=y,I.checked=$,Ne(),B}function Y(g){if(z.exportMode!=="auto"||ee)return!1;let y=$n[g];return C(y&&y!==P?z:N)}function ne(){let g=A.value;return an(j.value,g,I.checked,E(g==="opencc"?"noOpenCC":"noConverter"))}n.addEventListener("click",async()=>{let g=++D;if(await t,D!==g)return;ke(),b=Xe(),s.reset(),ee=!1,C(N),Te(ft());let y=b.chapters.length,$=y&&fe()!=="0";if(c.disabled=!0,R(y?$?()=>E("loadingOriginal"):void 0:()=>E("noChapters"),!y),o.showModal(),i.activeElement!==a&&a.focus({preventScroll:!0}),!y)return;let[B,W]=await Promise.all([ae(),$?tn():null]);if(!(!o.open||D!==g)){if(z=B,C(z.exportMode==="override"?z:N),$){let re=!W||[...b.chapters,...b.extras].some(Le=>!W.chapters.has(Le.url));W&&(b=Xe(document,W.chapters),Te(W.book)),R(re?()=>E("originalUnavailable"):void 0)}c.disabled=!b.chapters.length,z.exportMode==="override"&&j.value!=="original"&&oe(),be()}}),d.addEventListener("click",()=>o.close()),l.href=Se(),l.addEventListener("click",g=>{if(v){g.preventDefault();return}!g.defaultPrevented&&g.button===0&&!g.ctrlKey&&!g.metaKey&&!g.shiftKey&&!g.altKey&&o.close()}),o.addEventListener("cancel",g=>{v&&g.preventDefault()}),o.addEventListener("close",()=>{o.open||(clearTimeout(G),X++)});for(let g of[x,S])g.addEventListener("input",()=>{de(),be(),R()});for(let g of[p,m])g.addEventListener("input",()=>R());async function oe(){Ne();let g=++D,y=j.value!=="original"&&A.value==="opencc"&&!Ut();R(y?()=>E("loadingOpenCC"):void 0);try{let $=await ne();if(!o.open||v||g!==D)return;p.value!==U&&(q=p.value),p.value=U=$?$(q):q,R()}catch($){o.open&&!v&&g===D&&R(()=>$.message,!0)}}s.addEventListener("change",g=>{["script","engine","idioms"].includes(g.target.name)&&(ee=!0,oe())}),s.addEventListener("submit",async g=>{if(g.preventDefault(),v||c.disabled||!b.chapters.length)return;let y=(p.value===U?q:p.value).trim();if(!y){R(()=>E("missingTitle"),!0),p.focus();return}let $=le();if(!$){R(()=>E("invalidRange",b.chapters.length),!0);return}v=!0,D++,c.disabled=!0,d.disabled=!0,l.setAttribute("aria-disabled","true"),R(()=>E("preparing")),window.addEventListener("beforeunload",te);try{let B;z.exportMode==="auto"&&!ee&&(R(()=>E("detectingPreferences")),B=await ue($),pe(B),Y(B),R(()=>E("preparing")));let W=j.value,re=await ne(),Le={title:re?re(y):y,author:m.value.trim(),language:Eo[W]},Mt=(nt,Gn,Wn="chapterProgress")=>R(()=>E(Wn,nt,Gn)),Me=g.submitter?.value==="txt",{selection:Pt,chapterCount:Dn,extraCount:Fn}=nn(b,$,Me?"txt":"epub"),Vn=P,Xn=!Me&&W==="original"?Promise.resolve(B??ue($)).then(nt=>$n[nt]??Vn):Le.language,xe=Me?await pn(Pt,Le,Dn,Fn,re,Mt,F):await Pn(Pt,Le,re,Mt,{contentsLanguage:Xn,embedContents:z.embedContents,synopsis:z.embedSynopsis?L:null,runChapterTask:F,imageConcurrency:z.imageConcurrency});R(()=>[Me?E("doneTxt"):E("doneEpub",xe.images),!Me&&E(xe.coverStatus),xe.failedChapters&&E("failedChapters",xe.failedChapters),xe.failedImages&&E("failedImages",xe.failedImages)].filter(Boolean).join(" "))}catch(B){R(()=>E("exportError",B.message),!0)}finally{window.removeEventListener("beforeunload",te),c.disabled=!1,d.disabled=!1,l.removeAttribute("aria-disabled"),v=!1}})}var An=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link"].join(","),In=/\p{Script=Han}/u;async function Nn(e,t){if(t!=="1"&&t!=="2")return;let[n,r]=await Promise.all([e(),je()]),i=t==="1"?r.simplified:r.traditional,o=new Map;for(let a of he(n.body,An)){let s=a.map(l=>l.data);if(!s.some(l=>In.test(l)))continue;let c=s.map(l=>Array.from(l,p=>i.get(p)??p).join("")),d=JSON.stringify(c);o.has(d)?JSON.stringify(o.get(d))!==JSON.stringify(s)&&o.set(d,null):o.set(d,s)}return o}function qn(e,t,n){let r=[];for(let i of he(e,An)){let o=i.map(c=>c.data);if(!o.some(c=>In.test(c)))continue;let a=n?.get(JSON.stringify(o))??o,s=mt(a,t);for(let[c,d]of i.entries())d.data!==s[c]&&r.push({node:d,before:d.data,after:s[c]})}return r}var Rn=".offcanvas-wrapper .forum-content",tt=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function jt(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Et(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function ko(){let e=jt();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${tt}`)].some(t=>Et(t,e)))}async function To(){let e=new URL(location.pathname+location.search,location.origin);return _(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")})}function Lo(e,t,n){let r=n?t.cloneNode(!0):t;n&&Ye(r,n);let i=he(e),o=he(r);if(i.length!==o.length)throw new Error("Chapter text structure changed");let a=[];for(let[s,c]of i.entries()){let d=o[s];if(c.length!==d.length)throw new Error("Chapter text structure changed");for(let[l,p]of c.entries()){let m=d[l];if(p.parentElement.localName!==m.parentElement.localName)throw new Error("Chapter text structure changed");p.data!==m.data&&a.push({node:p,before:p.data,after:m.data})}}return a}function Un(e,t){let n=N,r,i,o,a,s=0,c=[];function d(){for(let{node:f,before:x,after:S}of c)f.data===S&&(f.data=x);c=[]}function l(){return i||(i=To().catch(f=>{throw i=void 0,f})),i}function p(){return o||(o=fe()==="0"?Promise.resolve(r.cloneNode(!0)):l().then(f=>{let x=f.querySelector(Rn);if(!x||x.querySelector("#oops"))throw new Error("Original chapter unavailable");return x}).catch(f=>{throw o=void 0,f})),o}async function m(){let{readingScope:f,readingMode:x,readingScript:S,readingIdioms:j}=n,A=fe(),T=`${f}:${x}:${S}:${A}:${j}`;if(a===T)return;a=T;let I=++s;if(d(),f!=="site"&&e.setConverter(void 0),!(f==="default"||f==="chapter"&&!r?.isConnected))try{if(f==="site"){let[k,b]=await Promise.all([$e(S,j),Nn(l,A).catch(()=>{})]);if(I!==s)return;c=qn(document.body,k,b),e.setConverter(k)}else{let k=r,b=await p();if(I!==s)return;let L=!0;if(x==="auto"){let U=await cn(b.textContent);if(I!==s||!["originalSimplified","originalTraditional"].includes(U))return;L=(U==="originalSimplified"?"simplified":"traditional")!==S}let q=L?await $e(S,j):null;if(I!==s||!k.isConnected)return;c=Lo(k,b,q)}for(let{node:k,after:b}of c)k.data=b}catch(k){if(I!==s)return;a=void 0,e.setConverter(void 0),console.warn("ESJ Helper: online reading conversion unavailable",k)}}async function h(){n=await ae(),t?.(n.readingScope),u()}function u(){let x=ko()?document.querySelector(Rn):null,S=x?.querySelector("#oops")?null:x;S!==r&&(r=S,o=void 0,a=void 0),m()}return document.addEventListener("click",f=>{!f.target.closest?.(".customizer-text-switch > .trans[data-encode]")||n.readingScope==="default"||(s++,a=void 0,d(),setTimeout(m,0))},!0),K(m),Xt(h),window.addEventListener("pageshow",h),document.addEventListener("visibilitychange",()=>{document.hidden||h()}),h(),u}function zn(){let e=document.title,t=e,n,r;function i(){document.title!==t&&(e=document.title);let o=n??e;try{n===void 0&&r&&(o=r(e))}catch{}t=o,document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&i()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(o){n=o,i()},setConverter(o){r=o,i()}}}var Mo=2e3,kt=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Po=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],$o=Po.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),Tt=`a:is(${$o.join(",")}, [href^="mqqapi:" i])`;function Hn(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${kt} > :is(.discord, .qq, ${Tt}),
    ${kt} > * > ${Tt}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${kt} > :has(> ${Tt}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:s}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",s)}let n=Ft();t(n);let r=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(N),Math.min(Mo,n.expiresAt-Date.now())):void 0,i=0;async function o(){let a=++i,s=await ae();a===i&&(clearTimeout(r),t(s))}Gt(a=>{i++,clearTimeout(r),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&o()}),document.addEventListener("visibilitychange",()=>{document.hidden||o()}),o()}function Lt(e,t){let n=e();if(n){t(n);return}let r=new MutationObserver(()=>{let o=e();o&&(r.disconnect(),t(o))}),i=document.documentElement;r.observe(i||document,{childList:!0,subtree:!i})}function _n(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var Bn=5e3;function me(e,t){let n=new Map(t),r,i=new MutationObserver(l=>{for(let{addedNodes:p}of l)for(let m of p)if(!(m.nodeType!==Node.ELEMENT_NODE||!e.contains(m))&&(a(h=>m.matches(h)?m:m.querySelector(h)),!n.size))return});function o(){i.disconnect(),clearTimeout(r)}function a(l){for(let[p,m]of n){let h=l(p);h&&(n.delete(p),m(h))}n.size||(o(),document.removeEventListener("DOMContentLoaded",c),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",o))}function s(){a(l=>e.querySelector(l))}function c(){clearTimeout(r),s(),n.size&&(r=setTimeout(o,Bn))}function d(l){l.persisted&&(i.observe(e,{childList:!0,subtree:!0}),c())}s(),n.size&&(i.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",o),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",c,{once:!0}):r=setTimeout(o,Bn))}function Oo(){if(!Qt())return;Hn();let e=qt(),t=zn(),n=location.pathname.startsWith("/detail/"),r=jt(),i=new Promise(_n),o,a,s,c,d="default",l;function p(){!o||!a||(s=Zt(e,o,a),s.setReadingScope(d),c&&s.attachReadingHint(c))}function m(h){me(h,[[".customizer-body",u=>{o=u,p()}],[".customizer-toggle",u=>{a=u,p()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",u=>{c=u.parentElement,Ot(c),s?.attachReadingHint(c)}]])}Lt(()=>document.body,h=>{let u=[[".customizer",m]];n&&u.push([".book-detail .sp-buttons",f=>{l=f,On(f,i),Pe().catch(()=>{})}]),(n||r)&&u.push(["body > .offcanvas-wrapper",f=>{let x=n?".book-detail":`${tt}[href*="${r}"]`;me(f,[[x,S=>{(n||Et(S,r))&&f.classList.add("esj-novel-comments")}]])}]),me(h,u),i.then(()=>{At(),s?.finishLayout();let f=document.getElementById("esj-download-trigger");f?.nextElementSibling&&l.append(f),me(h,[["body > .offcanvas-wrapper",x=>{let S=Yt(e,t,x),j=Un(t,T=>{d=T,s?.setReadingScope(T)});me(h,[["#mobile-menu .offcanvas-menu > ul.menu",T=>S.addNavigation(T,!0)],[".navbar .site-menu > ul",T=>S.addNavigation(T,!1)]]);let A=[[".site-footer .footer-copyright",S.addFooterLink]];r&&A.push([tt,j],[".forum-content",j]),me(x,A)}]])})})}window.self===window.top&&Lt(()=>document.head,Oo);})();
})();
