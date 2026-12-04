// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.6.0-alpha.1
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
(()=>{var Xe,Je=!1,Zt=new Set;function Oo(){if(!Je||!Xe)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),o=n.findIndex(l=>l.startsWith(t)),r=n[o]?.slice(t.length),i=r==="2"?"1":r==="1"?"2":void 0;if(!i||o>0&&xe()===i){Je=!1;return}let a=Xe.querySelector(`.trans[data-encode="${i}"]`);if(!a)return;Je=!1;let c=new MouseEvent("click",{bubbles:!0,cancelable:!0});c.preventDefault(),a.dispatchEvent(c)}function Ge(){Oo();for(let e of Zt)e()}function en(e){Xe=e,new MutationObserver(Ge).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Ge()}function tn(){Je=!0,window.addEventListener("pageshow",Ge),Ge()}function xe(){return Xe?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ee(){let e=xe();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function Q(e){Zt.add(e),e()}function Ke(e){return new Promise(t=>setTimeout(t,e))}async function X(e,t,n,o){let r=new AbortController,i=setTimeout(()=>r.abort(),n);try{let a=await fetch(e,{...t,signal:r.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await o(a)}catch(a){throw r.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(i)}}function yt(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((o,r)=>{let i,a=setTimeout(()=>{r(new Error("图片请求超时")),i?.abort?.()},t);function c(d){clearTimeout(a),r(d)}function l(d){if(d.status<200||d.status>=300){c(new Error("图片请求失败：HTTP "+d.status));return}let s=d.response,u=s?.type?.split(";")[0].trim();if(!s?.size||u&&!u.startsWith("image/")&&u!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}clearTimeout(a),o(s)}try{i=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:l,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof i?.then=="function"&&i.then(l,c)}catch(d){c(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var ae="2.6.0-alpha.1",Io="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",on="esj-helper-release-check",No=360*60*1e3,qo=900*1e3;function xt(e,t){let n=a=>{let c=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!c)throw new Error("Invalid script version");let l=c[4]==="alpha"?0:c[4]==="beta"?1:2;return[Number(c[1]),Number(c[2]),Number(c[3]),l,Number(c[5]??0)]},o=n(e),r=n(t),i=o.findIndex((a,c)=>a!==r[c]);return i===-1?0:Math.sign(o[i]-r[i])}function nn(){try{let e=JSON.parse(localStorage.getItem(on));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&xt(ae,e.version),e}catch{}return{version:null,nextCheck:0}}function rn(){let e=nn(),t,n=new Set;function o(){for(let d of n)d()}function r(d,s){e={version:d,nextCheck:Date.now()+s},o();try{localStorage.setItem(on,JSON.stringify(e))}catch{}}async function i(){let d=await X(Io,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,f=>f.text()),s=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=xt(ae,s);return{version:s,comparison:u}}function a(){return t||(t=i().then(d=>(r(d.version,No),d),d=>{throw r(e.version,qo),d}).finally(()=>{t=void 0})),t}function c(){let d=nn();d.nextCheck>e.nextCheck&&(e=d),o(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&xt(ae,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:c,hasUpdate:l,subscribe:d=>n.add(d)}}var Ro="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",Uo="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var vt=new Map,an,wt;function zo(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:o,to:r,input:i}=t.dataset,a=o+":"+r;n.has(a)||n.set(a,e.Converter({from:o,to:r})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function Ho(){let e=document.createElement("script");if(e.textContent=`(${zo.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>o=>{Object.assign(e.dataset,{from:t,to:n,input:o});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function ve(){return wt||(wt=new Promise((e,t)=>{let n=document.createElement("script"),o=(i,a)=>{clearTimeout(r),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},r=setTimeout(()=>o(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;o(null,typeof a?.Converter=="function"?a:Ho())}catch(i){o(i)}},n.onerror=()=>o(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=Uo;try{n.src=Ro,document.head.appendChild(n)}catch(i){o(i)}}).then(e=>(an=e,e)).catch(e=>{throw wt=void 0,e})),wt}async function we(e,t){let n=await ve(),o=e+":"+t;if(!vt.has(o)){let r=t?"twp":"tw",i=e==="simplified"?{from:r,to:"cn"}:{from:"cn",to:r};vt.set(o,n.Converter(i))}return vt.get(o)}function sn(){return!!an}var Le={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],elapsedTime:["匯出耗時","导出耗时"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function Be(e,t){let n=e();if(n){t(n);return}let o=new MutationObserver(()=>{let i=e();i&&(o.disconnect(),t(i))}),r=document.documentElement;o.observe(r||document,{childList:!0,subtree:!r})}function ln(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var cn=5e3;function se(e,t){let n=new Map(t),o,r=new MutationObserver(s=>{for(let{addedNodes:u}of s)for(let f of u)if(!(f.nodeType!==Node.ELEMENT_NODE||!e.contains(f))&&(a(p=>f.matches(p)?f:f.querySelector(p)),!n.size))return});function i(){r.disconnect(),clearTimeout(o)}function a(s){for(let[u,f]of n){let p=s(u);p&&(n.delete(u),f(p))}n.size||(i(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",i))}function c(){a(s=>e.querySelector(s))}function l(){clearTimeout(o),c(),n.size&&(o=setTimeout(i,cn))}function d(s){s.persisted&&(r.observe(e,{childList:!0,subtree:!0}),l())}c(),n.size&&(r.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",i),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):o=setTimeout(i,cn))}var De="esj-helper-compact-nav",Pe="#esj-helper-settings-view";function Se(){return new URL(Pe,location.href).href}function St(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function Ye(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function un(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${De} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${De} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function dn(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function Bo(e,t,n){let o=e.closest(".navbar"),r=t.closest(".site-branding"),i;function a(){let{width:d,left:s,right:u}=e.getBoundingClientRect();if(!d){o.classList.remove(De);return}let f=o.classList.contains(De)?t.getBoundingClientRect().width:0,p=-1/0;for(let E of r.querySelectorAll(".site-logo, .offcanvas-toggle")){if(E===t)continue;let S=dn(E);if(!S)continue;let $=E.parentElement===t.parentElement&&t.compareDocumentPosition(E)&Node.DOCUMENT_POSITION_FOLLOWING;p=Math.max(p,S.right-($?f:0))}let h=1/0;for(let E of n.children){let S=dn(E);S&&(h=Math.min(h,S.left))}o.classList.toggle(De,s<p+8||u>h-8)}function c(){i===void 0&&(i=requestAnimationFrame(()=>{i=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(c);for(let s of[o,r,e,n])d.observe(s)}let l=new MutationObserver(c);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",c),window.addEventListener("orientationchange",c),window.addEventListener("pageshow",c),a()}function pn(e){let t=[],n,o=!1,r,i;function a({link:s,label:u}){s.lang=n;let f=St(n);u.textContent!==f&&(u.textContent=f)}function c({menu:s,item:u,link:f,activeItems:p}){if(u.classList.toggle("active",o),o){for(let h of s.querySelectorAll(":scope > li.active"))h!==u&&(p.add(h),h.classList.remove("active"));f.setAttribute("aria-current","page")}else{for(let h of p)h.classList.add("active");p.clear(),f.removeAttribute("aria-current")}}function l(s,u){function f(){[...s.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(T=>T.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}f();let p=document.createElement("li"),h=document.createElement("a"),E=document.createElement("span");h.href=Se(),h.className="esj-helper-settings-link",u?(E.append(h),p.append(E),h.addEventListener("click",Ye)):(h.append(E),p.append(h));let S={menu:s,item:p,link:h,label:u?h:E,activeItems:new Set};t.push(S),a(S),s.append(p),c(S),new MutationObserver(()=>{p.parentElement===s&&(s.lastElementChild!==p&&(s.append(p),f()),o&&c(S))}).observe(s,{childList:!0})}function d(){if(!i||!r)return;let s,u;function f(){s&&u&&Bo(r,s,u)}se(r.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',p=>{s=p,f()}],[".toolbar .tools",p=>{u=p,f()}]])}return Q(()=>{n=ee();for(let s of t)a(s)}),se(e,[["#mobile-menu .offcanvas-menu > ul.menu",s=>{i=s,l(s,!0),d()}],[".navbar .site-menu > ul",s=>{r=s,l(s,!1),d()}]]),s=>{o=s;for(let u of t)c(u)}}var Qe=["正在檢查更新…","正在检查更新…"];function Ze(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function et(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var Me='"Maven Pro", Helvetica, Arial, sans-serif';function fn(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${Me} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function mn(e,t,n){let o=document.createElement("span");o.className="esj-helper-update-dot",o.hidden=!0,o.setAttribute("role","img"),o.setAttribute("aria-label","有新版本"),n.appendChild(o);let r=document.createElement("style");r.textContent=`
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
    `,document.head.appendChild(r),t.classList.add("esj-helper-customizer");let i=document.createElement("p");i.className="esj-customizer-reading-hint",i.hidden=!0;let a=document.createElement("span");a.style.fontFamily=Me,i.attachShadow({mode:"open"}).append(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${Me}; }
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
      <p class="version">ESJ Helper V${ae}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),s=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=Se();let f=s.querySelector(".update-label"),p=s.querySelector(".update-action-dot"),h=l.querySelector(".result"),E=h.querySelector("span"),S=h.querySelector("a"),$=[d,s],A,T=!1;e.subscribe(M);function M(){let g=e.hasUpdate(),b=c.lang==="zh-Hans",C=b?"检查更新":"檢查更新",F=b?"[发现新版本]":"[發現新版本]";f.textContent=g?C+F:C,o.hidden=p.hidden=!g}function k(){let g=ee(),b=g==="zh-Hans";c.lang=i.lang=g,d.textContent=b?"诊断":"診斷",u.textContent=Le.moreSettings[Number(b)],a.textContent=b?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",M(),A&&(E.textContent=A(b)),S.href=Ze(b),S.hidden=!T}async function x(g,b){T=!1,A=g,$.forEach(C=>{C.disabled=!0}),h.hidden=!1,k();try{A=await b()}finally{k(),$.forEach(C=>{C.disabled=!1})}}return d.addEventListener("click",()=>x(g=>g?"正在诊断…":"正在診斷…",async()=>{let g=await ve().then(()=>!0,()=>!1);return b=>b?`网页注入已加载
OpenCC依赖库${g?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${g?"已載入":"載入失敗"}`})),s.addEventListener("click",()=>x(g=>Qe[Number(g)],async()=>{let{message:g,available:b}=await et(e);return T=b===!0,C=>g[Number(C)]})),Q(k),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(g){g.after(i)},setReadingScope(g){i.hidden=g==="default"},finishLayout(){c.nextElementSibling&&t.append(c)}}}var $e="esj-helper-preferences",Ct="esj-helper-early-styles";var Fe={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},z=Object.freeze({embedSynopsis:!0,embedContents:!0,embedTags:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:Fe.chapterConcurrency[1],imageConcurrency:Fe.imageConcurrency[1]});function Do(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue($e,null),write:e=>GM.setValue($e,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue($e,null),write:e=>GM_setValue($e,e)}}var ce=Do(),tt=new EventTarget,bn=!!ce,nt,gn=Promise.resolve();function yn(e){let t=gn.then(e);return gn=t.catch(()=>{}),t}function hn(e,t){let n=z[t];return!Number.isInteger(e)||e<1||e>6?n:Fe[t].reduce((o,r)=>Math.abs(r-e)<Math.abs(o-e)?r:o,n)}function xn(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,embedTags:t.embedTags!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:z.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:z.script,engine:t.engine==="opencc"?"opencc":z.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:z.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:z.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:hn(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:hn(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function jt(){try{return xn(localStorage.getItem($e))}catch{return null}}function _e(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function vn(){if(!ce)return _e(jt()??z);try{let e=JSON.parse(localStorage.getItem(Ct)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{..._e(e),expiresAt:e.expiresAt}}catch{}return _e(z)}function ot(e){if(ce)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(Ct,JSON.stringify({..._e(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(Ct)}catch{}}function fe(){return yn(async()=>{if(nt)return nt;if(ce)try{let e=xn(await ce.read()),t=e?null:jt();t&&await ce.write(JSON.stringify(t));let n=e??t??z;return ot(n),n}catch{ot()}return jt()??z})}function wn(e){return tt.dispatchEvent(new CustomEvent("early-styles",{detail:_e(e)})),tt.dispatchEvent(new CustomEvent("change",{detail:e})),yn(async()=>{try{let t=JSON.stringify(e);return ce?await ce.write(t):localStorage.setItem($e,t),nt=void 0,ot(e),ce?"shared":"local"}catch{return nt=e,ot(),"temporary"}})}function Sn(e){tt.addEventListener("change",t=>e(t.detail))}function Cn(e){tt.addEventListener("early-styles",t=>e(t.detail))}var me={...Le,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],embedTags:["嵌入作品標籤","嵌入作品标签"],tagsHint:["將網站的作品標籤寫入 EPUB 中繼資料","将网站的作品标签写入 EPUB 元数据"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Et(e,t=["default","auto","override"]){return t.map((n,o)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${o===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function jn(e){return Fe[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function En(e,t){e.innerHTML=`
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
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="embedTags"></strong><small data-label="tagsHint"></small></span>
                <input name="embedTags" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
            </div>
            <fieldset class="esj-export-choices" aria-describedby="esj-export-mode-hint">
              <legend data-label="exportPreferences"></legend>
              <div class="esj-setting-modes">${Et("exportMode")}</div>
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
              <div class="esj-setting-modes">${Et("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${Et("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${jn("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${jn("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${ae}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${bn?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:o,embedContents:r,embedTags:i,exportMode:a,script:c,engine:l,idioms:d}=n.elements,s=e.querySelector("#esj-reading-preferences"),{hideComments:u,hideSocialIcons:f,readingScope:p,readingMode:h,readingScript:E,readingIdioms:S}=s.elements,$=e.querySelector("#esj-network-preferences"),{chapterConcurrency:A,imageConcurrency:T}=$.elements,M=e.querySelectorAll("[data-preference-fields]"),k=n.querySelector("#esj-export-mode-hint"),x=n.querySelector("[data-option-group]"),g=s.querySelector("#esj-reading-mode-hint"),b=s.querySelector("#esj-reading-scope-hint"),C=s.querySelector("[data-reading-modes]"),F=s.querySelector("[data-reading-options]"),q=n.querySelector("[data-save-status]"),K=e.querySelector("[data-reset-status]"),H=e.querySelector("[data-reset-preferences]"),O=e.querySelector(".esj-reset-dialog"),R=e.querySelector("[data-check-updates]"),I=e.querySelector("[data-update-result]"),Y=e.querySelector("[data-update-status]"),y=e.querySelector("[data-update-link]"),L=0,V,J,ne=0,Re=0,P;function je(){let j=c.value==="original";x.disabled=a.value==="default",l.disabled=j,d.closest("[data-idioms-row]").hidden=l.value!=="opencc"||j,k.textContent=me[a.value+"Hint"][L],C.hidden=p.value!=="chapter",F.hidden=p.value==="default",b.textContent=me[p.value+"ScopeHint"][L],g.textContent=me[h.value==="override"?"readingOverrideHint":"readingAutoHint"][L]}function B(){q.textContent=me[V]?.[L]??"",K.textContent=me[J]?.[L]??""}async function Ee(j,oe=!1){let re=++Re;V=J=void 0,B();let be=await wn(j);if(re!==Re)return;let Ue=be==="temporary"?"saveFailed":be==="local"?"saveLocal":void 0;oe?J=be==="shared"?"resetDone":be==="local"?"resetLocal":Ue:V=Ue,B()}function he(j){q.textContent="",q=j.currentTarget.querySelector("[data-save-status]"),Ee({embedSynopsis:o.checked,embedContents:r.checked,embedTags:i.checked,exportMode:a.value,script:c.value,engine:l.value,idioms:d.checked,hideComments:u.checked,hideSocialIcons:f.checked,readingScope:p.value,readingMode:h.value,readingScript:E.value,readingIdioms:S.checked,chapterConcurrency:Number(A.value),imageConcurrency:Number(T.value)}),je()}n.addEventListener("change",he),s.addEventListener("change",he),$.addEventListener("change",he);function de(){Y.textContent=P?.message[L]?.replace(/。/g,"")??"",y.href=Ze(L===1),y.hidden=P?.available!==!0,I.hidden=!P}R.addEventListener("click",async()=>{R.disabled=!0,P={message:Qe},de(),P=await et(t),R.disabled=!1,de()});function Te(j){o.checked=j.embedSynopsis,r.checked=j.embedContents,i.checked=j.embedTags,a.value=j.exportMode,c.value=j.script,l.value=j.engine,d.checked=j.idioms,u.checked=j.hideComments,f.checked=j.hideSocialIcons,p.value=j.readingScope,h.value=j.readingMode,E.value=j.readingScript,S.checked=j.readingIdioms,A.value=j.chapterConcurrency,T.value=j.imageConcurrency,je()}H.addEventListener("click",()=>{O.showModal()}),O.addEventListener("submit",j=>{j.preventDefault(),O.open&&(O.close(),j.submitter?.value==="reset"&&(Te(z),Ee(z,!0)))});async function We(){let j=++ne;H.disabled=!0;for(let re of M)re.disabled=!0;let oe=await fe();if(j===ne){Te(oe),H.disabled=!1;for(let re of M)re.disabled=!1}}return Q(()=>{L=ee()==="zh-Hans"?1:0;for(let j of e.querySelectorAll("[data-label]"))j.textContent=me[j.dataset.label][L];for(let j of[A,T]){let oe=j.options[1];oe.textContent=`${oe.value}（${me.defaultMode[L]}）`}x.setAttribute("aria-label",me.exportPreferences[L]),je(),B(),de()}),{loadPreferences:We,closeResetDialog:()=>O.close()}}var w="esj-helper-settings-page",le="esj-helper-settings-open",rt="esj-helper-settings-route-style",Tn=`
    :root.${le} body > .offcanvas-wrapper > :not(#${w}),
    :root.${le} body > .navbar > .customizer,
    :root.${le} body > .navbar > .customizer-backdrop,
    :root.${le} body > .scroll-to-top-btn,
    :root.${le} body > .scroll-to-end-btn { display: none !important; }
`;function kn(){if(location.hash!==Pe)return;let e,t,n=!0;function o(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(le),window.removeEventListener("hashchange",i),window.removeEventListener("pagehide",r))}function r(){o()}function i(){location.hash!==Pe&&r()}return Be(()=>document.documentElement,a=>{if(!n||location.hash!==Pe||document.getElementById(rt))return;let c=document.createElement("style");c.id=rt,c.textContent=Tn,(document.head||a).append(c),e=a,e.classList.add(le),t=setTimeout(r,4e3),window.addEventListener("hashchange",i),window.addEventListener("pagehide",r)}),o}function Ln(){let e=document.createElement("style"),t=!document.getElementById(rt);t&&(e.id=rt),e.textContent=`${t?Tn:""}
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
  `,document.head.append(e)}function Pn(e,t,n,o){let r=document.createElement("main");r.id=w,r.hidden=!0,r.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,r.setAttribute("aria-labelledby","esj-helper-settings-title");let i=r.querySelector("h1"),{loadPreferences:a,closeResetDialog:c}=En(r.querySelector(".esj-settings-panels"),e);function l(){let s=ee();r.lang=s,i.textContent=St(s),r.hidden||t.setViewTitle(i.textContent+" - ESJ Zone")}function d(){let s=location.hash===Pe;document.documentElement.classList.toggle(le,s),s!==!r.hidden&&(s||c(),r.hidden=!s,o(s),s?(a(),t.setViewTitle(i.textContent+" - ESJ Zone"),Ye(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),i.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(r);try{d()}catch(s){throw document.documentElement.classList.remove(le),r.remove(),o(!1),t.setViewTitle(void 0),s}return Q(l),document.addEventListener("click",s=>{if(r.hidden||s.defaultPrevented||s.button!==0||s.ctrlKey||s.metaKey||s.shiftKey||s.altKey)return;let u=s.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let f=new URL(location.href);f.hash="",u.href===f.href&&(s.preventDefault(),history.pushState(history.state,"",u.href),d(),Ye())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",s=>{s.persisted&&!r.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!r.hidden&&a()}),s=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=Se(),u.textContent=`ESJ Helper V${ae}`,s.prepend(u,document.createElement("br"))}}function Mn(e){let t=document.createElement("style");t.textContent=`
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
        background: #fff; color: #242424; font: inherit; font-family: ${Me};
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
      .esj-hint, .esj-preview, .esj-status, .esj-elapsed {
        margin: 6px 0 0; color: #5b5b5b; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere;
      }
      .esj-preview { margin-top: 2px; }
      .esj-preview:empty, .esj-status:empty { display: none; }
      .esj-status-row { display: flex; align-items: flex-end; gap: 10px; }
      .esj-status, .esj-elapsed { margin-top: 10px; }
      .esj-status[data-error] { color: #a43131; }
      .esj-elapsed {
        flex: none; min-inline-size: 8ch; margin-inline-start: auto;
        text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums;
      }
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
        <div class="esj-status-row">
          <p class="esj-status" role="status" aria-live="polite"></p>
          <span class="esj-elapsed" role="timer" data-aria="elapsedTime" hidden></span>
        </div>
      </form>
    </dialog>`,document.body.appendChild(r);let a=i.querySelector("dialog"),c=i.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),s=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),f=l.elements.namedItem("title"),p=l.elements.namedItem("author"),h=a.querySelector("#esj-range-hint"),E=a.querySelector("#esj-range-preview"),S=a.querySelector(".esj-status"),$=a.querySelector(".esj-elapsed"),A=l.elements.namedItem("start"),T=l.elements.namedItem("end"),M=l.elements.namedItem("script"),k=l.elements.namedItem("engine"),x=l.querySelector(".esj-engine"),g=l.elements.namedItem("idioms"),b=M.querySelector('[value="original"]');return{trigger:n,triggerLabel:o,root:i,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:f,authorInput:p,rangeHint:h,rangePreview:E,status:S,elapsed:$,from:A,to:T,scriptOption:M,engineOptions:k,enginePanel:x,idiomsOption:g,originalOption:b}}function _o(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,o=e%60;if(!t&&!n)return`${o}s`;let r=String(o).padStart(2,"0");return t?`${t}h${String(n).padStart(2,"0")}m${r}s`:`${n}m${r}s`}function $n(e){let t,n;function o(){e(_o(Math.floor((performance.now()-t)/1e3)))}function r(){document.hidden||o()}function i(){clearInterval(n),n=t=void 0,document.removeEventListener("visibilitychange",r)}return{start(){i(),t=performance.now(),e("0s"),n=setInterval(o,1e3),document.addEventListener("visibilitychange",r)},stop(){t!==void 0&&(o(),i())},reset(){i(),e("")}}}var Tt;function Ae(){let e=new URL(location.pathname+location.search,location.origin);return Tt||(Tt=X(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")}).catch(t=>{throw Tt=void 0,t})),Tt}var Fo=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function Vo(e){let t=new Set;for(let n of e.querySelectorAll(".offcanvas-wrapper section.widget-tags")){let o=n.querySelector(":scope > .widget-title")?.textContent.trim();if(/^[内內]容[标標][签籤簽]$/.test(o))for(let r of n.querySelectorAll(':scope > a.tag[href^="/tags/"]')){let i=r.textContent.trim();i&&t.add(i)}}return[...t]}function kt(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",o=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(c=>c.textContent.replace(/\s+/g," ").trim()).find(c=>o.test(c))?.replace(o,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:i,synopsis:a,tags:Vo(e)}}function it(e=document,t=new Map){let n=[],o=[],r=e.getElementById("chapterList");if(!r)return{chapters:n,extras:o};let i=new Map;function a(l){if(!l||!r.contains(l))return[];if(!i.has(l)){let d=a(l.parentElement.closest("details")),s=l.querySelector(":scope > summary")?.textContent.trim();i.set(l,s?[...d,{title:s}]:d)}return i.get(l)}let c=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return r.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let s;try{s=new URL(l.getAttribute("href"),location.href)}catch{return}s.hash="";let u=Fo.has(s.hostname)&&["https:","http:"].includes(s.protocol)?location.origin+s.pathname+s.search:s.href,f=t.get(u),p=f?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!p)return;let h=f?.sections??a(l.closest("details")),E={title:p,url:u,sections:h,position:d};(c.test(p)?o:n).push(E)}),n.length?{chapters:n,extras:o}:{chapters:o,extras:[]}}var Oe;function An(e){let{chapters:t,extras:n}=it(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:kt(e),chapters:new Map([...t,...n].map(o=>[o.url,o]))}}function On(){if(Oe)return;let e=An(document);e&&(Oe=Promise.resolve(e))}function In(){return Oe||(Oe=Ae().then(An).then(e=>(e||(Oe=void 0),e)).catch(()=>(Oe=void 0,null))),Oe}function Nn(e,t,n){let o=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...o];return n==="epub"&&i.length&&a.some(c=>c.sections.length)&&a.sort((c,l)=>c.position-l.position),{selection:a,chapterCount:o.length,extraCount:i.length}}var Nt="/assets/js/chinese_convert.js",qt="esj-helper-conversion-tables",Rt=1,Mt=`${qt}-retry-${Rt}`,Hn=1440*60*1e3,qn=7*Hn,Bn=30*Hn,$t=60*1e3,te,Ie,At=0;function Rn(e,t){let n=new Map;for(let o=0;o<e.length;o++)e.charCodeAt(o)>1e4&&!n.has(e[o])&&n.set(e[o],t[o]);return n}function Un(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Wo(e){try{let t=JSON.parse(localStorage.getItem(qt));return t?.version!==Rt||t.source!==Nt||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=Bn||!Un(t.simplified)||!Un(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function Jo(e,t){try{localStorage.setItem(qt,JSON.stringify({version:Rt,source:Nt,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function Ot(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:Rn(t,e),traditional:Rn(e,t)}}async function Xo(e){let t=await X(new URL(Nt,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default"},2e4,r=>r.text()),n=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2],o=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2];return Ot(n,o)}function Dn(e){let t=Date.now();return te={tables:e,savedAt:t},Jo(e,t),e}function _n(){return typeof unsafeWindow>"u"?window:unsafeWindow}function Go(){let e=_n();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return Ot(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let o=document.currentScript;o.dataset.simplified=window.JTPYStr(),o.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),Ot(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function Lt(e){try{let t=Number(localStorage.getItem(Mt));if(t>e&&t<=e+$t)return Math.max(At,t)}catch{}return At}function Pt(e){At=e;try{e?localStorage.setItem(Mt,String(e)):localStorage.removeItem(Mt)}catch{}}function zn(e){return Ie||(Pt(Date.now()+$t),Ie=Xo(e).then(t=>(Pt(0),Dn(t)),t=>{throw Pt(Date.now()+$t),t}).finally(()=>{Ie=void 0})),Ie}async function Ce(){let e=Date.now();if(!te||e>=te.savedAt+qn&&e>=Lt(e)){let n=Wo(e);n&&(!te||n.savedAt>te.savedAt)&&(te=n)}if(te&&e<te.savedAt+Bn)return e>=te.savedAt+qn&&e>=Lt(e)&&zn(!0).catch(()=>{}),te.tables;if(Ie)return Ie;let t=Go();if(t)return Dn(t);if(e<Lt(e))throw new Error("站內簡繁字表暫時無法取得");return zn(!1)}async function Fn(e){try{let t=(await Ce())[e];return n=>{let o="";for(let r=0;r<n.length;r++)o+=t.get(n[r])??n[r];return o}}catch(t){let n=_n(),o=e==="simplified"?n.Simplified??n.Simplized:n.Traditionalized;if(typeof o=="function")return r=>o.call(n,r);throw t}}async function Vn(e,t,n,o){if(e==="original")return null;try{return t==="opencc"?await we(e,n):await Fn(e)}catch{throw new Error(o)}}var Ko="EncryptedFont",at=`.my-encrypted-content, [style*="${Ko}" i]`;function W(e){if(!e)return!1;if(e.closest(at)||e.querySelector(at))return!0;let t=e.ownerDocument;return t===document&&Array.from(document.fonts??[]).some(n=>n.family.replace(/['"]/g,"").toLowerCase()==="encryptedfont")?!0:Array.from(t.querySelectorAll("style")).some(n=>/font-family\s*:\s*['"]?EncryptedFont\b/i.test(n.textContent))}function Yo(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return!n||W(n)?"originalUnknown":(n.querySelectorAll("script, style, noscript").forEach(o=>o.remove()),Ut(n.textContent,t))}function Ut(e,t){let n=e.slice(0,6e3),o=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(o>=5&&o*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let r=0,i=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,s=t.traditional.get(l)||l;d===l&&s!==l&&r++,s===l&&d!==l&&i++}let a=Math.max(r,i),c=Math.min(r,i);return c>=3&&c*4>=a?"originalMixed":a<3||a<c*3?"originalUnknown":r>i?"originalSimplified":"originalTraditional"}var st=new Map;async function Wn(e,t){try{let n=await Ce(),o=await Promise.all(e.map(({url:i})=>{if(new URL(i).origin!==location.origin)return"originalUnknown";if(!st.has(i)){let a=t(()=>X(i,{credentials:"same-origin"},6e3,c=>c.text())).then(c=>Yo(c,n)).catch(()=>(st.delete(i),"originalUnknown"));st.set(i,a)}return st.get(i)})),r=new Set(o.filter(i=>i!=="originalUnknown"));return r.size>1?"originalMixed":r.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function ct(e){let t=[],n=0;function o(){for(;t.length&&n<e();)n++,t.shift()()}return r=>new Promise((i,a)=>{t.push(async()=>{try{i(await r())}catch(c){a(c)}finally{n--,o()}}),o()})}function Ve(e,t,n,o){let r=0;return o(r,e.length),Promise.all(e.map(i=>t(async()=>{let a=await n(i);return o(++r,e.length),a})))}var Jn=3;async function lt(e){for(let t=0;t<Jn;t++)try{return await X(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===Jn-1)throw n;await Ke(1500*(t+1))}}function dt(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function Qo(e,t){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!o)return null;let r=[];o.querySelectorAll("p").forEach(a=>{let c=a.cloneNode(!0);c.querySelectorAll("br").forEach(d=>d.replaceWith(`
`)),c.querySelectorAll("img").forEach(d=>d.replaceWith("[图]"));let l=c.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();r.push(l)});let i=r.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&!W(o)?t(i):i}async function Xn(e,t,n,o,r,i,a){let c=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(o?"，附录 "+o+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),l=0,s=(await Ve(e,a,async u=>{let f=r?r(u.title):u.title;try{let p=await lt(u),h=Qo(p,r);if(h===null)throw new Error("未找到正文");return f+`

`+h}catch(p){return l++,f+`

[抓取失败: `+(p&&p.message)+" "+u.url+"]"}},i)).filter(Boolean).join(`


`);return dt(t.title+".txt",new Blob(["\uFEFF"+c+`

`+s],{type:"text/plain;charset=utf-8"})),{failedChapters:l}}function Zo(e,t){let n=[[0,0]],o=0,r=e.length,i=t.length;for(;o<r&&o<i&&e[o]===t[o];)o++;for(o&&n.push([o,o]);r>o&&i>o&&e[r-1]===t[i-1];)r--,i--;let a=i-o+1,c=r-o+1;if(a>1&&c>1&&a*c<=32768){let l=new Uint16Array(a*c);for(let d=c-2;d>=0;d--)for(let s=a-2;s>=0;s--){let u=d*a+s;l[u]=e[o+d]===t[o+s]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,s=0;d<c-1&&s<a-1;){let u=d*a+s;e[o+d]===t[o+s]?n.push([o+ ++d,o+ ++s]):l[u+1]>l[u+a]?s++:d++}}return n.push([r,i],[e.length,t.length]),n}function zt(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),o=n.flat(),r=Array.from(t(e.join(""))),i=o.length===r.length?[[0,0],[o.length,r.length]]:Zo(o,r),a=0,c=0,l=0;return n.map((d,s)=>{for(a+=d.length;l+1<i.length-1&&a>=i[l+1][0];)l++;let[u,f]=i[l],[p,h]=i[l+1],E=s===e.length-1||p===u?h:f+Math.round((a-u)*(h-f)/(p-u)),S=r.slice(c,E).join("");return c=E,S})}function Ne(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",o='code,pre,rt,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',r=t?`${o},${t}`:o,i=[],a=[];function c(){a.length&&i.push(a),a=[]}function l(d){for(let s of d.childNodes)s.nodeType===Node.TEXT_NODE?a.push(s):s.nodeType===Node.ELEMENT_NODE&&(s.matches(r)?c():s.matches(n)?l(s):(c(),l(s),c()))}return e.matches(r)||l(e),c(),i}function ut(e,t){for(let n of Ne(e)){let o=zt(n.map(r=>r.data),t);n.forEach((r,i)=>{r.data=o[i]})}}var Gn=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,er="http://www.w3.org/2000/xmlns/";function Ht(e){for(let r of e.querySelectorAll("*")){if(!Gn.test(r.localName)){r.replaceWith(...r.childNodes);continue}for(let i of Array.from(r.attributes))(!Gn.test(i.localName)||i.name==="xmlns"||i.namespaceURI===er)&&r.removeAttributeNode(i)}let t=e.ownerDocument,n=t.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let r=n.nextNode();r;){let i=n.nextNode();r.remove(),r=i}for(let r of e.querySelectorAll("hr"))if(r.parentElement.matches("em,strong,b,i,s,span,a,p")){let i=t.createElement("span");i.setAttribute("role","separator"),i.style.cssText="display:block;border-top:1px solid",r.replaceWith(i)}Kn(e);let o=t.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return new XMLSerializer().serializeToString(o).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}function Kn(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(Kn(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function Yn(e,t,n,o){let i=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return i?Bt(i,t,n,o&&!W(i)?o:null):null}function Bt(e,t,n,o,r=!1){let i=e.ownerDocument;e.querySelectorAll("script,style").forEach(c=>c.remove()),o&&ut(e,o);let a=[];return e.querySelectorAll("img").forEach(c=>{let l=c.closest("picture")||c,d=c.getAttribute("src")||c.getAttribute("data-src")||c.getAttribute("data-original");if(!d){l.remove();return}let s;try{s=new URL(d,location.href).href}catch{l.remove();return}let u=n[s]||(n[s]="img"+ ++t.n);a.push({url:s,id:u});let f=i.createElement("img");if(f.setAttribute("src","images/"+u),f.setAttribute("alt",c.getAttribute("alt")??""),r)for(let p of["style","width","height"])c.hasAttribute(p)&&f.setAttribute(p,c.getAttribute(p));l.replaceWith(f)}),{html:Ht(e),images:a}}var tr=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),nr=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),or=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),rr={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]};function Qn(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function ir(e,t){let n=t.style,o=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),o&&(n.textAlign=o),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let r=Number(e.getAttribute("size"));r>=1&&r<=7&&Number.isInteger(r)&&(n.fontSize=`${[10,13,16,18,24,32,48][r-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let r of or){let i=e.style.getPropertyValue(r);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(r,i)}}function Dt(e,t){let n=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(n.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches("script,style,noscript,template,iframe,object,svg,math,[hidden]"))return;let o=nr.get(e.localName)??e.localName;if(!tr.has(o)){for(let i of e.childNodes)Dt(i,t);return}let r=n.createElement(o);ir(e,r);for(let i of["lang","dir"])e.hasAttribute(i)&&r.setAttribute(i,e.getAttribute(i));if(o==="a"){let i=Qn(e.getAttribute("href"),["http:","https:","mailto:"]);i&&r.setAttribute("href",i)}if(o==="img"){let i=["data-original","data-src","src"].map(a=>Qn(e.getAttribute(a),["http:","https:"])).find(Boolean);if(!i)return;r.setAttribute("src",i),r.setAttribute("alt",e.getAttribute("alt")??"")}for(let i of rr[o]??[]){let a=e.getAttribute(i);/^\d+$/.test(a)&&r.setAttribute(i,a)}for(let i of e.childNodes)Dt(i,r);t.append(r)}function Zn(e,t,n,o){if(!e)return null;let r=document.implementation.createHTMLDocument();return Dt(e,r.body),!r.body.textContent.replace(/[\s\u200b]/g,"")&&!r.body.querySelector("img")?null:Bt(r.body,t,n,o,!0)}var ge={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},_t={id:"cover-page",href:"cover.xhtml",title:"封面"},ft={id:"contents",href:"contents.xhtml"},Ft={id:"synopsis",href:"synopsis.xhtml"},pt={id:"navigation",href:"navigation.xhtml"};function Vt(e,t,n,{navigationDocument:o=!1}={}){function r(d){return"<ol>"+d.map(s=>`<li><a href="${_(s.href)}">${_(s.title)}</a>`+(s.children?r(s.children):"")+"</li>").join("")+"</ol>"}let i=o?e:e.filter(d=>d.id!==ft.id),a=`<h1>${_(t)}</h1>${r(i)}`,c=o?`<nav epub:type="toc">${a}</nav>`:a,l=o?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${_(n)}">
<head><title>${_(t)}</title>${l}</head>
<body>${c}</body>
</html>`}function eo(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Wt(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${_(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${_(e)}</h1>
${t}
</body>
</html>`}function to(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${ge.href}" alt="${_(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function no(e,t,n,o,r){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${pt.id}" href="${pt.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(u=>`<item id="${u.id}" href="${u.href}" media-type="application/xhtml+xml"/>`),...o.map(u=>`<item id="${u.id}" href="${u.href}" media-type="${u.type}"${u.id===ge.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(u=>`<itemref idref="${u.id}"/>`).join(`
    `),c=t.author?`
    <dc:creator id="creator">${_(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=(t.subjects??[]).map(u=>`
    <dc:subject>${_(u)}</dc:subject>`).join(""),d=r?`
    <meta name="cover" content="${ge.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${_(t.title)}</dc:title>${c}
    <dc:language>${t.language}</dc:language>${l}
    <dc:identifier id="uid">${_(e)}</dc:identifier>${d}
  </metadata>
  <manifest>
    ${i}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function oo(e,t){let n=[];for(let o of e){let r=n;for(let i of o.sections||[]){let a=r[r.length-1];if(a?.section!==i){let c=t?t(i.title):i.title;a={section:i,title:c,href:o.href,children:[]},r.push(a)}r=a.children}r.push(o)}return n}function ro(e,t,n){let o=new Map,r=0,i=1;function a(l,d){i=Math.max(i,d),o.has(l.href)||o.set(l.href,o.size+1);let s="nc"+ ++r,u="  ".repeat(d+1),f=l.children?.map(p=>a(p,d+1)).join("")||"";return`${u}<navPoint id="${s}" playOrder="${o.get(l.href)}">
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
</ncx>`}function _(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}var io=15e3,ar=56e5,ao=8e3,qe={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},so={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function co(e){try{return await X(e,{credentials:"omit"},io,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return yt(n.href,io)}}function sr(){let e=new Set;function t(o){if(!o?.trim())return;let r;try{r=new URL(o.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(r.protocol)||r.username||r.password)return;let i=r.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(r.hash="",e.add(r.href))}function n(o){t(o.getAttribute("data-original")),t(o.getAttribute("data-src")),t(o.currentSrc),t(o.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let o of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(o).forEach(r=>t(r.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(o=>{let r=[o.getAttribute("alt"),o.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(r)&&n(o)}),e}async function cr(e){let t=new URL(e).origin===location.origin;try{return await X(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},ao,n=>n.blob())}catch(n){if(t)throw n;return yt(e,ao)}}async function lo(e,t,n,o){let r=document.createElement("canvas");r.width=Math.max(1,n),r.height=Math.max(1,o);try{let i=t===qe.jpg,a=r.getContext("2d",{alpha:!i});i&&(a.fillStyle="#fff",a.fillRect(0,0,r.width,r.height)),a.drawImage(e,0,0,r.width,r.height);let c=await new Promise(l=>r.toBlob(l,t,.92));if(!c||c.type!==t)throw new Error("无法生成 EPUB 图片");return c}finally{r.width=r.height=1}}async function uo(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),o=Object.keys(so).find(a=>so[a].every((c,l)=>n[l]===c));if(!o&&(e.type===qe.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let r=o?e.slice(0,e.size,qe[o]):e,i=await createImageBitmap(r);try{let a=Math.min(1,Math.sqrt(ar/(i.width*i.height)));if(o&&a===1)return{blob:e,extension:o};let c=o==="jpg"?"jpg":"png",l=Math.floor(i.width*a),d=Math.floor(i.height*a);return{blob:await lo(i,qe[c],l,d),extension:c}}finally{i.close()}}async function lr(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),o=await lo(t,ge.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await o.arrayBuffer())}finally{t.close()}}async function po(){let e=sr();for(let t of e)try{return{data:await lr(await cr(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var dr=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let o=0;o<8;o++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function ur(e){let t=4294967295;for(let n=0;n<e.length;n++)t=dr[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function pr(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var Z=new TextEncoder;function N(e,t){e.push(t&255,t>>>8&255)}function G(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var mt=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],o=0,[r,i]=pr();for(let d of this.entries){let s=Z.encode(d.name),u=ur(d.data),f=d.data.length,p=[];G(p,67324752),N(p,20),N(p,2048),N(p,0),N(p,r),N(p,i),G(p,u),G(p,f),G(p,f),N(p,s.length),N(p,0),t.push(new Uint8Array(p),s,d.data),G(n,33639248),N(n,20),N(n,20),N(n,2048),N(n,0),N(n,r),N(n,i),G(n,u),G(n,f),G(n,f),N(n,s.length),N(n,0),N(n,0),N(n,0),N(n,0),G(n,0),G(n,o);for(let h=0;h<s.length;h++)n.push(s[h]);o+=30+s.length+f}let a=n.length,c=o;t.push(new Uint8Array(n));let l=[];return G(l,101010256),N(l,0),N(l,0),N(l,this.entries.length),N(l,this.entries.length),G(l,a),G(l,c),N(l,0),t.push(new Uint8Array(l)),new Blob(t,{type:"application/epub+zip"})}};function fo({html:e,images:t},n){if(!t?.length)return e;let r=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return r.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let c=n.get(a.slice(7));c?i.setAttribute("src",c.href):i.replaceWith("[图片下载失败]")}),Ht(r)}async function mo(e,t,n,o,{contentsLanguage:r,embedContents:i,synopsis:a,tags:c=[],runChapterTask:l,imageConcurrency:d}){let s=ct(()=>d),u=s(po),f={n:0},p={},h=Zn(a,f,p,n),E=[...h?.images??[]],S=0,$=await Ve(e,l,async y=>{let L=n?n(y.title):y.title;try{let V=await lt(y),J=Yn(V,f,p,n);if(J===null)throw new Error("未找到正文");return J.images.forEach(ne=>E.push(ne)),{title:L,...J}}catch(V){return S++,{title:L,html:'<div class="chapter"><p>[抓取失败: '+_(V&&V.message)+" "+_(y.url)+"]</p></div>"}}},o),A=[],T=new Set;E.forEach(y=>{T.has(y.url)||(T.add(y.url),A.push(y))});let k=(await Ve(A,s,async y=>{try{let{blob:L,extension:V}=await uo(await co(y.url),y.url),J=`images/${y.id}.${V}`;return{id:y.id,href:J,type:qe[V],data:new Uint8Array(await L.arrayBuffer())}}catch{}},(y,L)=>{L&&o(y,L,"images")})).filter(Boolean),x=new Map(k.map(y=>[y.id,y]));o(0,0,"cover");let g=await u;o(0,0,"packing"),await Ke(0);let b=new mt;b.add("mimetype",Z.encode("application/epub+zip")),b.add("META-INF/container.xml",Z.encode(eo()));let C="esj-"+Date.now();g.data&&(b.add("OEBPS/"+ge.href,g.data),b.add("OEBPS/"+_t.href,Z.encode(to(t.title)))),k.forEach(y=>b.add("OEBPS/"+y.href,y.data));let F=[];$.forEach((y,L)=>{let V="chapter"+(L+1)+".xhtml";b.add("OEBPS/"+V,Z.encode(Wt(y.title,fo(y,x)))),F.push({id:"chapter"+(L+1),href:V,title:y.title,sections:e[L].sections})});let q=g.data?[_t]:[],K=await r==="zh-Hant",H=K?"目錄":"目录";if(h){let y=K?"簡介":"简介";q.push({...Ft,title:y}),b.add("OEBPS/"+Ft.href,Z.encode(Wt(y,fo(h,x))))}i&&q.push({...ft,title:H}),q.push(...F);let O=g.data?[ge,...k]:k,R=oo(q,n);i&&b.add("OEBPS/"+ft.href,Z.encode(Vt(R,H,t.language))),b.add("OEBPS/"+pt.href,Z.encode(Vt(R,H,t.language,{navigationDocument:!0}))),b.add("OEBPS/toc.ncx",Z.encode(ro(C,t.title,R)));let I=[...new Set(c.map(y=>(n?n(y):y).trim()).filter(Boolean))];b.add("OEBPS/package.opf",Z.encode(no(C,{...t,subjects:I},q,O,!!g.data)));let Y=b.generate();return dt(t.title+".epub",Y),{images:k.length,coverStatus:g.status,failedChapters:S,failedImages:A.length-k.length}}var fr={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},go={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function ho(e,t,n){let{trigger:o,triggerLabel:r,root:i,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:f,authorInput:p,rangeHint:h,rangePreview:E,status:S,elapsed:$,from:A,to:T,scriptOption:M,engineOptions:k,enginePanel:x,idiomsOption:g,originalOption:b}=Mn(e),C,F,q,K,H=0,O=0,R,I=z,Y,y=!1,L,V=()=>"",J=ct(()=>I.chapterConcurrency),ne=$n(m=>{$.textContent!==m&&($.textContent=m,$.hidden=!m)});function Re(m){m.preventDefault(),m.returnValue=!0}function P(m,...v){return Le[m][L==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(U,D)=>v[D])}function je(){if(L=ee(),r.textContent!==P("download")&&(r.textContent=P("download")),o.lang=L,a.lang!==L){a.lang=L;for(let m of a.querySelectorAll("[data-text]"))m.textContent=P(m.dataset.text);for(let m of a.querySelectorAll("[data-aria]"))m.setAttribute("aria-label",P(m.dataset.aria));p.placeholder=P(p.dataset.placeholder),a.open&&(he(),S.textContent=V())}}Q(je);function B(m=()=>"",v=!1){V=m,S.textContent=m(),S.toggleAttribute("data-error",v)}function Ee(){let m=A.valueAsNumber,v=T.valueAsNumber;return!Number.isInteger(m)||!Number.isInteger(v)||m<1||m>v||v>C.chapters.length?null:{start:m,end:v}}function he(){let m=C.chapters.length,v=Ee(),D=v?.start===1&&v.end===m&&C.extras.length?P("extras",C.extras.length):"";if(h.textContent=P("range",m)+D,E.textContent="",!v)return;let ue=C.chapters[v.start-1].title,pe=C.chapters[v.end-1].title;E.textContent=v.start===v.end?`「${ue}」`:`「${ue}」至「${pe}」`}function de(m){b.dataset.text=m,b.textContent=P(m)}function Te({start:m,end:v}){let U=new Set([m-1,Math.floor((m+v)/2)-1,v-1]);return Wn(Array.from(U,D=>C.chapters[D]),J)}function We(){clearTimeout(R);let m=++O,v=Ee();if(!v){de("original");return}de("originalPending"),R=setTimeout(async()=>{let U=await Te(v);!a.open||m!==O||(de(U),!y&&be(U)&&ht())},250)}function j(m){let v=C.chapters.length;A.max=T.max=String(v||1),A.value=v?"1":"",T.value=v?String(v):"",d.disabled=!v,f.value=q=K=m.title,p.value=m.author,F=m,he()}function oe(){x.hidden=M.value==="original",g.closest("label").hidden=k.value!=="opencc"}function re({script:m,engine:v,idioms:U}){let D=M.value!==m||k.value!==v||g.checked!==U;return M.value=m,k.value=v,g.checked=U,oe(),D}function be(m){if(I.exportMode!=="auto"||Y)return!1;let v=go[m];return re(v&&v!==L?I:z)}function Ue(){let m=k.value;return Vn(M.value,m,g.checked,P(m==="opencc"?"noOpenCC":"noConverter"))}o.addEventListener("click",async()=>{let m=++H;if(await t,H!==m)return;je(),a.open||ne.reset(),C=it(),l.reset(),Y=!1,re(z);let v=C.chapters.length,U=n(),D=v&&(U||xe()!=="0"),ue=kt();if(j(D?{...ue,tags:[]}:ue),d.disabled=!0,B(v?D?()=>P("loadingOriginal"):void 0:()=>P("noChapters"),!v),a.showModal(),i.activeElement!==c&&c.focus({preventScroll:!0}),!v)return;let[pe,ie]=await Promise.all([fe(),D?In():null]);if(!(!a.open||H!==m)){if(I=pe,re(I.exportMode==="override"?I:z),D){let ze=!ie||[...C.chapters,...C.extras].some(ye=>!ie.chapters.has(ye.url));if(ze&&U){B(()=>P("originalRequired"),!0);return}ie&&(C=it(document,ie.chapters),j(ie.book)),B(ze?()=>P("originalUnavailable"):void 0)}d.disabled=!C.chapters.length,I.exportMode==="override"&&M.value!=="original"&&ht(),We()}}),s.addEventListener("click",()=>a.close()),u.href=Se(),u.addEventListener("click",m=>{if(y){m.preventDefault();return}!m.defaultPrevented&&m.button===0&&!m.ctrlKey&&!m.metaKey&&!m.shiftKey&&!m.altKey&&a.close()}),a.addEventListener("cancel",m=>{y&&m.preventDefault()}),a.addEventListener("close",()=>{a.open||(ne.reset(),clearTimeout(R),O++)});for(let m of[A,T])m.addEventListener("input",()=>{he(),We(),B()});for(let m of[f,p])m.addEventListener("input",()=>B());async function ht(){oe();let m=++H,v=M.value!=="original"&&k.value==="opencc"&&!sn();B(v?()=>P("loadingOpenCC"):void 0);try{let U=await Ue();if(!a.open||y||m!==H)return;f.value!==K&&(q=f.value),f.value=K=U?U(q):q,B()}catch(U){a.open&&!y&&m===H&&B(()=>U.message,!0)}}l.addEventListener("change",m=>{["script","engine","idioms"].includes(m.target.name)&&(Y=!0,ht())}),l.addEventListener("submit",async m=>{if(m.preventDefault(),y||d.disabled||!C.chapters.length)return;let v=(f.value===K?q:f.value).trim();if(!v){B(()=>P("missingTitle"),!0),f.focus();return}let U=Ee();if(!U){B(()=>P("invalidRange",C.chapters.length),!0);return}y=!0,ne.start(),H++,d.disabled=!0,s.disabled=!0,u.setAttribute("aria-disabled","true"),B(()=>P("preparing")),window.addEventListener("beforeunload",Re);try{let D;I.exportMode==="auto"&&!Y&&(B(()=>P("detectingPreferences")),D=await Te(U),de(D),be(D),B(()=>P("preparing")));let ue=M.value,pe=await Ue(),ie={title:pe?pe(v):v,author:p.value.trim(),language:fr[ue]},ze=(bt,$o,Ao="chapterProgress")=>B(()=>P(Ao,bt,$o)),ye=m.submitter?.value==="txt",{selection:Qt,chapterCount:ko,extraCount:Lo}=Nn(C,U,ye?"txt":"epub"),Po=L,Mo=!ye&&ue==="original"?Promise.resolve(D??Te(U)).then(bt=>go[bt]??Po):ie.language,ke=ye?await Xn(Qt,ie,ko,Lo,pe,ze,J):await mo(Qt,ie,pe,ze,{contentsLanguage:Mo,embedContents:I.embedContents,synopsis:I.embedSynopsis?F.synopsis:null,tags:I.embedTags?F.tags:[],runChapterTask:J,imageConcurrency:I.imageConcurrency});B(()=>[ye?P("doneTxt"):P("doneEpub",ke.images),!ye&&P(ke.coverStatus),ke.failedChapters&&P("failedChapters",ke.failedChapters),ke.failedImages&&P("failedImages",ke.failedImages)].filter(Boolean).join(" "))}catch(D){B(()=>P("exportError",D.message),!0)}finally{ne.stop(),window.removeEventListener("beforeunload",Re),d.disabled=!1,s.disabled=!1,u.removeAttribute("aria-disabled"),y=!1}})}var bo=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",at].join(","),yo=/\p{Script=Han}/u;function xo(e,t){return Ne(e,t?`${bo}, .forum-content`:bo)}async function vo(e,t){let[n,o]=await Promise.all([Ae(),Ce()]);t||(t=W(n.querySelector(".forum-content")));let r=e==="1"?[o.simplified]:e==="2"?[o.traditional]:Object.values(o),i=new Map;for(let a of xo(n.body,t)){let c=a.map(s=>s.data);if(!c.some(s=>yo.test(s)))continue;let l=JSON.stringify(c),d=r.map(s=>c.map(u=>Array.from(u,f=>s.get(f)??f).join("")));for(let s of[l,...d.map(u=>JSON.stringify(u))])i.has(s)?JSON.stringify(i.get(s))!==l&&i.set(s,null):i.set(s,c)}return{sources:i,preserveChapter:t}}function wo(e,t,n,o,r){let i=[];for(let a of xo(e,o)){let c=a.map(s=>s.data);if(!c.some(s=>yo.test(s)))continue;let l=r?c:n?.get(JSON.stringify(c));if(!l)continue;let d=zt(l,t);for(let[s,u]of a.entries())u.data!==d[s]&&i.push({node:u,before:u.data,after:d[s]})}return i}var Jt=".offcanvas-wrapper .forum-content",Xt=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Gt(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Kt(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function mr(){let e=Gt();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${Xt}`)].some(t=>Kt(t,e)))}function gr(e,t,n){let o=n?t.cloneNode(!0):t;n&&ut(o,n);let r=Ne(e),i=Ne(o);if(r.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[c,l]of r.entries()){let d=i[c];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[s,u]of l.entries()){let f=d[s];if(u.parentElement.localName!==f.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==f.data&&a.push({node:u,before:u.data,after:f.data})}}return a}function So(e,t,n){let o=z,r=0,i=!1,a=!1,c,l,d,s=0,u=[],f,p;function h(){for(let{node:x,before:g,after:b}of u)x.data===b&&(x.data=g);u=[]}function E(){return l||(l=xe()==="0"?Promise.resolve(c.cloneNode(!0)):Ae().then(x=>{let g=x.querySelector(Jt);if(!g||g.querySelector("#oops"))throw new Error("Original chapter unavailable");return g}).catch(x=>{throw l=void 0,x})),l}function S(){let{readingScope:x,readingScript:g,readingIdioms:b}=o;if(x!=="site"){f=p=void 0,e.setConverter(void 0);return}let C=`${g}:${b}`;if(f===C)return;f=C;let F=p=we(g,b);F.then(q=>{F===p&&e.setConverter(q)},()=>{F===p&&(f=p=void 0,e.setConverter(void 0))})}function $(){if(i||!a||o.readingScope!=="chapter"||o.readingMode!=="override")return;let x=document.querySelector(Jt);x&&!x.querySelector("#oops")&&!W(x)&&ve().catch(()=>{})}async function A(){let{readingScope:x,readingMode:g,readingScript:b,readingIdioms:C}=o,F=xe(),q=x!=="default"&&W(c),K=`${x}:${g}:${b}:${F}:${C}:${q}`;if(d===K)return;d=K;let H=++s;if(h(),!(x==="default"||x==="chapter"&&(!c?.isConnected||q)))try{if(x==="site"){let O=F==="0",[R,I]=await Promise.all([p??we(b,C),O?void 0:vo(F,q)]);if(H!==s)return;u=wo(document.body,R,I?.sources,q||I?.preserveChapter||W(c),O),O&&u.length&&location.pathname.startsWith("/detail/")&&On()}else{let O=c,R,I;if(g==="auto"){let Y;if([R,Y]=await Promise.all([E(),Ce().catch(()=>{})]),H!==s||!Y||W(R)||W(O))return;let y=Ut(R.textContent,Y);if(y!=="originalSimplified"&&y!=="originalTraditional")return;(y==="originalSimplified"?"simplified":"traditional")!==b&&(I=await we(b,C))}else[R,I]=await Promise.all([E(),we(b,C)]);if(H!==s||!O.isConnected||W(R)||W(O))return;u=gr(O,R,I)}for(let{node:O,after:R}of u)O.data=R}catch(O){if(H!==s)return;d=void 0,console.warn("ESJ Helper: online reading conversion unavailable",O)}}function T(x){o=x,t?.(o.readingScope),S(),k()}async function M(x=fe()){let g=++r,b=await x;g===r&&T(b)}function k(){if(!i){$();return}let g=o.readingScope==="site"||o.readingScope==="chapter"&&(a||mr())?document.querySelector(Jt):null,b=g?.querySelector("#oops")?null:g;b!==c&&(c=b,l=void 0,d=void 0),A()}return document.addEventListener("click",x=>{!x.target.closest?.(".customizer-text-switch > .trans[data-encode]")||o.readingScope==="default"||(s++,d=void 0,h(),setTimeout(()=>{S(),k()},0))},!0),Q(k),Sn(x=>{r++,T(x)}),window.addEventListener("pageshow",x=>{x.persisted&&M()}),document.addEventListener("visibilitychange",()=>{document.hidden||M()}),M(n),{hasSiteConversion:()=>o.readingScope==="site"&&u.length>0,confirmChapter(){a=!0,k()},refreshStructure:k,start(){i=!0,k()}}}function Co(){let e=document.title,t=e,n,o,r,i;function a(){if(document.title!==t&&(e=document.title),n===void 0&&o&&r!==e){r=e,i=e;try{i=o(e)}catch{}}t=n??(o?i:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(c){n=c,a()},setConverter(c){if(o===c){document.title!==t&&a();return}o=c,r=void 0,a()}}}var hr=2e3,Yt=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",br=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],yr=br.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),gt=`a:is(${yr.join(",")}, [href^="mqqapi:" i])`,jo="esj-community-wrapper";function Eo(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(jo,!!n.firstElementChild?.matches(`${gt}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function To(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${Yt} > :is(.discord, .qq, .${jo}, ${gt}),
    ${Yt} > * > ${gt}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${Yt} > :has(> ${gt}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:c}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",c)}let n=vn();t(n);let o=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(z),Math.min(hr,n.expiresAt-Date.now())):void 0,r=0;async function i(){let a=++r,c=await fe();return a===r&&(clearTimeout(o),t(c)),c}return Cn(a=>{r++,clearTimeout(o),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&i()}),document.addEventListener("visibilitychange",()=>{document.hidden||i()}),i()}function xr(e){if(!fn()){e?.();return}let t=To();Ln(),un();let n=rn(),o=Co(),r=location.pathname.startsWith("/detail/"),i=Gt(),a=new Promise(ln),c,l,d,s,u="default",f,p=So(o,S=>{u=S,d?.setReadingScope(S)},t);function h(){!c||!l||(d=mn(n,c,l),d.setReadingScope(u),s&&d.attachReadingHint(s))}function E(S){se(S,[[".customizer-body",$=>{c=$,h()}],[".customizer-toggle",$=>{l=$,h()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",$=>{s=$.parentElement,en(s),d?.attachReadingHint(s)}]])}Be(()=>document.body,S=>{let $=pn(S),A=[[".customizer",E],[".navbar .toolbar .tools",Eo],["body > .offcanvas-wrapper",T=>{if(r||i){let k=r?".book-detail":`${Xt}[href*="${i}"]`;se(T,[[k,x=>{(r||Kt(x,i))&&(T.classList.add("esj-novel-comments"),r||p.confirmChapter())}]]),i&&se(T,[[".forum-content",p.refreshStructure]])}let M;try{M=Pn(n,o,T,$),se(T,[[".site-footer .footer-copyright",M]])}catch(k){console.warn("ESJ Helper: settings page unavailable",k)}finally{e?.(!!M)}}]];r&&A.push([".book-detail .sp-buttons",T=>{f=T,ho(T,a,p.hasSiteConversion),t.then(({exportMode:M,engine:k,script:x})=>{M==="override"&&k==="opencc"&&x!=="original"&&ve().catch(()=>{})})}]),se(S,A),a.then(()=>{tn(),d?.finishLayout();let T=document.getElementById("esj-download-trigger");T?.nextElementSibling&&f.append(T),p.start()})})}if(window.self===window.top){let e=kn();Be(()=>document.head,()=>{try{xr(e)}catch(t){throw e?.(),t}})}})();
})();
