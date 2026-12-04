// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.5.4-alpha.2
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
(()=>{var Je,We=!1,Yt=new Set;function Mo(){if(!We||!Je)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),o=n.findIndex(l=>l.startsWith(t)),r=n[o]?.slice(t.length),i=r==="2"?"1":r==="1"?"2":void 0;if(!i||o>0&&be()===i){We=!1;return}let a=Je.querySelector(`.trans[data-encode="${i}"]`);if(!a)return;We=!1;let c=new MouseEvent("click",{bubbles:!0,cancelable:!0});c.preventDefault(),a.dispatchEvent(c)}function Xe(){Mo();for(let e of Yt)e()}function Qt(e){Je=e,new MutationObserver(Xe).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Xe()}function Zt(){We=!0,window.addEventListener("pageshow",Xe),Xe()}function be(){return Je?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ee(){let e=be();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function Y(e){Yt.add(e),e()}function Ge(e){return new Promise(t=>setTimeout(t,e))}async function X(e,t,n,o){let r=new AbortController,i=setTimeout(()=>r.abort(),n);try{let a=await fetch(e,{...t,signal:r.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await o(a)}catch(a){throw r.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(i)}}function ht(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((o,r)=>{let i,a=setTimeout(()=>{r(new Error("图片请求超时")),i?.abort?.()},t);function c(d){clearTimeout(a),r(d)}function l(d){if(d.status<200||d.status>=300){c(new Error("图片请求失败：HTTP "+d.status));return}let s=d.response,u=s?.type?.split(";")[0].trim();if(!s?.size||u&&!u.startsWith("image/")&&u!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}clearTimeout(a),o(s)}try{i=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:l,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof i?.then=="function"&&i.then(l,c)}catch(d){c(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var oe="2.5.4-alpha.2",$o="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",tn="esj-helper-release-check",Ao=360*60*1e3,Oo=900*1e3;function bt(e,t){let n=a=>{let c=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!c)throw new Error("Invalid script version");let l=c[4]==="alpha"?0:c[4]==="beta"?1:2;return[Number(c[1]),Number(c[2]),Number(c[3]),l,Number(c[5]??0)]},o=n(e),r=n(t),i=o.findIndex((a,c)=>a!==r[c]);return i===-1?0:Math.sign(o[i]-r[i])}function en(){try{let e=JSON.parse(localStorage.getItem(tn));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&bt(oe,e.version),e}catch{}return{version:null,nextCheck:0}}function nn(){let e=en(),t,n=new Set;function o(){for(let d of n)d()}function r(d,s){e={version:d,nextCheck:Date.now()+s},o();try{localStorage.setItem(tn,JSON.stringify(e))}catch{}}async function i(){let d=await X($o,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,f=>f.text()),s=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=bt(oe,s);return{version:s,comparison:u}}function a(){return t||(t=i().then(d=>(r(d.version,Ao),d),d=>{throw r(e.version,Oo),d}).finally(()=>{t=void 0})),t}function c(){let d=en();d.nextCheck>e.nextCheck&&(e=d),o(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&bt(oe,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:c,hasUpdate:l,subscribe:d=>n.add(d)}}var Io="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",No="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var yt=new Map,on,xt;function qo(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:o,to:r,input:i}=t.dataset,a=o+":"+r;n.has(a)||n.set(a,e.Converter({from:o,to:r})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function Ro(){let e=document.createElement("script");if(e.textContent=`(${qo.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>o=>{Object.assign(e.dataset,{from:t,to:n,input:o});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function ye(){return xt||(xt=new Promise((e,t)=>{let n=document.createElement("script"),o=(i,a)=>{clearTimeout(r),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},r=setTimeout(()=>o(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;o(null,typeof a?.Converter=="function"?a:Ro())}catch(i){o(i)}},n.onerror=()=>o(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=No;try{n.src=Io,document.head.appendChild(n)}catch(i){o(i)}}).then(e=>(on=e,e)).catch(e=>{throw xt=void 0,e})),xt}async function xe(e,t){let n=await ye(),o=e+":"+t;if(!yt.has(o)){let r=t?"twp":"tw",i=e==="simplified"?{from:r,to:"cn"}:{from:"cn",to:r};yt.set(o,n.Converter(i))}return yt.get(o)}function rn(){return!!on}var Te={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function ze(e,t){let n=e();if(n){t(n);return}let o=new MutationObserver(()=>{let i=e();i&&(o.disconnect(),t(i))}),r=document.documentElement;o.observe(r||document,{childList:!0,subtree:!r})}function sn(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var an=5e3;function re(e,t){let n=new Map(t),o,r=new MutationObserver(s=>{for(let{addedNodes:u}of s)for(let f of u)if(!(f.nodeType!==Node.ELEMENT_NODE||!e.contains(f))&&(a(p=>f.matches(p)?f:f.querySelector(p)),!n.size))return});function i(){r.disconnect(),clearTimeout(o)}function a(s){for(let[u,f]of n){let p=s(u);p&&(n.delete(u),f(p))}n.size||(i(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",i))}function c(){a(s=>e.querySelector(s))}function l(){clearTimeout(o),c(),n.size&&(o=setTimeout(i,an))}function d(s){s.persisted&&(r.observe(e,{childList:!0,subtree:!0}),l())}c(),n.size&&(r.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",i),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):o=setTimeout(i,an))}var He="esj-helper-compact-nav",ke="#esj-helper-settings-view";function ve(){return new URL(ke,location.href).href}function vt(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function Ke(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function ln(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${He} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${He} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function cn(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function Uo(e,t,n){let o=e.closest(".navbar"),r=t.closest(".site-branding"),i;function a(){let{width:d,left:s,right:u}=e.getBoundingClientRect();if(!d){o.classList.remove(He);return}let f=o.classList.contains(He)?t.getBoundingClientRect().width:0,p=-1/0;for(let j of r.querySelectorAll(".site-logo, .offcanvas-toggle")){if(j===t)continue;let S=cn(j);if(!S)continue;let k=j.parentElement===t.parentElement&&t.compareDocumentPosition(j)&Node.DOCUMENT_POSITION_FOLLOWING;p=Math.max(p,S.right-(k?f:0))}let y=1/0;for(let j of n.children){let S=cn(j);S&&(y=Math.min(y,S.left))}o.classList.toggle(He,s<p+8||u>y-8)}function c(){i===void 0&&(i=requestAnimationFrame(()=>{i=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(c);for(let s of[o,r,e,n])d.observe(s)}let l=new MutationObserver(c);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",c),window.addEventListener("orientationchange",c),window.addEventListener("pageshow",c),a()}function dn(e){let t=[],n,o=!1,r,i;function a({link:s,label:u}){s.lang=n;let f=vt(n);u.textContent!==f&&(u.textContent=f)}function c({menu:s,item:u,link:f,activeItems:p}){if(u.classList.toggle("active",o),o){for(let y of s.querySelectorAll(":scope > li.active"))y!==u&&(p.add(y),y.classList.remove("active"));f.setAttribute("aria-current","page")}else{for(let y of p)y.classList.add("active");p.clear(),f.removeAttribute("aria-current")}}function l(s,u){function f(){[...s.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(C=>C.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}f();let p=document.createElement("li"),y=document.createElement("a"),j=document.createElement("span");y.href=ve(),y.className="esj-helper-settings-link",u?(j.append(y),p.append(j),y.addEventListener("click",Ke)):(y.append(j),p.append(y));let S={menu:s,item:p,link:y,label:u?y:j,activeItems:new Set};t.push(S),a(S),s.append(p),c(S),new MutationObserver(()=>{p.parentElement===s&&(s.lastElementChild!==p&&(s.append(p),f()),o&&c(S))}).observe(s,{childList:!0})}function d(){if(!i||!r)return;let s,u;function f(){s&&u&&Uo(r,s,u)}re(r.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',p=>{s=p,f()}],[".toolbar .tools",p=>{u=p,f()}]])}return Y(()=>{n=ee();for(let s of t)a(s)}),re(e,[["#mobile-menu .offcanvas-menu > ul.menu",s=>{i=s,l(s,!0),d()}],[".navbar .site-menu > ul",s=>{r=s,l(s,!1),d()}]]),s=>{o=s;for(let u of t)c(u)}}var Ye=["正在檢查更新…","正在检查更新…"];function Qe(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function Ze(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var Le='"Maven Pro", Helvetica, Arial, sans-serif';function un(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${Le} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function pn(e,t,n){let o=document.createElement("span");o.className="esj-helper-update-dot",o.hidden=!0,o.setAttribute("role","img"),o.setAttribute("aria-label","有新版本"),n.appendChild(o);let r=document.createElement("style");r.textContent=`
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
    `,document.head.appendChild(r),t.classList.add("esj-helper-customizer");let i=document.createElement("p");i.className="esj-customizer-reading-hint",i.hidden=!0;let a=document.createElement("span");a.style.fontFamily=Le,i.attachShadow({mode:"open"}).append(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${Le}; }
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
      <p class="version">ESJ Helper V${oe}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),s=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=ve();let f=s.querySelector(".update-label"),p=s.querySelector(".update-action-dot"),y=l.querySelector(".result"),j=y.querySelector("span"),S=y.querySelector("a"),k=[d,s],I,C=!1;e.subscribe(L);function L(){let g=e.hasUpdate(),h=c.lang==="zh-Hans",N=h?"检查更新":"檢查更新",O=h?"[发现新版本]":"[發現新版本]";f.textContent=g?N+O:N,o.hidden=p.hidden=!g}function $(){let g=ee(),h=g==="zh-Hans";c.lang=i.lang=g,d.textContent=h?"诊断":"診斷",u.textContent=Te.moreSettings[Number(h)],a.textContent=h?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",L(),I&&(j.textContent=I(h)),S.href=Qe(h),S.hidden=!C}async function b(g,h){C=!1,I=g,k.forEach(N=>{N.disabled=!0}),y.hidden=!1,$();try{I=await h()}finally{$(),k.forEach(N=>{N.disabled=!1})}}return d.addEventListener("click",()=>b(g=>g?"正在诊断…":"正在診斷…",async()=>{let g=await ye().then(()=>!0,()=>!1);return h=>h?`网页注入已加载
OpenCC依赖库${g?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${g?"已載入":"載入失敗"}`})),s.addEventListener("click",()=>b(g=>Ye[Number(g)],async()=>{let{message:g,available:h}=await Ze(e);return C=h===!0,N=>g[Number(N)]})),Y($),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(g){g.after(i)},setReadingScope(g){i.hidden=g==="default"},finishLayout(){c.nextElementSibling&&t.append(c)}}}var Pe="esj-helper-preferences",wt="esj-helper-early-styles";var De={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},z=Object.freeze({embedSynopsis:!0,embedContents:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:De.chapterConcurrency[1],imageConcurrency:De.imageConcurrency[1]});function zo(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(Pe,null),write:e=>GM.setValue(Pe,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(Pe,null),write:e=>GM_setValue(Pe,e)}}var ie=zo(),et=new EventTarget,gn=!!ie,tt,fn=Promise.resolve();function hn(e){let t=fn.then(e);return fn=t.catch(()=>{}),t}function mn(e,t){let n=z[t];return!Number.isInteger(e)||e<1||e>6?n:De[t].reduce((o,r)=>Math.abs(r-e)<Math.abs(o-e)?r:o,n)}function bn(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:z.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:z.script,engine:t.engine==="opencc"?"opencc":z.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:z.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:z.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:mn(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:mn(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function St(){try{return bn(localStorage.getItem(Pe))}catch{return null}}function Be(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function yn(){if(!ie)return Be(St()??z);try{let e=JSON.parse(localStorage.getItem(wt)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...Be(e),expiresAt:e.expiresAt}}catch{}return Be(z)}function nt(e){if(ie)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(wt,JSON.stringify({...Be(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(wt)}catch{}}function de(){return hn(async()=>{if(tt)return tt;if(ie)try{let e=bn(await ie.read()),t=e?null:St();t&&await ie.write(JSON.stringify(t));let n=e??t??z;return nt(n),n}catch{nt()}return St()??z})}function xn(e){return et.dispatchEvent(new CustomEvent("early-styles",{detail:Be(e)})),et.dispatchEvent(new CustomEvent("change",{detail:e})),hn(async()=>{try{let t=JSON.stringify(e);return ie?await ie.write(t):localStorage.setItem(Pe,t),tt=void 0,nt(e),ie?"shared":"local"}catch{return tt=e,nt(),"temporary"}})}function vn(e){et.addEventListener("change",t=>e(t.detail))}function wn(e){et.addEventListener("early-styles",t=>e(t.detail))}var ue={...Te,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Ct(e,t=["default","auto","override"]){return t.map((n,o)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${o===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function Sn(e){return De[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function Cn(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${Ct("exportMode")}</div>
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
              <div class="esj-setting-modes">${Ct("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${Ct("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${Sn("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${Sn("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${oe}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${gn?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:o,embedContents:r,exportMode:i,script:a,engine:c,idioms:l}=n.elements,d=e.querySelector("#esj-reading-preferences"),{hideComments:s,hideSocialIcons:u,readingScope:f,readingMode:p,readingScript:y,readingIdioms:j}=d.elements,S=e.querySelector("#esj-network-preferences"),{chapterConcurrency:k,imageConcurrency:I}=S.elements,C=e.querySelectorAll("[data-preference-fields]"),L=n.querySelector("#esj-export-mode-hint"),$=n.querySelector("[data-option-group]"),b=d.querySelector("#esj-reading-mode-hint"),g=d.querySelector("#esj-reading-scope-hint"),h=d.querySelector("[data-reading-modes]"),N=d.querySelector("[data-reading-options]"),O=n.querySelector("[data-save-status]"),F=e.querySelector("[data-reset-status]"),B=e.querySelector("[data-reset-preferences]"),V=e.querySelector(".esj-reset-dialog"),q=e.querySelector("[data-check-updates]"),A=e.querySelector("[data-update-result]"),w=e.querySelector("[data-update-status]"),M=e.querySelector("[data-update-link]"),E=0,J,ne,Ne=0,P=0,se;function H(){let T=a.value==="original";$.disabled=i.value==="default",c.disabled=T,l.closest("[data-idioms-row]").hidden=c.value!=="opencc"||T,L.textContent=ue[i.value+"Hint"][E],h.hidden=f.value!=="chapter",N.hidden=f.value==="default",g.textContent=ue[f.value+"ScopeHint"][E],b.textContent=ue[p.value==="override"?"readingOverrideHint":"readingAutoHint"][E]}function fe(){O.textContent=ue[J]?.[E]??"",F.textContent=ue[ne]?.[E]??""}async function Se(T,Z=!1){let le=++P;J=ne=void 0,fe();let ge=await xn(T);if(le!==P)return;let Ce=ge==="temporary"?"saveFailed":ge==="local"?"saveLocal":void 0;Z?ne=ge==="shared"?"resetDone":ge==="local"?"resetLocal":Ce:J=Ce,fe()}function ce(T){O.textContent="",O=T.currentTarget.querySelector("[data-save-status]"),Se({embedSynopsis:o.checked,embedContents:r.checked,exportMode:i.value,script:a.value,engine:c.value,idioms:l.checked,hideComments:s.checked,hideSocialIcons:u.checked,readingScope:f.value,readingMode:p.value,readingScript:y.value,readingIdioms:j.checked,chapterConcurrency:Number(k.value),imageConcurrency:Number(I.value)}),H()}n.addEventListener("change",ce),d.addEventListener("change",ce),S.addEventListener("change",ce);function me(){w.textContent=se?.message[E]?.replace(/。/g,"")??"",M.href=Qe(E===1),M.hidden=se?.available!==!0,A.hidden=!se}q.addEventListener("click",async()=>{q.disabled=!0,se={message:Ye},me(),se=await Ze(t),q.disabled=!1,me()});function qe(T){o.checked=T.embedSynopsis,r.checked=T.embedContents,i.value=T.exportMode,a.value=T.script,c.value=T.engine,l.checked=T.idioms,s.checked=T.hideComments,u.checked=T.hideSocialIcons,f.value=T.readingScope,p.value=T.readingMode,y.value=T.readingScript,j.checked=T.readingIdioms,k.value=T.chapterConcurrency,I.value=T.imageConcurrency,H()}B.addEventListener("click",()=>{V.showModal()}),V.addEventListener("submit",T=>{T.preventDefault(),V.open&&(V.close(),T.submitter?.value==="reset"&&(qe(z),Se(z,!0)))});async function Fe(){let T=++Ne;B.disabled=!0;for(let le of C)le.disabled=!0;let Z=await de();if(T===Ne){qe(Z),B.disabled=!1;for(let le of C)le.disabled=!1}}return Y(()=>{E=ee()==="zh-Hans"?1:0;for(let T of e.querySelectorAll("[data-label]"))T.textContent=ue[T.dataset.label][E];for(let T of[k,I]){let Z=T.options[1];Z.textContent=`${Z.value}（${ue.defaultMode[E]}）`}$.setAttribute("aria-label",ue.exportPreferences[E]),H(),fe(),me()}),{loadPreferences:Fe,closeResetDialog:()=>V.close()}}var v="esj-helper-settings-page",ae="esj-helper-settings-open",ot="esj-helper-settings-route-style",jn=`
    :root.${ae} body > .offcanvas-wrapper > :not(#${v}),
    :root.${ae} body > .navbar > .customizer,
    :root.${ae} body > .navbar > .customizer-backdrop,
    :root.${ae} body > .scroll-to-top-btn,
    :root.${ae} body > .scroll-to-end-btn { display: none !important; }
`;function En(){if(location.hash!==ke)return;let e,t,n=!0;function o(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(ae),window.removeEventListener("hashchange",i),window.removeEventListener("pagehide",r))}function r(){o()}function i(){location.hash!==ke&&r()}return ze(()=>document.documentElement,a=>{if(!n||location.hash!==ke||document.getElementById(ot))return;let c=document.createElement("style");c.id=ot,c.textContent=jn,(document.head||a).append(c),e=a,e.classList.add(ae),t=setTimeout(r,4e3),window.addEventListener("hashchange",i),window.addEventListener("pagehide",r)}),o}function Tn(){let e=document.createElement("style"),t=!document.getElementById(ot);t&&(e.id=ot),e.textContent=`${t?jn:""}
    #${v}[hidden],
    #${v} [hidden] { display: none !important; }

    #${v} .page-title { margin-bottom: 32px; }
    #${v} .esj-settings-panels { max-width: 830px; }
    #${v} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${v} .card-body { padding: 1rem 1.25rem; }
    #${v} .esj-settings-card fieldset { min-width: 0; }
    #${v} .esj-setting-options:disabled { color: #677580; }
    #${v} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${v} .esj-embed-row { align-items: flex-end; }
    #${v} .esj-reset-footer,
    #${v} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${v} .esj-reset-dialog form { justify-content: flex-end; }
    #${v} .esj-reset-footer .btn,
    #${v} .esj-reset-dialog .btn { margin: 0; }
    #${v} .esj-reset-dialog:not([open]) { display: none; }
    #${v} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${v} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${v} .esj-setting-row small { display: block; color: #677580; }
    #${v} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${v} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${v} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${v} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${v} .esj-reading-details { margin-top: 12px; }
    #${v} .esj-setting-options { display: grid; gap: 10px; }
    #${v} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${v} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${v} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${v} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${v} .esj-setting-modes input:disabled { opacity: .45; }
    #${v} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${v} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${v} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${v} .esj-setting-hint:empty { display: none; }
    #${v} [data-update-result] { margin-bottom: 0; }
    #${v} [data-update-link] { margin-inline-start: .5em; }
    #${v} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${v} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${v} .esj-setting-switch:checked { background: #087dab; }
    #${v} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${v} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${v} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `,document.head.append(e)}function kn(e,t,n,o){let r=document.createElement("main");r.id=v,r.hidden=!0,r.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,r.setAttribute("aria-labelledby","esj-helper-settings-title");let i=r.querySelector("h1"),{loadPreferences:a,closeResetDialog:c}=Cn(r.querySelector(".esj-settings-panels"),e);function l(){let s=ee();r.lang=s,i.textContent=vt(s),r.hidden||t.setViewTitle(i.textContent+" - ESJ Zone")}function d(){let s=location.hash===ke;document.documentElement.classList.toggle(ae,s),s!==!r.hidden&&(s||c(),r.hidden=!s,o(s),s?(a(),t.setViewTitle(i.textContent+" - ESJ Zone"),Ke(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),i.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(r);try{d()}catch(s){throw document.documentElement.classList.remove(ae),r.remove(),o(!1),t.setViewTitle(void 0),s}return Y(l),document.addEventListener("click",s=>{if(r.hidden||s.defaultPrevented||s.button!==0||s.ctrlKey||s.metaKey||s.shiftKey||s.altKey)return;let u=s.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let f=new URL(location.href);f.hash="",u.href===f.href&&(s.preventDefault(),history.pushState(history.state,"",u.href),d(),Ke())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",s=>{s.persisted&&!r.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!r.hidden&&a()}),s=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=ve(),u.textContent=`ESJ Helper V${oe}`,s.prepend(u,document.createElement("br"))}}function Ln(e){let t=document.createElement("style");t.textContent=`
    #esj-download-trigger.btn { color: #fff; background-color: #4f755d; border-color: #4f755d; }
    #esj-download-trigger.btn:hover { background-color: #40614d; border-color: #40614d; }
    #esj-download-trigger.btn:focus-visible { outline: 2px solid #4f755d; outline-offset: 3px; }
    @media (max-width: 400px) {
      #esj-download-trigger.btn { padding-inline: 12px; }
    }
  `,(document.head||document.documentElement).appendChild(t);let n=document.createElement("button");n.id="esj-download-trigger",n.type="button",n.className="btn btn-success m-b-10",n.setAttribute("aria-haspopup","dialog"),n.innerHTML='<i class="icon-download" aria-hidden="true"></i> <span></span>';let o=n.querySelector("span");e.appendChild(n);let r=document.createElement("div");r.id="esj-download-panel";let i=r.attachShadow({mode:"open"});i.innerHTML=`
    <style>
      dialog, *, *::before, *::after { box-sizing: border-box; }
      dialog {
        position: fixed; inset: 0; width: min(420px, calc(100% - 28px));
        max-height: calc(100% - 28px); max-height: calc(100dvh - 28px);
        margin: auto; padding: clamp(16px, 5vw, 24px); border: 1px solid #e3e3e3; border-radius: 16px;
        background: #fff; color: #242424; font: inherit; font-family: ${Le};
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
    </dialog>`,document.body.appendChild(r);let a=i.querySelector("dialog"),c=i.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),s=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),f=l.elements.namedItem("title"),p=l.elements.namedItem("author"),y=a.querySelector("#esj-range-hint"),j=a.querySelector("#esj-range-preview"),S=a.querySelector(".esj-status"),k=l.elements.namedItem("start"),I=l.elements.namedItem("end"),C=l.elements.namedItem("script"),L=l.elements.namedItem("engine"),$=l.querySelector(".esj-engine"),b=l.elements.namedItem("idioms"),g=C.querySelector('[value="original"]');return{trigger:n,triggerLabel:o,root:i,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:f,authorInput:p,rangeHint:y,rangePreview:j,status:S,from:k,to:I,scriptOption:C,engineOptions:L,enginePanel:$,idiomsOption:b,originalOption:g}}var jt;function Me(){let e=new URL(location.pathname+location.search,location.origin);return jt||(jt=X(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")}).catch(t=>{throw jt=void 0,t})),jt}var Ho=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function Et(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",o=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(c=>c.textContent.replace(/\s+/g," ").trim()).find(c=>o.test(c))?.replace(o,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:i,synopsis:a}}function rt(e=document,t=new Map){let n=[],o=[],r=e.getElementById("chapterList");if(!r)return{chapters:n,extras:o};let i=new Map;function a(l){if(!l||!r.contains(l))return[];if(!i.has(l)){let d=a(l.parentElement.closest("details")),s=l.querySelector(":scope > summary")?.textContent.trim();i.set(l,s?[...d,{title:s}]:d)}return i.get(l)}let c=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return r.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let s;try{s=new URL(l.getAttribute("href"),location.href)}catch{return}s.hash="";let u=Ho.has(s.hostname)&&["https:","http:"].includes(s.protocol)?location.origin+s.pathname+s.search:s.href,f=t.get(u),p=f?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!p)return;let y=f?.sections??a(l.closest("details")),j={title:p,url:u,sections:y,position:d};(c.test(p)?o:n).push(j)}),n.length?{chapters:n,extras:o}:{chapters:o,extras:[]}}var $e;function Pn(e){let{chapters:t,extras:n}=rt(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:Et(e),chapters:new Map([...t,...n].map(o=>[o.url,o]))}}function Mn(){if($e)return;let e=Pn(document);e&&($e=Promise.resolve(e))}function $n(){return $e||($e=Me().then(Pn).then(e=>(e||($e=void 0),e)).catch(()=>($e=void 0,null))),$e}function An(e,t,n){let o=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...o];return n==="epub"&&i.length&&a.some(c=>c.sections.length)&&a.sort((c,l)=>c.position-l.position),{selection:a,chapterCount:o.length,extraCount:i.length}}var Ot="/assets/js/chinese_convert.js",It="esj-helper-conversion-tables",Nt=1,Lt=`${It}-retry-${Nt}`,Rn=1440*60*1e3,On=7*Rn,Un=30*Rn,Pt=60*1e3,te,Ae,Mt=0;function In(e,t){let n=new Map;for(let o=0;o<e.length;o++)e.charCodeAt(o)>1e4&&!n.has(e[o])&&n.set(e[o],t[o]);return n}function Nn(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Bo(e){try{let t=JSON.parse(localStorage.getItem(It));return t?.version!==Nt||t.source!==Ot||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=Un||!Nn(t.simplified)||!Nn(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function Do(e,t){try{localStorage.setItem(It,JSON.stringify({version:Nt,source:Ot,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function $t(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:In(t,e),traditional:In(e,t)}}async function _o(e){let t=await X(new URL(Ot,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default"},2e4,r=>r.text()),n=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2],o=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2];return $t(n,o)}function zn(e){let t=Date.now();return te={tables:e,savedAt:t},Do(e,t),e}function Hn(){return typeof unsafeWindow>"u"?window:unsafeWindow}function Fo(){let e=Hn();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return $t(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let o=document.currentScript;o.dataset.simplified=window.JTPYStr(),o.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),$t(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function Tt(e){try{let t=Number(localStorage.getItem(Lt));if(t>e&&t<=e+Pt)return Math.max(Mt,t)}catch{}return Mt}function kt(e){Mt=e;try{e?localStorage.setItem(Lt,String(e)):localStorage.removeItem(Lt)}catch{}}function qn(e){return Ae||(kt(Date.now()+Pt),Ae=_o(e).then(t=>(kt(0),zn(t)),t=>{throw kt(Date.now()+Pt),t}).finally(()=>{Ae=void 0})),Ae}async function we(){let e=Date.now();if(!te||e>=te.savedAt+On&&e>=Tt(e)){let n=Bo(e);n&&(!te||n.savedAt>te.savedAt)&&(te=n)}if(te&&e<te.savedAt+Un)return e>=te.savedAt+On&&e>=Tt(e)&&qn(!0).catch(()=>{}),te.tables;if(Ae)return Ae;let t=Fo();if(t)return zn(t);if(e<Tt(e))throw new Error("站內簡繁字表暫時無法取得");return qn(!1)}async function Bn(e){try{let t=(await we())[e];return n=>{let o="";for(let r=0;r<n.length;r++)o+=t.get(n[r])??n[r];return o}}catch(t){let n=Hn(),o=e==="simplified"?n.Simplified??n.Simplized:n.Traditionalized;if(typeof o=="function")return r=>o.call(n,r);throw t}}async function Dn(e,t,n,o){if(e==="original")return null;try{return t==="opencc"?await xe(e,n):await Bn(e)}catch{throw new Error(o)}}var Vo="EncryptedFont",it=`.my-encrypted-content, [style*="${Vo}" i]`;function W(e){if(!e)return!1;if(e.closest(it)||e.querySelector(it))return!0;let t=e.ownerDocument;return t===document&&Array.from(document.fonts??[]).some(n=>n.family.replace(/['"]/g,"").toLowerCase()==="encryptedfont")?!0:Array.from(t.querySelectorAll("style")).some(n=>/font-family\s*:\s*['"]?EncryptedFont\b/i.test(n.textContent))}function Wo(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return!n||W(n)?"originalUnknown":(n.querySelectorAll("script, style, noscript").forEach(o=>o.remove()),qt(n.textContent,t))}function qt(e,t){let n=e.slice(0,6e3),o=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(o>=5&&o*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let r=0,i=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,s=t.traditional.get(l)||l;d===l&&s!==l&&r++,s===l&&d!==l&&i++}let a=Math.max(r,i),c=Math.min(r,i);return c>=3&&c*4>=a?"originalMixed":a<3||a<c*3?"originalUnknown":r>i?"originalSimplified":"originalTraditional"}var at=new Map;async function _n(e,t){try{let n=await we(),o=await Promise.all(e.map(({url:i})=>{if(new URL(i).origin!==location.origin)return"originalUnknown";if(!at.has(i)){let a=t(()=>X(i,{credentials:"same-origin"},6e3,c=>c.text())).then(c=>Wo(c,n)).catch(()=>(at.delete(i),"originalUnknown"));at.set(i,a)}return at.get(i)})),r=new Set(o.filter(i=>i!=="originalUnknown"));return r.size>1?"originalMixed":r.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function st(e){let t=[],n=0;function o(){for(;t.length&&n<e();)n++,t.shift()()}return r=>new Promise((i,a)=>{t.push(async()=>{try{i(await r())}catch(c){a(c)}finally{n--,o()}}),o()})}function _e(e,t,n,o){let r=0;return o(r,e.length),Promise.all(e.map(i=>t(async()=>{let a=await n(i);return o(++r,e.length),a})))}var Fn=3;async function ct(e){for(let t=0;t<Fn;t++)try{return await X(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===Fn-1)throw n;await Ge(1500*(t+1))}}function lt(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function Jo(e,t){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!o)return null;let r=[];o.querySelectorAll("p").forEach(a=>{let c=a.cloneNode(!0);c.querySelectorAll("br").forEach(d=>d.replaceWith(`
`)),c.querySelectorAll("img").forEach(d=>d.replaceWith("[图]"));let l=c.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();r.push(l)});let i=r.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&!W(o)?t(i):i}async function Vn(e,t,n,o,r,i,a){let c=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(o?"，附录 "+o+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),l=0,s=(await _e(e,a,async u=>{let f=r?r(u.title):u.title;try{let p=await ct(u),y=Jo(p,r);if(y===null)throw new Error("未找到正文");return f+`

`+y}catch(p){return l++,f+`

[抓取失败: `+(p&&p.message)+" "+u.url+"]"}},i)).filter(Boolean).join(`


`);return lt(t.title+".txt",new Blob(["\uFEFF"+c+`

`+s],{type:"text/plain;charset=utf-8"})),{failedChapters:l}}function Xo(e,t){let n=[[0,0]],o=0,r=e.length,i=t.length;for(;o<r&&o<i&&e[o]===t[o];)o++;for(o&&n.push([o,o]);r>o&&i>o&&e[r-1]===t[i-1];)r--,i--;let a=i-o+1,c=r-o+1;if(a>1&&c>1&&a*c<=32768){let l=new Uint16Array(a*c);for(let d=c-2;d>=0;d--)for(let s=a-2;s>=0;s--){let u=d*a+s;l[u]=e[o+d]===t[o+s]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,s=0;d<c-1&&s<a-1;){let u=d*a+s;e[o+d]===t[o+s]?n.push([o+ ++d,o+ ++s]):l[u+1]>l[u+a]?s++:d++}}return n.push([r,i],[e.length,t.length]),n}function Rt(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),o=n.flat(),r=Array.from(t(e.join(""))),i=o.length===r.length?[[0,0],[o.length,r.length]]:Xo(o,r),a=0,c=0,l=0;return n.map((d,s)=>{for(a+=d.length;l+1<i.length-1&&a>=i[l+1][0];)l++;let[u,f]=i[l],[p,y]=i[l+1],j=s===e.length-1||p===u?y:f+Math.round((a-u)*(y-f)/(p-u)),S=r.slice(c,j).join("");return c=j,S})}function Oe(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",o='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',r=t?`${o},${t}`:o,i=[],a=[];function c(){a.length&&i.push(a),a=[]}function l(d){for(let s of d.childNodes)s.nodeType===Node.TEXT_NODE?a.push(s):s.nodeType===Node.ELEMENT_NODE&&(s.matches(r)?c():s.matches(n)?l(s):(c(),l(s),c()))}return e.matches(r)||l(e),c(),i}function dt(e,t){for(let n of Oe(e)){let o=Rt(n.map(r=>r.data),t);n.forEach((r,i)=>{r.data=o[i]})}}var Wn=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,Go="http://www.w3.org/2000/xmlns/";function Ut(e){for(let r of e.querySelectorAll("*")){if(!Wn.test(r.localName)){r.replaceWith(...r.childNodes);continue}for(let i of Array.from(r.attributes))(!Wn.test(i.localName)||i.name==="xmlns"||i.namespaceURI===Go)&&r.removeAttributeNode(i)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let r=n.nextNode();r;){let i=n.nextNode();r.remove(),r=i}for(let r of e.querySelectorAll("hr"))if(r.parentElement.matches("em,strong,b,i,s,span,a,p")){let i=t.createElement("span");i.setAttribute("role","separator"),i.style.cssText="display:block;border-top:1px solid",r.replaceWith(i)}Jn(e);let o=t.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return new XMLSerializer().serializeToString(o).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function Jn(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(Jn(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function Xn(e,t,n,o){let i=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return i?zt(i,t,n,o&&!W(i)?o:null):null}function zt(e,t,n,o,r=!1){let i=e.ownerDocument;e.querySelectorAll("script,style").forEach(c=>c.remove()),o&&dt(e,o);let a=[];return e.querySelectorAll("img").forEach(c=>{let l=c.closest("picture")||c,d=c.getAttribute("src")||c.getAttribute("data-src")||c.getAttribute("data-original");if(!d){l.remove();return}let s;try{s=new URL(d,location.href).href}catch{l.remove();return}let u=n[s]||(n[s]="img"+ ++t.n);a.push({url:s,id:u});let f=i.createElement("img");if(f.setAttribute("src","images/"+u),f.setAttribute("alt",c.getAttribute("alt")??""),r)for(let p of["style","width","height"])c.hasAttribute(p)&&f.setAttribute(p,c.getAttribute(p));l.replaceWith(f)}),{html:Ut(e),images:a}}var Ko=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),Yo=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),Qo=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),Zo={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function Gn(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function er(e,t){let n=t.style,o=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),o&&(n.textAlign=o),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let r=Number(e.getAttribute("size"));r>=1&&r<=7&&Number.isInteger(r)&&(n.fontSize=`${[10,13,16,18,24,32,48][r-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let r of Qo){let i=e.style.getPropertyValue(r);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(r,i)}}function Ht(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let o=Yo.get(e.localName)??e.localName;if(!Ko.has(o)){for(let i of e.childNodes)Ht(i,t);return}let r=n.createElement(o);er(e,r);for(let i of["lang","dir"])e.hasAttribute(i)&&r.setAttribute(i,e.getAttribute(i));if(o==="a"){let i=Gn(e.getAttribute("href"),["http:","https:","mailto:"]);i&&r.setAttribute("href",i)}if(o==="img"){let i=["data-original","data-src","src"].map(a=>Gn(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!i)return;r.setAttribute("src",i),r.setAttribute("alt",e.getAttribute("alt")??"")}for(let i of Zo[o]??[]){let a=e.getAttribute(i);/^\d+$/.test(a)&&r.setAttribute(i,a)}for(let i of e.childNodes)Ht(i,r);t.append(r)}function Kn(e,t,n,o){if(!e)return null;let r=document.implementation.createHTMLDocument();return Ht(e,r.body),!r.body.textContent.replace(/[\s\u200b]/g,"")&&!r.body.querySelector("img")?null:zt(r.body,t,n,o,!0)}var pe={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},Bt={id:"cover-page",href:"cover.xhtml",title:"封面"},pt={id:"contents",href:"contents.xhtml"},Dt={id:"synopsis",href:"synopsis.xhtml"},ut={id:"navigation",href:"navigation.xhtml"};function _t(e,t,n,{navigationDocument:o=!1}={}){function r(d){return"<ol>"+d.map(s=>`<li><a href="${_(s.href)}">${_(s.title)}</a>`+(s.children?r(s.children):"")+"</li>").join("")+"</ol>"}let i=o?e:e.filter(d=>d.id!==pt.id),a=`<h1>${_(t)}</h1>${r(i)}`,c=o?`<nav epub:type="toc">${a}</nav>`:a,l=o?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${_(n)}">
<head><title>${_(t)}</title>${l}</head>
<body>${c}</body>
</html>`}function Yn(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Ft(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${_(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${_(e)}</h1>
${t}
</body>
</html>`}function Qn(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${pe.href}" alt="${_(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function Zn(e,t,n,o,r){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${ut.id}" href="${ut.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(s=>`<item id="${s.id}" href="${s.href}" media-type="application/xhtml+xml"/>`),...o.map(s=>`<item id="${s.id}" href="${s.href}" media-type="${s.type}"${s.id===pe.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(s=>`<itemref idref="${s.id}"/>`).join(`
    `),c=t.author?`
    <dc:creator id="creator">${_(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=r?`
    <meta name="cover" content="${pe.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${_(t.title)}</dc:title>${c}
    <dc:language>${t.language}</dc:language>
    <dc:identifier id="uid">${_(e)}</dc:identifier>${l}
  </metadata>
  <manifest>
    ${i}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function eo(e,t){let n=[];for(let o of e){let r=n;for(let i of o.sections||[]){let a=r[r.length-1];if(a?.section!==i){let c=t?t(i.title):i.title;a={section:i,title:c,href:o.href,children:[]},r.push(a)}r=a.children}r.push(o)}return n}function to(e,t,n){let o=new Map,r=0,i=1;function a(l,d){i=Math.max(i,d),o.has(l.href)||o.set(l.href,o.size+1);let s="nc"+ ++r,u="  ".repeat(d+1),f=l.children?.map(p=>a(p,d+1)).join("")||"";return`${u}<navPoint id="${s}" playOrder="${o.get(l.href)}">
${u}  <navLabel><text>${_(l.title)}</text></navLabel>
${u}  <content src="${_(l.href)}"/>
${f}${u}</navPoint>
`}let c=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${_(e)}"/>
    <meta name="dtb:depth" content="${i}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${_(t)}</text></docTitle>
  <navMap>
${c}  </navMap>
</ncx>`}function _(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var no=15e3,tr=56e5,oo=8e3,Ie={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},ro={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function io(e){try{return await X(e,{credentials:"omit"},no,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return ht(n.href,no)}}function nr(){let e=new Set;function t(o){if(!o?.trim())return;let r;try{r=new URL(o.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(r.protocol)||r.username||r.password)return;let i=r.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(r.hash="",e.add(r.href))}function n(o){t(o.getAttribute("data-original")),t(o.getAttribute("data-src")),t(o.currentSrc),t(o.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let o of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(o).forEach(r=>t(r.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(o=>{let r=[o.getAttribute("alt"),o.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(r)&&n(o)}),e}async function or(e){let t=new URL(e).origin===location.origin;try{return await X(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},oo,n=>n.blob())}catch(n){if(t)throw n;return ht(e,oo)}}async function ao(e,t,n,o){let r=document.createElement("canvas");r.width=Math.max(1,n),r.height=Math.max(1,o);try{let i=t===Ie.jpg,a=r.getContext("2d",{alpha:!i});i&&(a.fillStyle="#fff",a.fillRect(0,0,r.width,r.height)),a.drawImage(e,0,0,r.width,r.height);let c=await new Promise(l=>r.toBlob(l,t,.92));if(!c||c.type!==t)throw new Error("无法生成 EPUB 图片");return c}finally{r.width=r.height=1}}async function so(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),o=Object.keys(ro).find(a=>ro[a].every((c,l)=>n[l]===c));if(!o&&(e.type===Ie.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let r=o?e.slice(0,e.size,Ie[o]):e,i=await createImageBitmap(r);try{let a=Math.min(1,Math.sqrt(tr/(i.width*i.height)));if(o&&a===1)return{blob:e,extension:o};let c=o==="jpg"?"jpg":"png",l=Math.floor(i.width*a),d=Math.floor(i.height*a);return{blob:await ao(i,Ie[c],l,d),extension:c}}finally{i.close()}}async function rr(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),o=await ao(t,pe.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await o.arrayBuffer())}finally{t.close()}}async function co(){let e=nr();for(let t of e)try{return{data:await rr(await or(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var ir=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let o=0;o<8;o++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function ar(e){let t=4294967295;for(let n=0;n<e.length;n++)t=ir[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function sr(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var Q=new TextEncoder;function R(e,t){e.push(t&255,t>>>8&255)}function G(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var ft=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],o=0,[r,i]=sr();for(let d of this.entries){let s=Q.encode(d.name),u=ar(d.data),f=d.data.length,p=[];G(p,67324752),R(p,20),R(p,2048),R(p,0),R(p,r),R(p,i),G(p,u),G(p,f),G(p,f),R(p,s.length),R(p,0),t.push(new Uint8Array(p),s,d.data),G(n,33639248),R(n,20),R(n,20),R(n,2048),R(n,0),R(n,r),R(n,i),G(n,u),G(n,f),G(n,f),R(n,s.length),R(n,0),R(n,0),R(n,0),R(n,0),G(n,0),G(n,o);for(let y=0;y<s.length;y++)n.push(s[y]);o+=30+s.length+f}let a=n.length,c=o;t.push(new Uint8Array(n));let l=[];return G(l,101010256),R(l,0),R(l,0),R(l,this.entries.length),R(l,this.entries.length),G(l,a),G(l,c),R(l,0),t.push(new Uint8Array(l)),new Blob(t,{type:"application/epub+zip"})}};function lo({html:e,images:t},n){if(!t?.length)return e;let r=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return r.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let c=n.get(a.slice(7));c?i.setAttribute("src",c.href):i.replaceWith("[图片下载失败]")}),Ut(r)}async function uo(e,t,n,o,{contentsLanguage:r,embedContents:i,synopsis:a,runChapterTask:c,imageConcurrency:l}){let d=st(()=>l),s=d(co),u={n:0},f={},p=Kn(a,u,f,n),y=[...p?.images??[]],j=0,S=await _e(e,c,async w=>{let M=n?n(w.title):w.title;try{let E=await ct(w),J=Xn(E,u,f,n);if(J===null)throw new Error("未找到正文");return J.images.forEach(ne=>y.push(ne)),{title:M,...J}}catch(E){return j++,{title:M,html:'<div class="chapter"><p>[抓取失败: '+_(E&&E.message)+" "+_(w.url)+"]</p></div>"}}},o),k=[],I=new Set;y.forEach(w=>{I.has(w.url)||(I.add(w.url),k.push(w))});let L=(await _e(k,d,async w=>{try{let{blob:M,extension:E}=await so(await io(w.url),w.url),J=`images/${w.id}.${E}`;return{id:w.id,href:J,type:Ie[E],data:new Uint8Array(await M.arrayBuffer())}}catch{}},(w,M)=>{M&&o(w,M,"images")})).filter(Boolean),$=new Map(L.map(w=>[w.id,w]));o(0,0,"cover");let b=await s;o(0,0,"packing"),await Ge(0);let g=new ft;g.add("mimetype",Q.encode("application/epub+zip")),g.add("META-INF/container.xml",Q.encode(Yn()));let h="esj-"+Date.now();b.data&&(g.add("OEBPS/"+pe.href,b.data),g.add("OEBPS/"+Bt.href,Q.encode(Qn(t.title)))),L.forEach(w=>g.add("OEBPS/"+w.href,w.data));let N=[];S.forEach((w,M)=>{let E="chapter"+(M+1)+".xhtml";g.add("OEBPS/"+E,Q.encode(Ft(w.title,lo(w,$)))),N.push({id:"chapter"+(M+1),href:E,title:w.title,sections:e[M].sections})});let O=b.data?[Bt]:[],F=await r==="zh-Hant",B=F?"目錄":"目录";if(p){let w=F?"簡介":"简介";O.push({...Dt,title:w}),g.add("OEBPS/"+Dt.href,Q.encode(Ft(w,lo(p,$))))}i&&O.push({...pt,title:B}),O.push(...N);let V=b.data?[pe,...L]:L,q=eo(O,n);i&&g.add("OEBPS/"+pt.href,Q.encode(_t(q,B,t.language))),g.add("OEBPS/"+ut.href,Q.encode(_t(q,B,t.language,{navigationDocument:!0}))),g.add("OEBPS/toc.ncx",Q.encode(to(h,t.title,q))),g.add("OEBPS/package.opf",Q.encode(Zn(h,t,O,V,!!b.data)));let A=g.generate();return lt(t.title+".epub",A),{images:L.length,coverStatus:b.status,failedChapters:j,failedImages:k.length-L.length}}var cr={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},po={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function fo(e,t,n){let{trigger:o,triggerLabel:r,root:i,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:f,authorInput:p,rangeHint:y,rangePreview:j,status:S,from:k,to:I,scriptOption:C,engineOptions:L,enginePanel:$,idiomsOption:b,originalOption:g}=Ln(e),h,N,O,F,B=0,V=0,q,A=z,w,M=!1,E,J=()=>"",ne=st(()=>A.chapterConcurrency);function Ne(m){m.preventDefault(),m.returnValue=!0}function P(m,...x){return Te[m][E==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(U,D)=>x[D])}function se(){if(E=ee(),r.textContent!==P("download")&&(r.textContent=P("download")),o.lang=E,a.lang!==E){a.lang=E;for(let m of a.querySelectorAll("[data-text]"))m.textContent=P(m.dataset.text);for(let m of a.querySelectorAll("[data-aria]"))m.setAttribute("aria-label",P(m.dataset.aria));p.placeholder=P(p.dataset.placeholder),a.open&&(Se(),S.textContent=J())}}Y(se);function H(m=()=>"",x=!1){J=m,S.textContent=m(),S.toggleAttribute("data-error",x)}function fe(){let m=k.valueAsNumber,x=I.valueAsNumber;return!Number.isInteger(m)||!Number.isInteger(x)||m<1||m>x||x>h.chapters.length?null:{start:m,end:x}}function Se(){let m=h.chapters.length,x=fe(),D=x?.start===1&&x.end===m&&h.extras.length?P("extras",h.extras.length):"";if(y.textContent=P("range",m)+D,j.textContent="",!x)return;let he=h.chapters[x.start-1].title,K=h.chapters[x.end-1].title;j.textContent=x.start===x.end?`「${he}」`:`「${he}」至「${K}」`}function ce(m){g.dataset.text=m,g.textContent=P(m)}function me({start:m,end:x}){let U=new Set([m-1,Math.floor((m+x)/2)-1,x-1]);return _n(Array.from(U,D=>h.chapters[D]),ne)}function qe(){clearTimeout(q);let m=++V,x=fe();if(!x){ce("original");return}ce("originalPending"),q=setTimeout(async()=>{let U=await me(x);!a.open||m!==V||(ce(U),!M&&le(U)&&Ce())},250)}function Fe(m){let x=h.chapters.length;k.max=I.max=String(x||1),k.value=x?"1":"",I.value=x?String(x):"",d.disabled=!x,f.value=O=F=m.title,p.value=m.author,N=m.synopsis,Se()}function T(){$.hidden=C.value==="original",b.closest("label").hidden=L.value!=="opencc"}function Z({script:m,engine:x,idioms:U}){let D=C.value!==m||L.value!==x||b.checked!==U;return C.value=m,L.value=x,b.checked=U,T(),D}function le(m){if(A.exportMode!=="auto"||w)return!1;let x=po[m];return Z(x&&x!==E?A:z)}function ge(){let m=L.value;return Dn(C.value,m,b.checked,P(m==="opencc"?"noOpenCC":"noConverter"))}o.addEventListener("click",async()=>{let m=++B;if(await t,B!==m)return;se(),h=rt(),l.reset(),w=!1,Z(z),Fe(Et());let x=h.chapters.length,U=n(),D=x&&(U||be()!=="0");if(d.disabled=!0,H(x?D?()=>P("loadingOriginal"):void 0:()=>P("noChapters"),!x),a.showModal(),i.activeElement!==c&&c.focus({preventScroll:!0}),!x)return;let[he,K]=await Promise.all([de(),D?$n():null]);if(!(!a.open||B!==m)){if(A=he,Z(A.exportMode==="override"?A:z),D){let je=!K||[...h.chapters,...h.extras].some(Ve=>!K.chapters.has(Ve.url));if(je&&U){H(()=>P("originalRequired"),!0);return}K&&(h=rt(document,K.chapters),Fe(K.book)),H(je?()=>P("originalUnavailable"):void 0)}d.disabled=!h.chapters.length,A.exportMode==="override"&&C.value!=="original"&&Ce(),qe()}}),s.addEventListener("click",()=>a.close()),u.href=ve(),u.addEventListener("click",m=>{if(M){m.preventDefault();return}!m.defaultPrevented&&m.button===0&&!m.ctrlKey&&!m.metaKey&&!m.shiftKey&&!m.altKey&&a.close()}),a.addEventListener("cancel",m=>{M&&m.preventDefault()}),a.addEventListener("close",()=>{a.open||(clearTimeout(q),V++)});for(let m of[k,I])m.addEventListener("input",()=>{Se(),qe(),H()});for(let m of[f,p])m.addEventListener("input",()=>H());async function Ce(){T();let m=++B,x=C.value!=="original"&&L.value==="opencc"&&!rn();H(x?()=>P("loadingOpenCC"):void 0);try{let U=await ge();if(!a.open||M||m!==B)return;f.value!==F&&(O=f.value),f.value=F=U?U(O):O,H()}catch(U){a.open&&!M&&m===B&&H(()=>U.message,!0)}}l.addEventListener("change",m=>{["script","engine","idioms"].includes(m.target.name)&&(w=!0,Ce())}),l.addEventListener("submit",async m=>{if(m.preventDefault(),M||d.disabled||!h.chapters.length)return;let x=(f.value===F?O:f.value).trim();if(!x){H(()=>P("missingTitle"),!0),f.focus();return}let U=fe();if(!U){H(()=>P("invalidRange",h.chapters.length),!0);return}M=!0,B++,d.disabled=!0,s.disabled=!0,u.setAttribute("aria-disabled","true"),H(()=>P("preparing")),window.addEventListener("beforeunload",Ne);try{let D;A.exportMode==="auto"&&!w&&(H(()=>P("detectingPreferences")),D=await me(U),ce(D),le(D),H(()=>P("preparing")));let he=C.value,K=await ge(),je={title:K?K(x):x,author:p.value.trim(),language:cr[he]},Ve=(gt,Lo,Po="chapterProgress")=>H(()=>P(Po,gt,Lo)),Re=m.submitter?.value==="txt",{selection:Kt,chapterCount:jo,extraCount:Eo}=An(h,U,Re?"txt":"epub"),To=E,ko=!Re&&he==="original"?Promise.resolve(D??me(U)).then(gt=>po[gt]??To):je.language,Ee=Re?await Vn(Kt,je,jo,Eo,K,Ve,ne):await uo(Kt,je,K,Ve,{contentsLanguage:ko,embedContents:A.embedContents,synopsis:A.embedSynopsis?N:null,runChapterTask:ne,imageConcurrency:A.imageConcurrency});H(()=>[Re?P("doneTxt"):P("doneEpub",Ee.images),!Re&&P(Ee.coverStatus),Ee.failedChapters&&P("failedChapters",Ee.failedChapters),Ee.failedImages&&P("failedImages",Ee.failedImages)].filter(Boolean).join(" "))}catch(D){H(()=>P("exportError",D.message),!0)}finally{window.removeEventListener("beforeunload",Ne),d.disabled=!1,s.disabled=!1,u.removeAttribute("aria-disabled"),M=!1}})}var mo=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",it].join(","),go=/\p{Script=Han}/u;function ho(e,t){return Oe(e,t?`${mo}, .forum-content`:mo)}async function bo(e,t){let[n,o]=await Promise.all([Me(),we()]);t||(t=W(n.querySelector(".forum-content")));let r=e==="1"?[o.simplified]:e==="2"?[o.traditional]:Object.values(o),i=new Map;for(let a of ho(n.body,t)){let c=a.map(s=>s.data);if(!c.some(s=>go.test(s)))continue;let l=JSON.stringify(c),d=r.map(s=>c.map(u=>Array.from(u,f=>s.get(f)??f).join("")));for(let s of[l,...d.map(u=>JSON.stringify(u))])i.has(s)?JSON.stringify(i.get(s))!==l&&i.set(s,null):i.set(s,c)}return{sources:i,preserveChapter:t}}function yo(e,t,n,o,r){let i=[];for(let a of ho(e,o)){let c=a.map(s=>s.data);if(!c.some(s=>go.test(s)))continue;let l=r?c:n?.get(JSON.stringify(c));if(!l)continue;let d=Rt(l,t);for(let[s,u]of a.entries())u.data!==d[s]&&i.push({node:u,before:u.data,after:d[s]})}return i}var Vt=".offcanvas-wrapper .forum-content",Wt=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Jt(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Xt(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function lr(){let e=Jt();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${Wt}`)].some(t=>Xt(t,e)))}function dr(e,t,n){let o=n?t.cloneNode(!0):t;n&&dt(o,n);let r=Oe(e),i=Oe(o);if(r.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[c,l]of r.entries()){let d=i[c];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[s,u]of l.entries()){let f=d[s];if(u.parentElement.localName!==f.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==f.data&&a.push({node:u,before:u.data,after:f.data})}}return a}function xo(e,t,n){let o=z,r=0,i=!1,a=!1,c,l,d,s=0,u=[],f,p;function y(){for(let{node:b,before:g,after:h}of u)b.data===h&&(b.data=g);u=[]}function j(){return l||(l=be()==="0"?Promise.resolve(c.cloneNode(!0)):Me().then(b=>{let g=b.querySelector(Vt);if(!g||g.querySelector("#oops"))throw new Error("Original chapter unavailable");return g}).catch(b=>{throw l=void 0,b})),l}function S(){let{readingScope:b,readingScript:g,readingIdioms:h}=o;if(b!=="site"){f=p=void 0,e.setConverter(void 0);return}let N=`${g}:${h}`;if(f===N)return;f=N;let O=p=xe(g,h);O.then(F=>{O===p&&e.setConverter(F)},()=>{O===p&&(f=p=void 0,e.setConverter(void 0))})}function k(){if(i||!a||o.readingScope!=="chapter"||o.readingMode!=="override")return;let b=document.querySelector(Vt);b&&!b.querySelector("#oops")&&!W(b)&&ye().catch(()=>{})}async function I(){let{readingScope:b,readingMode:g,readingScript:h,readingIdioms:N}=o,O=be(),F=b!=="default"&&W(c),B=`${b}:${g}:${h}:${O}:${N}:${F}`;if(d===B)return;d=B;let V=++s;if(y(),!(b==="default"||b==="chapter"&&(!c?.isConnected||F)))try{if(b==="site"){let q=O==="0",[A,w]=await Promise.all([p??xe(h,N),q?void 0:bo(O,F)]);if(V!==s)return;u=yo(document.body,A,w?.sources,F||w?.preserveChapter||W(c),q),q&&u.length&&location.pathname.startsWith("/detail/")&&Mn()}else{let q=c,A,w;if(g==="auto"){let M;if([A,M]=await Promise.all([j(),we().catch(()=>{})]),V!==s||!M||W(A)||W(q))return;let E=qt(A.textContent,M);if(E!=="originalSimplified"&&E!=="originalTraditional")return;(E==="originalSimplified"?"simplified":"traditional")!==h&&(w=await xe(h,N))}else[A,w]=await Promise.all([j(),xe(h,N)]);if(V!==s||!q.isConnected||W(A)||W(q))return;u=dr(q,A,w)}for(let{node:q,after:A}of u)q.data=A}catch(q){if(V!==s)return;d=void 0,console.warn("ESJ Helper: online reading conversion unavailable",q)}}function C(b){o=b,t?.(o.readingScope),S(),$()}async function L(b=de()){let g=++r,h=await b;g===r&&C(h)}function $(){if(!i){k();return}let g=o.readingScope==="site"||o.readingScope==="chapter"&&(a||lr())?document.querySelector(Vt):null,h=g?.querySelector("#oops")?null:g;h!==c&&(c=h,l=void 0,d=void 0),I()}return document.addEventListener("click",b=>{!b.target.closest?.(".customizer-text-switch > .trans[data-encode]")||o.readingScope==="default"||(s++,d=void 0,y(),setTimeout(()=>{S(),$()},0))},!0),Y($),vn(b=>{r++,C(b)}),window.addEventListener("pageshow",b=>{b.persisted&&L()}),document.addEventListener("visibilitychange",()=>{document.hidden||L()}),L(n),{hasSiteConversion:()=>o.readingScope==="site"&&u.length>0,confirmChapter(){a=!0,$()},refreshStructure:$,start(){i=!0,$()}}}function vo(){let e=document.title,t=e,n,o,r,i;function a(){if(document.title!==t&&(e=document.title),n===void 0&&o&&r!==e){r=e,i=e;try{i=o(e)}catch{}}t=n??(o?i:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(c){n=c,a()},setConverter(c){if(o===c){document.title!==t&&a();return}o=c,r=void 0,a()}}}var ur=2e3,Gt=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",pr=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],fr=pr.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),mt=`a:is(${fr.join(",")}, [href^="mqqapi:" i])`,wo="esj-community-wrapper";function So(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(wo,!!n.firstElementChild?.matches(`${mt}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function Co(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${Gt} > :is(.discord, .qq, .${wo}, ${mt}),
    ${Gt} > * > ${mt}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${Gt} > :has(> ${mt}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:c}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",c)}let n=yn();t(n);let o=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(z),Math.min(ur,n.expiresAt-Date.now())):void 0,r=0;async function i(){let a=++r,c=await de();return a===r&&(clearTimeout(o),t(c)),c}return wn(a=>{r++,clearTimeout(o),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&i()}),document.addEventListener("visibilitychange",()=>{document.hidden||i()}),i()}function mr(e){if(!un()){e?.();return}let t=Co();Tn(),ln();let n=nn(),o=vo(),r=location.pathname.startsWith("/detail/"),i=Jt(),a=new Promise(sn),c,l,d,s,u="default",f,p=xo(o,S=>{u=S,d?.setReadingScope(S)},t);function y(){!c||!l||(d=pn(n,c,l),d.setReadingScope(u),s&&d.attachReadingHint(s))}function j(S){re(S,[[".customizer-body",k=>{c=k,y()}],[".customizer-toggle",k=>{l=k,y()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",k=>{s=k.parentElement,Qt(s),d?.attachReadingHint(s)}]])}ze(()=>document.body,S=>{let k=dn(S),I=[[".customizer",j],[".navbar .toolbar .tools",So],["body > .offcanvas-wrapper",C=>{if(r||i){let $=r?".book-detail":`${Wt}[href*="${i}"]`;re(C,[[$,b=>{(r||Xt(b,i))&&(C.classList.add("esj-novel-comments"),r||p.confirmChapter())}]]),i&&re(C,[[".forum-content",p.refreshStructure]])}let L;try{L=kn(n,o,C,k),re(C,[[".site-footer .footer-copyright",L]])}catch($){console.warn("ESJ Helper: settings page unavailable",$)}finally{e?.(!!L)}}]];r&&I.push([".book-detail .sp-buttons",C=>{f=C,fo(C,a,p.hasSiteConversion),t.then(({exportMode:L,engine:$,script:b})=>{L==="override"&&$==="opencc"&&b!=="original"&&ye().catch(()=>{})})}]),re(S,I),a.then(()=>{Zt(),d?.finishLayout();let C=document.getElementById("esj-download-trigger");C?.nextElementSibling&&f.append(C),p.start()})})}if(window.self===window.top){let e=En();ze(()=>document.head,()=>{try{mr(e)}catch(t){throw e?.(),t}})}})();
})();
