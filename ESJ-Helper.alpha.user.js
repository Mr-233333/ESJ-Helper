// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.3-alpha.3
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
(()=>{var ze,Ue=!1,At=new Set;function ro(){if(!Ue||!ze)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),o=n.findIndex(l=>l.startsWith(t)),i=n[o]?.slice(t.length),r=i==="2"?"1":i==="1"?"2":void 0;if(!r||o>0&&ge()===r){Ue=!1;return}let a=ze.querySelector(`.trans[data-encode="${r}"]`);if(!a)return;Ue=!1;let c=new MouseEvent("click",{bubbles:!0,cancelable:!0});c.preventDefault(),a.dispatchEvent(c)}function He(){ro();for(let e of At)e()}function Nt(e){ze=e,new MutationObserver(He).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),He()}function qt(){Ue=!0,window.addEventListener("pageshow",He),He()}function ge(){return ze?.querySelector(".trans.active[data-encode]")?.dataset.encode}function Y(){let e=ge();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function W(e){At.add(e),e()}function Be(e){return new Promise(t=>setTimeout(t,e))}async function _(e,t,n,o){let i=new AbortController,r=setTimeout(()=>i.abort(),n);try{let a=await fetch(e,{...t,signal:i.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await o(a)}catch(a){throw i.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(r)}}function st(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((o,i)=>{let r,a=setTimeout(()=>{i(new Error("图片请求超时")),r?.abort?.()},t);function c(d){clearTimeout(a),i(d)}function l(d){if(d.status<200||d.status>=300){c(new Error("图片请求失败：HTTP "+d.status));return}let s=d.response,p=s?.type?.split(";")[0].trim();if(!s?.size||p&&!p.startsWith("image/")&&p!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}clearTimeout(a),o(s)}try{r=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:l,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof r?.then=="function"&&r.then(l,c)}catch(d){c(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var ee="2.5.3-alpha.3",io="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",Ut="esj-helper-release-check",ao=360*60*1e3,so=900*1e3;function ct(e,t){let n=a=>{let c=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!c)throw new Error("Invalid script version");let l=c[4]==="alpha"?0:c[4]==="beta"?1:2;return[Number(c[1]),Number(c[2]),Number(c[3]),l,Number(c[5]??0)]},o=n(e),i=n(t),r=o.findIndex((a,c)=>a!==i[c]);return r===-1?0:Math.sign(o[r]-i[r])}function Rt(){try{let e=JSON.parse(localStorage.getItem(Ut));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&ct(ee,e.version),e}catch{}return{version:null,nextCheck:0}}function zt(){let e=Rt(),t,n=new Set;function o(){for(let d of n)d()}function i(d,s){e={version:d,nextCheck:Date.now()+s},o();try{localStorage.setItem(Ut,JSON.stringify(e))}catch{}}async function r(){let d=await _(io,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,u=>u.text()),s=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],p=ct(ee,s);return{version:s,comparison:p}}function a(){return t||(t=r().then(d=>(i(d.version,ao),d),d=>{throw i(e.version,so),d}).finally(()=>{t=void 0})),t}function c(){let d=Rt();d.nextCheck>e.nextCheck&&(e=d),o(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&ct(ee,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:c,hasUpdate:l,subscribe:d=>n.add(d)}}var co="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",lo="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var lt=new Map,Ht,dt;function po(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:o,to:i,input:r}=t.dataset,a=o+":"+i;n.has(a)||n.set(a,e.Converter({from:o,to:i})),t.dataset.output=n.get(a)(r)}),t.dataset.ready=""}function uo(){let e=document.createElement("script");if(e.textContent=`(${po.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>o=>{Object.assign(e.dataset,{from:t,to:n,input:o});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function Pe(){return dt||(dt=new Promise((e,t)=>{let n=document.createElement("script"),o=(r,a)=>{clearTimeout(i),n.onload=n.onerror=null,n.remove(),r?t(r):e(a)},i=setTimeout(()=>o(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;o(null,typeof a?.Converter=="function"?a:uo())}catch(r){o(r)}},n.onerror=()=>o(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=lo;try{n.src=co,document.head.appendChild(n)}catch(r){o(r)}}).then(e=>(Ht=e,e)).catch(e=>{throw dt=void 0,e})),dt}async function $e(e,t){let n=await Pe(),o=e+":"+t;if(!lt.has(o)){let i=t?"twp":"tw",r=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};lt.set(o,n.Converter(r))}return lt.get(o)}function Bt(){return!!Ht}var ve={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function pt(e,t){let n=e();if(n){t(n);return}let o=new MutationObserver(()=>{let r=e();r&&(o.disconnect(),t(r))}),i=document.documentElement;o.observe(i||document,{childList:!0,subtree:!i})}function Dt(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var _t=5e3;function Q(e,t){let n=new Map(t),o,i=new MutationObserver(s=>{for(let{addedNodes:p}of s)for(let u of p)if(!(u.nodeType!==Node.ELEMENT_NODE||!e.contains(u))&&(a(f=>u.matches(f)?u:u.querySelector(f)),!n.size))return});function r(){i.disconnect(),clearTimeout(o)}function a(s){for(let[p,u]of n){let f=s(p);f&&(n.delete(p),u(f))}n.size||(r(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",r))}function c(){a(s=>e.querySelector(s))}function l(){clearTimeout(o),c(),n.size&&(o=setTimeout(r,_t))}function d(s){s.persisted&&(i.observe(e,{childList:!0,subtree:!0}),l())}c(),n.size&&(i.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",r),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):o=setTimeout(r,_t))}var Oe="esj-helper-compact-nav",Ie="#esj-helper-settings-view";function he(){return new URL(Ie,location.href).href}function ut(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function _e(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function Vt(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${Oe} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${Oe} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function Ft(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function fo(e,t,n){let o=e.closest(".navbar"),i=t.closest(".site-branding"),r;function a(){let{width:d,left:s,right:p}=e.getBoundingClientRect();if(!d){o.classList.remove(Oe);return}let u=o.classList.contains(Oe)?t.getBoundingClientRect().width:0,f=-1/0;for(let h of i.querySelectorAll(".site-logo, .offcanvas-toggle")){if(h===t)continue;let w=Ft(h);if(!w)continue;let v=h.parentElement===t.parentElement&&t.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING;f=Math.max(f,w.right-(v?u:0))}let b=1/0;for(let h of n.children){let w=Ft(h);w&&(b=Math.min(b,w.left))}o.classList.toggle(Oe,s<f+8||p>b-8)}function c(){r===void 0&&(r=requestAnimationFrame(()=>{r=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(c);for(let s of[o,i,e,n])d.observe(s)}let l=new MutationObserver(c);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",c),window.addEventListener("orientationchange",c),window.addEventListener("pageshow",c),a()}function Wt(e){let t=[],n,o=!1,i,r;function a({link:s,label:p}){s.lang=n;let u=ut(n);p.textContent!==u&&(p.textContent=u)}function c({menu:s,item:p,link:u,activeItems:f}){if(p.classList.toggle("active",o),o){for(let b of s.querySelectorAll(":scope > li.active"))b!==p&&(f.add(b),b.classList.remove("active"));u.setAttribute("aria-current","page")}else{for(let b of f)b.classList.add("active");f.clear(),u.removeAttribute("aria-current")}}function l(s,p){function u(){[...s.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(k=>k.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}u();let f=document.createElement("li"),b=document.createElement("a"),h=document.createElement("span");b.href=he(),b.className="esj-helper-settings-link",p?(h.append(b),f.append(h),b.addEventListener("click",_e)):(b.append(h),f.append(b));let w={menu:s,item:f,link:b,label:p?b:h,activeItems:new Set};t.push(w),a(w),s.append(f),c(w),new MutationObserver(()=>{f.parentElement===s&&(s.lastElementChild!==f&&(s.append(f),u()),o&&c(w))}).observe(s,{childList:!0})}function d(){if(!r||!i)return;let s,p;function u(){s&&p&&fo(i,s,p)}Q(i.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',f=>{s=f,u()}],[".toolbar .tools",f=>{p=f,u()}]])}return W(()=>{n=Y();for(let s of t)a(s)}),Q(e,[["#mobile-menu .offcanvas-menu > ul.menu",s=>{r=s,l(s,!0),d()}],[".navbar .site-menu > ul",s=>{i=s,l(s,!1),d()}]]),s=>{o=s;for(let p of t)c(p)}}var De=["正在檢查更新…","正在检查更新…"];function Fe(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function Ve(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var Se='"Maven Pro", Helvetica, Arial, sans-serif';function Xt(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${Se} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function Gt(e,t,n){let o=document.createElement("span");o.className="esj-helper-update-dot",o.hidden=!0,o.setAttribute("role","img"),o.setAttribute("aria-label","有新版本"),n.appendChild(o);let i=document.createElement("style");i.textContent=`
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
    `,document.head.appendChild(i),t.classList.add("esj-helper-customizer");let r=document.createElement("p");r.className="esj-customizer-reading-hint",r.hidden=!0;let a=document.createElement("span");a.style.fontFamily=Se,r.attachShadow({mode:"open"}).append(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${Se}; }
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
      <p class="version">ESJ Helper V${ee}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),s=l.getElementById("check-update"),p=l.getElementById("more-settings");p.href=he();let u=s.querySelector(".update-label"),f=s.querySelector(".update-action-dot"),b=l.querySelector(".result"),h=b.querySelector("span"),w=b.querySelector("a"),v=[d,s],j,k=!1;e.subscribe(N);function N(){let m=e.hasUpdate(),L=c.lang==="zh-Hans",q=L?"检查更新":"檢查更新",U=L?"[发现新版本]":"[發現新版本]";u.textContent=m?q+U:q,o.hidden=f.hidden=!m}function I(){let m=Y(),L=m==="zh-Hans";c.lang=r.lang=m,d.textContent=L?"诊断":"診斷",p.textContent=ve.moreSettings[Number(L)],a.textContent=L?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",N(),j&&(h.textContent=j(L)),w.href=Fe(L),w.hidden=!k}async function T(m,L){k=!1,j=m,v.forEach(q=>{q.disabled=!0}),b.hidden=!1,I();try{j=await L()}finally{I(),v.forEach(q=>{q.disabled=!1})}}return d.addEventListener("click",()=>T(m=>m?"正在诊断…":"正在診斷…",async()=>{let m=await Pe().then(()=>!0,()=>!1);return L=>L?`网页注入已加载
OpenCC依赖库${m?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${m?"已載入":"載入失敗"}`})),s.addEventListener("click",()=>T(m=>De[Number(m)],async()=>{let{message:m,available:L}=await Ve(e);return k=L===!0,q=>m[Number(q)]})),W(I),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(m){m.after(r)},setReadingScope(m){r.hidden=m==="default"},finishLayout(){c.nextElementSibling&&t.append(c)}}}var Ce="esj-helper-preferences",ft="esj-helper-early-styles";var Ne={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},A=Object.freeze({embedSynopsis:!0,embedContents:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:Ne.chapterConcurrency[1],imageConcurrency:Ne.imageConcurrency[1]});function go(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(Ce,null),write:e=>GM.setValue(Ce,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(Ce,null),write:e=>GM_setValue(Ce,e)}}var te=go(),We=new EventTarget,Yt=!!te,Xe,Jt=Promise.resolve();function Qt(e){let t=Jt.then(e);return Jt=t.catch(()=>{}),t}function Kt(e,t){let n=A[t];return!Number.isInteger(e)||e<1||e>6?n:Ne[t].reduce((o,i)=>Math.abs(i-e)<Math.abs(o-e)?i:o,n)}function Zt(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:A.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:A.script,engine:t.engine==="opencc"?"opencc":A.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:A.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:A.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Kt(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Kt(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function gt(){try{return Zt(localStorage.getItem(Ce))}catch{return null}}function Ae(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function en(){if(!te)return Ae(gt()??A);try{let e=JSON.parse(localStorage.getItem(ft)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...Ae(e),expiresAt:e.expiresAt}}catch{}return Ae(A)}function Ge(e){if(te)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(ft,JSON.stringify({...Ae(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(ft)}catch{}}function se(){return Qt(async()=>{if(Xe)return Xe;if(te)try{let e=Zt(await te.read()),t=e?null:gt();t&&await te.write(JSON.stringify(t));let n=e??t??A;return Ge(n),n}catch{Ge()}return gt()??A})}function tn(e){return We.dispatchEvent(new CustomEvent("early-styles",{detail:Ae(e)})),Qt(async()=>{try{let t=JSON.stringify(e);return te?await te.write(t):localStorage.setItem(Ce,t),Xe=void 0,Ge(e),te?"shared":"local"}catch{return Xe=e,Ge(),"temporary"}}).then(t=>(We.dispatchEvent(new Event("change")),t))}function nn(e){We.addEventListener("change",e)}function on(e){We.addEventListener("early-styles",t=>e(t.detail))}var ce={...ve,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function mt(e,t=["default","auto","override"]){return t.map((n,o)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${o===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function rn(e){return Ne[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function an(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${mt("exportMode")}</div>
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
              <div class="esj-setting-modes">${mt("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${mt("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${rn("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${rn("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${ee}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${Yt?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:o,embedContents:i,exportMode:r,script:a,engine:c,idioms:l}=n.elements,d=e.querySelector("#esj-reading-preferences"),{hideComments:s,hideSocialIcons:p,readingScope:u,readingMode:f,readingScript:b,readingIdioms:h}=d.elements,w=e.querySelector("#esj-network-preferences"),{chapterConcurrency:v,imageConcurrency:j}=w.elements,k=e.querySelectorAll("[data-preference-fields]"),N=n.querySelector("#esj-export-mode-hint"),I=n.querySelector("[data-option-group]"),T=d.querySelector("#esj-reading-mode-hint"),m=d.querySelector("#esj-reading-scope-hint"),L=d.querySelector("[data-reading-modes]"),q=d.querySelector("[data-reading-options]"),U=n.querySelector("[data-save-status]"),D=e.querySelector("[data-reset-status]"),X=e.querySelector("[data-reset-preferences]"),G=e.querySelector(".esj-reset-dialog"),z=e.querySelector("[data-check-updates]"),ne=e.querySelector("[data-update-result]"),S=e.querySelector("[data-update-status]"),P=e.querySelector("[data-update-link]"),M=0,F,oe,E=0,ke=0,R;function de(){let C=a.value==="original";I.disabled=r.value==="default",c.disabled=C,l.closest("[data-idioms-row]").hidden=c.value!=="opencc"||C,N.textContent=ce[r.value+"Hint"][M],L.hidden=u.value!=="chapter",q.hidden=u.value==="default",m.textContent=ce[u.value+"ScopeHint"][M],T.textContent=ce[f.value==="override"?"readingOverrideHint":"readingAutoHint"][M]}function pe(){U.textContent=ce[F]?.[M]??"",D.textContent=ce[oe]?.[M]??""}async function ue(C,Z=!1){let re=++ke;F=oe=void 0,pe();let ie=await tn(C);if(re!==ke)return;let g=ie==="temporary"?"saveFailed":ie==="local"?"saveLocal":void 0;Z?oe=ie==="shared"?"resetDone":ie==="local"?"resetLocal":g:F=g,pe()}function fe(C){U.textContent="",U=C.currentTarget.querySelector("[data-save-status]"),ue({embedSynopsis:o.checked,embedContents:i.checked,exportMode:r.value,script:a.value,engine:c.value,idioms:l.checked,hideComments:s.checked,hideSocialIcons:p.checked,readingScope:u.value,readingMode:f.value,readingScript:b.value,readingIdioms:h.checked,chapterConcurrency:Number(v.value),imageConcurrency:Number(j.value)}),de()}n.addEventListener("change",fe),d.addEventListener("change",fe),w.addEventListener("change",fe);function ye(){S.textContent=R?.message[M]?.replace(/。/g,"")??"",P.href=Fe(M===1),P.hidden=R?.available!==!0,ne.hidden=!R}z.addEventListener("click",async()=>{z.disabled=!0,R={message:De},ye(),R=await Ve(t),z.disabled=!1,ye()});function Te(C){o.checked=C.embedSynopsis,i.checked=C.embedContents,r.value=C.exportMode,a.value=C.script,c.value=C.engine,l.checked=C.idioms,s.checked=C.hideComments,p.checked=C.hideSocialIcons,u.value=C.readingScope,f.value=C.readingMode,b.value=C.readingScript,h.checked=C.readingIdioms,v.value=C.chapterConcurrency,j.value=C.imageConcurrency,de()}X.addEventListener("click",()=>{G.showModal()}),G.addEventListener("submit",C=>{C.preventDefault(),G.open&&(G.close(),C.submitter?.value==="reset"&&(Te(A),ue(A,!0)))});async function Re(){let C=++E;X.disabled=!0;for(let re of k)re.disabled=!0;let Z=await se();if(C===E){Te(Z),X.disabled=!1;for(let re of k)re.disabled=!1}}return W(()=>{M=Y()==="zh-Hans"?1:0;for(let C of e.querySelectorAll("[data-label]"))C.textContent=ce[C.dataset.label][M];for(let C of[v,j]){let Z=C.options[1];Z.textContent=`${Z.value}（${ce.defaultMode[M]}）`}I.setAttribute("aria-label",ce.exportPreferences[M]),de(),pe(),ye()}),{loadPreferences:Re,closeResetDialog:()=>G.close()}}var y="esj-helper-settings-page",be="esj-helper-settings-open",ht="esj-helper-settings-pending";function sn(){let e=document.documentElement,t;function n(){clearTimeout(t),e.classList.remove(ht),window.removeEventListener("hashchange",o),window.removeEventListener("pagehide",n)}function o(){location.hash!==Ie&&n()}return location.hash===Ie&&(e.classList.add(ht),t=setTimeout(n,4e3),window.addEventListener("hashchange",o),window.addEventListener("pagehide",n)),n}function cn(){let e=document.createElement("style");e.textContent=`
    :root.${ht} body > .offcanvas-wrapper > :not(#${y}),
    body.${be} > .offcanvas-wrapper > :not(#${y}),
    body.${be} > .navbar > .customizer,
    body.${be} > .navbar > .customizer-backdrop,
    body.${be} > .scroll-to-top-btn,
    body.${be} > .scroll-to-end-btn,
    #${y}[hidden],
    #${y} [hidden] { display: none !important; }

    #${y} .page-title { margin-bottom: 32px; }
    #${y} .esj-settings-panels { max-width: 830px; }
    #${y} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${y} .card-body { padding: 1rem 1.25rem; }
    #${y} .esj-settings-card fieldset { min-width: 0; }
    #${y} .esj-setting-options:disabled { color: #677580; }
    #${y} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${y} .esj-embed-row { align-items: flex-end; }
    #${y} .esj-reset-footer,
    #${y} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${y} .esj-reset-dialog form { justify-content: flex-end; }
    #${y} .esj-reset-footer .btn,
    #${y} .esj-reset-dialog .btn { margin: 0; }
    #${y} .esj-reset-dialog:not([open]) { display: none; }
    #${y} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${y} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${y} .esj-setting-row small { display: block; color: #677580; }
    #${y} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${y} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${y} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${y} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${y} .esj-reading-details { margin-top: 12px; }
    #${y} .esj-setting-options { display: grid; gap: 10px; }
    #${y} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${y} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${y} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${y} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${y} .esj-setting-modes input:disabled { opacity: .45; }
    #${y} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${y} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${y} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${y} .esj-setting-hint:empty { display: none; }
    #${y} [data-update-result] { margin-bottom: 0; }
    #${y} [data-update-link] { margin-inline-start: .5em; }
    #${y} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${y} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${y} .esj-setting-switch:checked { background: #087dab; }
    #${y} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${y} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${y} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `,document.head.append(e)}function ln(e,t,n,o){let i=document.createElement("main");i.id=y,i.hidden=!0,i.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,i.setAttribute("aria-labelledby","esj-helper-settings-title");let r=i.querySelector("h1"),{loadPreferences:a,closeResetDialog:c}=an(i.querySelector(".esj-settings-panels"),e);function l(){let s=Y();i.lang=s,r.textContent=ut(s),i.hidden||t.setViewTitle(r.textContent+" - ESJ Zone")}function d(){let s=location.hash===Ie;s!==!i.hidden&&(s||c(),document.body.classList.toggle(be,s),i.hidden=!s,o(s),s?(a(),t.setViewTitle(r.textContent+" - ESJ Zone"),_e(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),r.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(i);try{d()}catch(s){throw document.body.classList.remove(be),i.remove(),o(!1),t.setViewTitle(void 0),s}return W(l),document.addEventListener("click",s=>{if(i.hidden||s.defaultPrevented||s.button!==0||s.ctrlKey||s.metaKey||s.shiftKey||s.altKey)return;let p=s.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!p||p.hasAttribute("download")||p.target&&p.target!=="_self")return;let u=new URL(location.href);u.hash="",p.href===u.href&&(s.preventDefault(),history.pushState(history.state,"",p.href),d(),_e())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",s=>{s.persisted&&!i.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!i.hidden&&a()}),s=>{let p=document.createElement("a");p.className="esj-footer-settings-link",p.href=he(),p.textContent=`ESJ Helper V${ee}`,s.prepend(p,document.createElement("br"))}}function dn(e){let t=document.createElement("style");t.textContent=`
    #esj-download-trigger.btn { color: #fff; background-color: #4f755d; border-color: #4f755d; }
    #esj-download-trigger.btn:hover { background-color: #40614d; border-color: #40614d; }
    #esj-download-trigger.btn:focus-visible { outline: 2px solid #4f755d; outline-offset: 3px; }
    @media (max-width: 400px) {
      #esj-download-trigger.btn { padding-inline: 12px; }
    }
  `,(document.head||document.documentElement).appendChild(t);let n=document.createElement("button");n.id="esj-download-trigger",n.type="button",n.className="btn btn-success m-b-10",n.setAttribute("aria-haspopup","dialog"),n.innerHTML='<i class="icon-download" aria-hidden="true"></i> <span></span>';let o=n.querySelector("span");e.appendChild(n);let i=document.createElement("div");i.id="esj-download-panel";let r=i.attachShadow({mode:"open"});r.innerHTML=`
    <style>
      dialog, *, *::before, *::after { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: min(420px, calc(100% - 28px));
        max-height: calc(100% - 28px); max-height: calc(100dvh - 28px);
        margin: auto; padding: clamp(16px, 5vw, 24px); border: 1px solid #e3e3e3; border-radius: 16px;
        background: #fff; color: #242424; font: inherit; font-family: ${Se};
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
    </dialog>`,document.body.appendChild(i);let a=r.querySelector("dialog"),c=r.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),s=a.querySelector(".esj-close"),p=a.querySelector(".esj-more-settings"),u=l.elements.namedItem("title"),f=l.elements.namedItem("author"),b=a.querySelector("#esj-range-hint"),h=a.querySelector("#esj-range-preview"),w=a.querySelector(".esj-status"),v=l.elements.namedItem("start"),j=l.elements.namedItem("end"),k=l.elements.namedItem("script"),N=l.elements.namedItem("engine"),I=l.querySelector(".esj-engine"),T=l.elements.namedItem("idioms"),m=k.querySelector('[value="original"]');return{trigger:n,triggerLabel:o,root:r,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:p,titleInput:u,authorInput:f,rangeHint:b,rangePreview:h,status:w,from:v,to:j,scriptOption:k,engineOptions:N,enginePanel:I,idiomsOption:T,originalOption:m}}var mo=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function xt(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",o=/^作者\s*[:：]\s*/,r=Array.from(e.querySelectorAll("ul.book-detail > li")).map(c=>c.textContent.replace(/\s+/g," ").trim()).find(c=>o.test(c))?.replace(o,"")||"",a=e.querySelector("#details .description");return{title:n,author:r,synopsis:a}}function Je(e=document,t=new Map){let n=[],o=[],i=e.getElementById("chapterList");if(!i)return{chapters:n,extras:o};let r=new Map;function a(l){if(!l||!i.contains(l))return[];if(!r.has(l)){let d=a(l.parentElement.closest("details")),s=l.querySelector(":scope > summary")?.textContent.trim();r.set(l,s?[...d,{title:s}]:d)}return r.get(l)}let c=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return i.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let s;try{s=new URL(l.getAttribute("href"),location.href)}catch{return}s.hash="";let p=mo.has(s.hostname)&&["https:","http:"].includes(s.protocol)?location.origin+s.pathname+s.search:s.href,u=t.get(p),f=u?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!f)return;let b=u?.sections??a(l.closest("details")),h={title:f,url:p,sections:b,position:d};(c.test(f)?o:n).push(h)}),n.length?{chapters:n,extras:o}:{chapters:o,extras:[]}}var bt;function pn(){return bt||(bt=_(location.href,{credentials:"same-origin"},6e3,e=>e.text()).then(e=>{let t=new DOMParser().parseFromString(e,"text/html"),{chapters:n,extras:o}=Je(t);if(!(n.length||o.length)||!t.querySelector(".book-detail h2"))throw new Error("Original book details unavailable");return{book:xt(t),chapters:new Map([...n,...o].map(i=>[i.url,i]))}}).catch(()=>(bt=void 0,null))),bt}function un(e,t,n){let o=e.chapters.slice(t.start-1,t.end),r=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...r,...o];return n==="epub"&&r.length&&a.some(c=>c.sections.length)&&a.sort((c,l)=>c.position-l.position),{selection:a,chapterCount:o.length,extraCount:r.length}}var yt;function fn(e,t){let n=new Map;for(let o=0;o<e.length;o++)e.charCodeAt(o)>1e4&&!n.has(e[o])&&n.set(e[o],t[o]);return n}async function ho(){let e=await _(new URL("/assets/js/chinese_convert.js",location.origin),{credentials:"same-origin"},2e4,o=>o.text()),t=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2],n=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2];if(!t||t.length!==n?.length)throw new Error("無法讀取站內簡繁字表");return{simplified:fn(n,t),traditional:fn(t,n)}}function je(){return yt||(yt=ho().catch(e=>{throw yt=void 0,e})),yt}async function gn(e){let t=typeof unsafeWindow>"u"?window:unsafeWindow,n=e==="simplified"?t.Simplified:t.Traditionalized;if(typeof n=="function")return i=>n.call(t,i);let o=(await je())[e];return i=>Array.from(i,r=>o.get(r)??r).join("")}async function mn(e,t,n,o){if(e==="original")return null;try{return t==="opencc"?await $e(e,n):await gn(e)}catch{throw new Error(o)}}function bo(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return n?(n.querySelectorAll("script, style, noscript").forEach(o=>o.remove()),hn(n.textContent,t)):"originalUnknown"}function hn(e,t){let n=e.slice(0,6e3),o=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(o>=5&&o*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let i=0,r=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,s=t.traditional.get(l)||l;d===l&&s!==l&&i++,s===l&&d!==l&&r++}let a=Math.max(i,r),c=Math.min(i,r);return c>=3&&c*4>=a?"originalMixed":a<3||a<c*3?"originalUnknown":i>r?"originalSimplified":"originalTraditional"}async function bn(e){try{return hn(e,await je())}catch{return"originalUnknown"}}var Ke=new Map;async function xn(e,t){try{let n=await je(),o=await Promise.all(e.map(({url:r})=>{if(new URL(r).origin!==location.origin)return"originalUnknown";if(!Ke.has(r)){let a=t(()=>_(r,{credentials:"same-origin"},6e3,c=>c.text())).then(c=>bo(c,n)).catch(()=>(Ke.delete(r),"originalUnknown"));Ke.set(r,a)}return Ke.get(r)})),i=new Set(o.filter(r=>r!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function Ye(e){let t=[],n=0;function o(){for(;t.length&&n<e();)n++,t.shift()()}return i=>new Promise((r,a)=>{t.push(async()=>{try{r(await i())}catch(c){a(c)}finally{n--,o()}}),o()})}function qe(e,t,n,o){let i=0;return o(i,e.length),Promise.all(e.map(r=>t(async()=>{let a=await n(r);return o(++i,e.length),a})))}var yn=3;async function Qe(e){for(let t=0;t<yn;t++)try{return await _(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===yn-1)throw n;await Be(1500*(t+1))}}function Ze(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function xo(e){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!n)return null;let o=[];return n.querySelectorAll("p").forEach(i=>{let r=i.cloneNode(!0);r.querySelectorAll("br").forEach(c=>c.replaceWith(`
`)),r.querySelectorAll("img").forEach(c=>c.replaceWith("[图]"));let a=r.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();o.push(a)}),o.join(`

`).replace(/\n{3,}/g,`

`).trim()}async function wn(e,t,n,o,i,r,a){let c=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(o?"，附录 "+o+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),l=0,s=(await qe(e,a,async p=>{let u=i?i(p.title):p.title;try{let f=await Qe(p),b=xo(f);if(b===null)throw new Error("未找到正文");return u+`

`+(i?i(b):b)}catch(f){return l++,u+`

[抓取失败: `+(f&&f.message)+" "+p.url+"]"}},r)).filter(Boolean).join(`


`);return Ze(t.title+".txt",new Blob(["\uFEFF"+c+`

`+s],{type:"text/plain;charset=utf-8"})),{failedChapters:l}}function yo(e,t){let n=[[0,0]],o=0,i=e.length,r=t.length;for(;o<i&&o<r&&e[o]===t[o];)o++;for(o&&n.push([o,o]);i>o&&r>o&&e[i-1]===t[r-1];)i--,r--;let a=r-o+1,c=i-o+1;if(a>1&&c>1&&a*c<=32768){let l=new Uint16Array(a*c);for(let d=c-2;d>=0;d--)for(let s=a-2;s>=0;s--){let p=d*a+s;l[p]=e[o+d]===t[o+s]?l[p+a+1]+1:Math.max(l[p+1],l[p+a])}for(let d=0,s=0;d<c-1&&s<a-1;){let p=d*a+s;e[o+d]===t[o+s]?n.push([o+ ++d,o+ ++s]):l[p+1]>l[p+a]?s++:d++}}return n.push([i,r],[e.length,t.length]),n}function vt(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),o=n.flat(),i=Array.from(t(e.join(""))),r=o.length===i.length?[[0,0],[o.length,i.length]]:yo(o,i),a=0,c=0,l=0;return n.map((d,s)=>{for(a+=d.length;l+1<r.length-1&&a>=r[l+1][0];)l++;let[p,u]=r[l],[f,b]=r[l+1],h=s===e.length-1||f===p?b:u+Math.round((a-p)*(b-u)/(f-p)),w=i.slice(c,h).join("");return c=h,w})}function xe(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",o='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',i=t?`${o},${t}`:o,r=[],a=[];function c(){a.length&&r.push(a),a=[]}function l(d){for(let s of d.childNodes)s.nodeType===Node.TEXT_NODE?a.push(s):s.nodeType===Node.ELEMENT_NODE&&(s.matches(i)?c():s.matches(n)?l(s):(c(),l(s),c()))}return e.matches(i)||l(e),c(),r}function et(e,t){for(let n of xe(e)){let o=vt(n.map(i=>i.data),t);n.forEach((i,r)=>{i.data=o[r]})}}var vn=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,wo="http://www.w3.org/2000/xmlns/";function St(e){for(let i of e.querySelectorAll("*")){if(!vn.test(i.localName)){i.replaceWith(...i.childNodes);continue}for(let r of Array.from(i.attributes))(!vn.test(r.localName)||r.name==="xmlns"||r.namespaceURI===wo)&&i.removeAttributeNode(r)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let i=n.nextNode();i;){let r=n.nextNode();i.remove(),i=r}for(let i of e.querySelectorAll("hr"))if(i.parentElement.matches("em,strong,b,i,s,span,a,p")){let r=t.createElement("span");r.setAttribute("role","separator"),r.style.cssText="display:block;border-top:1px solid",i.replaceWith(r)}Sn(e);let o=t.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return new XMLSerializer().serializeToString(o).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function Sn(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(Sn(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function Cn(e,t,n,o){let r=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return r?Ct(r,t,n,o):null}function Ct(e,t,n,o,i=!1){let r=e.ownerDocument;e.querySelectorAll("script,style").forEach(c=>c.remove()),o&&et(e,o);let a=[];return e.querySelectorAll("img").forEach(c=>{let l=c.closest("picture")||c,d=c.getAttribute("src")||c.getAttribute("data-src")||c.getAttribute("data-original");if(!d){l.remove();return}let s;try{s=new URL(d,location.href).href}catch{l.remove();return}let p=n[s]||(n[s]="img"+ ++t.n);a.push({url:s,id:p});let u=r.createElement("img");if(u.setAttribute("src","images/"+p),u.setAttribute("alt",c.getAttribute("alt")??""),i)for(let f of["style","width","height"])c.hasAttribute(f)&&u.setAttribute(f,c.getAttribute(f));l.replaceWith(u)}),{html:St(e),images:a}}var vo=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),So=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),Co=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),jo={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function jn(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function Eo(e,t){let n=t.style,o=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),o&&(n.textAlign=o),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let i=Number(e.getAttribute("size"));i>=1&&i<=7&&Number.isInteger(i)&&(n.fontSize=`${[10,13,16,18,24,32,48][i-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let i of Co){let r=e.style.getPropertyValue(i);r&&!/\b(?:url|var)\s*\(/i.test(r)&&n.setProperty(i,r)}}function jt(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let o=So.get(e.localName)??e.localName;if(!vo.has(o)){for(let r of e.childNodes)jt(r,t);return}let i=n.createElement(o);Eo(e,i);for(let r of["lang","dir"])e.hasAttribute(r)&&i.setAttribute(r,e.getAttribute(r));if(o==="a"){let r=jn(e.getAttribute("href"),["http:","https:","mailto:"]);r&&i.setAttribute("href",r)}if(o==="img"){let r=["data-original","data-src","src"].map(a=>jn(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!r)return;i.setAttribute("src",r),i.setAttribute("alt",e.getAttribute("alt")??"")}for(let r of jo[o]??[]){let a=e.getAttribute(r);/^\d+$/.test(a)&&i.setAttribute(r,a)}for(let r of e.childNodes)jt(r,i);t.append(i)}function En(e,t,n,o){if(!e)return null;let i=document.implementation.createHTMLDocument();return jt(e,i.body),!i.body.textContent.replace(/[\s\u200b]/g,"")&&!i.body.querySelector("img")?null:Ct(i.body,t,n,o,!0)}var le={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},Et={id:"cover-page",href:"cover.xhtml",title:"封面"},nt={id:"contents",href:"contents.xhtml"},kt={id:"synopsis",href:"synopsis.xhtml"},tt={id:"navigation",href:"navigation.xhtml"};function Tt(e,t,n,{navigationDocument:o=!1}={}){function i(d){return"<ol>"+d.map(s=>`<li><a href="${H(s.href)}">${H(s.title)}</a>`+(s.children?i(s.children):"")+"</li>").join("")+"</ol>"}let r=o?e:e.filter(d=>d.id!==nt.id),a=`<h1>${H(t)}</h1>${i(r)}`,c=o?`<nav epub:type="toc">${a}</nav>`:a,l=o?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${H(n)}">
<head><title>${H(t)}</title>${l}</head>
<body>${c}</body>
</html>`}function kn(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Lt(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${H(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${H(e)}</h1>
${t}
</body>
</html>`}function Tn(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${le.href}" alt="${H(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function Ln(e,t,n,o,i){let r=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${tt.id}" href="${tt.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(s=>`<item id="${s.id}" href="${s.href}" media-type="application/xhtml+xml"/>`),...o.map(s=>`<item id="${s.id}" href="${s.href}" media-type="${s.type}"${s.id===le.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(s=>`<itemref idref="${s.id}"/>`).join(`
    `),c=t.author?`
    <dc:creator id="creator">${H(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=i?`
    <meta name="cover" content="${le.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${H(t.title)}</dc:title>${c}
    <dc:language>${t.language}</dc:language>
    <dc:identifier id="uid">${H(e)}</dc:identifier>${l}
  </metadata>
  <manifest>
    ${r}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function Mn(e,t){let n=[];for(let o of e){let i=n;for(let r of o.sections||[]){let a=i[i.length-1];if(a?.section!==r){let c=t?t(r.title):r.title;a={section:r,title:c,href:o.href,children:[]},i.push(a)}i=a.children}i.push(o)}return n}function Pn(e,t,n){let o=new Map,i=0,r=1;function a(l,d){r=Math.max(r,d),o.has(l.href)||o.set(l.href,o.size+1);let s="nc"+ ++i,p="  ".repeat(d+1),u=l.children?.map(f=>a(f,d+1)).join("")||"";return`${p}<navPoint id="${s}" playOrder="${o.get(l.href)}">
${p}  <navLabel><text>${H(l.title)}</text></navLabel>
${p}  <content src="${H(l.href)}"/>
${u}${p}</navPoint>
`}let c=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${H(e)}"/>
    <meta name="dtb:depth" content="${r}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${H(t)}</text></docTitle>
  <navMap>
${c}  </navMap>
</ncx>`}function H(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var $n=15e3,ko=56e5,On=8e3,Ee={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},In={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function An(e){try{return await _(e,{credentials:"omit"},$n,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return st(n.href,$n)}}function To(){let e=new Set;function t(o){if(!o?.trim())return;let i;try{i=new URL(o.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(i.protocol)||i.username||i.password)return;let r=i.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(r)||(i.hash="",e.add(i.href))}function n(o){t(o.getAttribute("data-original")),t(o.getAttribute("data-src")),t(o.currentSrc),t(o.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let o of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(o).forEach(i=>t(i.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(o=>{let i=[o.getAttribute("alt"),o.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(i)&&n(o)}),e}async function Lo(e){let t=new URL(e).origin===location.origin;try{return await _(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},On,n=>n.blob())}catch(n){if(t)throw n;return st(e,On)}}async function Nn(e,t,n,o){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,o);try{let r=t===Ee.jpg,a=i.getContext("2d",{alpha:!r});r&&(a.fillStyle="#fff",a.fillRect(0,0,i.width,i.height)),a.drawImage(e,0,0,i.width,i.height);let c=await new Promise(l=>i.toBlob(l,t,.92));if(!c||c.type!==t)throw new Error("无法生成 EPUB 图片");return c}finally{i.width=i.height=1}}async function qn(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),o=Object.keys(In).find(a=>In[a].every((c,l)=>n[l]===c));if(!o&&(e.type===Ee.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=o?e.slice(0,e.size,Ee[o]):e,r=await createImageBitmap(i);try{let a=Math.min(1,Math.sqrt(ko/(r.width*r.height)));if(o&&a===1)return{blob:e,extension:o};let c=o==="jpg"?"jpg":"png",l=Math.floor(r.width*a),d=Math.floor(r.height*a);return{blob:await Nn(r,Ee[c],l,d),extension:c}}finally{r.close()}}async function Mo(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),o=await Nn(t,le.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await o.arrayBuffer())}finally{t.close()}}async function Rn(){let e=To();for(let t of e)try{return{data:await Mo(await Lo(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var Po=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let o=0;o<8;o++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function $o(e){let t=4294967295;for(let n=0;n<e.length;n++)t=Po[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function Oo(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var K=new TextEncoder;function O(e,t){e.push(t&255,t>>>8&255)}function V(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var ot=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],o=0,[i,r]=Oo();for(let d of this.entries){let s=K.encode(d.name),p=$o(d.data),u=d.data.length,f=[];V(f,67324752),O(f,20),O(f,2048),O(f,0),O(f,i),O(f,r),V(f,p),V(f,u),V(f,u),O(f,s.length),O(f,0),t.push(new Uint8Array(f),s,d.data),V(n,33639248),O(n,20),O(n,20),O(n,2048),O(n,0),O(n,i),O(n,r),V(n,p),V(n,u),V(n,u),O(n,s.length),O(n,0),O(n,0),O(n,0),O(n,0),V(n,0),V(n,o);for(let b=0;b<s.length;b++)n.push(s[b]);o+=30+s.length+u}let a=n.length,c=o;t.push(new Uint8Array(n));let l=[];return V(l,101010256),O(l,0),O(l,0),O(l,this.entries.length),O(l,this.entries.length),V(l,a),V(l,c),O(l,0),t.push(new Uint8Array(l)),new Blob(t,{type:"application/epub+zip"})}};function Un({html:e,images:t},n){if(!t?.length)return e;let i=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return i.querySelectorAll("img").forEach(r=>{let a=r.getAttribute("src")||"";if(!a.startsWith("images/"))return;let c=n.get(a.slice(7));c?r.setAttribute("src",c.href):r.replaceWith("[图片下载失败]")}),St(i)}async function zn(e,t,n,o,{contentsLanguage:i,embedContents:r,synopsis:a,runChapterTask:c,imageConcurrency:l}){let d=Ye(()=>l),s=d(Rn),p={n:0},u={},f=En(a,p,u,n),b=[...f?.images??[]],h=0,w=await qe(e,c,async S=>{let P=n?n(S.title):S.title;try{let M=await Qe(S),F=Cn(M,p,u,n);if(F===null)throw new Error("未找到正文");return F.images.forEach(oe=>b.push(oe)),{title:P,...F}}catch(M){return h++,{title:P,html:'<div class="chapter"><p>[抓取失败: '+H(M&&M.message)+" "+H(S.url)+"]</p></div>"}}},o),v=[],j=new Set;b.forEach(S=>{j.has(S.url)||(j.add(S.url),v.push(S))});let N=(await qe(v,d,async S=>{try{let{blob:P,extension:M}=await qn(await An(S.url),S.url),F=`images/${S.id}.${M}`;return{id:S.id,href:F,type:Ee[M],data:new Uint8Array(await P.arrayBuffer())}}catch{}},(S,P)=>{P&&o(S,P,"images")})).filter(Boolean),I=new Map(N.map(S=>[S.id,S]));o(0,0,"cover");let T=await s;o(0,0,"packing"),await Be(0);let m=new ot;m.add("mimetype",K.encode("application/epub+zip")),m.add("META-INF/container.xml",K.encode(kn()));let L="esj-"+Date.now();T.data&&(m.add("OEBPS/"+le.href,T.data),m.add("OEBPS/"+Et.href,K.encode(Tn(t.title)))),N.forEach(S=>m.add("OEBPS/"+S.href,S.data));let q=[];w.forEach((S,P)=>{let M="chapter"+(P+1)+".xhtml";m.add("OEBPS/"+M,K.encode(Lt(S.title,Un(S,I)))),q.push({id:"chapter"+(P+1),href:M,title:S.title,sections:e[P].sections})});let U=T.data?[Et]:[],D=await i==="zh-Hant",X=D?"目錄":"目录";if(f){let S=D?"簡介":"简介";U.push({...kt,title:S}),m.add("OEBPS/"+kt.href,K.encode(Lt(S,Un(f,I))))}r&&U.push({...nt,title:X}),U.push(...q);let G=T.data?[le,...N]:N,z=Mn(U,n);r&&m.add("OEBPS/"+nt.href,K.encode(Tt(z,X,t.language))),m.add("OEBPS/"+tt.href,K.encode(Tt(z,X,t.language,{navigationDocument:!0}))),m.add("OEBPS/toc.ncx",K.encode(Pn(L,t.title,z))),m.add("OEBPS/package.opf",K.encode(Ln(L,t,U,G,!!T.data)));let ne=m.generate();return Ze(t.title+".epub",ne),{images:N.length,coverStatus:T.status,failedChapters:h,failedImages:v.length-N.length}}var Io={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},Hn={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function Bn(e,t){let{trigger:n,triggerLabel:o,root:i,dialog:r,dialogTitle:a,form:c,fields:l,close:d,moreSettings:s,titleInput:p,authorInput:u,rangeHint:f,rangePreview:b,status:h,from:w,to:v,scriptOption:j,engineOptions:k,enginePanel:N,idiomsOption:I,originalOption:T}=dn(e),m,L,q,U,D=0,X=0,G,z=A,ne,S=!1,P,M=()=>"",F=Ye(()=>z.chapterConcurrency);function oe(g){g.preventDefault(),g.returnValue=!0}function E(g,...x){return ve[g][P==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,($,B)=>x[B])}function ke(){if(P=Y(),o.textContent!==E("download")&&(o.textContent=E("download")),n.lang=P,r.lang!==P){r.lang=P;for(let g of r.querySelectorAll("[data-text]"))g.textContent=E(g.dataset.text);for(let g of r.querySelectorAll("[data-aria]"))g.setAttribute("aria-label",E(g.dataset.aria));u.placeholder=E(u.dataset.placeholder),r.open&&(pe(),h.textContent=M())}}W(ke);function R(g=()=>"",x=!1){M=g,h.textContent=g(),h.toggleAttribute("data-error",x)}function de(){let g=w.valueAsNumber,x=v.valueAsNumber;return!Number.isInteger(g)||!Number.isInteger(x)||g<1||g>x||x>m.chapters.length?null:{start:g,end:x}}function pe(){let g=m.chapters.length,x=de(),B=x?.start===1&&x.end===g&&m.extras.length?E("extras",m.extras.length):"";if(f.textContent=E("range",g)+B,b.textContent="",!x)return;let J=m.chapters[x.start-1].title,ae=m.chapters[x.end-1].title;b.textContent=x.start===x.end?`「${J}」`:`「${J}」至「${ae}」`}function ue(g){T.dataset.text=g,T.textContent=E(g)}function fe({start:g,end:x}){let $=new Set([g-1,Math.floor((g+x)/2)-1,x-1]);return xn(Array.from($,B=>m.chapters[B]),F)}function ye(){clearTimeout(G);let g=++X,x=de();if(!x){ue("original");return}ue("originalPending"),G=setTimeout(async()=>{let $=await fe(x);!r.open||g!==X||(ue($),!S&&Z($)&&ie())},250)}function Te(g){let x=m.chapters.length;w.max=v.max=String(x||1),w.value=x?"1":"",v.value=x?String(x):"",l.disabled=!x,p.value=q=U=g.title,u.value=g.author,L=g.synopsis,pe()}function Re(){N.hidden=j.value==="original",I.closest("label").hidden=k.value!=="opencc"}function C({script:g,engine:x,idioms:$}){let B=j.value!==g||k.value!==x||I.checked!==$;return j.value=g,k.value=x,I.checked=$,Re(),B}function Z(g){if(z.exportMode!=="auto"||ne)return!1;let x=Hn[g];return C(x&&x!==P?z:A)}function re(){let g=k.value;return mn(j.value,g,I.checked,E(g==="opencc"?"noOpenCC":"noConverter"))}n.addEventListener("click",async()=>{let g=++D;if(await t,D!==g)return;ke(),m=Je(),c.reset(),ne=!1,C(A),Te(xt());let x=m.chapters.length,$=x&&ge()!=="0";if(l.disabled=!0,R(x?$?()=>E("loadingOriginal"):void 0:()=>E("noChapters"),!x),r.showModal(),i.activeElement!==a&&a.focus({preventScroll:!0}),!x)return;let[B,J]=await Promise.all([se(),$?pn():null]);if(!(!r.open||D!==g)){if(z=B,C(z.exportMode==="override"?z:A),$){let ae=!J||[...m.chapters,...m.extras].some(Le=>!J.chapters.has(Le.url));J&&(m=Je(document,J.chapters),Te(J.book)),R(ae?()=>E("originalUnavailable"):void 0)}l.disabled=!m.chapters.length,z.exportMode==="override"&&j.value!=="original"&&ie(),ye()}}),d.addEventListener("click",()=>r.close()),s.href=he(),s.addEventListener("click",g=>{if(S){g.preventDefault();return}!g.defaultPrevented&&g.button===0&&!g.ctrlKey&&!g.metaKey&&!g.shiftKey&&!g.altKey&&r.close()}),r.addEventListener("cancel",g=>{S&&g.preventDefault()}),r.addEventListener("close",()=>{r.open||(clearTimeout(G),X++)});for(let g of[w,v])g.addEventListener("input",()=>{pe(),ye(),R()});for(let g of[p,u])g.addEventListener("input",()=>R());async function ie(){Re();let g=++D,x=j.value!=="original"&&k.value==="opencc"&&!Bt();R(x?()=>E("loadingOpenCC"):void 0);try{let $=await re();if(!r.open||S||g!==D)return;p.value!==U&&(q=p.value),p.value=U=$?$(q):q,R()}catch($){r.open&&!S&&g===D&&R(()=>$.message,!0)}}c.addEventListener("change",g=>{["script","engine","idioms"].includes(g.target.name)&&(ne=!0,ie())}),c.addEventListener("submit",async g=>{if(g.preventDefault(),S||l.disabled||!m.chapters.length)return;let x=(p.value===U?q:p.value).trim();if(!x){R(()=>E("missingTitle"),!0),p.focus();return}let $=de();if(!$){R(()=>E("invalidRange",m.chapters.length),!0);return}S=!0,D++,l.disabled=!0,d.disabled=!0,s.setAttribute("aria-disabled","true"),R(()=>E("preparing")),window.addEventListener("beforeunload",oe);try{let B;z.exportMode==="auto"&&!ne&&(R(()=>E("detectingPreferences")),B=await fe($),ue(B),Z(B),R(()=>E("preparing")));let J=j.value,ae=await re(),Le={title:ae?ae(x):x,author:u.value.trim(),language:Io[J]},Ot=(at,no,oo="chapterProgress")=>R(()=>E(oo,at,no)),Me=g.submitter?.value==="txt",{selection:It,chapterCount:Qn,extraCount:Zn}=un(m,$,Me?"txt":"epub"),eo=P,to=!Me&&J==="original"?Promise.resolve(B??fe($)).then(at=>Hn[at]??eo):Le.language,we=Me?await wn(It,Le,Qn,Zn,ae,Ot,F):await zn(It,Le,ae,Ot,{contentsLanguage:to,embedContents:z.embedContents,synopsis:z.embedSynopsis?L:null,runChapterTask:F,imageConcurrency:z.imageConcurrency});R(()=>[Me?E("doneTxt"):E("doneEpub",we.images),!Me&&E(we.coverStatus),we.failedChapters&&E("failedChapters",we.failedChapters),we.failedImages&&E("failedImages",we.failedImages)].filter(Boolean).join(" "))}catch(B){R(()=>E("exportError",B.message),!0)}finally{window.removeEventListener("beforeunload",oe),l.disabled=!1,d.disabled=!1,s.removeAttribute("aria-disabled"),S=!1}})}var _n=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link"].join(","),Dn=/\p{Script=Han}/u;async function Fn(e,t){if(t!=="1"&&t!=="2")return;let[n,o]=await Promise.all([e(),je()]),i=t==="1"?o.simplified:o.traditional,r=new Map;for(let a of xe(n.body,_n)){let c=a.map(s=>s.data);if(!c.some(s=>Dn.test(s)))continue;let l=c.map(s=>Array.from(s,p=>i.get(p)??p).join("")),d=JSON.stringify(l);r.has(d)?JSON.stringify(r.get(d))!==JSON.stringify(c)&&r.set(d,null):r.set(d,c)}return r}function Vn(e,t,n){let o=[];for(let i of xe(e,_n)){let r=i.map(l=>l.data);if(!r.some(l=>Dn.test(l)))continue;let a=n?.get(JSON.stringify(r))??r,c=vt(a,t);for(let[l,d]of i.entries())d.data!==c[l]&&o.push({node:d,before:d.data,after:c[l]})}return o}var Wn=".offcanvas-wrapper .forum-content",rt=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Mt(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Pt(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function Ao(){let e=Mt();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${rt}`)].some(t=>Pt(t,e)))}async function No(){let e=new URL(location.pathname+location.search,location.origin);return _(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")})}function qo(e,t,n){let o=n?t.cloneNode(!0):t;n&&et(o,n);let i=xe(e),r=xe(o);if(i.length!==r.length)throw new Error("Chapter text structure changed");let a=[];for(let[c,l]of i.entries()){let d=r[c];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[s,p]of l.entries()){let u=d[s];if(p.parentElement.localName!==u.parentElement.localName)throw new Error("Chapter text structure changed");p.data!==u.data&&a.push({node:p,before:p.data,after:u.data})}}return a}function Xn(e,t){let n=A,o,i,r,a,c=0,l=[];function d(){for(let{node:h,before:w,after:v}of l)h.data===v&&(h.data=w);l=[]}function s(){return i||(i=No().catch(h=>{throw i=void 0,h})),i}function p(){return r||(r=ge()==="0"?Promise.resolve(o.cloneNode(!0)):s().then(h=>{let w=h.querySelector(Wn);if(!w||w.querySelector("#oops"))throw new Error("Original chapter unavailable");return w}).catch(h=>{throw r=void 0,h})),r}async function u(){let{readingScope:h,readingMode:w,readingScript:v,readingIdioms:j}=n,k=ge(),N=`${h}:${w}:${v}:${k}:${j}`;if(a===N)return;a=N;let I=++c;if(d(),h!=="site"&&e.setConverter(void 0),!(h==="default"||h==="chapter"&&!o?.isConnected))try{if(h==="site"){let[T,m]=await Promise.all([$e(v,j),Fn(s,k).catch(()=>{})]);if(I!==c)return;l=Vn(document.body,T,m),e.setConverter(T)}else{let T=o,m=await p();if(I!==c)return;let L=!0;if(w==="auto"){let U=await bn(m.textContent);if(I!==c||!["originalSimplified","originalTraditional"].includes(U))return;L=(U==="originalSimplified"?"simplified":"traditional")!==v}let q=L?await $e(v,j):null;if(I!==c||!T.isConnected)return;l=qo(T,m,q)}for(let{node:T,after:m}of l)T.data=m}catch(T){if(I!==c)return;a=void 0,e.setConverter(void 0),console.warn("ESJ Helper: online reading conversion unavailable",T)}}async function f(){n=await se(),t?.(n.readingScope),b()}function b(){let w=Ao()?document.querySelector(Wn):null,v=w?.querySelector("#oops")?null:w;v!==o&&(o=v,r=void 0,a=void 0),u()}return document.addEventListener("click",h=>{!h.target.closest?.(".customizer-text-switch > .trans[data-encode]")||n.readingScope==="default"||(c++,a=void 0,d(),setTimeout(u,0))},!0),W(u),nn(f),window.addEventListener("pageshow",f),document.addEventListener("visibilitychange",()=>{document.hidden||f()}),f(),b}function Gn(){let e=document.title,t=e,n,o;function i(){document.title!==t&&(e=document.title);let r=n??e;try{n===void 0&&o&&(r=o(e))}catch{}t=r,document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&i()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(r){n=r,i()},setConverter(r){o=r,i()}}}var Ro=2e3,$t=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Uo=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],zo=Uo.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),it=`a:is(${zo.join(",")}, [href^="mqqapi:" i])`,Jn="esj-community-wrapper";function Kn(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(Jn,!!n.firstElementChild?.matches(`${it}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function Yn(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${$t} > :is(.discord, .qq, .${Jn}, ${it}),
    ${$t} > * > ${it}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${$t} > :has(> ${it}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:c}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",c)}let n=en();t(n);let o=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(A),Math.min(Ro,n.expiresAt-Date.now())):void 0,i=0;async function r(){let a=++i,c=await se();a===i&&(clearTimeout(o),t(c))}on(a=>{i++,clearTimeout(o),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&r()}),document.addEventListener("visibilitychange",()=>{document.hidden||r()}),r()}function Ho(){if(!Xt())return;Yn(),cn(),Vt();let e=sn(),t=zt(),n=Gn(),o=location.pathname.startsWith("/detail/"),i=Mt(),r=new Promise(Dt),a,c,l,d,s="default",p;function u(){!a||!c||(l=Gt(t,a,c),l.setReadingScope(s),d&&l.attachReadingHint(d))}function f(b){Q(b,[[".customizer-body",h=>{a=h,u()}],[".customizer-toggle",h=>{c=h,u()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",h=>{d=h.parentElement,Nt(d),l?.attachReadingHint(d)}]])}pt(()=>document.body,b=>{let h=Wt(b),w=[[".customizer",f],[".navbar .toolbar .tools",Kn],["body > .offcanvas-wrapper",v=>{if(o||i){let j=o?".book-detail":`${rt}[href*="${i}"]`;Q(v,[[j,k=>{(o||Pt(k,i))&&v.classList.add("esj-novel-comments")}]])}try{let j=ln(t,n,v,h);Q(v,[[".site-footer .footer-copyright",j]])}catch(j){console.warn("ESJ Helper: settings page unavailable",j)}finally{e()}}]];o&&w.push([".book-detail .sp-buttons",v=>{p=v,Bn(v,r),Pe().catch(()=>{})}]),Q(b,w),r.then(()=>{qt(),l?.finishLayout();let v=document.getElementById("esj-download-trigger");v?.nextElementSibling&&p.append(v),Q(b,[["body > .offcanvas-wrapper",j=>{let k=Xn(n,N=>{s=N,l?.setReadingScope(N)});i&&Q(j,[[rt,k],[".forum-content",k]])}]])})})}window.self===window.top&&pt(()=>document.head,Ho);})();
})();
