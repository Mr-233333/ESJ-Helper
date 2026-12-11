// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.6.1-alpha.1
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

/*! fflate 0.8.3
MIT License

Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

(function () {
'use strict';
(()=>{var dt,lt=!1,In=new Set;function No(){if(!lt||!dt)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(l=>l.startsWith(t)),i=n[r]?.slice(t.length),o=i==="2"?"1":i==="1"?"2":void 0;if(!o||r>0&&Le()===o){lt=!1;return}let a=dt.querySelector(`.trans[data-encode="${o}"]`);if(!a)return;lt=!1;let c=new MouseEvent("click",{bubbles:!0,cancelable:!0});c.preventDefault(),a.dispatchEvent(c)}function ut(){No();for(let e of In)e()}function $n(e){dt=e,new MutationObserver(ut).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),ut()}function zn(){lt=!0,window.addEventListener("pageshow",ut),ut()}function Le(){return dt?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ue(){let e=Le();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function se(e){In.add(e),e()}function ft(e){return new Promise(t=>setTimeout(t,e))}async function oe(e,t,n,r){let i=new AbortController,o=setTimeout(()=>i.abort(),n);try{let a=await fetch(e,{...t,signal:i.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await r(a)}catch(a){throw i.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(o)}}function Ft(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((r,i)=>{let o,a=setTimeout(()=>{i(new Error("图片请求超时")),o?.abort?.()},t);function c(d){clearTimeout(a),i(d)}function l(d){if(d.status<200||d.status>=300){c(new Error("图片请求失败：HTTP "+d.status));return}let s=d.response,u=s?.type?.split(";")[0].trim();if(!s?.size||u&&!u.startsWith("image/")&&u!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}clearTimeout(a),r(s)}try{o=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:l,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof o?.then=="function"&&o.then(l,c)}catch(d){c(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var me="2.6.1-alpha.1",Uo="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",Nn="esj-helper-release-check",qo=360*60*1e3,Ro=900*1e3;function Vt(e,t){let n=a=>{let c=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!c)throw new Error("Invalid script version");let l=c[4]==="alpha"?0:c[4]==="beta"?1:2;return[Number(c[1]),Number(c[2]),Number(c[3]),l,Number(c[5]??0)]},r=n(e),i=n(t),o=r.findIndex((a,c)=>a!==i[c]);return o===-1?0:Math.sign(r[o]-i[o])}function On(){try{let e=JSON.parse(localStorage.getItem(Nn));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&Vt(me,e.version),e}catch{}return{version:null,nextCheck:0}}function Un(){let e=On(),t,n=new Set;function r(){for(let d of n)d()}function i(d,s){e={version:d,nextCheck:Date.now()+s},r();try{localStorage.setItem(Nn,JSON.stringify(e))}catch{}}async function o(){let d=await oe(Uo,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,p=>p.text()),s=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=Vt(me,s);return{version:s,comparison:u}}function a(){return t||(t=o().then(d=>(i(d.version,qo),d),d=>{throw i(e.version,Ro),d}).finally(()=>{t=void 0})),t}function c(){let d=On();d.nextCheck>e.nextCheck&&(e=d),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&Vt(me,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:c,hasUpdate:l,subscribe:d=>n.add(d)}}var Bo="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",Do="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var Wt=new Map,qn,Gt;function Ho(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:i,input:o}=t.dataset,a=r+":"+i;n.has(a)||n.set(a,e.Converter({from:r,to:i})),t.dataset.output=n.get(a)(o)}),t.dataset.ready=""}function Fo(){let e=document.createElement("script");if(e.textContent=`(${Ho.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function Ie(){return Gt||(Gt=new Promise((e,t)=>{let n=document.createElement("script"),r=(o,a)=>{clearTimeout(i),n.onload=n.onerror=null,n.remove(),o?t(o):e(a)},i=setTimeout(()=>r(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:Fo())}catch(o){r(o)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=Do;try{n.src=Bo,document.head.appendChild(n)}catch(o){r(o)}}).then(e=>(qn=e,e)).catch(e=>{throw Gt=void 0,e})),Gt}async function $e(e,t){let n=await Ie(),r=e+":"+t;if(!Wt.has(r)){let i=t?"twp":"tw",o=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};Wt.set(r,n.Converter(o))}return Wt.get(r)}function Rn(){return!!qn}var Re={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],elapsedTime:["匯出耗時","导出耗时"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],packingProgress:["正在打包 EPUB（{0} / {1}）","正在打包 EPUB（{0} / {1}）"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function tt(e,t){let n=e();if(n){t(n);return}let r=new MutationObserver(()=>{let o=e();o&&(r.disconnect(),t(o))}),i=document.documentElement;r.observe(i||document,{childList:!0,subtree:!i})}function Dn(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var Bn=5e3;function ve(e,t){let n=new Map(t),r,i=new MutationObserver(s=>{for(let{addedNodes:u}of s)for(let p of u)if(!(p.nodeType!==Node.ELEMENT_NODE||!e.contains(p))&&(a(f=>p.matches(f)?p:p.querySelector(f)),!n.size))return});function o(){i.disconnect(),clearTimeout(r)}function a(s){for(let[u,p]of n){let f=s(u);f&&(n.delete(u),p(f))}n.size||(o(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",o))}function c(){a(s=>e.querySelector(s))}function l(){clearTimeout(r),c(),n.size&&(r=setTimeout(o,Bn))}function d(s){s.persisted&&(i.observe(e,{childList:!0,subtree:!0}),l())}c(),n.size&&(i.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",o),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):r=setTimeout(o,Bn))}var nt="esj-helper-compact-nav",Be="#esj-helper-settings-view";function ze(){return new URL(Be,location.href).href}function Xt(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function pt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function Fn(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${nt} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${nt} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function Hn(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function Vo(e,t,n){let r=e.closest(".navbar"),i=t.closest(".site-branding"),o;function a(){let{width:d,left:s,right:u}=e.getBoundingClientRect();if(!d){r.classList.remove(nt);return}let p=r.classList.contains(nt)?t.getBoundingClientRect().width:0,f=-1/0;for(let w of i.querySelectorAll(".site-logo, .offcanvas-toggle")){if(w===t)continue;let S=Hn(w);if(!S)continue;let k=w.parentElement===t.parentElement&&t.compareDocumentPosition(w)&Node.DOCUMENT_POSITION_FOLLOWING;f=Math.max(f,S.right-(k?p:0))}let b=1/0;for(let w of n.children){let S=Hn(w);S&&(b=Math.min(b,S.left))}r.classList.toggle(nt,s<f+8||u>b-8)}function c(){o===void 0&&(o=requestAnimationFrame(()=>{o=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(c);for(let s of[r,i,e,n])d.observe(s)}let l=new MutationObserver(c);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",c),window.addEventListener("orientationchange",c),window.addEventListener("pageshow",c),a()}function Vn(e){let t=[],n,r=!1,i,o;function a({link:s,label:u}){s.lang=n;let p=Xt(n);u.textContent!==p&&(u.textContent=p)}function c({menu:s,item:u,link:p,activeItems:f}){if(u.classList.toggle("active",r),r){for(let b of s.querySelectorAll(":scope > li.active"))b!==u&&(f.add(b),b.classList.remove("active"));p.setAttribute("aria-current","page")}else{for(let b of f)b.classList.add("active");f.clear(),p.removeAttribute("aria-current")}}function l(s,u){function p(){[...s.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(E=>E.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}p();let f=document.createElement("li"),b=document.createElement("a"),w=document.createElement("span");b.href=ze(),b.className="esj-helper-settings-link",u?(w.append(b),f.append(w),b.addEventListener("click",pt)):(b.append(w),f.append(b));let S={menu:s,item:f,link:b,label:u?b:w,activeItems:new Set};t.push(S),a(S),s.append(f),c(S),new MutationObserver(()=>{f.parentElement===s&&(s.lastElementChild!==f&&(s.append(f),p()),r&&c(S))}).observe(s,{childList:!0})}function d(){if(!o||!i)return;let s,u;function p(){s&&u&&Vo(i,s,u)}ve(i.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',f=>{s=f,p()}],[".toolbar .tools",f=>{u=f,p()}]])}return se(()=>{n=ue();for(let s of t)a(s)}),ve(e,[["#mobile-menu .offcanvas-menu > ul.menu",s=>{o=s,l(s,!0),d()}],[".navbar .site-menu > ul",s=>{i=s,l(s,!1),d()}]]),s=>{r=s;for(let u of t)c(u)}}var ht=["正在檢查更新…","正在检查更新…"];function gt(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function mt(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var De='"Maven Pro", Helvetica, Arial, sans-serif';function Wn(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${De} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function Gn(e,t,n){let r=document.createElement("span");r.className="esj-helper-update-dot",r.hidden=!0,r.setAttribute("role","img"),r.setAttribute("aria-label","有新版本"),n.appendChild(r);let i=document.createElement("style");i.textContent=`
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
    `,document.head.appendChild(i),t.classList.add("esj-helper-customizer");let o=document.createElement("p");o.className="esj-customizer-reading-hint",o.hidden=!0;let a=document.createElement("span");a.style.fontFamily=De,o.attachShadow({mode:"open"}).append(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${De}; }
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
      <p class="version">ESJ Helper V${me}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),s=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=ze();let p=s.querySelector(".update-label"),f=s.querySelector(".update-action-dot"),b=l.querySelector(".result"),w=b.querySelector("span"),S=b.querySelector("a"),k=[d,s],U,E=!1;e.subscribe(C);function C(){let y=e.hasUpdate(),g=c.lang==="zh-Hans",m=g?"检查更新":"檢查更新",P=g?"[发现新版本]":"[發現新版本]";p.textContent=y?m+P:m,r.hidden=f.hidden=!y}function j(){let y=ue(),g=y==="zh-Hans";c.lang=o.lang=y,d.textContent=g?"诊断":"診斷",u.textContent=Re.moreSettings[Number(g)],a.textContent=g?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",C(),U&&(w.textContent=U(g)),S.href=gt(g),S.hidden=!E}async function x(y,g){E=!1,U=y,k.forEach(m=>{m.disabled=!0}),b.hidden=!1,j();try{U=await g()}finally{j(),k.forEach(m=>{m.disabled=!1})}}return d.addEventListener("click",()=>x(y=>y?"正在诊断…":"正在診斷…",async()=>{let y=await Ie().then(()=>!0,()=>!1);return g=>g?`网页注入已加载
OpenCC依赖库${y?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${y?"已載入":"載入失敗"}`})),s.addEventListener("click",()=>x(y=>ht[Number(y)],async()=>{let{message:y,available:g}=await mt(e);return E=g===!0,m=>y[Number(m)]})),se(j),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(y){y.after(o)},setReadingScope(y){o.hidden=y==="default"},finishLayout(){c.nextElementSibling&&t.append(c)}}}var He="esj-helper-preferences",Jt="esj-helper-early-styles";var ot={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},W=Object.freeze({embedSynopsis:!0,embedContents:!0,embedTags:!0,compressEpub:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:ot.chapterConcurrency[1],imageConcurrency:ot.imageConcurrency[1]});function Wo(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(He,null),write:e=>GM.setValue(He,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(He,null),write:e=>GM_setValue(He,e)}}var ye=Wo(),vt=new EventTarget,Zn=!!ye,yt,Xn=Promise.resolve();function Kn(e){let t=Xn.then(e);return Xn=t.catch(()=>{}),t}function Jn(e,t){let n=W[t];return!Number.isInteger(e)||e<1||e>6?n:ot[t].reduce((r,i)=>Math.abs(i-e)<Math.abs(r-e)?i:r,n)}function Yn(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,embedTags:t.embedTags!==!1,compressEpub:t.compressEpub!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:W.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:W.script,engine:t.engine==="opencc"?"opencc":W.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:W.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:W.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Jn(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Jn(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function Zt(){try{return Yn(localStorage.getItem(He))}catch{return null}}function rt(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function _n(){if(!ye)return rt(Zt()??W);try{let e=JSON.parse(localStorage.getItem(Jt)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...rt(e),expiresAt:e.expiresAt}}catch{}return rt(W)}function bt(e){if(ye)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(Jt,JSON.stringify({...rt(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(Jt)}catch{}}function je(){return Kn(async()=>{if(yt)return yt;if(ye)try{let e=Yn(await ye.read()),t=e?null:Zt();t&&await ye.write(JSON.stringify(t));let n=e??t??W;return bt(n),n}catch{bt()}return Zt()??W})}function Qn(e){return vt.dispatchEvent(new CustomEvent("early-styles",{detail:rt(e)})),vt.dispatchEvent(new CustomEvent("change",{detail:e})),Kn(async()=>{try{let t=JSON.stringify(e);return ye?await ye.write(t):localStorage.setItem(He,t),yt=void 0,bt(e),ye?"shared":"local"}catch{return yt=e,bt(),"temporary"}})}function er(e){vt.addEventListener("change",t=>e(t.detail))}function tr(e){vt.addEventListener("early-styles",t=>e(t.detail))}var Te={...Re,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],embedTags:["嵌入作品標籤","嵌入作品标签"],tagsHint:["將網站的作品標籤寫入 EPUB 中繼資料","将网站的作品标签写入 EPUB 元数据"],compressEpub:["EPUB 無損壓縮","EPUB 无损压缩"],compressHint:["在不降低內容品質的情況下縮小檔案體積","在不降低内容质量的情况下减小文件体积"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Kt(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function nr(e){return ot[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function rr(e,t){e.innerHTML=`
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
              <label class="esj-setting-row esj-embed-row">
                <span><strong data-label="compressEpub"></strong><small data-label="compressHint"></small></span>
                <input name="compressEpub" class="esj-setting-switch" type="checkbox" role="switch">
              </label>
            </div>
            <fieldset class="esj-export-choices" aria-describedby="esj-export-mode-hint">
              <legend data-label="exportPreferences"></legend>
              <div class="esj-setting-modes">${Kt("exportMode")}</div>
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
              <div class="esj-setting-modes">${Kt("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${Kt("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${nr("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${nr("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${me}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${Zn?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:i,embedTags:o,compressEpub:a,exportMode:c,script:l,engine:d,idioms:s}=n.elements,u=e.querySelector("#esj-reading-preferences"),{hideComments:p,hideSocialIcons:f,readingScope:b,readingMode:w,readingScript:S,readingIdioms:k}=u.elements,U=e.querySelector("#esj-network-preferences"),{chapterConcurrency:E,imageConcurrency:C}=U.elements,j=e.querySelectorAll("[data-preference-fields]"),x=n.querySelector("#esj-export-mode-hint"),y=n.querySelector("[data-option-group]"),g=u.querySelector("#esj-reading-mode-hint"),m=u.querySelector("#esj-reading-scope-hint"),P=u.querySelector("[data-reading-modes]"),H=u.querySelector("[data-reading-options]"),I=n.querySelector("[data-save-status]"),F=e.querySelector("[data-reset-status]"),z=e.querySelector("[data-reset-preferences]"),L=e.querySelector(".esj-reset-dialog"),O=e.querySelector("[data-check-updates]"),q=e.querySelector("[data-update-result]"),B=e.querySelector("[data-update-status]"),V=e.querySelector("[data-update-link]"),J=0,G,Y,te=0,h=0,M;function N(){let $=l.value==="original";y.disabled=c.value==="default",d.disabled=$,s.closest("[data-idioms-row]").hidden=d.value!=="opencc"||$,x.textContent=Te[c.value+"Hint"][J],P.hidden=b.value!=="chapter",H.hidden=b.value==="default",m.textContent=Te[b.value+"ScopeHint"][J],g.textContent=Te[w.value==="override"?"readingOverrideHint":"readingAutoHint"][J]}function Z(){I.textContent=Te[G]?.[J]??"",F.textContent=Te[Y]?.[J]??""}async function ie($,ne=!1){let Ee=++h;G=Y=void 0,Z();let Ae=await Qn($);if(Ee!==h)return;let Ne=Ae==="temporary"?"saveFailed":Ae==="local"?"saveLocal":void 0;ne?Y=Ae==="shared"?"resetDone":Ae==="local"?"resetLocal":Ne:G=Ne,Z()}function le($){I.textContent="",I=$.currentTarget.querySelector("[data-save-status]"),ie({embedSynopsis:r.checked,embedContents:i.checked,embedTags:o.checked,compressEpub:a.checked,exportMode:c.value,script:l.value,engine:d.value,idioms:s.checked,hideComments:p.checked,hideSocialIcons:f.checked,readingScope:b.value,readingMode:w.value,readingScript:S.value,readingIdioms:k.checked,chapterConcurrency:Number(E.value),imageConcurrency:Number(C.value)}),N()}n.addEventListener("change",le),u.addEventListener("change",le),U.addEventListener("change",le);function de(){B.textContent=M?.message[J]?.replace(/。/g,"")??"",V.href=gt(J===1),V.hidden=M?.available!==!0,q.hidden=!M}O.addEventListener("click",async()=>{O.disabled=!0,M={message:ht},de(),M=await mt(t),O.disabled=!1,de()});function Ce($){r.checked=$.embedSynopsis,i.checked=$.embedContents,o.checked=$.embedTags,a.checked=$.compressEpub,c.value=$.exportMode,l.value=$.script,d.value=$.engine,s.checked=$.idioms,p.checked=$.hideComments,f.checked=$.hideSocialIcons,b.value=$.readingScope,w.value=$.readingMode,S.value=$.readingScript,k.checked=$.readingIdioms,E.value=$.chapterConcurrency,C.value=$.imageConcurrency,N()}z.addEventListener("click",()=>{L.showModal()}),L.addEventListener("submit",$=>{$.preventDefault(),L.open&&(L.close(),$.submitter?.value==="reset"&&(Ce(W),ie(W,!0)))});async function Me(){let $=++te;z.disabled=!0;for(let Ee of j)Ee.disabled=!0;let ne=await je();if($===te){Ce(ne),z.disabled=!1;for(let Ee of j)Ee.disabled=!1}}return se(()=>{J=ue()==="zh-Hans"?1:0;for(let $ of e.querySelectorAll("[data-label]"))$.textContent=Te[$.dataset.label][J];for(let $ of[E,C]){let ne=$.options[1];ne.textContent=`${ne.value}（${Te.defaultMode[J]}）`}y.setAttribute("aria-label",Te.exportPreferences[J]),N(),Z(),de()}),{loadPreferences:Me,closeResetDialog:()=>L.close()}}var T="esj-helper-settings-page",be="esj-helper-settings-open",wt="esj-helper-settings-route-style",or=`
    :root.${be} body > .offcanvas-wrapper > :not(#${T}),
    :root.${be} body > .navbar > .customizer,
    :root.${be} body > .navbar > .customizer-backdrop,
    :root.${be} body > .scroll-to-top-btn,
    :root.${be} body > .scroll-to-end-btn { display: none !important; }
`;function ir(){if(location.hash!==Be)return;let e,t,n=!0;function r(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(be),window.removeEventListener("hashchange",o),window.removeEventListener("pagehide",i))}function i(){r()}function o(){location.hash!==Be&&i()}return tt(()=>document.documentElement,a=>{if(!n||location.hash!==Be||document.getElementById(wt))return;let c=document.createElement("style");c.id=wt,c.textContent=or,(document.head||a).append(c),e=a,e.classList.add(be),t=setTimeout(i,4e3),window.addEventListener("hashchange",o),window.addEventListener("pagehide",i)}),r}function ar(){let e=document.createElement("style"),t=!document.getElementById(wt);t&&(e.id=wt),e.textContent=`${t?or:""}
    #${T}[hidden],
    #${T} [hidden] { display: none !important; }

    #${T} .page-title { margin-bottom: 32px; }
    #${T} .esj-settings-panels { max-width: 830px; }
    #${T} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${T} .card-body { padding: 1rem 1.25rem; }
    #${T} .esj-settings-card fieldset { min-width: 0; }
    #${T} .esj-setting-options:disabled { color: #677580; }
    #${T} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${T} .esj-embed-row { align-items: flex-end; }
    #${T} .esj-reset-footer,
    #${T} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${T} .esj-reset-dialog form { justify-content: flex-end; }
    #${T} .esj-reset-footer .btn,
    #${T} .esj-reset-dialog .btn { margin: 0; }
    #${T} .esj-reset-dialog:not([open]) { display: none; }
    #${T} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${T} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${T} .esj-setting-row small { display: block; color: #677580; }
    #${T} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${T} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${T} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${T} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${T} .esj-reading-details { margin-top: 12px; }
    #${T} .esj-setting-options { display: grid; gap: 10px; }
    #${T} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${T} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${T} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${T} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${T} .esj-setting-modes input:disabled { opacity: .45; }
    #${T} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${T} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${T} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${T} .esj-setting-hint:empty { display: none; }
    #${T} [data-update-result] { margin-bottom: 0; }
    #${T} [data-update-link] { margin-inline-start: .5em; }
    #${T} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${T} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${T} .esj-setting-switch:checked { background: #087dab; }
    #${T} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${T} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${T} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `,document.head.append(e)}function sr(e,t,n,r){let i=document.createElement("main");i.id=T,i.hidden=!0,i.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,i.setAttribute("aria-labelledby","esj-helper-settings-title");let o=i.querySelector("h1"),{loadPreferences:a,closeResetDialog:c}=rr(i.querySelector(".esj-settings-panels"),e);function l(){let s=ue();i.lang=s,o.textContent=Xt(s),i.hidden||t.setViewTitle(o.textContent+" - ESJ Zone")}function d(){let s=location.hash===Be;document.documentElement.classList.toggle(be,s),s!==!i.hidden&&(s||c(),i.hidden=!s,r(s),s?(a(),t.setViewTitle(o.textContent+" - ESJ Zone"),pt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),o.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(i);try{d()}catch(s){throw document.documentElement.classList.remove(be),i.remove(),r(!1),t.setViewTitle(void 0),s}return se(l),document.addEventListener("click",s=>{if(i.hidden||s.defaultPrevented||s.button!==0||s.ctrlKey||s.metaKey||s.shiftKey||s.altKey)return;let u=s.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let p=new URL(location.href);p.hash="",u.href===p.href&&(s.preventDefault(),history.pushState(history.state,"",u.href),d(),pt())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",s=>{s.persisted&&!i.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!i.hidden&&a()}),s=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=ze(),u.textContent=`ESJ Helper V${me}`,s.prepend(u,document.createElement("br"))}}function cr(e){let t=document.createElement("style");t.textContent=`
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
        background: #fff; color: #242424; font: inherit; font-family: ${De};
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
    </dialog>`,document.body.appendChild(i);let a=o.querySelector("dialog"),c=o.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),s=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),p=l.elements.namedItem("title"),f=l.elements.namedItem("author"),b=a.querySelector("#esj-range-hint"),w=a.querySelector("#esj-range-preview"),S=a.querySelector(".esj-status"),k=a.querySelector(".esj-elapsed"),U=l.elements.namedItem("start"),E=l.elements.namedItem("end"),C=l.elements.namedItem("script"),j=l.elements.namedItem("engine"),x=l.querySelector(".esj-engine"),y=l.elements.namedItem("idioms"),g=C.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:o,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:p,authorInput:f,rangeHint:b,rangePreview:w,status:S,elapsed:k,from:U,to:E,scriptOption:C,engineOptions:j,enginePanel:x,idiomsOption:y,originalOption:g}}function Go(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=e%60;if(!t&&!n)return`${r}s`;let i=String(r).padStart(2,"0");return t?`${t}h${String(n).padStart(2,"0")}m${i}s`:`${n}m${i}s`}function lr(e){let t,n;function r(){e(Go(Math.floor((performance.now()-t)/1e3)))}function i(){document.hidden||r()}function o(){clearInterval(n),n=t=void 0,document.removeEventListener("visibilitychange",i)}return{start(){o(),t=performance.now(),e("0s"),n=setInterval(r,1e3),document.addEventListener("visibilitychange",i)},stop(){t!==void 0&&(r(),o())},reset(){o(),e("")}}}var Yt;function Fe(){let e=new URL(location.pathname+location.search,location.origin);return Yt||(Yt=oe(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")}).catch(t=>{throw Yt=void 0,t})),Yt}var dr=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function Xo(e){let t=new Set;for(let n of e.querySelectorAll(".offcanvas-wrapper section.widget-tags")){let r=n.querySelector(":scope > .widget-title")?.textContent.trim();if(/^[内內]容[标標][签籤簽]$/.test(r))for(let i of n.querySelectorAll(':scope > a.tag[href^="/tags/"]')){let o=i.textContent.trim();o&&t.add(o)}}return[...t]}function Jo(){let e=new URL(location.href);if(["https:","http:"].includes(e.protocol)&&dr.has(e.hostname)&&!e.username&&!e.password&&/^\/detail\/\d+\.html$/.test(e.pathname))return e.origin+e.pathname}function _t(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,o=Array.from(e.querySelectorAll("ul.book-detail > li")).map(c=>c.textContent.replace(/\s+/g," ").trim()).find(c=>r.test(c))?.replace(r,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:o,synopsis:a,tags:Xo(e),source:Jo()}}function xt(e=document,t=new Map){let n=[],r=[],i=e.getElementById("chapterList");if(!i)return{chapters:n,extras:r};let o=new Map;function a(l){if(!l||!i.contains(l))return[];if(!o.has(l)){let d=a(l.parentElement.closest("details")),s=l.querySelector(":scope > summary")?.textContent.trim();o.set(l,s?[...d,{title:s}]:d)}return o.get(l)}let c=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return i.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let s;try{s=new URL(l.getAttribute("href"),location.href)}catch{return}s.hash="";let u=dr.has(s.hostname)&&["https:","http:"].includes(s.protocol)?location.origin+s.pathname+s.search:s.href,p=t.get(u),f=p?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!f)return;let b=p?.sections??a(l.closest("details")),w={title:f,url:u,sections:b,position:d};(c.test(f)?r:n).push(w)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var Ve;function ur(e){let{chapters:t,extras:n}=xt(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:_t(e),chapters:new Map([...t,...n].map(r=>[r.url,r]))}}function fr(){if(Ve)return;let e=ur(document);e&&(Ve=Promise.resolve(e))}function pr(){return Ve||(Ve=Fe().then(ur).then(e=>(e||(Ve=void 0),e)).catch(()=>(Ve=void 0,null))),Ve}function hr(e,t,n){let r=e.chapters.slice(t.start-1,t.end),o=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...o,...r];return n==="epub"&&o.length&&a.some(c=>c.sections.length)&&a.sort((c,l)=>c.position-l.position),{selection:a,chapterCount:r.length,extraCount:o.length}}var sn="/assets/js/chinese_convert.js",cn="esj-helper-conversion-tables",ln=1,tn=`${cn}-retry-${ln}`,br=1440*60*1e3,gr=7*br,wr=30*br,nn=60*1e3,fe,We,rn=0;function mr(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}function vr(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Zo(e){try{let t=JSON.parse(localStorage.getItem(cn));return t?.version!==ln||t.source!==sn||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=wr||!vr(t.simplified)||!vr(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function Ko(e,t){try{localStorage.setItem(cn,JSON.stringify({version:ln,source:sn,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function on(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:mr(t,e),traditional:mr(e,t)}}async function Yo(e){let t=await oe(new URL(sn,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default"},2e4,i=>i.text()),n=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2],r=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2];return on(n,r)}function xr(e){let t=Date.now();return fe={tables:e,savedAt:t},Ko(e,t),e}function Sr(){return typeof unsafeWindow>"u"?window:unsafeWindow}function _o(){let e=Sr();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return on(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let r=document.currentScript;r.dataset.simplified=window.JTPYStr(),r.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),on(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function Qt(e){try{let t=Number(localStorage.getItem(tn));if(t>e&&t<=e+nn)return Math.max(rn,t)}catch{}return rn}function en(e){rn=e;try{e?localStorage.setItem(tn,String(e)):localStorage.removeItem(tn)}catch{}}function yr(e){return We||(en(Date.now()+nn),We=Yo(e).then(t=>(en(0),xr(t)),t=>{throw en(Date.now()+nn),t}).finally(()=>{We=void 0})),We}async function Oe(){let e=Date.now();if(!fe||e>=fe.savedAt+gr&&e>=Qt(e)){let n=Zo(e);n&&(!fe||n.savedAt>fe.savedAt)&&(fe=n)}if(fe&&e<fe.savedAt+wr)return e>=fe.savedAt+gr&&e>=Qt(e)&&yr(!0).catch(()=>{}),fe.tables;if(We)return We;let t=_o();if(t)return xr(t);if(e<Qt(e))throw new Error("站內簡繁字表暫時無法取得");return yr(!1)}async function Cr(e){try{let t=(await Oe())[e];return n=>{let r="";for(let i=0;i<n.length;i++)r+=t.get(n[i])??n[i];return r}}catch(t){let n=Sr(),r=e==="simplified"?n.Simplified??n.Simplized:n.Traditionalized;if(typeof r=="function")return i=>r.call(n,i);throw t}}async function Er(e,t,n,r){if(e==="original")return null;try{return t==="opencc"?await $e(e,n):await Cr(e)}catch{throw new Error(r)}}var Qo="EncryptedFont",St=`.my-encrypted-content, [style*="${Qo}" i]`;function _(e){if(!e)return!1;if(e.closest(St)||e.querySelector(St))return!0;let t=e.ownerDocument;return t===document&&Array.from(document.fonts??[]).some(n=>n.family.replace(/['"]/g,"").toLowerCase()==="encryptedfont")?!0:Array.from(t.querySelectorAll("style")).some(n=>/font-family\s*:\s*['"]?EncryptedFont\b/i.test(n.textContent))}function ei(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return!n||_(n)?"originalUnknown":(n.querySelectorAll("script, style, noscript").forEach(r=>r.remove()),dn(n.textContent,t))}function dn(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let i=0,o=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,s=t.traditional.get(l)||l;d===l&&s!==l&&i++,s===l&&d!==l&&o++}let a=Math.max(i,o),c=Math.min(i,o);return c>=3&&c*4>=a?"originalMixed":a<3||a<c*3?"originalUnknown":i>o?"originalSimplified":"originalTraditional"}var Ct=new Map;async function jr(e,t){try{let n=await Oe(),r=await Promise.all(e.map(({url:o})=>{if(new URL(o).origin!==location.origin)return"originalUnknown";if(!Ct.has(o)){let a=t(()=>oe(o,{credentials:"same-origin"},6e3,c=>c.text())).then(c=>ei(c,n)).catch(()=>(Ct.delete(o),"originalUnknown"));Ct.set(o,a)}return Ct.get(o)})),i=new Set(r.filter(o=>o!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function Et(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return i=>new Promise((o,a)=>{t.push(async()=>{try{o(await i())}catch(c){a(c)}finally{n--,r()}}),r()})}function it(e,t,n,r){let i=0;return r(i,e.length),Promise.all(e.map(o=>t(async()=>{let a=await n(o);return r(++i,e.length),a})))}var Tr=3;async function jt(e){for(let t=0;t<Tr;t++)try{return await oe(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===Tr-1)throw n;await ft(1500*(t+1))}}function Tt(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function ti(e,t){let r=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!r)return null;let i=[];r.querySelectorAll("p").forEach(a=>{let c=a.cloneNode(!0);c.querySelectorAll("br").forEach(d=>d.replaceWith(`
`)),c.querySelectorAll("img").forEach(d=>d.replaceWith("[图]"));let l=c.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();i.push(l)});let o=i.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&!_(r)?t(o):o}async function kr(e,t,n,r,i,o,a){let c=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),l=0,s=(await it(e,a,async u=>{let p=i?i(u.title):u.title;try{let f=await jt(u),b=ti(f,i);if(b===null)throw new Error("未找到正文");return p+`

`+b}catch(f){return l++,p+`

[抓取失败: `+(f&&f.message)+" "+u.url+"]"}},o)).filter(Boolean).join(`


`);return Tt(t.title+".txt",new Blob(["\uFEFF"+c+`

`+s],{type:"text/plain;charset=utf-8"})),{failedChapters:l}}var Mr={},ni=(function(e,t,n,r,i){var o=new Worker(Mr[t]||(Mr[t]=URL.createObjectURL(new Blob([e+';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'],{type:"text/javascript"}))));return o.onmessage=function(a){var c=a.data,l=c.$e$;if(l){var d=new Error(l[0]);d.code=l[1],d.stack=l[2],i(d,null)}else i(null,c)},o.postMessage(n,r),o}),ee=Uint8Array,re=Uint16Array,It=Int32Array,$t=new ee([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),zt=new ee([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),un=new ee([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Pr=function(e,t){for(var n=new re(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var i=new It(n[30]),r=1;r<30;++r)for(var o=n[r];o<n[r+1];++o)i[o]=o-n[r]<<5|r;return{b:n,r:i}},Lr=Pr($t,2),ri=Lr.b,At=Lr.r;ri[28]=258,At[258]=28;var Ir=Pr(zt,0),Qa=Ir.b,fn=Ir.r,Pt=new re(32768);for(R=0;R<32768;++R)we=(R&43690)>>1|(R&21845)<<1,we=(we&52428)>>2|(we&13107)<<2,we=(we&61680)>>4|(we&3855)<<4,Pt[R]=((we&65280)>>8|(we&255)<<8)>>1;var we,R,Ze=(function(e,t,n){for(var r=e.length,i=0,o=new re(t);i<r;++i)e[i]&&++o[e[i]-1];var a=new re(t);for(i=1;i<t;++i)a[i]=a[i-1]+o[i-1]<<1;var c;if(n){c=new re(1<<t);var l=15-t;for(i=0;i<r;++i)if(e[i])for(var d=i<<4|e[i],s=t-e[i],u=a[e[i]-1]++<<s,p=u|(1<<s)-1;u<=p;++u)c[Pt[u]>>l]=d}else for(c=new re(r),i=0;i<r;++i)e[i]&&(c[i]=Pt[a[e[i]-1]++]>>15-e[i]);return c}),ke=new ee(288);for(R=0;R<144;++R)ke[R]=8;var R;for(R=144;R<256;++R)ke[R]=9;var R;for(R=256;R<280;++R)ke[R]=7;var R;for(R=280;R<288;++R)ke[R]=8;var R,at=new ee(32);for(R=0;R<32;++R)at[R]=5;var R,$r=Ze(ke,9,0);var zr=Ze(at,5,0);var gn=function(e){return(e+7)/8|0},Or=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new ee(e.subarray(t,n))};var oi=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Je=function(e,t,n){var r=new Error(t||oi[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,Je),!n)throw r;return r};var pe=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},Ge=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},Mt=function(e,t){for(var n=[],r=0;r<e.length;++r)e[r]&&n.push({s:r,f:e[r]});var i=n.length,o=n.slice();if(!i)return{t:st,l:0};if(i==1){var a=new ee(n[0].s+1);return a[n[0].s]=1,{t:a,l:1}}n.sort(function(j,x){return j.f-x.f}),n.push({s:-1,f:25001});var c=n[0],l=n[1],d=0,s=1,u=2;for(n[0]={s:-1,f:c.f+l.f,l:c,r:l};s!=i-1;)c=n[n[d].f<n[u].f?d++:u++],l=n[d!=s&&n[d].f<n[u].f?d++:u++],n[s++]={s:-1,f:c.f+l.f,l:c,r:l};for(var p=o[0].s,r=1;r<i;++r)o[r].s>p&&(p=o[r].s);var f=new re(p+1),b=Lt(n[s-1],f,0);if(b>t){var r=0,w=0,S=b-t,k=1<<S;for(o.sort(function(x,y){return f[y.s]-f[x.s]||x.f-y.f});r<i;++r){var U=o[r].s;if(f[U]>t)w+=k-(1<<b-f[U]),f[U]=t;else break}for(w>>=S;w>0;){var E=o[r].s;f[E]<t?w-=1<<t-f[E]++-1:++r}for(;r>=0&&w;--r){var C=o[r].s;f[C]==t&&(--f[C],++w)}b=t}return{t:new ee(f),l:b}},Lt=function(e,t,n){return e.s==-1?Math.max(Lt(e.l,t,n+1),Lt(e.r,t,n+1)):t[e.s]=n},pn=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new re(++t),r=0,i=e[0],o=1,a=function(l){n[r++]=l},c=1;c<=t;++c)if(e[c]==i&&c!=t)++o;else{if(!i&&o>2){for(;o>138;o-=138)a(32754);o>2&&(a(o>10?o-11<<5|28690:o-3<<5|12305),o=0)}else if(o>3){for(a(i),--o;o>6;o-=6)a(8304);o>2&&(a(o-3<<5|8208),o=0)}for(;o--;)a(i);o=1,i=e[c]}return{c:n.subarray(0,r),n:t}},Xe=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},Ot=function(e,t,n){var r=n.length,i=gn(t+2);e[i]=r&255,e[i+1]=r>>8,e[i+2]=e[i]^255,e[i+3]=e[i+1]^255;for(var o=0;o<r;++o)e[i+o+4]=n[o];return(i+4+r)*8},hn=function(e,t,n,r,i,o,a,c,l,d,s){pe(t,s++,n),++i[256];for(var u=Mt(i,15),p=u.t,f=u.l,b=Mt(o,15),w=b.t,S=b.l,k=pn(p),U=k.c,E=k.n,C=pn(w),j=C.c,x=C.n,y=new re(19),g=0;g<U.length;++g)++y[U[g]&31];for(var g=0;g<j.length;++g)++y[j[g]&31];for(var m=Mt(y,7),P=m.t,H=m.l,I=19;I>4&&!P[un[I-1]];--I);var F=d+5<<3,z=Xe(i,ke)+Xe(o,at)+a,L=Xe(i,p)+Xe(o,w)+a+14+3*I+Xe(y,P)+2*y[16]+3*y[17]+7*y[18];if(l>=0&&F<=z&&F<=L)return Ot(t,s,e.subarray(l,l+d));var O,q,B,V;if(pe(t,s,1+(L<z)),s+=2,L<z){O=Ze(p,f,0),q=p,B=Ze(w,S,0),V=w;var J=Ze(P,H,0);pe(t,s,E-257),pe(t,s+5,x-1),pe(t,s+10,I-4),s+=14;for(var g=0;g<I;++g)pe(t,s+3*g,P[un[g]]);s+=3*I;for(var G=[U,j],Y=0;Y<2;++Y)for(var te=G[Y],g=0;g<te.length;++g){var h=te[g]&31;pe(t,s,J[h]),s+=P[h],h>15&&(pe(t,s,te[g]>>5&127),s+=te[g]>>12)}}else O=$r,q=ke,B=zr,V=at;for(var g=0;g<c;++g){var M=r[g];if(M>255){var h=M>>18&31;Ge(t,s,O[h+257]),s+=q[h+257],h>7&&(pe(t,s,M>>23&31),s+=$t[h]);var N=M&31;Ge(t,s,B[N]),s+=V[N],N>3&&(Ge(t,s,M>>5&8191),s+=zt[N])}else Ge(t,s,O[M]),s+=q[M]}return Ge(t,s,O[256]),s+q[256]},Nr=new It([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),st=new ee(0),Ur=function(e,t,n,r,i,o){var a=o.z||e.length,c=new ee(r+a+5*(1+Math.ceil(a/7e3))+i),l=c.subarray(r,c.length-i),d=o.l,s=(o.r||0)&7;if(t){s&&(l[0]=o.r>>3);for(var u=Nr[t-1],p=u>>13,f=u&8191,b=(1<<n)-1,w=o.p||new re(32768),S=o.h||new re(b+1),k=Math.ceil(n/3),U=2*k,E=function(ne){return(e[ne]^e[ne+1]<<k^e[ne+2]<<U)&b},C=new It(25e3),j=new re(288),x=new re(32),y=0,g=0,m=o.i||0,P=0,H=o.w||0,I=0;m+2<a;++m){var F=E(m),z=m&32767,L=S[F];if(w[z]=L,S[F]=z,H<=m){var O=a-m;if((y>7e3||P>24576)&&(O>423||!d)){s=hn(e,l,0,C,j,x,g,P,I,m-I,s),P=y=g=0,I=m;for(var q=0;q<286;++q)j[q]=0;for(var q=0;q<30;++q)x[q]=0}var B=2,V=0,J=f,G=z-L&32767;if(O>2&&F==E(m-G))for(var Y=Math.min(p,O)-1,te=Math.min(32767,m),h=Math.min(258,O);G<=te&&--J&&z!=L;){if(e[m+B]==e[m+B-G]){for(var M=0;M<h&&e[m+M]==e[m+M-G];++M);if(M>B){if(B=M,V=G,M>Y)break;for(var N=Math.min(G,M-2),Z=0,q=0;q<N;++q){var ie=m-G+q&32767,le=w[ie],de=ie-le&32767;de>Z&&(Z=de,L=ie)}}}z=L,L=w[z],G+=z-L&32767}if(V){C[P++]=268435456|At[B]<<18|fn[V];var Ce=At[B]&31,Me=fn[V]&31;g+=$t[Ce]+zt[Me],++j[257+Ce],++x[Me],H=m+B,++y}else C[P++]=e[m],++j[e[m]]}}for(m=Math.max(m,H);m<a;++m)C[P++]=e[m],++j[e[m]];s=hn(e,l,d,C,j,x,g,P,I,m-I,s),d||(o.r=s&7|l[s/8|0]<<3,s-=7,o.h=S,o.p=w,o.i=m,o.w=H)}else{for(var m=o.w||0;m<a+d;m+=65535){var $=m+65535;$>=a&&(l[s/8|0]=d,$=a),s=Ot(l,s+1,e.subarray(m,$))}o.i=a}return Or(c,0,r+gn(s)+i)};var mn=function(e,t,n,r,i){if(!i&&(i={l:1},t.dictionary)){var o=t.dictionary.subarray(-32768),a=new ee(o.length+e.length);a.set(o),a.set(e,o.length),e=a,i.w=o.length}return Ur(e,t.level==null?6:t.level,t.mem==null?i.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,r,i)},ii=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},Ar=function(e,t,n){for(var r=e(),i=e.toString(),o=i.slice(i.indexOf("[")+1,i.lastIndexOf("]")).replace(/\s+/g,"").split(","),a=0;a<r.length;++a){var c=r[a],l=o[a];if(typeof c=="function"){t+=";"+l+"=";var d=c.toString();if(c.prototype)if(d.indexOf("[native code]")!=-1){var s=d.indexOf(" ",8)+1;t+=d.slice(s,d.indexOf("(",s))}else{t+=d;for(var u in c.prototype)t+=";"+l+".prototype."+u+"="+c.prototype[u].toString()}else t+=d}else n[l]=c}return t},kt=[],ai=function(e){var t=[];for(var n in e)e[n].buffer&&t.push((e[n]=new e[n].constructor(e[n])).buffer);return t},si=function(e,t,n,r){if(!kt[n]){for(var i="",o={},a=e.length-1,c=0;c<a;++c)i=Ar(e[c],i,o);kt[n]={c:Ar(e[a],i,o),e:o}}var l=ii({},kt[n].e);return ni(kt[n].c+";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage="+t.toString()+"}",n,l,ai(l),r)};var ci=function(){return[ee,re,It,$t,zt,un,At,fn,$r,ke,zr,at,Pt,Nr,st,Ze,pe,Ge,Mt,Lt,pn,Xe,Ot,hn,gn,Or,Ur,mn,Dr,qr]};var qr=function(e){return postMessage(e,[e.buffer])};var li=function(e,t,n,r,i,o){var a=si(n,r,i,function(c,l){a.terminate(),o(c,l)});return a.postMessage([e,t],t.consume?[e.buffer]:[]),function(){a.terminate()}};var Rr=(function(){function e(t,n){if(typeof t=="function"&&(n=t,t={}),this.ondata=n,this.o=t||{},this.s={l:0,i:32768,w:32768,z:32768},this.b=new ee(98304),this.o.dictionary){var r=this.o.dictionary.subarray(-32768);this.b.set(r,32768-r.length),this.s.i=32768-r.length}}return e.prototype.p=function(t,n){this.ondata(mn(t,this.o,0,0,this.s),n)},e.prototype.push=function(t,n){this.ondata||Je(5),this.s.l&&Je(4);var r=t.length+this.s.z;if(r>this.b.length){if(r>2*this.b.length-32768){var i=new ee(r&-32768);i.set(this.b.subarray(0,this.s.z)),this.b=i}var o=this.b.length-this.s.z;this.b.set(t.subarray(0,o),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(o),32768),this.s.z=t.length-o+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=n&1,(this.s.z>this.s.w+8191||n)&&(this.p(this.b,n||!1),this.s.w=this.s.i,this.s.i-=2),n&&(this.s=this.o={},this.b=st)},e.prototype.flush=function(t){if(this.ondata||Je(5),this.s.l&&Je(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var n=new ee(6);n[0]=this.s.r>>3;var r=Ot(n,this.s.r,st);this.s.r=0,this.ondata(n.subarray(0,r>>3),!1)}},e})();function Br(e,t,n){return n||(n=t,t={}),typeof n!="function"&&Je(7),li(e,t,[ci],function(r){return qr(Dr(r.data[0],r.data[1]))},0,n)}function Dr(e,t){return mn(e,t||{},0,0)}var di=typeof TextDecoder<"u"&&new TextDecoder,ui=0;try{di.decode(st,{stream:!0}),ui=1}catch{}var Fr=3,fi=4*1024,pi=4*1024*1024,Hr=32*1024;function he(e){if(e?.aborted)throw e.reason??new DOMException("The operation was aborted","AbortError")}function Nt(e){let t=performance.now();return function(n=!1){if(he(e),n||performance.now()-t>=8)return ft(0).then(()=>{he(e),t=performance.now()})}}function hi(e,t){return new Promise((n,r)=>{let i,o=setTimeout(()=>{i?.(),c(void 0)},4e3);function a(){i?.(),c(void 0,!0)}function c(l,d=!1){clearTimeout(o),t?.removeEventListener("abort",a),d?r(t.reason??new DOMException("The operation was aborted","AbortError")):n(l)}t?.addEventListener("abort",a,{once:!0});try{i=Br(e,{level:Fr},(l,d)=>c(l?null:d))}catch{c(void 0)}})}function Vr(e,t){let n=typeof Worker=="function";return async r=>{if(he(e),n&&r.length>=fi&&r.length<=pi){let c=await hi(r,e);if(he(e),c instanceof Uint8Array)return{parts:[c],size:c.length};if(n=!1,c===null)return null}let i=[],o=0,a=new Rr({level:Fr},c=>{i.push(c),o+=c.length});for(let c=0;c<r.length;c+=Hr){let l=Math.min(c+Hr,r.length);if(a.push(r.subarray(c,l),l===r.length),o>=r.length)return null;let d=t();d&&await d}return{parts:i,size:o}}}var gi=new Set(["application/xhtml+xml","text/html","application/xml","text/xml","application/oebps-package+xml","application/x-dtbncx+xml","text/css","text/plain","image/svg+xml","font/ttf","font/otf"]);function Wr(e,t,n){return e==="mimetype"||n==="store"?!1:n==="deflate"?!0:t?gi.has(t.split(";",1)[0].trim().toLowerCase()):/\.(?:x?html?|xml|opf|ncx|css|txt|svg|ttf|otf)$/i.test(e)}function mi(e,t){let n=[[0,0]],r=0,i=e.length,o=t.length;for(;r<i&&r<o&&e[r]===t[r];)r++;for(r&&n.push([r,r]);i>r&&o>r&&e[i-1]===t[o-1];)i--,o--;let a=o-r+1,c=i-r+1;if(a>1&&c>1&&a*c<=32768){let l=new Uint16Array(a*c);for(let d=c-2;d>=0;d--)for(let s=a-2;s>=0;s--){let u=d*a+s;l[u]=e[r+d]===t[r+s]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,s=0;d<c-1&&s<a-1;){let u=d*a+s;e[r+d]===t[r+s]?n.push([r+ ++d,r+ ++s]):l[u+1]>l[u+a]?s++:d++}}return n.push([i,o],[e.length,t.length]),n}function vn(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),r=n.flat(),i=Array.from(t(e.join(""))),o=r.length===i.length?[[0,0],[r.length,i.length]]:mi(r,i),a=0,c=0,l=0;return n.map((d,s)=>{for(a+=d.length;l+1<o.length-1&&a>=o[l+1][0];)l++;let[u,p]=o[l],[f,b]=o[l+1],w=s===e.length-1||f===u?b:p+Math.round((a-u)*(b-p)/(f-u)),S=i.slice(c,w).join("");return c=w,S})}var vi=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;function Ke(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',i=t?`${r},${t}`:r,o=[],a=[];function c(s){return s.matches(i)||s.localName==="rt"&&vi.test(s.textContent)}function l(){a.length&&o.push(a),a=[]}function d(s){for(let u of s.childNodes)u.nodeType===Node.TEXT_NODE?a.push(u):u.nodeType===Node.ELEMENT_NODE&&(c(u)?l():u.matches(n)?d(u):(l(),d(u),l()))}return c(e)||d(e),l(),o}function Ye(e,t){for(let n of Ke(e)){let r=vn(n.map(i=>i.data),t);n.forEach((i,o)=>{i.data=r[o]})}}var xe={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},yn={id:"cover-page",href:"cover.xhtml",title:"封面"},qt={id:"contents",href:"contents.xhtml"},bn={id:"synopsis",href:"synopsis.xhtml"},Ut={id:"navigation",href:"navigation.xhtml"};function wn(e,t,n,{navigationDocument:r=!1}={}){function i(d){return"<ol>"+d.map(s=>`<li><a href="${X(s.href)}">${X(s.title)}</a>`+(s.children?i(s.children):"")+"</li>").join("")+"</ol>"}let o=r?e:e.filter(d=>d.id!==qt.id),a=`<h1>${X(t)}</h1>${i(o)}`,c=r?`<nav epub:type="toc">${a}</nav>`:a,l=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${X(n)}">
<head><title>${X(t)}</title>${l}</head>
<body>${c}</body>
</html>`}function Gr(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function xn(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${X(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${X(e)}</h1>
${t}
</body>
</html>`}function Xr(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${xe.href}" alt="${X(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function Jr(e,t,n,r,i){let o=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Ut.id}" href="${Ut.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(f=>`<item id="${f.id}" href="${f.href}" media-type="application/xhtml+xml"/>`),...r.map(f=>`<item id="${f.id}" href="${f.href}" media-type="${f.type}"${f.id===xe.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(f=>`<itemref idref="${f.id}"/>`).join(`
    `),c=t.author?`
    <dc:creator id="creator">${X(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=(t.subjects??[]).map(f=>`
    <dc:subject>${X(f)}</dc:subject>`).join(""),d=t.source?`
    <dc:source>${X(t.source)}</dc:source>`:"",s=t.description?`
    <dc:description>${X(t.description)}</dc:description>`:"",u=i?`
    <meta name="cover" content="${xe.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${X(t.title)}</dc:title>${c}
    <dc:language>${t.language}</dc:language>${l}${d}${s}
    <dc:identifier id="uid">${X(e)}</dc:identifier>${u}
  </metadata>
  <manifest>
    ${o}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function Zr(e,t){let n=[];for(let r of e){let i=n;for(let o of r.sections||[]){let a=i[i.length-1];if(a?.section!==o){let c=t?t(o.title):o.title;a={section:o,title:c,href:r.href,children:[]},i.push(a)}i=a.children}i.push(r)}return n}function Kr(e,t,n){let r=new Map,i=0,o=1;function a(l,d){o=Math.max(o,d),r.has(l.href)||r.set(l.href,r.size+1);let s="nc"+ ++i,u="  ".repeat(d+1),p=l.children?.map(f=>a(f,d+1)).join("")||"";return`${u}<navPoint id="${s}" playOrder="${r.get(l.href)}">
${u}  <navLabel><text>${X(l.title)}</text></navLabel>
${u}  <content src="${X(l.href)}"/>
${p}${u}</navPoint>
`}let c=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${X(e)}"/>
    <meta name="dtb:depth" content="${o}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${X(t)}</text></docTitle>
  <navMap>
${c}  </navMap>
</ncx>`}function X(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}function Se(e){return e.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}var Yr=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,yi="http://www.w3.org/2000/xmlns/",bi="p,div,center,blockquote,section,article",wi="span,b,strong,i,em,u,s,sub,sup,font";function Sn(e,t=!1){for(let o of e.querySelectorAll("*")){if(!Yr.test(o.localName)){o.replaceWith(...o.childNodes);continue}for(let a of Array.from(o.attributes))(!Yr.test(a.localName)||a.name==="xmlns"||a.namespaceURI===yi)&&o.removeAttributeNode(a)}let n=e.ownerDocument,r=n.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let o=r.nextNode();o;){let a=r.nextNode();o.remove(),o=a}xi(e);for(let o of e.querySelectorAll("hr"))if(o.parentElement.matches("em,strong,b,i,s,span,a,p")){let a=n.createElement("span");a.setAttribute("role","separator"),a.style.cssText="display:block;border-top:1px solid",o.replaceWith(a)}t&&Si(e),_r(e);let i=n.createElement("div");for(i.className="chapter";e.firstChild;)i.appendChild(e.firstChild);return Se(new XMLSerializer().serializeToString(i))}function xi(e){function t(n){if(!n.hasAttributes()){n.replaceWith(...n.childNodes);return}let r=n.ownerDocument.createElement("span");for(let i of Array.from(n.attributes))r.setAttributeNode(n.removeAttributeNode(i));r.append(...n.childNodes),n.replaceWith(r)}for(let n of Array.from(e.querySelectorAll("ruby")).reverse()){let r=[...n.querySelectorAll(":scope > rt")];r.some(i=>/[^\s\u200b]/u.test(Se(i.textContent)))||(r.forEach(i=>i.remove()),n.querySelectorAll(":scope > rp").forEach(t),t(n))}}function Si(e){let t=[];function n(){for(let i of t)i.remove();t.length=0}function r(i){for(let o=i.firstChild,a;o;o=a){if(a=o.nextSibling,o.nodeType===Node.TEXT_NODE){if(!/^[\s\u200b]*$/.test(o.data))return o.data=o.data.replace(/^[ \t\r\n\f\u200b]*[\r\n]/,""),!1;t.push(o);continue}if(o.nodeType!==Node.ELEMENT_NODE||o.attributes.length)return!1;let c=o.matches(bi);if((c||o.matches("hr,pre,table,ul,ol,dl,figure,h1,h2,h3,h4,h5,h6"))&&n(),o.localName==="br"){n(),o.remove();continue}if(!c&&!o.matches(wi)||!r(o))return!1;c&&n(),c||!o.hasChildNodes()?o.remove():t.push(o)}return!0}r(e)&&n()}function _r(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(_r(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function Qr(e,t,n,r){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return o?Cn(o,t,n,r&&!_(o)?r:null,{trimStart:!0}):null}function Cn(e,t,n,r,{preserveImageStyle:i=!1,trimStart:o=!1}={}){let a=e.ownerDocument;e.querySelectorAll("script,style").forEach(l=>l.remove()),r&&Ye(e,r);let c=[];return e.querySelectorAll("img").forEach(l=>{let d=l.closest("picture")||l,s=l.getAttribute("src")||l.getAttribute("data-src")||l.getAttribute("data-original");if(!s){d.remove();return}let u;try{u=new URL(s,location.href).href}catch{d.remove();return}let p=n[u]||(n[u]="img"+ ++t.n);c.push({url:u,id:p});let f=a.createElement("img");if(f.setAttribute("src","images/"+p),f.setAttribute("alt",l.getAttribute("alt")??""),i)for(let b of["style","width","height"])l.hasAttribute(b)&&f.setAttribute(b,l.getAttribute(b));d.replaceWith(f)}),{html:Sn(e,o),images:c}}var Ci=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),Ei=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),ji=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),Ti={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]},to="script,style,noscript,template,iframe,object,svg,math,[hidden]",ki=`${to},applet,audio,canvas,embed,img,picture,source,track,video`,Mi=new Set("blockquote div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul".split(" "));function eo(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function Ai(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let i=Number(e.getAttribute("size"));i>=1&&i<=7&&Number.isInteger(i)&&(n.fontSize=`${[10,13,16,18,24,32,48][i-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let i of ji){let o=e.style.getPropertyValue(i);o&&!/\b(?:url|var)\s*\(/i.test(o)&&n.setProperty(i,o)}}function En(e,t,n){let r=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(r.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches(n))return;let i=Ei.get(e.localName)??e.localName;if(!Ci.has(i)){for(let a of e.childNodes)En(a,t,n);return}let o=r.createElement(i);Ai(e,o);for(let a of["lang","dir"])e.hasAttribute(a)&&o.setAttribute(a,e.getAttribute(a));if(i==="a"){let a=eo(e.getAttribute("href"),["http:","https:","mailto:"]);a&&o.setAttribute("href",a)}if(i==="img"){let a=["data-original","data-src","src"].map(c=>eo(e.getAttribute(c),["http:","https:"])).find(Boolean);if(!a)return;o.setAttribute("src",a),o.setAttribute("alt",e.getAttribute("alt")??"")}for(let a of Ti[i]??[]){let c=e.getAttribute(a);/^\d+$/.test(c)&&o.setAttribute(a,c)}for(let a of e.childNodes)En(a,o,n);t.append(o)}function no(e,t){let n=document.implementation.createHTMLDocument();return En(e,n.body,t),n.body}function ro(e,t,n,r){if(!e)return null;let i=no(e,to);return!i.textContent.replace(/[\s\u200b]/g,"")&&!i.querySelector("img")?null:Cn(i,t,n,r,{preserveImageStyle:!0})}function oo(e){if(e.nodeType===Node.TEXT_NODE)return e.data;let t=e.localName;if(t==="br")return`
`;if(t==="hr")return`
───
`;let n=Array.from(e.childNodes,oo).join("");return Mi.has(t)?`

${n}

`:t==="li"||t==="dt"||t==="dd"||t==="tr"?`
${n}
`:t==="td"||t==="th"?`${n}	`:n}function io(e,t){if(e)try{let n=no(e,ki);if(t){let i=n.ownerDocument.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let o=i.nextNode();o;o=i.nextNode())o.data=Se(o.data);Ye(n,t)}let r=Se(oo(n)).replace(/\r\n?/g,`
`).replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim();if(r.replace(/\u200b/g,"").trim())return r}catch{}}var ao=15e3,Pi=56e5,so=8e3,_e={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},co={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function lo(e){try{return await oe(e,{credentials:"omit"},ao,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return Ft(n.href,ao)}}function Li(){let e=new Set;function t(r){if(!r?.trim())return;let i;try{i=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(i.protocol)||i.username||i.password)return;let o=i.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(o)||(i.hash="",e.add(i.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(i=>t(i.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let i=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(i)&&n(r)}),e}async function Ii(e){let t=new URL(e).origin===location.origin;try{return await oe(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},so,n=>n.blob())}catch(n){if(t)throw n;return Ft(e,so)}}async function uo(e,t,n,r){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,r);try{let o=t===_e.jpg,a=i.getContext("2d",{alpha:!o});o&&(a.fillStyle="#fff",a.fillRect(0,0,i.width,i.height)),a.drawImage(e,0,0,i.width,i.height);let c=await new Promise(l=>i.toBlob(l,t,.92));if(!c||c.type!==t)throw new Error("无法生成 EPUB 图片");return c}finally{i.width=i.height=1}}async function fo(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),r=Object.keys(co).find(a=>co[a].every((c,l)=>n[l]===c));if(!r&&(e.type===_e.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=r?e.slice(0,e.size,_e[r]):e,o=await createImageBitmap(i);try{let a=Math.min(1,Math.sqrt(Pi/(o.width*o.height)));if(r&&a===1)return{blob:e,extension:r};let c=r==="jpg"?"jpg":"png",l=Math.floor(o.width*a),d=Math.floor(o.height*a);return{blob:await uo(o,_e[c],l,d),extension:c}}finally{o.close()}}async function $i(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),r=await uo(t,xe.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await r.arrayBuffer())}finally{t.close()}}async function po(){let e=Li();for(let t of e)try{return{data:await $i(await Ii(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var zi=4294967295,ho=65535,Rt=128*1024,Oi=0,Ni=8,ce=new TextEncoder,jn=new Uint32Array(256);for(let e=0;e<jn.length;e++){let t=e;for(let n=0;n<8;n++)t=t&1?3988292384^t>>>1:t>>>1;jn[e]=t}async function Ui(e,t){let n=4294967295;for(let r=0;r<e.length;r+=Rt){let i=Math.min(r+Rt,e.length);for(let a=r;a<i;a++)n=jn[(n^e[a])&255]^n>>>8;let o=t();o&&await o}return(n^4294967295)>>>0}function qi(){let e=new Date,t=Math.max(1980,Math.min(2107,e.getFullYear()));return[e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1,t-1980<<9|e.getMonth()+1<<5|e.getDate()]}function Q(e,t){e.push(t&255,t>>>8&255)}function ge(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}function Ri(e,t,n,r,i,o,a,c){let l=[];Q(l,20),Q(l,2048),Q(l,t),Q(l,a),Q(l,c),ge(l,n),ge(l,i),ge(l,r),Q(l,e.length),Q(l,0);let d=[];ge(d,67324752),d.push(...l);let s=[];return ge(s,33639248),Q(s,20),s.push(...l),Q(s,0),Q(s,0),Q(s,0),ge(s,0),ge(s,o),[new Uint8Array(d),new Uint8Array(s)]}function go(e){if(e>=zi)throw new RangeError("EPUB 超出 ZIP32 容量限制")}async function Bi(e,t,n,r){let i=[e,t];for(let o of n)for(let a=0;a<o.length;a+=Rt){i.push(new Blob([o.subarray(a,a+Rt)]));let c=r();c&&await c}return new Blob(i)}var Bt=class{constructor(){this.entries=[]}add(t,n,{type:r,compression:i="auto"}={}){if(this.entries.length>=ho-1)throw new RangeError("EPUB 超出 ZIP32 文件数量限制");if(!(n instanceof Uint8Array))throw new TypeError("Expected Uint8Array for EPUB resource");if(!["auto","store","deflate"].includes(i))throw new TypeError("Invalid ZIP compression policy");let o=ce.encode(t);if(!o.length||o.length>ho)throw new RangeError("EPUB 资源路径超出 ZIP32 限制");go(n.length),this.entries.push({path:t,name:o,data:n,type:r,compression:i})}clear(){this.entries.length=0}async generate({compress:t=!0,signal:n,onProgress:r}={}){let i=this.entries;this.entries=[];let o=Nt(n),a=Vr(n,o),c=[],l=[],d=[],s=[],u=0,p=0,[f,b]=qi(),w=i.length;try{if(i[0]?.path!=="mimetype")throw new Error("EPUB mimetype 必须是第一个资源");he(n),r?.(0,w),await o(!0);for(let k=0;k<w;k++){let{path:U,name:E,data:C,type:j,compression:x}=i[k];he(n);let y;if(t&&C.length&&Wr(U,j,x))try{y=await a(C)}catch(L){if(he(n),L?.name==="AbortError")throw L}let g=y&&y.size<C.length,m=g?y.size:C.length,P=u+30+E.length+m;p+=46+E.length,go(P+p+22);let H=await Ui(C,o),[I,F]=Ri(E,g?Ni:Oi,H,C.length,m,u,f,b);s.push(await Bi(I,E,g?y.parts:[C],o)),d.push(F,E),(s.length===128||k+1===w)&&(c.push(new Blob(s)),l.push(new Blob(d)),s.length=d.length=0),u=P,i[k]=null,r?.(k+1,w);let z=o();z&&await z}let S=[];return ge(S,101010256),Q(S,0),Q(S,0),Q(S,w),Q(S,w),ge(S,p),ge(S,u),Q(S,0),new Blob([...c,...l,new Uint8Array(S)],{type:"application/epub+zip"})}finally{i.length=0}}};function mo({html:e,images:t},n){if(!t?.length)return e;let i=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return i.querySelectorAll("img").forEach(o=>{let a=o.getAttribute("src")||"";if(!a.startsWith("images/"))return;let c=n.get(a.slice(7));c?o.setAttribute("src",c.href):o.replaceWith("[图片下载失败]")}),Sn(i)}async function vo(e,t,n,r,{contentsLanguage:i,embedContents:o,synopsis:a,descriptionSource:c,tags:l=[],runChapterTask:d,imageConcurrency:s,compress:u=!0,signal:p}){let f=Et(()=>s),b=f(po),w={n:0},S={},k=ro(a,w,S,n),U=[...k?.images??[]],E=0,C=await it(e,d,async h=>{let M=n?n(h.title):h.title;try{let N=await jt(h),Z=Qr(N,w,S,n);if(Z===null)throw new Error("未找到正文");return Z.images.forEach(ie=>U.push(ie)),{title:M,...Z}}catch(N){return E++,{title:M,html:'<div class="chapter"><p>[抓取失败: '+X(N&&N.message)+" "+X(h.url)+"]</p></div>"}}},r),j=[],x=new Set;U.forEach(h=>{x.has(h.url)||(x.add(h.url),j.push(h))});let g=(await it(j,f,async h=>{try{let{blob:M,extension:N}=await fo(await lo(h.url),h.url),Z=`images/${h.id}.${N}`;return{id:h.id,href:Z,type:_e[N],data:new Uint8Array(await M.arrayBuffer())}}catch{}},(h,M)=>{M&&r(h,M,"images")})).filter(Boolean),m=new Map(g.map(h=>[h.id,h]));r(0,0,"cover");let P=await b;r(0,0,"packing");let H=Nt(p);await H(!0);let I=new Bt;I.add("mimetype",ce.encode("application/epub+zip")),I.add("META-INF/container.xml",ce.encode(Gr()));let F="esj-"+Date.now();P.data&&(I.add("OEBPS/"+xe.href,P.data,{type:xe.type}),I.add("OEBPS/"+yn.href,ce.encode(Xr(t.title)))),g.forEach(h=>I.add("OEBPS/"+h.href,h.data,{type:h.type})),g.forEach(h=>{delete h.data});let z=[];for(let[h,M]of C.entries()){let N="chapter"+(h+1)+".xhtml";I.add("OEBPS/"+N,ce.encode(xn(M.title,mo(M,m)))),z.push({id:"chapter"+(h+1),href:N,title:M.title,sections:e[h].sections}),C[h]=null;let Z=H();Z&&await Z}let L=P.data?[yn]:[],O=await i==="zh-Hant",q=O?"目錄":"目录";if(k){let h=O?"簡介":"简介";L.push({...bn,title:h}),I.add("OEBPS/"+bn.href,ce.encode(xn(h,mo(k,m))))}o&&L.push({...qt,title:q}),L.push(...z);let B=P.data?[xe,...g]:g,V=Zr(L,n);o&&I.add("OEBPS/"+qt.href,ce.encode(wn(V,q,t.language))),I.add("OEBPS/"+Ut.href,ce.encode(wn(V,q,t.language,{navigationDocument:!0}))),I.add("OEBPS/toc.ncx",ce.encode(Kr(F,t.title,V)));let J=new Set(l.map(h=>Se(h).trim())),G=new Set;for(let h of J){if(!h)continue;let M=n?Se(n(h)).trim():h;M&&G.add(M)}let Y=io(c,n);I.add("OEBPS/package.opf",ce.encode(Jr(F,{...t,subjects:[...G],description:Y},L,B,!!P.data)));let te=await I.generate({compress:u,signal:p,onProgress:(h,M)=>r(h,M,"packingProgress")});return he(p),Tt(t.title+".epub",te),{images:g.length,coverStatus:P.status,failedChapters:E,failedImages:j.length-g.length}}var Di={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},yo={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function bo(e,t,n){let{trigger:r,triggerLabel:i,root:o,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:p,authorInput:f,rangeHint:b,rangePreview:w,status:S,elapsed:k,from:U,to:E,scriptOption:C,engineOptions:j,enginePanel:x,idiomsOption:y,originalOption:g}=cr(e),m,P,H,I,F=0,z=0,L,O=W,q,B=!1,V,J=()=>"",G=Et(()=>O.chapterConcurrency),Y=lr(v=>{k.textContent!==v&&(k.textContent=v,k.hidden=!v)});function te(v){v.preventDefault(),v.returnValue=!0}function h(v,...A){return Re[v][V==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(D,K)=>A[K])}function M(){if(V=ue(),i.textContent!==h("download")&&(i.textContent=h("download")),r.lang=V,a.lang!==V){a.lang=V;for(let v of a.querySelectorAll("[data-text]"))v.textContent=h(v.dataset.text);for(let v of a.querySelectorAll("[data-aria]"))v.setAttribute("aria-label",h(v.dataset.aria));f.placeholder=h(f.dataset.placeholder),a.open&&(ie(),S.textContent=J())}}se(M);function N(v=()=>"",A=!1){J=v,S.textContent=v(),S.toggleAttribute("data-error",A)}function Z(){let v=U.valueAsNumber,A=E.valueAsNumber;return!Number.isInteger(v)||!Number.isInteger(A)||v<1||v>A||A>m.chapters.length?null:{start:v,end:A}}function ie(){let v=m.chapters.length,A=Z(),K=A?.start===1&&A.end===v&&m.extras.length?h("extras",m.extras.length):"";if(b.textContent=h("range",v)+K,w.textContent="",!A)return;let Pe=m.chapters[A.start-1].title,ae=m.chapters[A.end-1].title;w.textContent=A.start===A.end?`「${Pe}」`:`「${Pe}」至「${ae}」`}function le(v){g.dataset.text=v,g.textContent=h(v)}function de({start:v,end:A}){let D=new Set([v-1,Math.floor((v+A)/2)-1,A-1]);return jr(Array.from(D,K=>m.chapters[K]),G)}function Ce(){clearTimeout(L);let v=++z,A=Z();if(!A){le("original");return}le("originalPending"),L=setTimeout(async()=>{let D=await de(A);!a.open||v!==z||(le(D),!B&&Ee(D)&&Ne())},250)}function Me(v,A=!0){let D=m.chapters.length;U.max=E.max=String(D||1),U.value=D?"1":"",E.value=D?String(D):"",d.disabled=!D,p.value=H=I=v.title,f.value=v.author,P={...v,tags:A?v.tags:[],descriptionSource:A?v.synopsis:void 0},ie()}function $(){x.hidden=C.value==="original",y.closest("label").hidden=j.value!=="opencc"}function ne({script:v,engine:A,idioms:D}){let K=C.value!==v||j.value!==A||y.checked!==D;return C.value=v,j.value=A,y.checked=D,$(),K}function Ee(v){if(O.exportMode!=="auto"||q)return!1;let A=yo[v];return ne(A&&A!==V?O:W)}function Ae(){let v=j.value;return Er(C.value,v,y.checked,h(v==="opencc"?"noOpenCC":"noConverter"))}r.addEventListener("click",async()=>{let v=++F;if(await t,F!==v)return;M(),a.open||Y.reset(),m=xt(),l.reset(),q=!1,ne(W);let A=m.chapters.length,D=n(),K=A&&(D||Le()!=="0");if(Me(_t(),!K),d.disabled=!0,N(A?K?()=>h("loadingOriginal"):void 0:()=>h("noChapters"),!A),a.showModal(),o.activeElement!==c&&c.focus({preventScroll:!0}),!A)return;let[Pe,ae]=await Promise.all([je(),K?pr():null]);if(!(!a.open||F!==v)){if(O=Pe,ne(O.exportMode==="override"?O:W),K){let Ue=!ae||[...m.chapters,...m.extras].some(ct=>!ae.chapters.has(ct.url));if(Ue&&D){N(()=>h("originalRequired"),!0);return}ae&&(m=xt(document,ae.chapters),Me(ae.book)),N(Ue?()=>h("originalUnavailable"):void 0)}d.disabled=!m.chapters.length,O.exportMode==="override"&&C.value!=="original"&&Ne(),Ce()}}),s.addEventListener("click",()=>a.close()),u.href=ze(),u.addEventListener("click",v=>{if(B){v.preventDefault();return}!v.defaultPrevented&&v.button===0&&!v.ctrlKey&&!v.metaKey&&!v.shiftKey&&!v.altKey&&a.close()}),a.addEventListener("cancel",v=>{B&&v.preventDefault()}),a.addEventListener("close",()=>{a.open||(Y.reset(),clearTimeout(L),z++)});for(let v of[U,E])v.addEventListener("input",()=>{ie(),Ce(),N()});for(let v of[p,f])v.addEventListener("input",()=>N());async function Ne(){$();let v=++F,A=C.value!=="original"&&j.value==="opencc"&&!Rn();N(A?()=>h("loadingOpenCC"):void 0);try{let D=await Ae();if(!a.open||B||v!==F)return;p.value!==I&&(H=p.value),p.value=I=D?D(H):H,N()}catch(D){a.open&&!B&&v===F&&N(()=>D.message,!0)}}l.addEventListener("change",v=>{["script","engine","idioms"].includes(v.target.name)&&(q=!0,Ne())}),l.addEventListener("submit",async v=>{if(v.preventDefault(),B||d.disabled||!m.chapters.length)return;let A=(p.value===I?H:p.value).trim();if(!A){N(()=>h("missingTitle"),!0),p.focus();return}let D=Z();if(!D){N(()=>h("invalidRange",m.chapters.length),!0);return}B=!0,Y.start(),F++,d.disabled=!0,s.disabled=!0,u.setAttribute("aria-disabled","true"),N(()=>h("preparing")),window.addEventListener("beforeunload",te);try{let K;O.exportMode==="auto"&&!q&&(N(()=>h("detectingPreferences")),K=await de(D),le(K),Ee(K),N(()=>h("preparing")));let Pe=C.value,ae=await Ae(),Ue={title:ae?ae(A):A,author:f.value.trim(),language:Di[Pe]},ct=(Ht,zo,Oo="chapterProgress")=>N(()=>h(Oo,Ht,zo)),Qe=v.submitter?.value==="txt",{selection:Ln,chapterCount:Po,extraCount:Lo}=hr(m,D,Qe?"txt":"epub"),Io=V,$o=!Qe&&Pe==="original"?Promise.resolve(K??de(D)).then(Ht=>yo[Ht]??Io):Ue.language,qe=Qe?await kr(Ln,Ue,Po,Lo,ae,ct,G):await vo(Ln,{...Ue,source:P.source},ae,ct,{contentsLanguage:$o,embedContents:O.embedContents,compress:O.compressEpub,synopsis:O.embedSynopsis?P.synopsis:null,descriptionSource:P.descriptionSource,tags:O.embedTags?P.tags:[],runChapterTask:G,imageConcurrency:O.imageConcurrency});N(()=>[Qe?h("doneTxt"):h("doneEpub",qe.images),!Qe&&h(qe.coverStatus),qe.failedChapters&&h("failedChapters",qe.failedChapters),qe.failedImages&&h("failedImages",qe.failedImages)].filter(Boolean).join(" "))}catch(K){N(()=>h("exportError",K.message),!0)}finally{Y.stop(),window.removeEventListener("beforeunload",te),d.disabled=!1,s.disabled=!1,u.removeAttribute("aria-disabled"),B=!1}})}var wo=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",St].join(","),xo=/\p{Script=Han}/u;function So(e,t){return Ke(e,t?`${wo}, .forum-content`:wo)}async function Co(e,t){let[n,r]=await Promise.all([Fe(),Oe()]);t||(t=_(n.querySelector(".forum-content")));let i=e==="1"?[r.simplified]:e==="2"?[r.traditional]:Object.values(r),o=new Map;for(let a of So(n.body,t)){let c=a.map(s=>s.data);if(!c.some(s=>xo.test(s)))continue;let l=JSON.stringify(c),d=i.map(s=>c.map(u=>Array.from(u,p=>s.get(p)??p).join("")));for(let s of[l,...d.map(u=>JSON.stringify(u))])o.has(s)?JSON.stringify(o.get(s))!==l&&o.set(s,null):o.set(s,c)}return{sources:o,preserveChapter:t}}function Eo(e,t,n,r,i){let o=[];for(let a of So(e,r)){let c=a.map(s=>s.data);if(!c.some(s=>xo.test(s)))continue;let l=i?c:n?.get(JSON.stringify(c));if(!l)continue;let d=vn(l,t);for(let[s,u]of a.entries())u.data!==d[s]&&o.push({node:u,before:u.data,after:d[s]})}return o}var Tn=".offcanvas-wrapper .forum-content",kn=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Mn(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function An(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function Hi(){let e=Mn();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${kn}`)].some(t=>An(t,e)))}function Fi(e,t,n){let r=n?t.cloneNode(!0):t;n&&Ye(r,n);let i=Ke(e),o=Ke(r);if(i.length!==o.length)throw new Error("Chapter text structure changed");let a=[];for(let[c,l]of i.entries()){let d=o[c];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[s,u]of l.entries()){let p=d[s];if(u.parentElement.localName!==p.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==p.data&&a.push({node:u,before:u.data,after:p.data})}}return a}function jo(e,t,n){let r=W,i=0,o=!1,a=!1,c,l,d,s=0,u=[],p,f;function b(){for(let{node:x,before:y,after:g}of u)x.data===g&&(x.data=y);u=[]}function w(){return l||(l=Le()==="0"?Promise.resolve(c.cloneNode(!0)):Fe().then(x=>{let y=x.querySelector(Tn);if(!y||y.querySelector("#oops"))throw new Error("Original chapter unavailable");return y}).catch(x=>{throw l=void 0,x})),l}function S(){let{readingScope:x,readingScript:y,readingIdioms:g}=r;if(x!=="site"){p=f=void 0,e.setConverter(void 0);return}let m=`${y}:${g}`;if(p===m)return;p=m;let P=f=$e(y,g);P.then(H=>{P===f&&e.setConverter(H)},()=>{P===f&&(p=f=void 0,e.setConverter(void 0))})}function k(){if(o||!a||r.readingScope!=="chapter"||r.readingMode!=="override")return;let x=document.querySelector(Tn);x&&!x.querySelector("#oops")&&!_(x)&&Ie().catch(()=>{})}async function U(){let{readingScope:x,readingMode:y,readingScript:g,readingIdioms:m}=r,P=Le(),H=x!=="default"&&_(c),I=`${x}:${y}:${g}:${P}:${m}:${H}`;if(d===I)return;d=I;let F=++s;if(b(),!(x==="default"||x==="chapter"&&(!c?.isConnected||H)))try{if(x==="site"){let z=P==="0",[L,O]=await Promise.all([f??$e(g,m),z?void 0:Co(P,H)]);if(F!==s)return;u=Eo(document.body,L,O?.sources,H||O?.preserveChapter||_(c),z),z&&u.length&&location.pathname.startsWith("/detail/")&&fr()}else{let z=c,L,O;if(y==="auto"){let q;if([L,q]=await Promise.all([w(),Oe().catch(()=>{})]),F!==s||!q||_(L)||_(z))return;let B=dn(L.textContent,q);if(B!=="originalSimplified"&&B!=="originalTraditional")return;(B==="originalSimplified"?"simplified":"traditional")!==g&&(O=await $e(g,m))}else[L,O]=await Promise.all([w(),$e(g,m)]);if(F!==s||!z.isConnected||_(L)||_(z))return;u=Fi(z,L,O)}for(let{node:z,after:L}of u)z.data=L}catch(z){if(F!==s)return;d=void 0,console.warn("ESJ Helper: online reading conversion unavailable",z)}}function E(x){r=x,t?.(r.readingScope),S(),j()}async function C(x=je()){let y=++i,g=await x;y===i&&E(g)}function j(){if(!o){k();return}let y=r.readingScope==="site"||r.readingScope==="chapter"&&(a||Hi())?document.querySelector(Tn):null,g=y?.querySelector("#oops")?null:y;g!==c&&(c=g,l=void 0,d=void 0),U()}return document.addEventListener("click",x=>{!x.target.closest?.(".customizer-text-switch > .trans[data-encode]")||r.readingScope==="default"||(s++,d=void 0,b(),setTimeout(()=>{S(),j()},0))},!0),se(j),er(x=>{i++,E(x)}),window.addEventListener("pageshow",x=>{x.persisted&&C()}),document.addEventListener("visibilitychange",()=>{document.hidden||C()}),C(n),{hasSiteConversion:()=>r.readingScope==="site"&&u.length>0,confirmChapter(){a=!0,j()},refreshStructure:j,start(){o=!0,j()}}}function To(){let e=document.title,t=e,n,r,i,o;function a(){if(document.title!==t&&(e=document.title),n===void 0&&r&&i!==e){i=e,o=e;try{o=r(e)}catch{}}t=n??(r?o:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(c){n=c,a()},setConverter(c){if(r===c){document.title!==t&&a();return}r=c,i=void 0,a()}}}var Vi=2e3,Pn=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Wi=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],Gi=Wi.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),Dt=`a:is(${Gi.join(",")}, [href^="mqqapi:" i])`,ko="esj-community-wrapper";function Mo(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(ko,!!n.firstElementChild?.matches(`${Dt}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function Ao(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${Pn} > :is(.discord, .qq, .${ko}, ${Dt}),
    ${Pn} > * > ${Dt}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${Pn} > :has(> ${Dt}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:c}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",c)}let n=_n();t(n);let r=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(W),Math.min(Vi,n.expiresAt-Date.now())):void 0,i=0;async function o(){let a=++i,c=await je();return a===i&&(clearTimeout(r),t(c)),c}return tr(a=>{i++,clearTimeout(r),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&o()}),document.addEventListener("visibilitychange",()=>{document.hidden||o()}),o()}function Xi(e){if(!Wn()){e?.();return}let t=Ao();ar(),Fn();let n=Un(),r=To(),i=location.pathname.startsWith("/detail/"),o=Mn(),a=new Promise(Dn),c,l,d,s,u="default",p,f=jo(r,S=>{u=S,d?.setReadingScope(S)},t);function b(){!c||!l||(d=Gn(n,c,l),d.setReadingScope(u),s&&d.attachReadingHint(s))}function w(S){ve(S,[[".customizer-body",k=>{c=k,b()}],[".customizer-toggle",k=>{l=k,b()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",k=>{s=k.parentElement,$n(s),d?.attachReadingHint(s)}]])}tt(()=>document.body,S=>{let k=Vn(S),U=[[".customizer",w],[".navbar .toolbar .tools",Mo],["body > .offcanvas-wrapper",E=>{if(i||o){let j=i?".book-detail":`${kn}[href*="${o}"]`;ve(E,[[j,x=>{(i||An(x,o))&&(E.classList.add("esj-novel-comments"),i||f.confirmChapter())}]]),o&&ve(E,[[".forum-content",f.refreshStructure]])}let C;try{C=sr(n,r,E,k),ve(E,[[".site-footer .footer-copyright",C]])}catch(j){console.warn("ESJ Helper: settings page unavailable",j)}finally{e?.(!!C)}}]];i&&U.push([".book-detail .sp-buttons",E=>{p=E,bo(E,a,f.hasSiteConversion),t.then(({exportMode:C,engine:j,script:x})=>{C==="override"&&j==="opencc"&&x!=="original"&&Ie().catch(()=>{})})}]),ve(S,U),a.then(()=>{zn(),d?.finishLayout();let E=document.getElementById("esj-download-trigger");E?.nextElementSibling&&p.append(E),f.start()})})}if(window.self===window.top){let e=ir();tt(()=>document.head,()=>{try{Xi(e)}catch(t){throw e?.(),t}})}})();
})();
