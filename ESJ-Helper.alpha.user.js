// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.3-alpha.4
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
(()=>{var He,ze=!1,At=new Set;function io(){if(!ze||!He)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),o=n.findIndex(l=>l.startsWith(t)),i=n[o]?.slice(t.length),r=i==="2"?"1":i==="1"?"2":void 0;if(!r||o>0&&ge()===r){ze=!1;return}let a=He.querySelector(`.trans[data-encode="${r}"]`);if(!a)return;ze=!1;let c=new MouseEvent("click",{bubbles:!0,cancelable:!0});c.preventDefault(),a.dispatchEvent(c)}function Be(){io();for(let e of At)e()}function Nt(e){He=e,new MutationObserver(Be).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Be()}function Rt(){ze=!0,window.addEventListener("pageshow",Be),Be()}function ge(){return He?.querySelector(".trans.active[data-encode]")?.dataset.encode}function Y(){let e=ge();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function W(e){At.add(e),e()}function _e(e){return new Promise(t=>setTimeout(t,e))}async function _(e,t,n,o){let i=new AbortController,r=setTimeout(()=>i.abort(),n);try{let a=await fetch(e,{...t,signal:i.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await o(a)}catch(a){throw i.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(r)}}function lt(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((o,i)=>{let r,a=setTimeout(()=>{i(new Error("图片请求超时")),r?.abort?.()},t);function c(d){clearTimeout(a),i(d)}function l(d){if(d.status<200||d.status>=300){c(new Error("图片请求失败：HTTP "+d.status));return}let s=d.response,u=s?.type?.split(";")[0].trim();if(!s?.size||u&&!u.startsWith("image/")&&u!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}clearTimeout(a),o(s)}try{r=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:l,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof r?.then=="function"&&r.then(l,c)}catch(d){c(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var ee="2.5.3-alpha.4",ao="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",Ut="esj-helper-release-check",so=360*60*1e3,co=900*1e3;function dt(e,t){let n=a=>{let c=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!c)throw new Error("Invalid script version");let l=c[4]==="alpha"?0:c[4]==="beta"?1:2;return[Number(c[1]),Number(c[2]),Number(c[3]),l,Number(c[5]??0)]},o=n(e),i=n(t),r=o.findIndex((a,c)=>a!==i[c]);return r===-1?0:Math.sign(o[r]-i[r])}function qt(){try{let e=JSON.parse(localStorage.getItem(Ut));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&dt(ee,e.version),e}catch{}return{version:null,nextCheck:0}}function zt(){let e=qt(),t,n=new Set;function o(){for(let d of n)d()}function i(d,s){e={version:d,nextCheck:Date.now()+s},o();try{localStorage.setItem(Ut,JSON.stringify(e))}catch{}}async function r(){let d=await _(ao,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,p=>p.text()),s=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=dt(ee,s);return{version:s,comparison:u}}function a(){return t||(t=r().then(d=>(i(d.version,so),d),d=>{throw i(e.version,co),d}).finally(()=>{t=void 0})),t}function c(){let d=qt();d.nextCheck>e.nextCheck&&(e=d),o(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&dt(ee,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:c,hasUpdate:l,subscribe:d=>n.add(d)}}var lo="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",uo="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var ut=new Map,Ht,pt;function po(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:o,to:i,input:r}=t.dataset,a=o+":"+i;n.has(a)||n.set(a,e.Converter({from:o,to:i})),t.dataset.output=n.get(a)(r)}),t.dataset.ready=""}function fo(){let e=document.createElement("script");if(e.textContent=`(${po.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>o=>{Object.assign(e.dataset,{from:t,to:n,input:o});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function $e(){return pt||(pt=new Promise((e,t)=>{let n=document.createElement("script"),o=(r,a)=>{clearTimeout(i),n.onload=n.onerror=null,n.remove(),r?t(r):e(a)},i=setTimeout(()=>o(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;o(null,typeof a?.Converter=="function"?a:fo())}catch(r){o(r)}},n.onerror=()=>o(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=uo;try{n.src=lo,document.head.appendChild(n)}catch(r){o(r)}}).then(e=>(Ht=e,e)).catch(e=>{throw pt=void 0,e})),pt}async function Oe(e,t){let n=await $e(),o=e+":"+t;if(!ut.has(o)){let i=t?"twp":"tw",r=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};ut.set(o,n.Converter(r))}return ut.get(o)}function Bt(){return!!Ht}var ve={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function Ie(e,t){let n=e();if(n){t(n);return}let o=new MutationObserver(()=>{let r=e();r&&(o.disconnect(),t(r))}),i=document.documentElement;o.observe(i||document,{childList:!0,subtree:!i})}function Dt(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var _t=5e3;function Q(e,t){let n=new Map(t),o,i=new MutationObserver(s=>{for(let{addedNodes:u}of s)for(let p of u)if(!(p.nodeType!==Node.ELEMENT_NODE||!e.contains(p))&&(a(f=>p.matches(f)?p:p.querySelector(f)),!n.size))return});function r(){i.disconnect(),clearTimeout(o)}function a(s){for(let[u,p]of n){let f=s(u);f&&(n.delete(u),p(f))}n.size||(r(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",r))}function c(){a(s=>e.querySelector(s))}function l(){clearTimeout(o),c(),n.size&&(o=setTimeout(r,_t))}function d(s){s.persisted&&(i.observe(e,{childList:!0,subtree:!0}),l())}c(),n.size&&(i.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",r),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):o=setTimeout(r,_t))}var Ae="esj-helper-compact-nav",Se="#esj-helper-settings-view";function be(){return new URL(Se,location.href).href}function ft(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function De(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function Vt(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${Ae} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${Ae} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function Ft(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function mo(e,t,n){let o=e.closest(".navbar"),i=t.closest(".site-branding"),r;function a(){let{width:d,left:s,right:u}=e.getBoundingClientRect();if(!d){o.classList.remove(Ae);return}let p=o.classList.contains(Ae)?t.getBoundingClientRect().width:0,f=-1/0;for(let h of i.querySelectorAll(".site-logo, .offcanvas-toggle")){if(h===t)continue;let w=Ft(h);if(!w)continue;let v=h.parentElement===t.parentElement&&t.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING;f=Math.max(f,w.right-(v?p:0))}let b=1/0;for(let h of n.children){let w=Ft(h);w&&(b=Math.min(b,w.left))}o.classList.toggle(Ae,s<f+8||u>b-8)}function c(){r===void 0&&(r=requestAnimationFrame(()=>{r=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(c);for(let s of[o,i,e,n])d.observe(s)}let l=new MutationObserver(c);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",c),window.addEventListener("orientationchange",c),window.addEventListener("pageshow",c),a()}function Wt(e){let t=[],n,o=!1,i,r;function a({link:s,label:u}){s.lang=n;let p=ft(n);u.textContent!==p&&(u.textContent=p)}function c({menu:s,item:u,link:p,activeItems:f}){if(u.classList.toggle("active",o),o){for(let b of s.querySelectorAll(":scope > li.active"))b!==u&&(f.add(b),b.classList.remove("active"));p.setAttribute("aria-current","page")}else{for(let b of f)b.classList.add("active");f.clear(),p.removeAttribute("aria-current")}}function l(s,u){function p(){[...s.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(E=>E.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}p();let f=document.createElement("li"),b=document.createElement("a"),h=document.createElement("span");b.href=be(),b.className="esj-helper-settings-link",u?(h.append(b),f.append(h),b.addEventListener("click",De)):(b.append(h),f.append(b));let w={menu:s,item:f,link:b,label:u?b:h,activeItems:new Set};t.push(w),a(w),s.append(f),c(w),new MutationObserver(()=>{f.parentElement===s&&(s.lastElementChild!==f&&(s.append(f),p()),o&&c(w))}).observe(s,{childList:!0})}function d(){if(!r||!i)return;let s,u;function p(){s&&u&&mo(i,s,u)}Q(i.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',f=>{s=f,p()}],[".toolbar .tools",f=>{u=f,p()}]])}return W(()=>{n=Y();for(let s of t)a(s)}),Q(e,[["#mobile-menu .offcanvas-menu > ul.menu",s=>{r=s,l(s,!0),d()}],[".navbar .site-menu > ul",s=>{i=s,l(s,!1),d()}]]),s=>{o=s;for(let u of t)c(u)}}var Fe=["正在檢查更新…","正在检查更新…"];function Ve(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function We(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var Ce='"Maven Pro", Helvetica, Arial, sans-serif';function Xt(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
    `,document.head.appendChild(i),t.classList.add("esj-helper-customizer");let r=document.createElement("p");r.className="esj-customizer-reading-hint",r.hidden=!0;let a=document.createElement("span");a.style.fontFamily=Ce,r.attachShadow({mode:"open"}).append(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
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
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),s=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=be();let p=s.querySelector(".update-label"),f=s.querySelector(".update-action-dot"),b=l.querySelector(".result"),h=b.querySelector("span"),w=b.querySelector("a"),v=[d,s],j,E=!1;e.subscribe(P);function P(){let g=e.hasUpdate(),L=c.lang==="zh-Hans",R=L?"检查更新":"檢查更新",U=L?"[发现新版本]":"[發現新版本]";p.textContent=g?R+U:R,o.hidden=f.hidden=!g}function A(){let g=Y(),L=g==="zh-Hans";c.lang=r.lang=g,d.textContent=L?"诊断":"診斷",u.textContent=ve.moreSettings[Number(L)],a.textContent=L?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",P(),j&&(h.textContent=j(L)),w.href=Ve(L),w.hidden=!E}async function T(g,L){E=!1,j=g,v.forEach(R=>{R.disabled=!0}),b.hidden=!1,A();try{j=await L()}finally{A(),v.forEach(R=>{R.disabled=!1})}}return d.addEventListener("click",()=>T(g=>g?"正在诊断…":"正在診斷…",async()=>{let g=await $e().then(()=>!0,()=>!1);return L=>L?`网页注入已加载
OpenCC依赖库${g?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${g?"已載入":"載入失敗"}`})),s.addEventListener("click",()=>T(g=>Fe[Number(g)],async()=>{let{message:g,available:L}=await We(e);return E=L===!0,R=>g[Number(R)]})),W(A),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(g){g.after(r)},setReadingScope(g){r.hidden=g==="default"},finishLayout(){c.nextElementSibling&&t.append(c)}}}var je="esj-helper-preferences",mt="esj-helper-early-styles";var Re={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},N=Object.freeze({embedSynopsis:!0,embedContents:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:Re.chapterConcurrency[1],imageConcurrency:Re.imageConcurrency[1]});function go(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(je,null),write:e=>GM.setValue(je,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(je,null),write:e=>GM_setValue(je,e)}}var te=go(),Xe=new EventTarget,Yt=!!te,Ge,Jt=Promise.resolve();function Qt(e){let t=Jt.then(e);return Jt=t.catch(()=>{}),t}function Kt(e,t){let n=N[t];return!Number.isInteger(e)||e<1||e>6?n:Re[t].reduce((o,i)=>Math.abs(i-e)<Math.abs(o-e)?i:o,n)}function Zt(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:N.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:N.script,engine:t.engine==="opencc"?"opencc":N.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:N.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:N.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Kt(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Kt(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function gt(){try{return Zt(localStorage.getItem(je))}catch{return null}}function Ne(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function en(){if(!te)return Ne(gt()??N);try{let e=JSON.parse(localStorage.getItem(mt)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...Ne(e),expiresAt:e.expiresAt}}catch{}return Ne(N)}function Je(e){if(te)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(mt,JSON.stringify({...Ne(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(mt)}catch{}}function ce(){return Qt(async()=>{if(Ge)return Ge;if(te)try{let e=Zt(await te.read()),t=e?null:gt();t&&await te.write(JSON.stringify(t));let n=e??t??N;return Je(n),n}catch{Je()}return gt()??N})}function tn(e){return Xe.dispatchEvent(new CustomEvent("early-styles",{detail:Ne(e)})),Qt(async()=>{try{let t=JSON.stringify(e);return te?await te.write(t):localStorage.setItem(je,t),Ge=void 0,Je(e),te?"shared":"local"}catch{return Ge=e,Je(),"temporary"}}).then(t=>(Xe.dispatchEvent(new Event("change")),t))}function nn(e){Xe.addEventListener("change",e)}function on(e){Xe.addEventListener("early-styles",t=>e(t.detail))}var le={...ve,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function ht(e,t=["default","auto","override"]){return t.map((n,o)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${o===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function rn(e){return Re[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function an(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${ht("exportMode")}</div>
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
              <div class="esj-setting-modes">${ht("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${ht("readingMode",["auto","override"])}</div>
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
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:o,embedContents:i,exportMode:r,script:a,engine:c,idioms:l}=n.elements,d=e.querySelector("#esj-reading-preferences"),{hideComments:s,hideSocialIcons:u,readingScope:p,readingMode:f,readingScript:b,readingIdioms:h}=d.elements,w=e.querySelector("#esj-network-preferences"),{chapterConcurrency:v,imageConcurrency:j}=w.elements,E=e.querySelectorAll("[data-preference-fields]"),P=n.querySelector("#esj-export-mode-hint"),A=n.querySelector("[data-option-group]"),T=d.querySelector("#esj-reading-mode-hint"),g=d.querySelector("#esj-reading-scope-hint"),L=d.querySelector("[data-reading-modes]"),R=d.querySelector("[data-reading-options]"),U=n.querySelector("[data-save-status]"),D=e.querySelector("[data-reset-status]"),X=e.querySelector("[data-reset-preferences]"),G=e.querySelector(".esj-reset-dialog"),z=e.querySelector("[data-check-updates]"),oe=e.querySelector("[data-update-result]"),S=e.querySelector("[data-update-status]"),$=e.querySelector("[data-update-link]"),M=0,F,re,k=0,Te=0,q;function ue(){let C=a.value==="original";A.disabled=r.value==="default",c.disabled=C,l.closest("[data-idioms-row]").hidden=c.value!=="opencc"||C,P.textContent=le[r.value+"Hint"][M],L.hidden=p.value!=="chapter",R.hidden=p.value==="default",g.textContent=le[p.value+"ScopeHint"][M],T.textContent=le[f.value==="override"?"readingOverrideHint":"readingAutoHint"][M]}function pe(){U.textContent=le[F]?.[M]??"",D.textContent=le[re]?.[M]??""}async function fe(C,Z=!1){let ie=++Te;F=re=void 0,pe();let ae=await tn(C);if(ie!==Te)return;let m=ae==="temporary"?"saveFailed":ae==="local"?"saveLocal":void 0;Z?re=ae==="shared"?"resetDone":ae==="local"?"resetLocal":m:F=m,pe()}function me(C){U.textContent="",U=C.currentTarget.querySelector("[data-save-status]"),fe({embedSynopsis:o.checked,embedContents:i.checked,exportMode:r.value,script:a.value,engine:c.value,idioms:l.checked,hideComments:s.checked,hideSocialIcons:u.checked,readingScope:p.value,readingMode:f.value,readingScript:b.value,readingIdioms:h.checked,chapterConcurrency:Number(v.value),imageConcurrency:Number(j.value)}),ue()}n.addEventListener("change",me),d.addEventListener("change",me),w.addEventListener("change",me);function xe(){S.textContent=q?.message[M]?.replace(/。/g,"")??"",$.href=Ve(M===1),$.hidden=q?.available!==!0,oe.hidden=!q}z.addEventListener("click",async()=>{z.disabled=!0,q={message:Fe},xe(),q=await We(t),z.disabled=!1,xe()});function Le(C){o.checked=C.embedSynopsis,i.checked=C.embedContents,r.value=C.exportMode,a.value=C.script,c.value=C.engine,l.checked=C.idioms,s.checked=C.hideComments,u.checked=C.hideSocialIcons,p.value=C.readingScope,f.value=C.readingMode,b.value=C.readingScript,h.checked=C.readingIdioms,v.value=C.chapterConcurrency,j.value=C.imageConcurrency,ue()}X.addEventListener("click",()=>{G.showModal()}),G.addEventListener("submit",C=>{C.preventDefault(),G.open&&(G.close(),C.submitter?.value==="reset"&&(Le(N),fe(N,!0)))});async function Ue(){let C=++k;X.disabled=!0;for(let ie of E)ie.disabled=!0;let Z=await ce();if(C===k){Le(Z),X.disabled=!1;for(let ie of E)ie.disabled=!1}}return W(()=>{M=Y()==="zh-Hans"?1:0;for(let C of e.querySelectorAll("[data-label]"))C.textContent=le[C.dataset.label][M];for(let C of[v,j]){let Z=C.options[1];Z.textContent=`${Z.value}（${le.defaultMode[M]}）`}A.setAttribute("aria-label",le.exportPreferences[M]),ue(),pe(),xe()}),{loadPreferences:Ue,closeResetDialog:()=>G.close()}}var x="esj-helper-settings-page",ne="esj-helper-settings-open",Ke="esj-helper-settings-route-style",sn=`
    :root.${ne} body > .offcanvas-wrapper > :not(#${x}),
    :root.${ne} body > .navbar > .customizer,
    :root.${ne} body > .navbar > .customizer-backdrop,
    :root.${ne} body > .scroll-to-top-btn,
    :root.${ne} body > .scroll-to-end-btn { display: none !important; }
`;function cn(){if(location.hash!==Se)return;let e,t,n=!0;function o(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(ne),window.removeEventListener("hashchange",r),window.removeEventListener("pagehide",i))}function i(){o()}function r(){location.hash!==Se&&i()}return Ie(()=>document.documentElement,a=>{if(!n||location.hash!==Se||document.getElementById(Ke))return;let c=document.createElement("style");c.id=Ke,c.textContent=sn,(document.head||a).append(c),e=a,e.classList.add(ne),t=setTimeout(i,4e3),window.addEventListener("hashchange",r),window.addEventListener("pagehide",i)}),o}function ln(){let e=document.createElement("style"),t=!document.getElementById(Ke);t&&(e.id=Ke),e.textContent=`${t?sn:""}
    #${x}[hidden],
    #${x} [hidden] { display: none !important; }

    #${x} .page-title { margin-bottom: 32px; }
    #${x} .esj-settings-panels { max-width: 830px; }
    #${x} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${x} .card-body { padding: 1rem 1.25rem; }
    #${x} .esj-settings-card fieldset { min-width: 0; }
    #${x} .esj-setting-options:disabled { color: #677580; }
    #${x} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${x} .esj-embed-row { align-items: flex-end; }
    #${x} .esj-reset-footer,
    #${x} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${x} .esj-reset-dialog form { justify-content: flex-end; }
    #${x} .esj-reset-footer .btn,
    #${x} .esj-reset-dialog .btn { margin: 0; }
    #${x} .esj-reset-dialog:not([open]) { display: none; }
    #${x} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${x} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${x} .esj-setting-row small { display: block; color: #677580; }
    #${x} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${x} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${x} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${x} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${x} .esj-reading-details { margin-top: 12px; }
    #${x} .esj-setting-options { display: grid; gap: 10px; }
    #${x} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${x} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${x} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${x} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${x} .esj-setting-modes input:disabled { opacity: .45; }
    #${x} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${x} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${x} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${x} .esj-setting-hint:empty { display: none; }
    #${x} [data-update-result] { margin-bottom: 0; }
    #${x} [data-update-link] { margin-inline-start: .5em; }
    #${x} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${x} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${x} .esj-setting-switch:checked { background: #087dab; }
    #${x} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${x} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${x} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `,document.head.append(e)}function dn(e,t,n,o){let i=document.createElement("main");i.id=x,i.hidden=!0,i.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,i.setAttribute("aria-labelledby","esj-helper-settings-title");let r=i.querySelector("h1"),{loadPreferences:a,closeResetDialog:c}=an(i.querySelector(".esj-settings-panels"),e);function l(){let s=Y();i.lang=s,r.textContent=ft(s),i.hidden||t.setViewTitle(r.textContent+" - ESJ Zone")}function d(){let s=location.hash===Se;document.documentElement.classList.toggle(ne,s),s!==!i.hidden&&(s||c(),i.hidden=!s,o(s),s?(a(),t.setViewTitle(r.textContent+" - ESJ Zone"),De(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),r.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(i);try{d()}catch(s){throw document.documentElement.classList.remove(ne),i.remove(),o(!1),t.setViewTitle(void 0),s}return W(l),document.addEventListener("click",s=>{if(i.hidden||s.defaultPrevented||s.button!==0||s.ctrlKey||s.metaKey||s.shiftKey||s.altKey)return;let u=s.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let p=new URL(location.href);p.hash="",u.href===p.href&&(s.preventDefault(),history.pushState(history.state,"",u.href),d(),De())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",s=>{s.persisted&&!i.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!i.hidden&&a()}),s=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=be(),u.textContent=`ESJ Helper V${ee}`,s.prepend(u,document.createElement("br"))}}function un(e){let t=document.createElement("style");t.textContent=`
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
    </dialog>`,document.body.appendChild(i);let a=r.querySelector("dialog"),c=r.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),s=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),p=l.elements.namedItem("title"),f=l.elements.namedItem("author"),b=a.querySelector("#esj-range-hint"),h=a.querySelector("#esj-range-preview"),w=a.querySelector(".esj-status"),v=l.elements.namedItem("start"),j=l.elements.namedItem("end"),E=l.elements.namedItem("script"),P=l.elements.namedItem("engine"),A=l.querySelector(".esj-engine"),T=l.elements.namedItem("idioms"),g=E.querySelector('[value="original"]');return{trigger:n,triggerLabel:o,root:r,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:p,authorInput:f,rangeHint:b,rangePreview:h,status:w,from:v,to:j,scriptOption:E,engineOptions:P,enginePanel:A,idiomsOption:T,originalOption:g}}var ho=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function yt(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",o=/^作者\s*[:：]\s*/,r=Array.from(e.querySelectorAll("ul.book-detail > li")).map(c=>c.textContent.replace(/\s+/g," ").trim()).find(c=>o.test(c))?.replace(o,"")||"",a=e.querySelector("#details .description");return{title:n,author:r,synopsis:a}}function Ye(e=document,t=new Map){let n=[],o=[],i=e.getElementById("chapterList");if(!i)return{chapters:n,extras:o};let r=new Map;function a(l){if(!l||!i.contains(l))return[];if(!r.has(l)){let d=a(l.parentElement.closest("details")),s=l.querySelector(":scope > summary")?.textContent.trim();r.set(l,s?[...d,{title:s}]:d)}return r.get(l)}let c=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return i.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let s;try{s=new URL(l.getAttribute("href"),location.href)}catch{return}s.hash="";let u=ho.has(s.hostname)&&["https:","http:"].includes(s.protocol)?location.origin+s.pathname+s.search:s.href,p=t.get(u),f=p?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!f)return;let b=p?.sections??a(l.closest("details")),h={title:f,url:u,sections:b,position:d};(c.test(f)?o:n).push(h)}),n.length?{chapters:n,extras:o}:{chapters:o,extras:[]}}var bt;function pn(){return bt||(bt=_(location.href,{credentials:"same-origin"},6e3,e=>e.text()).then(e=>{let t=new DOMParser().parseFromString(e,"text/html"),{chapters:n,extras:o}=Ye(t);if(!(n.length||o.length)||!t.querySelector(".book-detail h2"))throw new Error("Original book details unavailable");return{book:yt(t),chapters:new Map([...n,...o].map(i=>[i.url,i]))}}).catch(()=>(bt=void 0,null))),bt}function fn(e,t,n){let o=e.chapters.slice(t.start-1,t.end),r=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...r,...o];return n==="epub"&&r.length&&a.some(c=>c.sections.length)&&a.sort((c,l)=>c.position-l.position),{selection:a,chapterCount:o.length,extraCount:r.length}}var xt;function mn(e,t){let n=new Map;for(let o=0;o<e.length;o++)e.charCodeAt(o)>1e4&&!n.has(e[o])&&n.set(e[o],t[o]);return n}async function bo(){let e=await _(new URL("/assets/js/chinese_convert.js",location.origin),{credentials:"same-origin"},2e4,o=>o.text()),t=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2],n=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(e)?.[2];if(!t||t.length!==n?.length)throw new Error("無法讀取站內簡繁字表");return{simplified:mn(n,t),traditional:mn(t,n)}}function Ee(){return xt||(xt=bo().catch(e=>{throw xt=void 0,e})),xt}async function gn(e){let t=typeof unsafeWindow>"u"?window:unsafeWindow,n=e==="simplified"?t.Simplified:t.Traditionalized;if(typeof n=="function")return i=>n.call(t,i);let o=(await Ee())[e];return i=>Array.from(i,r=>o.get(r)??r).join("")}async function hn(e,t,n,o){if(e==="original")return null;try{return t==="opencc"?await Oe(e,n):await gn(e)}catch{throw new Error(o)}}function yo(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return n?(n.querySelectorAll("script, style, noscript").forEach(o=>o.remove()),bn(n.textContent,t)):"originalUnknown"}function bn(e,t){let n=e.slice(0,6e3),o=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(o>=5&&o*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let i=0,r=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,s=t.traditional.get(l)||l;d===l&&s!==l&&i++,s===l&&d!==l&&r++}let a=Math.max(i,r),c=Math.min(i,r);return c>=3&&c*4>=a?"originalMixed":a<3||a<c*3?"originalUnknown":i>r?"originalSimplified":"originalTraditional"}async function yn(e){try{return bn(e,await Ee())}catch{return"originalUnknown"}}var Qe=new Map;async function xn(e,t){try{let n=await Ee(),o=await Promise.all(e.map(({url:r})=>{if(new URL(r).origin!==location.origin)return"originalUnknown";if(!Qe.has(r)){let a=t(()=>_(r,{credentials:"same-origin"},6e3,c=>c.text())).then(c=>yo(c,n)).catch(()=>(Qe.delete(r),"originalUnknown"));Qe.set(r,a)}return Qe.get(r)})),i=new Set(o.filter(r=>r!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function Ze(e){let t=[],n=0;function o(){for(;t.length&&n<e();)n++,t.shift()()}return i=>new Promise((r,a)=>{t.push(async()=>{try{r(await i())}catch(c){a(c)}finally{n--,o()}}),o()})}function qe(e,t,n,o){let i=0;return o(i,e.length),Promise.all(e.map(r=>t(async()=>{let a=await n(r);return o(++i,e.length),a})))}var wn=3;async function et(e){for(let t=0;t<wn;t++)try{return await _(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===wn-1)throw n;await _e(1500*(t+1))}}function tt(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function xo(e){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!n)return null;let o=[];return n.querySelectorAll("p").forEach(i=>{let r=i.cloneNode(!0);r.querySelectorAll("br").forEach(c=>c.replaceWith(`
`)),r.querySelectorAll("img").forEach(c=>c.replaceWith("[图]"));let a=r.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();o.push(a)}),o.join(`

`).replace(/\n{3,}/g,`

`).trim()}async function vn(e,t,n,o,i,r,a){let c=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(o?"，附录 "+o+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),l=0,s=(await qe(e,a,async u=>{let p=i?i(u.title):u.title;try{let f=await et(u),b=xo(f);if(b===null)throw new Error("未找到正文");return p+`

`+(i?i(b):b)}catch(f){return l++,p+`

[抓取失败: `+(f&&f.message)+" "+u.url+"]"}},r)).filter(Boolean).join(`


`);return tt(t.title+".txt",new Blob(["\uFEFF"+c+`

`+s],{type:"text/plain;charset=utf-8"})),{failedChapters:l}}function wo(e,t){let n=[[0,0]],o=0,i=e.length,r=t.length;for(;o<i&&o<r&&e[o]===t[o];)o++;for(o&&n.push([o,o]);i>o&&r>o&&e[i-1]===t[r-1];)i--,r--;let a=r-o+1,c=i-o+1;if(a>1&&c>1&&a*c<=32768){let l=new Uint16Array(a*c);for(let d=c-2;d>=0;d--)for(let s=a-2;s>=0;s--){let u=d*a+s;l[u]=e[o+d]===t[o+s]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,s=0;d<c-1&&s<a-1;){let u=d*a+s;e[o+d]===t[o+s]?n.push([o+ ++d,o+ ++s]):l[u+1]>l[u+a]?s++:d++}}return n.push([i,r],[e.length,t.length]),n}function vt(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),o=n.flat(),i=Array.from(t(e.join(""))),r=o.length===i.length?[[0,0],[o.length,i.length]]:wo(o,i),a=0,c=0,l=0;return n.map((d,s)=>{for(a+=d.length;l+1<r.length-1&&a>=r[l+1][0];)l++;let[u,p]=r[l],[f,b]=r[l+1],h=s===e.length-1||f===u?b:p+Math.round((a-u)*(b-p)/(f-u)),w=i.slice(c,h).join("");return c=h,w})}function ye(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",o='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',i=t?`${o},${t}`:o,r=[],a=[];function c(){a.length&&r.push(a),a=[]}function l(d){for(let s of d.childNodes)s.nodeType===Node.TEXT_NODE?a.push(s):s.nodeType===Node.ELEMENT_NODE&&(s.matches(i)?c():s.matches(n)?l(s):(c(),l(s),c()))}return e.matches(i)||l(e),c(),r}function nt(e,t){for(let n of ye(e)){let o=vt(n.map(i=>i.data),t);n.forEach((i,r)=>{i.data=o[r]})}}var Sn=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,vo="http://www.w3.org/2000/xmlns/";function St(e){for(let i of e.querySelectorAll("*")){if(!Sn.test(i.localName)){i.replaceWith(...i.childNodes);continue}for(let r of Array.from(i.attributes))(!Sn.test(r.localName)||r.name==="xmlns"||r.namespaceURI===vo)&&i.removeAttributeNode(r)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let i=n.nextNode();i;){let r=n.nextNode();i.remove(),i=r}for(let i of e.querySelectorAll("hr"))if(i.parentElement.matches("em,strong,b,i,s,span,a,p")){let r=t.createElement("span");r.setAttribute("role","separator"),r.style.cssText="display:block;border-top:1px solid",i.replaceWith(r)}Cn(e);let o=t.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return new XMLSerializer().serializeToString(o).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function Cn(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(Cn(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function jn(e,t,n,o){let r=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return r?Ct(r,t,n,o):null}function Ct(e,t,n,o,i=!1){let r=e.ownerDocument;e.querySelectorAll("script,style").forEach(c=>c.remove()),o&&nt(e,o);let a=[];return e.querySelectorAll("img").forEach(c=>{let l=c.closest("picture")||c,d=c.getAttribute("src")||c.getAttribute("data-src")||c.getAttribute("data-original");if(!d){l.remove();return}let s;try{s=new URL(d,location.href).href}catch{l.remove();return}let u=n[s]||(n[s]="img"+ ++t.n);a.push({url:s,id:u});let p=r.createElement("img");if(p.setAttribute("src","images/"+u),p.setAttribute("alt",c.getAttribute("alt")??""),i)for(let f of["style","width","height"])c.hasAttribute(f)&&p.setAttribute(f,c.getAttribute(f));l.replaceWith(p)}),{html:St(e),images:a}}var So=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),Co=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),jo=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),Eo={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function En(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function ko(e,t){let n=t.style,o=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),o&&(n.textAlign=o),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let i=Number(e.getAttribute("size"));i>=1&&i<=7&&Number.isInteger(i)&&(n.fontSize=`${[10,13,16,18,24,32,48][i-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let i of jo){let r=e.style.getPropertyValue(i);r&&!/\b(?:url|var)\s*\(/i.test(r)&&n.setProperty(i,r)}}function jt(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let o=Co.get(e.localName)??e.localName;if(!So.has(o)){for(let r of e.childNodes)jt(r,t);return}let i=n.createElement(o);ko(e,i);for(let r of["lang","dir"])e.hasAttribute(r)&&i.setAttribute(r,e.getAttribute(r));if(o==="a"){let r=En(e.getAttribute("href"),["http:","https:","mailto:"]);r&&i.setAttribute("href",r)}if(o==="img"){let r=["data-original","data-src","src"].map(a=>En(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!r)return;i.setAttribute("src",r),i.setAttribute("alt",e.getAttribute("alt")??"")}for(let r of Eo[o]??[]){let a=e.getAttribute(r);/^\d+$/.test(a)&&i.setAttribute(r,a)}for(let r of e.childNodes)jt(r,i);t.append(i)}function kn(e,t,n,o){if(!e)return null;let i=document.implementation.createHTMLDocument();return jt(e,i.body),!i.body.textContent.replace(/[\s\u200b]/g,"")&&!i.body.querySelector("img")?null:Ct(i.body,t,n,o,!0)}var de={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},Et={id:"cover-page",href:"cover.xhtml",title:"封面"},rt={id:"contents",href:"contents.xhtml"},kt={id:"synopsis",href:"synopsis.xhtml"},ot={id:"navigation",href:"navigation.xhtml"};function Tt(e,t,n,{navigationDocument:o=!1}={}){function i(d){return"<ol>"+d.map(s=>`<li><a href="${H(s.href)}">${H(s.title)}</a>`+(s.children?i(s.children):"")+"</li>").join("")+"</ol>"}let r=o?e:e.filter(d=>d.id!==rt.id),a=`<h1>${H(t)}</h1>${i(r)}`,c=o?`<nav epub:type="toc">${a}</nav>`:a,l=o?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${H(n)}">
<head><title>${H(t)}</title>${l}</head>
<body>${c}</body>
</html>`}function Tn(){return`<?xml version="1.0" encoding="UTF-8"?>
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
</html>`}function Ln(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${de.href}" alt="${H(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function Mn(e,t,n,o,i){let r=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${ot.id}" href="${ot.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(s=>`<item id="${s.id}" href="${s.href}" media-type="application/xhtml+xml"/>`),...o.map(s=>`<item id="${s.id}" href="${s.href}" media-type="${s.type}"${s.id===de.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(s=>`<itemref idref="${s.id}"/>`).join(`
    `),c=t.author?`
    <dc:creator id="creator">${H(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=i?`
    <meta name="cover" content="${de.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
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
</package>`}function Pn(e,t){let n=[];for(let o of e){let i=n;for(let r of o.sections||[]){let a=i[i.length-1];if(a?.section!==r){let c=t?t(r.title):r.title;a={section:r,title:c,href:o.href,children:[]},i.push(a)}i=a.children}i.push(o)}return n}function $n(e,t,n){let o=new Map,i=0,r=1;function a(l,d){r=Math.max(r,d),o.has(l.href)||o.set(l.href,o.size+1);let s="nc"+ ++i,u="  ".repeat(d+1),p=l.children?.map(f=>a(f,d+1)).join("")||"";return`${u}<navPoint id="${s}" playOrder="${o.get(l.href)}">
${u}  <navLabel><text>${H(l.title)}</text></navLabel>
${u}  <content src="${H(l.href)}"/>
${p}${u}</navPoint>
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
</ncx>`}function H(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var On=15e3,To=56e5,In=8e3,ke={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},An={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function Nn(e){try{return await _(e,{credentials:"omit"},On,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return lt(n.href,On)}}function Lo(){let e=new Set;function t(o){if(!o?.trim())return;let i;try{i=new URL(o.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(i.protocol)||i.username||i.password)return;let r=i.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(r)||(i.hash="",e.add(i.href))}function n(o){t(o.getAttribute("data-original")),t(o.getAttribute("data-src")),t(o.currentSrc),t(o.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let o of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(o).forEach(i=>t(i.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(o=>{let i=[o.getAttribute("alt"),o.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(i)&&n(o)}),e}async function Mo(e){let t=new URL(e).origin===location.origin;try{return await _(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},In,n=>n.blob())}catch(n){if(t)throw n;return lt(e,In)}}async function Rn(e,t,n,o){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,o);try{let r=t===ke.jpg,a=i.getContext("2d",{alpha:!r});r&&(a.fillStyle="#fff",a.fillRect(0,0,i.width,i.height)),a.drawImage(e,0,0,i.width,i.height);let c=await new Promise(l=>i.toBlob(l,t,.92));if(!c||c.type!==t)throw new Error("无法生成 EPUB 图片");return c}finally{i.width=i.height=1}}async function qn(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),o=Object.keys(An).find(a=>An[a].every((c,l)=>n[l]===c));if(!o&&(e.type===ke.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=o?e.slice(0,e.size,ke[o]):e,r=await createImageBitmap(i);try{let a=Math.min(1,Math.sqrt(To/(r.width*r.height)));if(o&&a===1)return{blob:e,extension:o};let c=o==="jpg"?"jpg":"png",l=Math.floor(r.width*a),d=Math.floor(r.height*a);return{blob:await Rn(r,ke[c],l,d),extension:c}}finally{r.close()}}async function Po(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),o=await Rn(t,de.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await o.arrayBuffer())}finally{t.close()}}async function Un(){let e=Lo();for(let t of e)try{return{data:await Po(await Mo(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var $o=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let o=0;o<8;o++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function Oo(e){let t=4294967295;for(let n=0;n<e.length;n++)t=$o[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function Io(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var K=new TextEncoder;function I(e,t){e.push(t&255,t>>>8&255)}function V(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var it=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],o=0,[i,r]=Io();for(let d of this.entries){let s=K.encode(d.name),u=Oo(d.data),p=d.data.length,f=[];V(f,67324752),I(f,20),I(f,2048),I(f,0),I(f,i),I(f,r),V(f,u),V(f,p),V(f,p),I(f,s.length),I(f,0),t.push(new Uint8Array(f),s,d.data),V(n,33639248),I(n,20),I(n,20),I(n,2048),I(n,0),I(n,i),I(n,r),V(n,u),V(n,p),V(n,p),I(n,s.length),I(n,0),I(n,0),I(n,0),I(n,0),V(n,0),V(n,o);for(let b=0;b<s.length;b++)n.push(s[b]);o+=30+s.length+p}let a=n.length,c=o;t.push(new Uint8Array(n));let l=[];return V(l,101010256),I(l,0),I(l,0),I(l,this.entries.length),I(l,this.entries.length),V(l,a),V(l,c),I(l,0),t.push(new Uint8Array(l)),new Blob(t,{type:"application/epub+zip"})}};function zn({html:e,images:t},n){if(!t?.length)return e;let i=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return i.querySelectorAll("img").forEach(r=>{let a=r.getAttribute("src")||"";if(!a.startsWith("images/"))return;let c=n.get(a.slice(7));c?r.setAttribute("src",c.href):r.replaceWith("[图片下载失败]")}),St(i)}async function Hn(e,t,n,o,{contentsLanguage:i,embedContents:r,synopsis:a,runChapterTask:c,imageConcurrency:l}){let d=Ze(()=>l),s=d(Un),u={n:0},p={},f=kn(a,u,p,n),b=[...f?.images??[]],h=0,w=await qe(e,c,async S=>{let $=n?n(S.title):S.title;try{let M=await et(S),F=jn(M,u,p,n);if(F===null)throw new Error("未找到正文");return F.images.forEach(re=>b.push(re)),{title:$,...F}}catch(M){return h++,{title:$,html:'<div class="chapter"><p>[抓取失败: '+H(M&&M.message)+" "+H(S.url)+"]</p></div>"}}},o),v=[],j=new Set;b.forEach(S=>{j.has(S.url)||(j.add(S.url),v.push(S))});let P=(await qe(v,d,async S=>{try{let{blob:$,extension:M}=await qn(await Nn(S.url),S.url),F=`images/${S.id}.${M}`;return{id:S.id,href:F,type:ke[M],data:new Uint8Array(await $.arrayBuffer())}}catch{}},(S,$)=>{$&&o(S,$,"images")})).filter(Boolean),A=new Map(P.map(S=>[S.id,S]));o(0,0,"cover");let T=await s;o(0,0,"packing"),await _e(0);let g=new it;g.add("mimetype",K.encode("application/epub+zip")),g.add("META-INF/container.xml",K.encode(Tn()));let L="esj-"+Date.now();T.data&&(g.add("OEBPS/"+de.href,T.data),g.add("OEBPS/"+Et.href,K.encode(Ln(t.title)))),P.forEach(S=>g.add("OEBPS/"+S.href,S.data));let R=[];w.forEach((S,$)=>{let M="chapter"+($+1)+".xhtml";g.add("OEBPS/"+M,K.encode(Lt(S.title,zn(S,A)))),R.push({id:"chapter"+($+1),href:M,title:S.title,sections:e[$].sections})});let U=T.data?[Et]:[],D=await i==="zh-Hant",X=D?"目錄":"目录";if(f){let S=D?"簡介":"简介";U.push({...kt,title:S}),g.add("OEBPS/"+kt.href,K.encode(Lt(S,zn(f,A))))}r&&U.push({...rt,title:X}),U.push(...R);let G=T.data?[de,...P]:P,z=Pn(U,n);r&&g.add("OEBPS/"+rt.href,K.encode(Tt(z,X,t.language))),g.add("OEBPS/"+ot.href,K.encode(Tt(z,X,t.language,{navigationDocument:!0}))),g.add("OEBPS/toc.ncx",K.encode($n(L,t.title,z))),g.add("OEBPS/package.opf",K.encode(Mn(L,t,U,G,!!T.data)));let oe=g.generate();return tt(t.title+".epub",oe),{images:P.length,coverStatus:T.status,failedChapters:h,failedImages:v.length-P.length}}var Ao={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},Bn={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function _n(e,t){let{trigger:n,triggerLabel:o,root:i,dialog:r,dialogTitle:a,form:c,fields:l,close:d,moreSettings:s,titleInput:u,authorInput:p,rangeHint:f,rangePreview:b,status:h,from:w,to:v,scriptOption:j,engineOptions:E,enginePanel:P,idiomsOption:A,originalOption:T}=un(e),g,L,R,U,D=0,X=0,G,z=N,oe,S=!1,$,M=()=>"",F=Ze(()=>z.chapterConcurrency);function re(m){m.preventDefault(),m.returnValue=!0}function k(m,...y){return ve[m][$==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(O,B)=>y[B])}function Te(){if($=Y(),o.textContent!==k("download")&&(o.textContent=k("download")),n.lang=$,r.lang!==$){r.lang=$;for(let m of r.querySelectorAll("[data-text]"))m.textContent=k(m.dataset.text);for(let m of r.querySelectorAll("[data-aria]"))m.setAttribute("aria-label",k(m.dataset.aria));p.placeholder=k(p.dataset.placeholder),r.open&&(pe(),h.textContent=M())}}W(Te);function q(m=()=>"",y=!1){M=m,h.textContent=m(),h.toggleAttribute("data-error",y)}function ue(){let m=w.valueAsNumber,y=v.valueAsNumber;return!Number.isInteger(m)||!Number.isInteger(y)||m<1||m>y||y>g.chapters.length?null:{start:m,end:y}}function pe(){let m=g.chapters.length,y=ue(),B=y?.start===1&&y.end===m&&g.extras.length?k("extras",g.extras.length):"";if(f.textContent=k("range",m)+B,b.textContent="",!y)return;let J=g.chapters[y.start-1].title,se=g.chapters[y.end-1].title;b.textContent=y.start===y.end?`「${J}」`:`「${J}」至「${se}」`}function fe(m){T.dataset.text=m,T.textContent=k(m)}function me({start:m,end:y}){let O=new Set([m-1,Math.floor((m+y)/2)-1,y-1]);return xn(Array.from(O,B=>g.chapters[B]),F)}function xe(){clearTimeout(G);let m=++X,y=ue();if(!y){fe("original");return}fe("originalPending"),G=setTimeout(async()=>{let O=await me(y);!r.open||m!==X||(fe(O),!S&&Z(O)&&ae())},250)}function Le(m){let y=g.chapters.length;w.max=v.max=String(y||1),w.value=y?"1":"",v.value=y?String(y):"",l.disabled=!y,u.value=R=U=m.title,p.value=m.author,L=m.synopsis,pe()}function Ue(){P.hidden=j.value==="original",A.closest("label").hidden=E.value!=="opencc"}function C({script:m,engine:y,idioms:O}){let B=j.value!==m||E.value!==y||A.checked!==O;return j.value=m,E.value=y,A.checked=O,Ue(),B}function Z(m){if(z.exportMode!=="auto"||oe)return!1;let y=Bn[m];return C(y&&y!==$?z:N)}function ie(){let m=E.value;return hn(j.value,m,A.checked,k(m==="opencc"?"noOpenCC":"noConverter"))}n.addEventListener("click",async()=>{let m=++D;if(await t,D!==m)return;Te(),g=Ye(),c.reset(),oe=!1,C(N),Le(yt());let y=g.chapters.length,O=y&&ge()!=="0";if(l.disabled=!0,q(y?O?()=>k("loadingOriginal"):void 0:()=>k("noChapters"),!y),r.showModal(),i.activeElement!==a&&a.focus({preventScroll:!0}),!y)return;let[B,J]=await Promise.all([ce(),O?pn():null]);if(!(!r.open||D!==m)){if(z=B,C(z.exportMode==="override"?z:N),O){let se=!J||[...g.chapters,...g.extras].some(Me=>!J.chapters.has(Me.url));J&&(g=Ye(document,J.chapters),Le(J.book)),q(se?()=>k("originalUnavailable"):void 0)}l.disabled=!g.chapters.length,z.exportMode==="override"&&j.value!=="original"&&ae(),xe()}}),d.addEventListener("click",()=>r.close()),s.href=be(),s.addEventListener("click",m=>{if(S){m.preventDefault();return}!m.defaultPrevented&&m.button===0&&!m.ctrlKey&&!m.metaKey&&!m.shiftKey&&!m.altKey&&r.close()}),r.addEventListener("cancel",m=>{S&&m.preventDefault()}),r.addEventListener("close",()=>{r.open||(clearTimeout(G),X++)});for(let m of[w,v])m.addEventListener("input",()=>{pe(),xe(),q()});for(let m of[u,p])m.addEventListener("input",()=>q());async function ae(){Ue();let m=++D,y=j.value!=="original"&&E.value==="opencc"&&!Bt();q(y?()=>k("loadingOpenCC"):void 0);try{let O=await ie();if(!r.open||S||m!==D)return;u.value!==U&&(R=u.value),u.value=U=O?O(R):R,q()}catch(O){r.open&&!S&&m===D&&q(()=>O.message,!0)}}c.addEventListener("change",m=>{["script","engine","idioms"].includes(m.target.name)&&(oe=!0,ae())}),c.addEventListener("submit",async m=>{if(m.preventDefault(),S||l.disabled||!g.chapters.length)return;let y=(u.value===U?R:u.value).trim();if(!y){q(()=>k("missingTitle"),!0),u.focus();return}let O=ue();if(!O){q(()=>k("invalidRange",g.chapters.length),!0);return}S=!0,D++,l.disabled=!0,d.disabled=!0,s.setAttribute("aria-disabled","true"),q(()=>k("preparing")),window.addEventListener("beforeunload",re);try{let B;z.exportMode==="auto"&&!oe&&(q(()=>k("detectingPreferences")),B=await me(O),fe(B),Z(B),q(()=>k("preparing")));let J=j.value,se=await ie(),Me={title:se?se(y):y,author:p.value.trim(),language:Ao[J]},Ot=(ct,oo,ro="chapterProgress")=>q(()=>k(ro,ct,oo)),Pe=m.submitter?.value==="txt",{selection:It,chapterCount:Zn,extraCount:eo}=fn(g,O,Pe?"txt":"epub"),to=$,no=!Pe&&J==="original"?Promise.resolve(B??me(O)).then(ct=>Bn[ct]??to):Me.language,we=Pe?await vn(It,Me,Zn,eo,se,Ot,F):await Hn(It,Me,se,Ot,{contentsLanguage:no,embedContents:z.embedContents,synopsis:z.embedSynopsis?L:null,runChapterTask:F,imageConcurrency:z.imageConcurrency});q(()=>[Pe?k("doneTxt"):k("doneEpub",we.images),!Pe&&k(we.coverStatus),we.failedChapters&&k("failedChapters",we.failedChapters),we.failedImages&&k("failedImages",we.failedImages)].filter(Boolean).join(" "))}catch(B){q(()=>k("exportError",B.message),!0)}finally{window.removeEventListener("beforeunload",re),l.disabled=!1,d.disabled=!1,s.removeAttribute("aria-disabled"),S=!1}})}var Dn=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link"].join(","),Fn=/\p{Script=Han}/u;async function Vn(e,t){if(t!=="1"&&t!=="2")return;let[n,o]=await Promise.all([e(),Ee()]),i=t==="1"?o.simplified:o.traditional,r=new Map;for(let a of ye(n.body,Dn)){let c=a.map(s=>s.data);if(!c.some(s=>Fn.test(s)))continue;let l=c.map(s=>Array.from(s,u=>i.get(u)??u).join("")),d=JSON.stringify(l);r.has(d)?JSON.stringify(r.get(d))!==JSON.stringify(c)&&r.set(d,null):r.set(d,c)}return r}function Wn(e,t,n){let o=[];for(let i of ye(e,Dn)){let r=i.map(l=>l.data);if(!r.some(l=>Fn.test(l)))continue;let a=n?.get(JSON.stringify(r))??r,c=vt(a,t);for(let[l,d]of i.entries())d.data!==c[l]&&o.push({node:d,before:d.data,after:c[l]})}return o}var Xn=".offcanvas-wrapper .forum-content",at=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Mt(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Pt(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function No(){let e=Mt();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${at}`)].some(t=>Pt(t,e)))}async function Ro(){let e=new URL(location.pathname+location.search,location.origin);return _(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")})}function qo(e,t,n){let o=n?t.cloneNode(!0):t;n&&nt(o,n);let i=ye(e),r=ye(o);if(i.length!==r.length)throw new Error("Chapter text structure changed");let a=[];for(let[c,l]of i.entries()){let d=r[c];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[s,u]of l.entries()){let p=d[s];if(u.parentElement.localName!==p.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==p.data&&a.push({node:u,before:u.data,after:p.data})}}return a}function Gn(e,t){let n=N,o,i,r,a,c=0,l=[];function d(){for(let{node:h,before:w,after:v}of l)h.data===v&&(h.data=w);l=[]}function s(){return i||(i=Ro().catch(h=>{throw i=void 0,h})),i}function u(){return r||(r=ge()==="0"?Promise.resolve(o.cloneNode(!0)):s().then(h=>{let w=h.querySelector(Xn);if(!w||w.querySelector("#oops"))throw new Error("Original chapter unavailable");return w}).catch(h=>{throw r=void 0,h})),r}async function p(){let{readingScope:h,readingMode:w,readingScript:v,readingIdioms:j}=n,E=ge(),P=`${h}:${w}:${v}:${E}:${j}`;if(a===P)return;a=P;let A=++c;if(d(),h!=="site"&&e.setConverter(void 0),!(h==="default"||h==="chapter"&&!o?.isConnected))try{if(h==="site"){let[T,g]=await Promise.all([Oe(v,j),Vn(s,E).catch(()=>{})]);if(A!==c)return;l=Wn(document.body,T,g),e.setConverter(T)}else{let T=o,g=await u();if(A!==c)return;let L=!0;if(w==="auto"){let U=await yn(g.textContent);if(A!==c||!["originalSimplified","originalTraditional"].includes(U))return;L=(U==="originalSimplified"?"simplified":"traditional")!==v}let R=L?await Oe(v,j):null;if(A!==c||!T.isConnected)return;l=qo(T,g,R)}for(let{node:T,after:g}of l)T.data=g}catch(T){if(A!==c)return;a=void 0,e.setConverter(void 0),console.warn("ESJ Helper: online reading conversion unavailable",T)}}async function f(){n=await ce(),t?.(n.readingScope),b()}function b(){let w=No()?document.querySelector(Xn):null,v=w?.querySelector("#oops")?null:w;v!==o&&(o=v,r=void 0,a=void 0),p()}return document.addEventListener("click",h=>{!h.target.closest?.(".customizer-text-switch > .trans[data-encode]")||n.readingScope==="default"||(c++,a=void 0,d(),setTimeout(p,0))},!0),W(p),nn(f),window.addEventListener("pageshow",f),document.addEventListener("visibilitychange",()=>{document.hidden||f()}),f(),b}function Jn(){let e=document.title,t=e,n,o;function i(){document.title!==t&&(e=document.title);let r=n??e;try{n===void 0&&o&&(r=o(e))}catch{}t=r,document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&i()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(r){n=r,i()},setConverter(r){o=r,i()}}}var Uo=2e3,$t=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",zo=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],Ho=zo.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),st=`a:is(${Ho.join(",")}, [href^="mqqapi:" i])`,Kn="esj-community-wrapper";function Yn(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(Kn,!!n.firstElementChild?.matches(`${st}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function Qn(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${$t} > :is(.discord, .qq, .${Kn}, ${st}),
    ${$t} > * > ${st}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${$t} > :has(> ${st}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:c}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",c)}let n=en();t(n);let o=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(N),Math.min(Uo,n.expiresAt-Date.now())):void 0,i=0;async function r(){let a=++i,c=await ce();a===i&&(clearTimeout(o),t(c))}on(a=>{i++,clearTimeout(o),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&r()}),document.addEventListener("visibilitychange",()=>{document.hidden||r()}),r()}function Bo(e){if(!Xt()){e?.();return}Qn(),ln(),Vt();let t=zt(),n=Jn(),o=location.pathname.startsWith("/detail/"),i=Mt(),r=new Promise(Dt),a,c,l,d,s="default",u;function p(){!a||!c||(l=Gt(t,a,c),l.setReadingScope(s),d&&l.attachReadingHint(d))}function f(b){Q(b,[[".customizer-body",h=>{a=h,p()}],[".customizer-toggle",h=>{c=h,p()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",h=>{d=h.parentElement,Nt(d),l?.attachReadingHint(d)}]])}Ie(()=>document.body,b=>{let h=Wt(b),w=[[".customizer",f],[".navbar .toolbar .tools",Yn],["body > .offcanvas-wrapper",v=>{if(o||i){let E=o?".book-detail":`${at}[href*="${i}"]`;Q(v,[[E,P=>{(o||Pt(P,i))&&v.classList.add("esj-novel-comments")}]])}let j;try{j=dn(t,n,v,h),Q(v,[[".site-footer .footer-copyright",j]])}catch(E){console.warn("ESJ Helper: settings page unavailable",E)}finally{e?.(!!j)}}]];o&&w.push([".book-detail .sp-buttons",v=>{u=v,_n(v,r),$e().catch(()=>{})}]),Q(b,w),r.then(()=>{Rt(),l?.finishLayout();let v=document.getElementById("esj-download-trigger");v?.nextElementSibling&&u.append(v),Q(b,[["body > .offcanvas-wrapper",j=>{let E=Gn(n,P=>{s=P,l?.setReadingScope(P)});i&&Q(j,[[at,E],[".forum-content",E]])}]])})})}if(window.self===window.top){let e=cn();Ie(()=>document.head,()=>{try{Bo(e)}catch(t){throw e?.(),t}})}})();
})();
