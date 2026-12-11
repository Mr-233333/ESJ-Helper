// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.6.1-alpha.2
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
 * The shared MIT terms below apply to the original script and the bundled
 * fflate 0.8.3 (https://github.com/101arrowz/fflate).
 *
 * The MIT License (MIT)
 *
 * Copyright (c) 2026 kaimenzzz (original script)
 * Copyright (c) 2026 Arjun Barrett (fflate)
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
(()=>{var Ct,jt=!1,ur=new Set;function yi(){if(!jt||!Ct)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(l=>l.startsWith(t)),o=n[r]?.slice(t.length),i=o==="2"?"1":o==="1"?"2":void 0;if(!i||r>0&&Re()===i){jt=!1;return}let a=Ct.querySelector(`.trans[data-encode="${i}"]`);if(!a)return;jt=!1;let s=new MouseEvent("click",{bubbles:!0,cancelable:!0});s.preventDefault(),a.dispatchEvent(s)}function kt(){yi();for(let e of ur)e()}function pr(e){Ct=e,new MutationObserver(kt).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),kt()}function fr(){jt=!0,window.addEventListener("pageshow",kt),kt()}function Re(){return Ct?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ye(){let e=Re();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function pe(e){ur.add(e),e()}function w(e){if(e?.aborted)throw e.reason??new DOMException("Aborted","AbortError")}function hn(e,t){return t?new Promise((n,r)=>{function o(){t.removeEventListener("abort",o);try{w(t)}catch(a){r(a)}}function i(a){return s=>{t.removeEventListener("abort",o),t.aborted?o():a(s)}}Promise.resolve(e).then(i(n),i(r)),t.aborted?o():t.addEventListener("abort",o,{once:!0})}):e}function Ze(e,t){let n;return async r=>{if(w(r),!n){let i=new AbortController,a={controller:i,readers:0,settled:!1};a.promise=Promise.resolve().then(()=>e(i.signal)).then(s=>(a.settled=!0,s),s=>{throw a.settled=!0,n===a&&(n=void 0),s}),n=a}let o=n;o.readers++;try{return await hn(o.promise,r)}finally{!--o.readers&&!o.settled&&(n===o&&(n=void 0),t?.(),o.controller.abort())}}}var Tt=2e4,Ke=6e3;function At(e,t){return new Promise((n,r)=>{w(t);let o=setTimeout(()=>{t?.removeEventListener("abort",i),n()},e);function i(){clearTimeout(o);try{w(t)}catch(a){r(a)}}t?.addEventListener("abort",i,{once:!0})})}async function ue(e,t,n,r){let o=t?.signal;w(o);let i=new AbortController,a=()=>i.abort();o?.addEventListener("abort",a,{once:!0});let s=setTimeout(()=>i.abort(),n);try{let l=await fetch(e,{...t,signal:i.signal});if(!l.ok)throw new Error("HTTP "+l.status);let d=await r(l);return w(o),d}catch(l){throw w(o),i.signal.aborted?new Error("请求超时"):l}finally{clearTimeout(s),o?.removeEventListener("abort",a)}}function mn(e,t,n){let r=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return r?new Promise((o,i)=>{w(n);let a,s=!1,l=setTimeout(()=>{c(new Error("图片请求超时")),u()},t);function d(h,b){s||(s=!0,clearTimeout(l),n?.removeEventListener("abort",p),h(b))}function c(h){d(i,h)}function u(){try{a?.abort?.()}catch{}}function p(){try{w(n)}catch(h){c(h)}u()}n?.addEventListener("abort",p,{once:!0});function f(h){if(s)return;if(h.status<200||h.status>=300){c(new Error("图片请求失败：HTTP "+h.status));return}let b=h.response,x=b?.type?.split(";")[0].trim();if(!b?.size||x&&!x.startsWith("image/")&&x!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}d(o,b)}try{a=r({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:f,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof a?.then=="function"&&a.then(f,c),n?.aborted&&u()}catch(h){c(h)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var Ce="2.6.1-alpha.2",bi="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",mr="esj-helper-release-check",wi=360*60*1e3,xi=900*1e3;function gn(e,t){let n=a=>{let s=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!s)throw new Error("Invalid script version");let l=s[4]==="alpha"?0:s[4]==="beta"?1:2;return[Number(s[1]),Number(s[2]),Number(s[3]),l,Number(s[5]??0)]},r=n(e),o=n(t),i=r.findIndex((a,s)=>a!==o[s]);return i===-1?0:Math.sign(r[i]-o[i])}function hr(){try{let e=JSON.parse(localStorage.getItem(mr));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&gn(Ce,e.version),e}catch{}return{version:null,nextCheck:0}}function gr(){let e=hr(),t,n=new Set;function r(){for(let d of n)d()}function o(d,c){e={version:d,nextCheck:Date.now()+c},r();try{localStorage.setItem(mr,JSON.stringify(e))}catch{}}async function i(){let d=await ue(bi,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},Ke,p=>p.text()),c=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=gn(Ce,c);return{version:c,comparison:u}}function a(){return t||(t=i().then(d=>(o(d.version,wi),d),d=>{throw o(e.version,xi),d}).finally(()=>{t=void 0})),t}function s(){let d=hr();d.nextCheck>e.nextCheck&&(e=d),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&gn(Ce,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:s,hasUpdate:l,subscribe:d=>n.add(d)}}var Si="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",Ei="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN",ji=12e3,vn=new Map,vr,yn;function Ci(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:o,input:i}=t.dataset,a=r+":"+o;n.has(a)||n.set(a,e.Converter({from:r,to:o})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function ki(){let e=document.createElement("script");if(e.textContent=`(${Ci.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function De(){return yn||(yn=new Promise((e,t)=>{let n=document.createElement("script"),r=(i,a)=>{clearTimeout(o),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},o=setTimeout(()=>r(new Error("OpenCC load timed out")),ji);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:ki())}catch(i){r(i)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=Ei;try{n.src=Si,document.head.appendChild(n)}catch(i){r(i)}}).then(e=>(vr=e,e)).catch(e=>{throw yn=void 0,e})),yn}async function Be(e,t,n){let r=await hn(De(),n);w(n);let o=e+":"+t;if(!vn.has(o)){let i=t?"twp":"tw",a=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};vn.set(o,r.Converter(a))}return vn.get(o)}function yr(){return!!vr}var Ye={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],elapsedLabel:["已用時","已用时"],cancelDownload:["取消下載","取消下载"],cancellingDownload:["正在取消…","正在取消…"],cancelledDownload:["下載已取消","下载已取消"],returnDownload:["返回下載設定","返回下载设置"],writingTxt:["正在產生 TXT…","正在生成 TXT…"],elapsedTime:["匯出耗時","导出耗时"],chapterProgress:["正在下載章節 {0} / {1}","正在下载章节 {0} / {1}"],images:["正在下載插圖 {0} / {1}","正在下载插图 {0} / {1}"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],packingProgress:["正在打包 EPUB（{0} / {1}）","正在打包 EPUB（{0} / {1}）"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function ft(e,t){let n=e();if(n){t(n);return}let r=new MutationObserver(()=>{let i=e();i&&(r.disconnect(),t(i))}),o=document.documentElement;r.observe(o||document,{childList:!0,subtree:!o})}function wr(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var br=5e3;function ke(e,t){let n=new Map(t),r,o=new MutationObserver(c=>{for(let{addedNodes:u}of c)for(let p of u)if(!(p.nodeType!==Node.ELEMENT_NODE||!e.contains(p))&&(a(f=>p.matches(f)?p:p.querySelector(f)),!n.size))return});function i(){o.disconnect(),clearTimeout(r)}function a(c){for(let[u,p]of n){let f=c(u);f&&(n.delete(u),p(f))}n.size||(i(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",i))}function s(){a(c=>e.querySelector(c))}function l(){clearTimeout(r),s(),n.size&&(r=setTimeout(i,br))}function d(c){c.persisted&&(o.observe(e,{childList:!0,subtree:!0}),l())}s(),n.size&&(o.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",i),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):r=setTimeout(i,br))}var ht="esj-helper-compact-nav",Qe="#esj-helper-settings-view";function He(){return new URL(Qe,location.href).href}function bn(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function Mt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function Sr(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${ht} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${ht} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function xr(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function Ti(e,t,n){let r=e.closest(".navbar"),o=t.closest(".site-branding"),i;function a(){let{width:d,left:c,right:u}=e.getBoundingClientRect();if(!d){r.classList.remove(ht);return}let p=r.classList.contains(ht)?t.getBoundingClientRect().width:0,f=-1/0;for(let b of o.querySelectorAll(".site-logo, .offcanvas-toggle")){if(b===t)continue;let x=xr(b);if(!x)continue;let A=b.parentElement===t.parentElement&&t.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING;f=Math.max(f,x.right-(A?p:0))}let h=1/0;for(let b of n.children){let x=xr(b);x&&(h=Math.min(h,x.left))}r.classList.toggle(ht,c<f+8||u>h-8)}function s(){i===void 0&&(i=requestAnimationFrame(()=>{i=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(s);for(let c of[r,o,e,n])d.observe(c)}let l=new MutationObserver(s);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",s),window.addEventListener("orientationchange",s),window.addEventListener("pageshow",s),a()}function Er(e){let t=[],n,r=!1,o,i;function a({link:c,label:u}){c.lang=n;let p=bn(n);u.textContent!==p&&(u.textContent=p)}function s({menu:c,item:u,link:p,activeItems:f}){if(u.classList.toggle("active",r),r){for(let h of c.querySelectorAll(":scope > li.active"))h!==u&&(f.add(h),h.classList.remove("active"));p.setAttribute("aria-current","page")}else{for(let h of f)h.classList.add("active");f.clear(),p.removeAttribute("aria-current")}}function l(c,u){function p(){[...c.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(k=>k.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}p();let f=document.createElement("li"),h=document.createElement("a"),b=document.createElement("span");h.href=He(),h.className="esj-helper-settings-link",u?(b.append(h),f.append(b),h.addEventListener("click",Mt)):(h.append(b),f.append(h));let x={menu:c,item:f,link:h,label:u?h:b,activeItems:new Set};t.push(x),a(x),c.append(f),s(x),new MutationObserver(()=>{f.parentElement===c&&(c.lastElementChild!==f&&(c.append(f),p()),r&&s(x))}).observe(c,{childList:!0})}function d(){if(!i||!o)return;let c,u;function p(){c&&u&&Ti(o,c,u)}ke(o.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',f=>{c=f,p()}],[".toolbar .tools",f=>{u=f,p()}]])}return pe(()=>{n=ye();for(let c of t)a(c)}),ke(e,[["#mobile-menu .offcanvas-menu > ul.menu",c=>{i=c,l(c,!0),d()}],[".navbar .site-menu > ul",c=>{o=c,l(c,!1),d()}]]),c=>{r=c;for(let u of t)s(u)}}var Lt=["正在檢查更新…","正在检查更新…"];function Pt(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function It(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var _e='"Maven Pro", Helvetica, Arial, sans-serif';function jr(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${_e} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function Cr(e,t,n){let r=document.createElement("span");r.className="esj-helper-update-dot",r.hidden=!0,r.setAttribute("role","img"),r.setAttribute("aria-label","有新版本"),n.appendChild(r);let o=document.createElement("style");o.textContent=`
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
    `,document.head.appendChild(o),t.classList.add("esj-helper-customizer");let i=document.createElement("p");i.className="esj-customizer-reading-hint",i.hidden=!0;let a=document.createElement("span");a.style.fontFamily=_e,i.attachShadow({mode:"open"}).append(a);let s=document.createElement("div");s.id="esj-helper-settings";let l=s.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${_e}; }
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
      <p class="version">ESJ Helper V${Ce}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(s);let d=l.getElementById("diagnostics"),c=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=He();let p=c.querySelector(".update-label"),f=c.querySelector(".update-action-dot"),h=l.querySelector(".result"),b=h.querySelector("span"),x=h.querySelector("a"),A=[d,c],U,k=!1;e.subscribe(C);function C(){let v=e.hasUpdate(),y=s.lang==="zh-Hans",g=y?"检查更新":"檢查更新",P=y?"[发现新版本]":"[發現新版本]";p.textContent=v?g+P:g,r.hidden=f.hidden=!v}function M(){let v=ye(),y=v==="zh-Hans";s.lang=i.lang=v,d.textContent=y?"诊断":"診斷",u.textContent=Ye.moreSettings[Number(y)],a.textContent=y?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",C(),U&&(b.textContent=U(y)),x.href=Pt(y),x.hidden=!k}async function E(v,y){k=!1,U=v,A.forEach(g=>{g.disabled=!0}),h.hidden=!1,M();try{U=await y()}finally{M(),A.forEach(g=>{g.disabled=!1})}}return d.addEventListener("click",()=>E(v=>v?"正在诊断…":"正在診斷…",async()=>{let v=await De().then(()=>!0,()=>!1);return y=>y?`网页注入已加载
OpenCC依赖库${v?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${v?"已載入":"載入失敗"}`})),c.addEventListener("click",()=>E(v=>Lt[Number(v)],async()=>{let{message:v,available:y}=await It(e);return k=y===!0,g=>v[Number(g)]})),pe(M),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(v){v.after(i)},setReadingScope(v){i.hidden=v==="default"},finishLayout(){s.nextElementSibling&&t.append(s)}}}var et="esj-helper-preferences",wn="esj-helper-early-styles";var gt={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},Z=Object.freeze({embedSynopsis:!0,embedContents:!0,embedTags:!0,compressEpub:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:gt.chapterConcurrency[1],imageConcurrency:gt.imageConcurrency[1]});function Ai(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(et,null),write:e=>GM.setValue(et,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(et,null),write:e=>GM_setValue(et,e)}}var Te=Ai(),$t=new EventTarget,Ar=!!Te,zt,kr=Promise.resolve();function Mr(e){let t=kr.then(e);return kr=t.catch(()=>{}),t}function Tr(e,t){let n=Z[t];return!Number.isInteger(e)||e<1||e>6?n:gt[t].reduce((r,o)=>Math.abs(o-e)<Math.abs(r-e)?o:r,n)}function Lr(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,embedTags:t.embedTags!==!1,compressEpub:t.compressEpub!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:Z.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:Z.script,engine:t.engine==="opencc"?"opencc":Z.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:Z.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:Z.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Tr(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Tr(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function xn(){try{return Lr(localStorage.getItem(et))}catch{return null}}function mt(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function Pr(){if(!Te)return mt(xn()??Z);try{let e=JSON.parse(localStorage.getItem(wn)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...mt(e),expiresAt:e.expiresAt}}catch{}return mt(Z)}function Ot(e){if(Te)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(wn,JSON.stringify({...mt(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(wn)}catch{}}function Oe(){return Mr(async()=>{if(zt)return zt;if(Te)try{let e=Lr(await Te.read()),t=e?null:xn();t&&await Te.write(JSON.stringify(t));let n=e??t??Z;return Ot(n),n}catch{Ot()}return xn()??Z})}function Ir(e){return $t.dispatchEvent(new CustomEvent("early-styles",{detail:mt(e)})),$t.dispatchEvent(new CustomEvent("change",{detail:e})),Mr(async()=>{try{let t=JSON.stringify(e);return Te?await Te.write(t):localStorage.setItem(et,t),zt=void 0,Ot(e),Te?"shared":"local"}catch{return zt=e,Ot(),"temporary"}})}function $r(e){$t.addEventListener("change",t=>e(t.detail))}function zr(e){$t.addEventListener("early-styles",t=>e(t.detail))}var Ne={...Ye,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],embedTags:["嵌入作品標籤","嵌入作品标签"],tagsHint:["將網站的作品標籤寫入 EPUB 中繼資料","将网站的作品标签写入 EPUB 元数据"],compressEpub:["EPUB 無損壓縮","EPUB 无损压缩"],compressHint:["在不降低內容品質的情況下縮小檔案體積","在不降低内容质量的情况下减小文件体积"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Sn(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function Or(e){return gt[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function Nr(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${Sn("exportMode")}</div>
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
              <div class="esj-setting-modes">${Sn("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${Sn("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${Or("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${Or("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${Ce}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${Ar?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:o,embedTags:i,compressEpub:a,exportMode:s,script:l,engine:d,idioms:c}=n.elements,u=e.querySelector("#esj-reading-preferences"),{hideComments:p,hideSocialIcons:f,readingScope:h,readingMode:b,readingScript:x,readingIdioms:A}=u.elements,U=e.querySelector("#esj-network-preferences"),{chapterConcurrency:k,imageConcurrency:C}=U.elements,M=e.querySelectorAll("[data-preference-fields]"),E=n.querySelector("#esj-export-mode-hint"),v=n.querySelector("[data-option-group]"),y=u.querySelector("#esj-reading-mode-hint"),g=u.querySelector("#esj-reading-scope-hint"),P=u.querySelector("[data-reading-modes]"),B=u.querySelector("[data-reading-options]"),z=n.querySelector("[data-save-status]"),W=e.querySelector("[data-reset-status]"),T=e.querySelector("[data-reset-preferences]"),O=e.querySelector(".esj-reset-dialog"),N=e.querySelector("[data-check-updates]"),R=e.querySelector("[data-update-result]"),q=e.querySelector("[data-update-status]"),G=e.querySelector("[data-update-link]"),K=0,F,Y,ne=0,te=0,H;function S(){let L=l.value==="original";v.disabled=s.value==="default",d.disabled=L,c.closest("[data-idioms-row]").hidden=d.value!=="opencc"||L,E.textContent=Ne[s.value+"Hint"][K],P.hidden=h.value!=="chapter",B.hidden=h.value==="default",g.textContent=Ne[h.value+"ScopeHint"][K],y.textContent=Ne[b.value==="override"?"readingOverrideHint":"readingAutoHint"][K]}function V(){z.textContent=Ne[F]?.[K]??"",W.textContent=Ne[Y]?.[K]??""}async function Q(L,de=!1){let Ee=++te;F=Y=void 0,V();let ge=await Ir(L);if(Ee!==te)return;let dt=ge==="temporary"?"saveFailed":ge==="local"?"saveLocal":void 0;de?Y=ge==="shared"?"resetDone":ge==="local"?"resetLocal":dt:F=dt,V()}function J(L){z.textContent="",z=L.currentTarget.querySelector("[data-save-status]"),Q({embedSynopsis:r.checked,embedContents:o.checked,embedTags:i.checked,compressEpub:a.checked,exportMode:s.value,script:l.value,engine:d.value,idioms:c.checked,hideComments:p.checked,hideSocialIcons:f.checked,readingScope:h.value,readingMode:b.value,readingScript:x.value,readingIdioms:A.checked,chapterConcurrency:Number(k.value),imageConcurrency:Number(C.value)}),S()}n.addEventListener("change",J),u.addEventListener("change",J),U.addEventListener("change",J);function le(){q.textContent=H?.message[K]?.replace(/。/g,"")??"",G.href=Pt(K===1),G.hidden=H?.available!==!0,R.hidden=!H}N.addEventListener("click",async()=>{N.disabled=!0,H={message:Lt},le(),H=await It(t),N.disabled=!1,le()});function $e(L){r.checked=L.embedSynopsis,o.checked=L.embedContents,i.checked=L.embedTags,a.checked=L.compressEpub,s.value=L.exportMode,l.value=L.script,d.value=L.engine,c.checked=L.idioms,p.checked=L.hideComments,f.checked=L.hideSocialIcons,h.value=L.readingScope,b.value=L.readingMode,x.value=L.readingScript,A.checked=L.readingIdioms,k.value=L.chapterConcurrency,C.value=L.imageConcurrency,S()}T.addEventListener("click",()=>{O.showModal()}),O.addEventListener("submit",L=>{L.preventDefault(),O.open&&(O.close(),L.submitter?.value==="reset"&&($e(Z),Q(Z,!0)))});async function Se(){let L=++ne;T.disabled=!0;for(let Ee of M)Ee.disabled=!0;let de=await Oe();if(L===ne){$e(de),T.disabled=!1;for(let Ee of M)Ee.disabled=!1}}return pe(()=>{K=ye()==="zh-Hans"?1:0;for(let L of e.querySelectorAll("[data-label]"))L.textContent=Ne[L.dataset.label][K];for(let L of[k,C]){let de=L.options[1];de.textContent=`${de.value}（${Ne.defaultMode[K]}）`}v.setAttribute("aria-label",Ne.exportPreferences[K]),S(),V(),le()}),{loadPreferences:Se,closeResetDialog:()=>O.close()}}var I="esj-helper-settings-page",Ae="esj-helper-settings-open",Nt="esj-helper-settings-route-style",qr=`
    :root.${Ae} body > .offcanvas-wrapper > :not(#${I}),
    :root.${Ae} body > .navbar > .customizer,
    :root.${Ae} body > .navbar > .customizer-backdrop,
    :root.${Ae} body > .scroll-to-top-btn,
    :root.${Ae} body > .scroll-to-end-btn { display: none !important; }
`;function Ur(){if(location.hash!==Qe)return;let e,t,n=!0;function r(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(Ae),window.removeEventListener("hashchange",i),window.removeEventListener("pagehide",o))}function o(){r()}function i(){location.hash!==Qe&&o()}return ft(()=>document.documentElement,a=>{if(!n||location.hash!==Qe||document.getElementById(Nt))return;let s=document.createElement("style");s.id=Nt,s.textContent=qr,(document.head||a).append(s),e=a,e.classList.add(Ae),t=setTimeout(o,4e3),window.addEventListener("hashchange",i),window.addEventListener("pagehide",o)}),r}function Rr(){let e=document.createElement("style"),t=!document.getElementById(Nt);t&&(e.id=Nt),e.textContent=`${t?qr:""}
    #${I}[hidden],
    #${I} [hidden] { display: none !important; }

    #${I} .page-title { margin-bottom: 32px; }
    #${I} .esj-settings-panels { max-width: 830px; }
    #${I} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${I} .card-body { padding: 1rem 1.25rem; }
    #${I} .esj-settings-card fieldset { min-width: 0; }
    #${I} .esj-setting-options:disabled { color: #677580; }
    #${I} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${I} .esj-embed-row { align-items: flex-end; }
    #${I} .esj-reset-footer,
    #${I} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${I} .esj-reset-dialog form { justify-content: flex-end; }
    #${I} .esj-reset-footer .btn,
    #${I} .esj-reset-dialog .btn { margin: 0; }
    #${I} .esj-reset-dialog:not([open]) { display: none; }
    #${I} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${I} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${I} .esj-setting-row small { display: block; color: #677580; }
    #${I} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${I} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${I} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${I} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${I} .esj-reading-details { margin-top: 12px; }
    #${I} .esj-setting-options { display: grid; gap: 10px; }
    #${I} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${I} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${I} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${I} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${I} .esj-setting-modes input:disabled { opacity: .45; }
    #${I} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${I} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${I} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${I} .esj-setting-hint:empty { display: none; }
    #${I} [data-update-result] { margin-bottom: 0; }
    #${I} [data-update-link] { margin-inline-start: .5em; }
    #${I} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${I} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${I} .esj-setting-switch:checked { background: #087dab; }
    #${I} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${I} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${I} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `,document.head.append(e)}function Dr(e,t,n,r){let o=document.createElement("main");o.id=I,o.hidden=!0,o.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,o.setAttribute("aria-labelledby","esj-helper-settings-title");let i=o.querySelector("h1"),{loadPreferences:a,closeResetDialog:s}=Nr(o.querySelector(".esj-settings-panels"),e);function l(){let c=ye();o.lang=c,i.textContent=bn(c),o.hidden||t.setViewTitle(i.textContent+" - ESJ Zone")}function d(){let c=location.hash===Qe;document.documentElement.classList.toggle(Ae,c),c!==!o.hidden&&(c||s(),o.hidden=!c,r(c),c?(a(),t.setViewTitle(i.textContent+" - ESJ Zone"),Mt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),i.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(o);try{d()}catch(c){throw document.documentElement.classList.remove(Ae),o.remove(),r(!1),t.setViewTitle(void 0),c}return pe(l),document.addEventListener("click",c=>{if(o.hidden||c.defaultPrevented||c.button!==0||c.ctrlKey||c.metaKey||c.shiftKey||c.altKey)return;let u=c.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let p=new URL(location.href);p.hash="",u.href===p.href&&(c.preventDefault(),history.pushState(history.state,"",u.href),d(),Mt())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",c=>{c.persisted&&!o.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!o.hidden&&a()}),c=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=He(),u.textContent=`ESJ Helper V${Ce}`,c.prepend(u,document.createElement("br"))}}var Br=[["少女祈禱中","少女祈祷中"],["正在收集魔石","正在收集魔石"],["正在前往煙花大會","正在前往烟花大会"],["正在給貓耳少女餵點心","正在给猫耳少女喂点心"],["正在與精靈締結契約","正在与精灵缔结契约"],["正在等待櫻花盛開","正在等待樱花盛开"],["正在尋找失落的魔法書","正在寻找失落的魔法书"],["正在趕上最後一班電車","正在赶上最后一班电车"],["正在魔法學院辦理入學手續","正在魔法学院办理入学手续"],["正在櫻花樹下等待約定之人","正在樱花树下等待约定之人"],["正在準備異世界的旅行便當","正在准备异世界的旅行便当"],["正在等候學生會長的回覆","正在等候学生会长的回复"],["正在替幼龍暖一杯牛奶","正在替幼龙暖一杯牛奶"],["正在把地圖摺成口袋大小","正在把地图折成口袋大小"],["正在借一把能飛的掃帚","正在借一把能飞的扫帚"],["正在旅店櫃檯交還鑰匙","正在旅店柜台交还钥匙"],["正在調配月光藥水","正在调配月光药水"],["正在尋找藏在書架後的門","正在寻找藏在书架后的门"],["正在跟隨小狐狸穿過森林","正在跟随小狐狸穿过森林"],["正在為遠行準備乾糧","正在为远行准备干粮"],["正在抄寫咒文的最後一行","正在抄写咒文的最后一行"],["正在公會佈告欄挑選委託","正在公会公告栏挑选委托"],["正在等傳送陣亮起","正在等传送阵亮起"],["正在給夜巡隊留一盞燈","正在给夜巡队留一盏灯"],["正在聽吟遊詩人唱下一段","正在听吟游诗人唱下一段"],["正在校門口等雨停","正在校门口等雨停"],["正在替同桌留一個座位","正在替同桌留一个座位"],["正在把情書夾進筆記本","正在把情书夹进笔记本"],["正在練習舞會的第一支舞","正在练习舞会的第一支舞"],["正在等圖書館的鐘響","正在等图书馆的钟响"],["正在為貓咪找一塊陽光","正在为猫咪找一块阳光"],["正在把熱茶端到窗邊","正在把热茶端到窗边"],["正在和青梅竹馬分布丁","正在和青梅竹马分布丁"],["正在社團教室整理漫畫","正在社团教室整理漫画"],["正在等文化祭的幕布升起","正在等文化祭的幕布升起"],["正在給旅行夥伴寫明信片","正在给旅行伙伴写明信片"],["正在為精靈烤蜂蜜餅乾","正在为精灵烤蜂蜜饼干"],["正在解開寶箱的最後一道謎題","正在解开宝箱的最后一道谜题"],["正在屋頂辨認今晚的星座","正在屋顶辨认今晚的星座"],["正在為小幽靈縫斗篷","正在为小幽灵缝斗篷"],["正在把彩帶繫上禮物盒","正在把彩带系上礼物盒"],["正在排隊購買限定甜麵包","正在排队购买限定甜面包"],["正在等魔法麵包出爐","正在等魔法面包出炉"],["正在跟史萊姆分一把傘","正在跟史莱姆分一把伞"],["正在鐘樓下等旅伴會合","正在钟楼下等旅伴会合"],["正在替圖書館長追回飛走的書","正在替图书馆长追回飞走的书"],["正在海邊撿發光的貝殼","正在海边捡发光的贝壳"],["正在把秘密寫進交換日記","正在把秘密写进交换日记"],["正在替木劍換一條新緞帶","正在替木剑换一条新缎带"],["正在等故事翻到下一頁","正在等故事翻到下一页"]];function Hr(e,t,n){let r=matchMedia("(prefers-reduced-motion: reduce)"),o=CSS.supports("background-clip","text")||CSS.supports("-webkit-background-clip","text"),i,a=0,s,l;function d(){i!==void 0&&(t.textContent=Br[i][n()==="zh-Hans"?1:0]+"…")}function c(){let h=Math.floor(Math.random()*(Br.length-(i===void 0?0:1)));i=i!==void 0&&h>=i?h+1:h,d()}function u(){!l||document.hidden||(r.matches||(e.dataset.fading=""),s=setTimeout(()=>{c(),delete e.dataset.fading,(r.matches||!o)&&(s=setTimeout(u,6e3))},r.matches?0:180))}function p(h){h.animationName==="esj-tip-shimmer"&&++a%2===0&&u()}function f(){clearTimeout(s),a=0,delete e.dataset.fading,e.toggleAttribute("data-animating",l&&!document.hidden&&!r.matches),l&&!document.hidden&&(r.matches||!o)&&(s=setTimeout(u,6e3))}return{render:d,start(){l=!0,c(),e.setAttribute("data-showing",""),t.addEventListener("animationiteration",p),document.addEventListener("visibilitychange",f),r.addEventListener("change",f),f()},stop(){l=!1,e.removeAttribute("data-showing"),t.removeEventListener("animationiteration",p),document.removeEventListener("visibilitychange",f),r.removeEventListener("change",f),f()}}}function fe(e,t){e.toggleAttribute("data-expanded",t),e.toggleAttribute("inert",!t),e.setAttribute("aria-hidden",String(!t))}function Fr(e){let t=document.createElement("style");t.textContent=`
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
        background: #fff; color: #242424; font: inherit; font-family: ${_e};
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
      .esj-status-row { margin-top: 10px; }
      .esj-meta input:disabled { opacity: .68; }
      .esj-motion {
        display: grid; grid-template-rows: 0fr; opacity: 0; visibility: hidden;
        transition: grid-template-rows 290ms ease, opacity 180ms ease, visibility 0s 290ms;
      }
      .esj-motion:not([data-expanded]) { pointer-events: none; }
      .esj-motion[data-expanded] {
        grid-template-rows: 1fr; opacity: 1; visibility: visible;
        transition: grid-template-rows 290ms ease, opacity 180ms ease, visibility 0s;
      }
      .esj-motion > div { min-height: 0; overflow: hidden; }
      .esj-motion :focus-visible { outline-offset: -2px; }
      .esj-progress-box { padding: 8px 1px 1px; }
      .esj-progress-track {
        height: 8px; margin-bottom: 10px; border-radius: 8px; background: #e8ebe8; position: relative; overflow: hidden;
      }
      .esj-progress-track > span {
        position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: #4f755d;
        transition: transform 200ms ease, opacity 180ms ease;
      }
      .esj-progress-value {
        width: 100%; transform-origin: left; transform: scaleX(var(--esj-progress, 0));
      }
      .esj-progress-track[data-paused] > span { transition: none; }
      .esj-progress-slide { width: 30%; opacity: 0; }
      .esj-progress-track[data-indeterminate] .esj-progress-value { opacity: 0; }
      .esj-progress-track[data-indeterminate] .esj-progress-slide { opacity: 1; }
      .esj-progress-track[data-indeterminate]:not([data-paused]) .esj-progress-slide {
        animation: esj-progress-sweep 1.6s ease-in-out infinite;
      }
      @keyframes esj-progress-sweep {
        0%, 100% { transform: translateX(0); }
        50% { transform: translateX(233.333%); }
      }
      .esj-progress-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .esj-progress-actions button {
        min-height: 36px; padding: 5px 10px; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #46564c; font-size: 14px; cursor: pointer;
      }
      .esj-tip {
        display: flex; justify-content: center; align-items: center; gap: 6px;
        margin: 0; padding-top: 8px; text-align: center; color: #586e60; font-size: 13px;
        visibility: hidden;
        transition: opacity 180ms ease;
      }
      .esj-tip[data-showing] { visibility: inherit; }
      .esj-tip[data-fading] { opacity: 0; }
      .esj-tip svg { flex: none; }
      @supports ((background-clip: text) or (-webkit-background-clip: text)) {
        .esj-tip[data-animating] span {
          background-image: linear-gradient(90deg, #586e60 34%, #91a798 50%, #586e60 66%);
          background-size: 300% 100%; background-repeat: no-repeat;
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: esj-tip-shimmer 3s linear infinite;
        }
      }
      @keyframes esj-tip-shimmer {
        from { background-position: 100% 0; }
        to { background-position: 0% 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .esj-motion, .esj-motion[data-expanded], .esj-progress-track > span, .esj-tip { transition: none; }
        .esj-progress-track[data-indeterminate] .esj-progress-slide, .esj-tip[data-animating] span { animation: none !important; }
        .esj-tip[data-animating] span { color: inherit; }
      }
      .esj-status[data-error] { color: #a43131; }
      .esj-elapsed {
        margin: 0; white-space: nowrap; font-variant-numeric: tabular-nums;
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
          <div class="esj-motion esj-options" data-expanded><div>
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
            <div class="esj-motion esj-engine-motion" inert aria-hidden="true"><div>
            <div class="esj-engine" role="group" data-aria="engines">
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
              <div class="esj-motion esj-idioms-motion" inert aria-hidden="true"><div>
              <label class="esj-idioms">
                <span data-text="convertIdioms"></span>
                <span class="esj-switch">
                  <input type="checkbox" name="idioms" role="switch">
                  <span class="esj-switch-track" aria-hidden="true"></span>
                </span>
              </label>
              </div></div>
            </div>
            </div></div>
          </div>
          <div class="esj-formats">
            <a class="esj-more-settings" data-text="moreSettings"></a>
            <button type="submit" value="txt" data-text="txt"></button>
            <button class="esj-epub" type="submit" value="epub" data-text="epub"></button>
          </div>
          </div></div>
        </fieldset>
        <div class="esj-status-row">
          <p class="esj-status" id="esj-export-status" role="status" aria-live="polite"></p>
          <div class="esj-motion esj-progress-area" inert aria-hidden="true"><div>
            <div class="esj-progress-box">
              <div class="esj-motion esj-track-motion" inert aria-hidden="true"><div>
                <div class="esj-progress-track" role="progressbar" aria-labelledby="esj-export-status">
                  <span class="esj-progress-value"></span><span class="esj-progress-slide"></span>
                </div>
              </div></div>
              <div class="esj-progress-actions">
                <span class="esj-elapsed" hidden><span data-text="elapsedLabel"></span> <span role="timer" data-aria="elapsedTime" hidden></span></span>
                <button type="button" data-cancel-download data-text="cancelDownload" hidden></button>
                <button type="button" data-return-download data-text="returnDownload" hidden></button>
              </div>
              <div class="esj-motion esj-tip-motion" inert aria-hidden="true"><div>
              <p class="esj-tip" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M7 0 8.7 5.3 14 7 8.7 8.7 7 14 5.3 8.7 0 7 5.3 5.3Z M13 10l.7 2.3L16 13l-2.3.7L13 16l-.7-2.3L10 13l2.3-.7Z"/></svg>
                <span></span>
              </p>
              </div></div>
            </div>
          </div></div>
        </div>
      </form>
    </dialog>`,document.body.appendChild(o);let a=i.querySelector("dialog"),s=i.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),c=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),p=l.elements.namedItem("title"),f=l.elements.namedItem("author"),h=a.querySelector("#esj-range-hint"),b=a.querySelector("#esj-range-preview"),x=a.querySelector(".esj-status"),A=a.querySelector("[role=timer]"),U=l.elements.namedItem("start"),k=l.elements.namedItem("end"),C=l.elements.namedItem("script"),M=l.elements.namedItem("engine"),E=l.querySelector(".esj-engine-motion"),v=l.elements.namedItem("idioms"),y=C.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:i,dialog:a,dialogTitle:s,form:l,fields:d,close:c,moreSettings:u,titleInput:p,authorInput:f,rangeHint:h,rangePreview:b,status:x,elapsed:A,from:U,to:k,scriptOption:C,engineOptions:M,enginePanel:E,idiomsOption:v,originalOption:y}}function Mi(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=e%60;if(!t&&!n)return`${r}s`;let o=String(r).padStart(2,"0");return t?`${t}h${String(n).padStart(2,"0")}m${o}s`:`${n}m${o}s`}function Vr(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=o=>String(o).padStart(2,"0");return(t?r(t)+":":"")+r(n)+":"+r(e%60)}function Wr(e,t=Mi){let n,r;function o(){e(t(Math.floor((performance.now()-n)/1e3)))}function i(){document.hidden||o()}function a(){clearInterval(r),r=n=void 0,document.removeEventListener("visibilitychange",i)}return{start(){a(),n=performance.now(),e(t(0)),r=setInterval(o,1e3),document.addEventListener("visibilitychange",i)},stop(){n!==void 0&&(o(),a())},reset(){a(),e("")}}}var tt=Ze(e=>{let t=new URL(location.pathname+location.search,location.origin);return ue(t,{credentials:"same-origin",signal:e},Ke,async n=>{if(n.url&&new URL(n.url).pathname!==t.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await n.text(),"text/html")})});var Xr=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function Li(e){let t=new Set;for(let n of e.querySelectorAll(".offcanvas-wrapper section.widget-tags")){let r=n.querySelector(":scope > .widget-title")?.textContent.trim();if(/^[内內]容[标標][签籤簽]$/.test(r))for(let o of n.querySelectorAll(':scope > a.tag[href^="/tags/"]')){let i=o.textContent.trim();i&&t.add(i)}}return[...t]}function Pi(){let e=new URL(location.href);if(["https:","http:"].includes(e.protocol)&&Xr.has(e.hostname)&&!e.username&&!e.password&&/^\/detail\/\d+\.html$/.test(e.pathname))return e.origin+e.pathname}function En(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(s=>s.textContent.replace(/\s+/g," ").trim()).find(s=>r.test(s))?.replace(r,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:i,synopsis:a,tags:Li(e),source:Pi()}}function qt(e=document,t=new Map){let n=[],r=[],o=e.getElementById("chapterList");if(!o)return{chapters:n,extras:r};let i=new Map;function a(l){if(!l||!o.contains(l))return[];if(!i.has(l)){let d=a(l.parentElement.closest("details")),c=l.querySelector(":scope > summary")?.textContent.trim();i.set(l,c?[...d,{title:c}]:d)}return i.get(l)}let s=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return o.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let c;try{c=new URL(l.getAttribute("href"),location.href)}catch{return}c.hash="";let u=Xr.has(c.hostname)&&["https:","http:"].includes(c.protocol)?location.origin+c.pathname+c.search:c.href,p=t.get(u),f=p?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!f)return;let h=p?.sections??a(l.closest("details")),b={title:f,url:u,sections:h,position:d};(s.test(f)?r:n).push(b)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var nt;function Gr(e){let{chapters:t,extras:n}=qt(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:En(e),chapters:new Map([...t,...n].map(r=>[r.url,r]))}}function Jr(){if(nt)return;let e=Gr(document);e&&(nt=e)}async function jn(e){if(w(e),nt)return nt;try{let t=await tt(e);return w(e),nt||(nt=Gr(t)),nt}catch{return w(e),null}}function Zr(e,t,n){let r=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...r];return n==="epub"&&i.length&&a.some(s=>s.sections.length)&&a.sort((s,l)=>s.position-l.position),{selection:a,chapterCount:r.length,extraCount:i.length}}var Ln="/assets/js/chinese_convert.js",Pn="esj-helper-conversion-tables",In=1,kn=`${Pn}-retry-${In}`,eo=1440*60*1e3,Kr=7*eo,to=30*eo,Tn=60*1e3,be,Me,An=0;function Yr(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}function Qr(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Ii(e){try{let t=JSON.parse(localStorage.getItem(Pn));return t?.version!==In||t.source!==Ln||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=to||!Qr(t.simplified)||!Qr(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function $i(e,t){try{localStorage.setItem(Pn,JSON.stringify({version:In,source:Ln,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function Mn(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:Yr(t,e),traditional:Yr(e,t)}}async function zi(e,t){let n=await ue(new URL(Ln,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default",signal:t},Tt,i=>i.text()),r=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(n)?.[2],o=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(n)?.[2];return Mn(r,o)}function no(e){let t=Date.now();return be={tables:e,savedAt:t},$i(e,t),e}function ro(){return typeof unsafeWindow>"u"?window:unsafeWindow}function Oi(){let e=ro();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return Mn(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let r=document.currentScript;r.dataset.simplified=window.JTPYStr(),r.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),Mn(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function Cn(e){try{let t=Number(localStorage.getItem(kn));if(t>e&&t<=e+Tn)return Math.max(An,t)}catch{}return An}function Ut(e){An=e;try{e?localStorage.setItem(kn,String(e)):localStorage.removeItem(kn)}catch{}}function _r(e,t){if(!Me){let n=Ze(async r=>{w(r),Ut(Date.now()+Tn);try{let o=await zi(e,r);return w(r),Ut(0),no(o)}catch(o){throw r.aborted||Ut(Date.now()+Tn),o}finally{Me===n&&(Me=void 0)}},()=>{Me===n&&(Me=void 0,Ut(0))});Me=n}return Me(t)}async function Fe(e){w(e);let t=Date.now();if(!be||t>=be.savedAt+Kr&&t>=Cn(t)){let r=Ii(t);r&&(!be||r.savedAt>be.savedAt)&&(be=r)}if(be&&t<be.savedAt+to)return t>=be.savedAt+Kr&&t>=Cn(t)&&_r(!0).catch(()=>{}),be.tables;if(Me)return Me(e);let n=Oi();if(n)return no(n);if(t<Cn(t))throw new Error("站內簡繁字表暫時無法取得");return _r(!1,e)}async function oo(e,t){try{let n=(await Fe(t))[e];return r=>{let o="";for(let i=0;i<r.length;i++)o+=n.get(r[i])??r[i];return o}}catch(n){w(t);let r=ro(),o=e==="simplified"?r.Simplified??r.Simplized:r.Traditionalized;if(typeof o=="function")return i=>o.call(r,i);throw n}}async function io(e,t,n,r,o){if(w(o),e==="original")return null;try{return t==="opencc"?await Be(e,n,o):await oo(e,o)}catch{throw w(o),new Error(r)}}var Ni="EncryptedFont",Rt=`.my-encrypted-content, [style*="${Ni}" i]`;function oe(e){if(!e)return!1;if(e.closest(Rt)||e.querySelector(Rt))return!0;let t=e.ownerDocument;return t===document&&Array.from(document.fonts??[]).some(n=>n.family.replace(/['"]/g,"").toLowerCase()==="encryptedfont")?!0:Array.from(t.querySelectorAll("style")).some(n=>/font-family\s*:\s*['"]?EncryptedFont\b/i.test(n.textContent))}function qi(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return!n||oe(n)?"originalUnknown":(n.querySelectorAll("script, style, noscript").forEach(r=>r.remove()),zn(n.textContent,t))}function zn(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let o=0,i=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,c=t.traditional.get(l)||l;d===l&&c!==l&&o++,c===l&&d!==l&&i++}let a=Math.max(o,i),s=Math.min(o,i);return s>=3&&s*4>=a?"originalMixed":a<3||a<s*3?"originalUnknown":o>i?"originalSimplified":"originalTraditional"}var $n=new Map;async function ao(e,t,n){try{let r=await Fe(n);w(n);let o=await Promise.all(e.map(({url:a})=>new URL(a).origin!==location.origin?"originalUnknown":($n.has(a)||$n.set(a,Ze(s=>t(async()=>{let l=await ue(a,{credentials:"same-origin",signal:s},Ke,d=>d.text());return qi(l,r)},s))),$n.get(a)(n).catch(()=>(w(n),"originalUnknown"))))),i=new Set(o.filter(a=>a!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return w(n),"originalUnknown"}}function Dt(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return(o,i)=>new Promise((a,s)=>{w(i);function l(){let c=t.indexOf(d);c>=0&&t.splice(c,1);try{w(i)}catch(u){s(u)}}async function d(){i?.removeEventListener("abort",l);try{w(i),a(await o())}catch(c){s(c)}finally{n--,r()}}t.push(d),i?.addEventListener("abort",l,{once:!0}),r()})}async function vt(e,t,n,r,o){let i=0;w(o),r(i,e.length);let a=await Promise.allSettled(e.map(l=>t(async()=>{w(o);let d=await n(l);return w(o),r(++i,e.length),d},o))),s=a.find(l=>l.status==="rejected");if(s)throw s.reason;return a.map(l=>l.value)}function Ve(e){let t=performance.now();return function(n=!1){if(w(e),n||performance.now()-t>=8)return At(0,e).then(()=>{w(e),t=performance.now()})}}var so=3;async function Bt(e,t){for(let n=0;n<so;n++)try{return await ue(e.url,{credentials:"include",signal:t},Tt,r=>r.text())}catch(r){if(w(t),n===so-1)throw r;await At(1500*(n+1),t)}}function Ht(e,t,{signal:n,onHandoff:r}={}){w(n);let o=document.createElement("a"),i=URL.createObjectURL(t);function a(){URL.revokeObjectURL(i),o.remove()}try{o.href=i,o.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(o),w(n),r?.(),o.click()}catch(s){throw a(),s}setTimeout(a,1e3)}async function Ui(e,t,n){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!o)return null;let i=[],a=Ve(n);for(let l of o.querySelectorAll("p")){let d=l.cloneNode(!0);d.querySelectorAll("br").forEach(p=>p.replaceWith(`
`)),d.querySelectorAll("img").forEach(p=>p.replaceWith("[图]"));let c=d.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();i.push(c);let u=a();u&&await u}let s=i.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&!oe(o)?t(s):s}async function co(e,t,n,r,o,i,a,{signal:s,onHandoff:l}={}){let d=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),c=0,u=await vt(e,a,async h=>{let b=o?o(h.title):h.title;try{let x=await Bt(h,s),A=await Ui(x,o,s);if(A===null)throw new Error("未找到正文");return b+`

`+A}catch(x){return w(s),c++,b+`

[抓取失败: `+(x&&x.message)+" "+h.url+"]"}},i,s);i(0,0,"writingTxt");let p=Ve(s);await p(!0);let f=["\uFEFF"+d+`

`];for(let h of u){if(!h)continue;f.length>1&&f.push(`


`),f.push(new Blob([h]));let b=p();b&&await b}return Ht(t.title+".txt",new Blob(f,{type:"text/plain;charset=utf-8"}),{signal:s,onHandoff:l}),{failedChapters:c}}function Ri(e,t){let n=[[0,0]],r=0,o=e.length,i=t.length;for(;r<o&&r<i&&e[r]===t[r];)r++;for(r&&n.push([r,r]);o>r&&i>r&&e[o-1]===t[i-1];)o--,i--;let a=i-r+1,s=o-r+1;if(a>1&&s>1&&a*s<=32768){let l=new Uint16Array(a*s);for(let d=s-2;d>=0;d--)for(let c=a-2;c>=0;c--){let u=d*a+c;l[u]=e[r+d]===t[r+c]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,c=0;d<s-1&&c<a-1;){let u=d*a+c;e[r+d]===t[r+c]?n.push([r+ ++d,r+ ++c]):l[u+1]>l[u+a]?c++:d++}}return n.push([o,i],[e.length,t.length]),n}function On(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),r=n.flat(),o=Array.from(t(e.join(""))),i=r.length===o.length?[[0,0],[r.length,o.length]]:Ri(r,o),a=0,s=0,l=0;return n.map((d,c)=>{for(a+=d.length;l+1<i.length-1&&a>=i[l+1][0];)l++;let[u,p]=i[l],[f,h]=i[l+1],b=c===e.length-1||f===u?h:p+Math.round((a-u)*(h-p)/(f-u)),x=o.slice(s,b).join("");return s=b,x})}var Di=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;function rt(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',o=t?`${r},${t}`:r,i=[],a=[];function s(c){return c.matches(o)||c.localName==="rt"&&Di.test(c.textContent)}function l(){a.length&&i.push(a),a=[]}function d(c){for(let u of c.childNodes)u.nodeType===Node.TEXT_NODE?a.push(u):u.nodeType===Node.ELEMENT_NODE&&(s(u)?l():u.matches(n)?d(u):(l(),d(u),l()))}return s(e)||d(e),l(),i}function ot(e,t){for(let n of rt(e)){let r=On(n.map(o=>o.data),t);n.forEach((o,i)=>{o.data=r[i]})}}var Le={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},Nn={id:"cover-page",href:"cover.xhtml",title:"封面"},Vt={id:"contents",href:"contents.xhtml"},qn={id:"synopsis",href:"synopsis.xhtml"},Ft={id:"navigation",href:"navigation.xhtml"};function Un(e,t,n,{navigationDocument:r=!1}={}){function o(d){return"<ol>"+d.map(c=>`<li><a href="${ee(c.href)}">${ee(c.title)}</a>`+(c.children?o(c.children):"")+"</li>").join("")+"</ol>"}let i=r?e:e.filter(d=>d.id!==Vt.id),a=`<h1>${ee(t)}</h1>${o(i)}`,s=r?`<nav epub:type="toc">${a}</nav>`:a,l=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${ee(n)}">
<head><title>${ee(t)}</title>${l}</head>
<body>${s}</body>
</html>`}function lo(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Rn(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${ee(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${ee(e)}</h1>
${t}
</body>
</html>`}function uo(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${Le.href}" alt="${ee(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function po(e,t,n,r,o){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Ft.id}" href="${Ft.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(f=>`<item id="${f.id}" href="${f.href}" media-type="application/xhtml+xml"/>`),...r.map(f=>`<item id="${f.id}" href="${f.href}" media-type="${f.type}"${f.id===Le.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(f=>`<itemref idref="${f.id}"/>`).join(`
    `),s=t.author?`
    <dc:creator id="creator">${ee(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=(t.subjects??[]).map(f=>`
    <dc:subject>${ee(f)}</dc:subject>`).join(""),d=t.source?`
    <dc:source>${ee(t.source)}</dc:source>`:"",c=t.description?`
    <dc:description>${ee(t.description)}</dc:description>`:"",u=o?`
    <meta name="cover" content="${Le.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${ee(t.title)}</dc:title>${s}
    <dc:language>${t.language}</dc:language>${l}${d}${c}
    <dc:identifier id="uid">${ee(e)}</dc:identifier>${u}
  </metadata>
  <manifest>
    ${i}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function fo(e,t){let n=[];for(let r of e){let o=n;for(let i of r.sections||[]){let a=o[o.length-1];if(a?.section!==i){let s=t?t(i.title):i.title;a={section:i,title:s,href:r.href,children:[]},o.push(a)}o=a.children}o.push(r)}return n}function ho(e,t,n){let r=new Map,o=0,i=1;function a(l,d){i=Math.max(i,d),r.has(l.href)||r.set(l.href,r.size+1);let c="nc"+ ++o,u="  ".repeat(d+1),p=l.children?.map(f=>a(f,d+1)).join("")||"";return`${u}<navPoint id="${c}" playOrder="${r.get(l.href)}">
${u}  <navLabel><text>${ee(l.title)}</text></navLabel>
${u}  <content src="${ee(l.href)}"/>
${p}${u}</navPoint>
`}let s=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${ee(e)}"/>
    <meta name="dtb:depth" content="${i}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${ee(t)}</text></docTitle>
  <navMap>
${s}  </navMap>
</ncx>`}function ee(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}function Pe(e){return e.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}var mo=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,Bi="http://www.w3.org/2000/xmlns/",Hi="p,div,center,blockquote,section,article",Fi="span,b,strong,i,em,u,s,sub,sup,font";function Dn(e,t=!1){for(let i of e.querySelectorAll("*")){if(!mo.test(i.localName)){i.replaceWith(...i.childNodes);continue}for(let a of Array.from(i.attributes))(!mo.test(a.localName)||a.name==="xmlns"||a.namespaceURI===Bi)&&i.removeAttributeNode(a)}let n=e.ownerDocument,r=n.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let i=r.nextNode();i;){let a=r.nextNode();i.remove(),i=a}Vi(e);for(let i of e.querySelectorAll("hr"))if(i.parentElement.matches("em,strong,b,i,s,span,a,p")){let a=n.createElement("span");a.setAttribute("role","separator"),a.style.cssText="display:block;border-top:1px solid",i.replaceWith(a)}t&&Wi(e),go(e);let o=n.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return Pe(new XMLSerializer().serializeToString(o))}function Vi(e){function t(n){if(!n.hasAttributes()){n.replaceWith(...n.childNodes);return}let r=n.ownerDocument.createElement("span");for(let o of Array.from(n.attributes))r.setAttributeNode(n.removeAttributeNode(o));r.append(...n.childNodes),n.replaceWith(r)}for(let n of Array.from(e.querySelectorAll("ruby")).reverse()){let r=[...n.querySelectorAll(":scope > rt")];r.some(o=>/[^\s\u200b]/u.test(Pe(o.textContent)))||(r.forEach(o=>o.remove()),n.querySelectorAll(":scope > rp").forEach(t),t(n))}}function Wi(e){let t=[];function n(){for(let o of t)o.remove();t.length=0}function r(o){for(let i=o.firstChild,a;i;i=a){if(a=i.nextSibling,i.nodeType===Node.TEXT_NODE){if(!/^[\s\u200b]*$/.test(i.data))return i.data=i.data.replace(/^[ \t\r\n\f\u200b]*[\r\n]/,""),!1;t.push(i);continue}if(i.nodeType!==Node.ELEMENT_NODE||i.attributes.length)return!1;let s=i.matches(Hi);if((s||i.matches("hr,pre,table,ul,ol,dl,figure,h1,h2,h3,h4,h5,h6"))&&n(),i.localName==="br"){n(),i.remove();continue}if(!s&&!i.matches(Fi)||!r(i))return!1;s&&n(),s||!i.hasChildNodes()?i.remove():t.push(i)}return!0}r(e)&&n()}function go(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(go(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function vo(e,t,n,r){let i=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return i?Bn(i,t,n,r&&!oe(i)?r:null,{trimStart:!0}):null}function Bn(e,t,n,r,{preserveImageStyle:o=!1,trimStart:i=!1}={}){let a=e.ownerDocument;e.querySelectorAll("script,style").forEach(l=>l.remove()),r&&ot(e,r);let s=[];return e.querySelectorAll("img").forEach(l=>{let d=l.closest("picture")||l,c=l.getAttribute("src")||l.getAttribute("data-src")||l.getAttribute("data-original");if(!c){d.remove();return}let u;try{u=new URL(c,location.href).href}catch{d.remove();return}let p=n[u]||(n[u]="img"+ ++t.n);s.push({url:u,id:p});let f=a.createElement("img");if(f.setAttribute("src","images/"+p),f.setAttribute("alt",l.getAttribute("alt")??""),o)for(let h of["style","width","height"])l.hasAttribute(h)&&f.setAttribute(h,l.getAttribute(h));d.replaceWith(f)}),{html:Dn(e,i),images:s}}var Xi=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),Gi=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),Ji=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),Zi={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]},bo="script,style,noscript,template,iframe,object,svg,math,[hidden]",Ki=`${bo},applet,audio,canvas,embed,img,picture,source,track,video`,Yi=new Set("blockquote div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul".split(" "));function yo(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function Qi(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let o=Number(e.getAttribute("size"));o>=1&&o<=7&&Number.isInteger(o)&&(n.fontSize=`${[10,13,16,18,24,32,48][o-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let o of Ji){let i=e.style.getPropertyValue(o);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(o,i)}}function Hn(e,t,n){let r=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(r.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches(n))return;let o=Gi.get(e.localName)??e.localName;if(!Xi.has(o)){for(let a of e.childNodes)Hn(a,t,n);return}let i=r.createElement(o);Qi(e,i);for(let a of["lang","dir"])e.hasAttribute(a)&&i.setAttribute(a,e.getAttribute(a));if(o==="a"){let a=yo(e.getAttribute("href"),["http:","https:","mailto:"]);a&&i.setAttribute("href",a)}if(o==="img"){let a=["data-original","data-src","src"].map(s=>yo(e.getAttribute(s),["http:","https:"])).find(Boolean);if(!a)return;i.setAttribute("src",a),i.setAttribute("alt",e.getAttribute("alt")??"")}for(let a of Zi[o]??[]){let s=e.getAttribute(a);/^\d+$/.test(s)&&i.setAttribute(a,s)}for(let a of e.childNodes)Hn(a,i,n);t.append(i)}function wo(e,t){let n=document.implementation.createHTMLDocument();return Hn(e,n.body,t),n.body}function xo(e,t,n,r){if(!e)return null;let o=wo(e,bo);return!o.textContent.replace(/[\s\u200b]/g,"")&&!o.querySelector("img")?null:Bn(o,t,n,r,{preserveImageStyle:!0})}function So(e){if(e.nodeType===Node.TEXT_NODE)return e.data;let t=e.localName;if(t==="br")return`
`;if(t==="hr")return`
───
`;let n=Array.from(e.childNodes,So).join("");return Yi.has(t)?`

${n}

`:t==="li"||t==="dt"||t==="dd"||t==="tr"?`
${n}
`:t==="td"||t==="th"?`${n}	`:n}function Eo(e,t){if(e)try{let n=wo(e,Ki);if(t){let o=n.ownerDocument.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let i=o.nextNode();i;i=o.nextNode())i.data=Pe(i.data);ot(n,t)}let r=Pe(So(n)).replace(/\r\n?/g,`
`).replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim();if(r.replace(/\u200b/g,"").trim())return r}catch{}}var jo=15e3,_i=56e5,Co=8e3,it={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},ko={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function To(e,t){try{return await ue(e,{credentials:"omit",signal:t},jo,n=>n.blob())}catch(n){if(w(t),n.name!=="TypeError")throw n;let r=new URL(e);if(!["http:","https:"].includes(r.protocol)||r.origin===location.origin||r.username||r.password)throw n;return mn(r.href,jo,t)}}function ea(){let e=new Set;function t(r){if(!r?.trim())return;let o;try{o=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(o.protocol)||o.username||o.password)return;let i=o.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(o.hash="",e.add(o.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(o=>t(o.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let o=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(o)&&n(r)}),e}async function ta(e,t){let n=new URL(e).origin===location.origin;try{return await ue(e,{credentials:n?"same-origin":"omit",referrerPolicy:"no-referrer",signal:t},Co,r=>r.blob())}catch(r){if(w(t),n)throw r;return mn(e,Co,t)}}async function Ao(e,t,n,r,o){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,r);try{let a=t===it.jpg,s=i.getContext("2d",{alpha:!a});a&&(s.fillStyle="#fff",s.fillRect(0,0,i.width,i.height)),s.drawImage(e,0,0,i.width,i.height);let l=await new Promise(d=>i.toBlob(d,t,.92));if(w(o),!l||l.type!==t)throw new Error("无法生成 EPUB 图片");return l}finally{i.width=i.height=1}}async function Mo(e,t,n){let r=new Uint8Array(await e.slice(0,8).arrayBuffer());w(n);let o=Object.keys(ko).find(s=>ko[s].every((l,d)=>r[d]===l));if(!o&&(e.type===it.svg||/\.svg$/i.test(new URL(t).pathname))){let s=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(w(n),s.localName==="svg"&&s.namespaceURI==="http://www.w3.org/2000/svg"&&!s.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=o?e.slice(0,e.size,it[o]):e,a=await createImageBitmap(i);try{w(n);let s=Math.min(1,Math.sqrt(_i/(a.width*a.height)));if(o&&s===1)return{blob:e,extension:o};let l=o==="jpg"?"jpg":"png",d=Math.floor(a.width*s),c=Math.floor(a.height*s);return{blob:await Ao(a,it[l],d,c,n),extension:l}}finally{a.close()}}async function na(e,t){let n=await createImageBitmap(e);try{w(t);let r=Math.min(1,1600/Math.max(n.width,n.height)),o=await Ao(n,Le.type,Math.round(n.width*r),Math.round(n.height*r),t);return new Uint8Array(await o.arrayBuffer())}finally{n.close()}}async function Lo(e){let t=ea();for(let n of t)try{return{data:await na(await ta(n,e),e),status:"coverIncluded"}}catch(r){w(e),console.warn("[ESJ Zone EPUB] 封面下载或转换失败",n,r)}return{data:null,status:t.size?"coverFailed":"coverMissing"}}var Po={},ra=(function(e,t,n,r,o){var i=new Worker(Po[t]||(Po[t]=URL.createObjectURL(new Blob([e+';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'],{type:"text/javascript"}))));return i.onmessage=function(a){var s=a.data,l=s.$e$;if(l){var d=new Error(l[0]);d.code=l[1],d.stack=l[2],o(d,null)}else o(null,s)},i.postMessage(n,r),i}),ae=Uint8Array,ce=Uint16Array,Kt=Int32Array,Yt=new ae([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Qt=new ae([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Fn=new ae([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),$o=function(e,t){for(var n=new ce(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var o=new Kt(n[30]),r=1;r<30;++r)for(var i=n[r];i<n[r+1];++i)o[i]=i-n[r]<<5|r;return{b:n,r:o}},zo=$o(Yt,2),oa=zo.b,Gt=zo.r;oa[28]=258,Gt[258]=28;var Oo=$o(Qt,0),fc=Oo.b,Vn=Oo.r,Jt=new ce(32768);for(D=0;D<32768;++D)Ie=(D&43690)>>1|(D&21845)<<1,Ie=(Ie&52428)>>2|(Ie&13107)<<2,Ie=(Ie&61680)>>4|(Ie&3855)<<4,Jt[D]=((Ie&65280)>>8|(Ie&255)<<8)>>1;var Ie,D,lt=(function(e,t,n){for(var r=e.length,o=0,i=new ce(t);o<r;++o)e[o]&&++i[e[o]-1];var a=new ce(t);for(o=1;o<t;++o)a[o]=a[o-1]+i[o-1]<<1;var s;if(n){s=new ce(1<<t);var l=15-t;for(o=0;o<r;++o)if(e[o])for(var d=o<<4|e[o],c=t-e[o],u=a[e[o]-1]++<<c,p=u|(1<<c)-1;u<=p;++u)s[Jt[u]>>l]=d}else for(s=new ce(r),o=0;o<r;++o)e[o]&&(s[o]=Jt[a[e[o]-1]++]>>15-e[o]);return s}),qe=new ae(288);for(D=0;D<144;++D)qe[D]=8;var D;for(D=144;D<256;++D)qe[D]=9;var D;for(D=256;D<280;++D)qe[D]=7;var D;for(D=280;D<288;++D)qe[D]=8;var D,yt=new ae(32);for(D=0;D<32;++D)yt[D]=5;var D,No=lt(qe,9,0);var qo=lt(yt,5,0);var Gn=function(e){return(e+7)/8|0},Uo=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new ae(e.subarray(t,n))};var ia=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],ct=function(e,t,n){var r=new Error(t||ia[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,ct),!n)throw r;return r};var we=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},at=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},Xt=function(e,t){for(var n=[],r=0;r<e.length;++r)e[r]&&n.push({s:r,f:e[r]});var o=n.length,i=n.slice();if(!o)return{t:bt,l:0};if(o==1){var a=new ae(n[0].s+1);return a[n[0].s]=1,{t:a,l:1}}n.sort(function(M,E){return M.f-E.f}),n.push({s:-1,f:25001});var s=n[0],l=n[1],d=0,c=1,u=2;for(n[0]={s:-1,f:s.f+l.f,l:s,r:l};c!=o-1;)s=n[n[d].f<n[u].f?d++:u++],l=n[d!=c&&n[d].f<n[u].f?d++:u++],n[c++]={s:-1,f:s.f+l.f,l:s,r:l};for(var p=i[0].s,r=1;r<o;++r)i[r].s>p&&(p=i[r].s);var f=new ce(p+1),h=Zt(n[c-1],f,0);if(h>t){var r=0,b=0,x=h-t,A=1<<x;for(i.sort(function(E,v){return f[v.s]-f[E.s]||E.f-v.f});r<o;++r){var U=i[r].s;if(f[U]>t)b+=A-(1<<h-f[U]),f[U]=t;else break}for(b>>=x;b>0;){var k=i[r].s;f[k]<t?b-=1<<t-f[k]++-1:++r}for(;r>=0&&b;--r){var C=i[r].s;f[C]==t&&(--f[C],++b)}h=t}return{t:new ae(f),l:h}},Zt=function(e,t,n){return e.s==-1?Math.max(Zt(e.l,t,n+1),Zt(e.r,t,n+1)):t[e.s]=n},Wn=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new ce(++t),r=0,o=e[0],i=1,a=function(l){n[r++]=l},s=1;s<=t;++s)if(e[s]==o&&s!=t)++i;else{if(!o&&i>2){for(;i>138;i-=138)a(32754);i>2&&(a(i>10?i-11<<5|28690:i-3<<5|12305),i=0)}else if(i>3){for(a(o),--i;i>6;i-=6)a(8304);i>2&&(a(i-3<<5|8208),i=0)}for(;i--;)a(o);i=1,o=e[s]}return{c:n.subarray(0,r),n:t}},st=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},_t=function(e,t,n){var r=n.length,o=Gn(t+2);e[o]=r&255,e[o+1]=r>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var i=0;i<r;++i)e[o+i+4]=n[i];return(o+4+r)*8},Xn=function(e,t,n,r,o,i,a,s,l,d,c){we(t,c++,n),++o[256];for(var u=Xt(o,15),p=u.t,f=u.l,h=Xt(i,15),b=h.t,x=h.l,A=Wn(p),U=A.c,k=A.n,C=Wn(b),M=C.c,E=C.n,v=new ce(19),y=0;y<U.length;++y)++v[U[y]&31];for(var y=0;y<M.length;++y)++v[M[y]&31];for(var g=Xt(v,7),P=g.t,B=g.l,z=19;z>4&&!P[Fn[z-1]];--z);var W=d+5<<3,T=st(o,qe)+st(i,yt)+a,O=st(o,p)+st(i,b)+a+14+3*z+st(v,P)+2*v[16]+3*v[17]+7*v[18];if(l>=0&&W<=T&&W<=O)return _t(t,c,e.subarray(l,l+d));var N,R,q,G;if(we(t,c,1+(O<T)),c+=2,O<T){N=lt(p,f,0),R=p,q=lt(b,x,0),G=b;var K=lt(P,B,0);we(t,c,k-257),we(t,c+5,E-1),we(t,c+10,z-4),c+=14;for(var y=0;y<z;++y)we(t,c+3*y,P[Fn[y]]);c+=3*z;for(var F=[U,M],Y=0;Y<2;++Y)for(var ne=F[Y],y=0;y<ne.length;++y){var te=ne[y]&31;we(t,c,K[te]),c+=P[te],te>15&&(we(t,c,ne[y]>>5&127),c+=ne[y]>>12)}}else N=No,R=qe,q=qo,G=yt;for(var y=0;y<s;++y){var H=r[y];if(H>255){var te=H>>18&31;at(t,c,N[te+257]),c+=R[te+257],te>7&&(we(t,c,H>>23&31),c+=Yt[te]);var S=H&31;at(t,c,q[S]),c+=G[S],S>3&&(at(t,c,H>>5&8191),c+=Qt[S])}else at(t,c,N[H]),c+=R[H]}return at(t,c,N[256]),c+R[256]},Ro=new Kt([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),bt=new ae(0),Do=function(e,t,n,r,o,i){var a=i.z||e.length,s=new ae(r+a+5*(1+Math.ceil(a/7e3))+o),l=s.subarray(r,s.length-o),d=i.l,c=(i.r||0)&7;if(t){c&&(l[0]=i.r>>3);for(var u=Ro[t-1],p=u>>13,f=u&8191,h=(1<<n)-1,b=i.p||new ce(32768),x=i.h||new ce(h+1),A=Math.ceil(n/3),U=2*A,k=function(de){return(e[de]^e[de+1]<<A^e[de+2]<<U)&h},C=new Kt(25e3),M=new ce(288),E=new ce(32),v=0,y=0,g=i.i||0,P=0,B=i.w||0,z=0;g+2<a;++g){var W=k(g),T=g&32767,O=x[W];if(b[T]=O,x[W]=T,B<=g){var N=a-g;if((v>7e3||P>24576)&&(N>423||!d)){c=Xn(e,l,0,C,M,E,y,P,z,g-z,c),P=v=y=0,z=g;for(var R=0;R<286;++R)M[R]=0;for(var R=0;R<30;++R)E[R]=0}var q=2,G=0,K=f,F=T-O&32767;if(N>2&&W==k(g-F))for(var Y=Math.min(p,N)-1,ne=Math.min(32767,g),te=Math.min(258,N);F<=ne&&--K&&T!=O;){if(e[g+q]==e[g+q-F]){for(var H=0;H<te&&e[g+H]==e[g+H-F];++H);if(H>q){if(q=H,G=F,H>Y)break;for(var S=Math.min(F,H-2),V=0,R=0;R<S;++R){var Q=g-F+R&32767,J=b[Q],le=Q-J&32767;le>V&&(V=le,O=Q)}}}T=O,O=b[T],F+=T-O&32767}if(G){C[P++]=268435456|Gt[q]<<18|Vn[G];var $e=Gt[q]&31,Se=Vn[G]&31;y+=Yt[$e]+Qt[Se],++M[257+$e],++E[Se],B=g+q,++v}else C[P++]=e[g],++M[e[g]]}}for(g=Math.max(g,B);g<a;++g)C[P++]=e[g],++M[e[g]];c=Xn(e,l,d,C,M,E,y,P,z,g-z,c),d||(i.r=c&7|l[c/8|0]<<3,c-=7,i.h=x,i.p=b,i.i=g,i.w=B)}else{for(var g=i.w||0;g<a+d;g+=65535){var L=g+65535;L>=a&&(l[c/8|0]=d,L=a),c=_t(l,c+1,e.subarray(g,L))}i.i=a}return Uo(s,0,r+Gn(c)+o)};var Jn=function(e,t,n,r,o){if(!o&&(o={l:1},t.dictionary)){var i=t.dictionary.subarray(-32768),a=new ae(i.length+e.length);a.set(i),a.set(e,i.length),e=a,o.w=i.length}return Do(e,t.level==null?6:t.level,t.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,r,o)},aa=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},Io=function(e,t,n){for(var r=e(),o=e.toString(),i=o.slice(o.indexOf("[")+1,o.lastIndexOf("]")).replace(/\s+/g,"").split(","),a=0;a<r.length;++a){var s=r[a],l=i[a];if(typeof s=="function"){t+=";"+l+"=";var d=s.toString();if(s.prototype)if(d.indexOf("[native code]")!=-1){var c=d.indexOf(" ",8)+1;t+=d.slice(c,d.indexOf("(",c))}else{t+=d;for(var u in s.prototype)t+=";"+l+".prototype."+u+"="+s.prototype[u].toString()}else t+=d}else n[l]=s}return t},Wt=[],sa=function(e){var t=[];for(var n in e)e[n].buffer&&t.push((e[n]=new e[n].constructor(e[n])).buffer);return t},ca=function(e,t,n,r){if(!Wt[n]){for(var o="",i={},a=e.length-1,s=0;s<a;++s)o=Io(e[s],o,i);Wt[n]={c:Io(e[a],o,i),e:i}}var l=aa({},Wt[n].e);return ra(Wt[n].c+";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage="+t.toString()+"}",n,l,sa(l),r)};var la=function(){return[ae,ce,Kt,Yt,Qt,Fn,Gt,Vn,No,qe,qo,yt,Jt,Ro,bt,lt,we,at,Xt,Zt,Wn,st,_t,Xn,Gn,Uo,Do,Jn,Vo,Bo]};var Bo=function(e){return postMessage(e,[e.buffer])};var da=function(e,t,n,r,o,i){var a=ca(n,r,o,function(s,l){a.terminate(),i(s,l)});return a.postMessage([e,t],t.consume?[e.buffer]:[]),function(){a.terminate()}};var Ho=(function(){function e(t,n){if(typeof t=="function"&&(n=t,t={}),this.ondata=n,this.o=t||{},this.s={l:0,i:32768,w:32768,z:32768},this.b=new ae(98304),this.o.dictionary){var r=this.o.dictionary.subarray(-32768);this.b.set(r,32768-r.length),this.s.i=32768-r.length}}return e.prototype.p=function(t,n){this.ondata(Jn(t,this.o,0,0,this.s),n)},e.prototype.push=function(t,n){this.ondata||ct(5),this.s.l&&ct(4);var r=t.length+this.s.z;if(r>this.b.length){if(r>2*this.b.length-32768){var o=new ae(r&-32768);o.set(this.b.subarray(0,this.s.z)),this.b=o}var i=this.b.length-this.s.z;this.b.set(t.subarray(0,i),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(i),32768),this.s.z=t.length-i+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=n&1,(this.s.z>this.s.w+8191||n)&&(this.p(this.b,n||!1),this.s.w=this.s.i,this.s.i-=2),n&&(this.s=this.o={},this.b=bt)},e.prototype.flush=function(t){if(this.ondata||ct(5),this.s.l&&ct(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var n=new ae(6);n[0]=this.s.r>>3;var r=_t(n,this.s.r,bt);this.s.r=0,this.ondata(n.subarray(0,r>>3),!1)}},e})();function Fo(e,t,n){return n||(n=t,t={}),typeof n!="function"&&ct(7),da(e,t,[la],function(r){return Bo(Vo(r.data[0],r.data[1]))},0,n)}function Vo(e,t){return Jn(e,t||{},0,0)}var ua=typeof TextDecoder<"u"&&new TextDecoder,pa=0;try{ua.decode(bt,{stream:!0}),pa=1}catch{}var Xo=3,fa=4*1024,ha=4*1024*1024,Wo=32*1024;function ma(e,t){return new Promise((n,r)=>{let o,i=setTimeout(()=>{o?.(),s(void 0)},4e3);function a(){o?.(),s(void 0,!0)}function s(l,d=!1){clearTimeout(i),t?.removeEventListener("abort",a),d?r(t.reason??new DOMException("The operation was aborted","AbortError")):n(l)}t?.addEventListener("abort",a,{once:!0});try{o=Fo(e,{level:Xo},(l,d)=>s(l?null:d))}catch{s(void 0)}})}function Go(e,t){let n=typeof Worker=="function";return async r=>{if(w(e),n&&r.length>=fa&&r.length<=ha){let s=await ma(r,e);if(w(e),s instanceof Uint8Array)return{parts:[s],size:s.length};if(n=!1,s===null)return null}let o=[],i=0,a=new Ho({level:Xo},s=>{o.push(s),i+=s.length});for(let s=0;s<r.length;s+=Wo){let l=Math.min(s+Wo,r.length);if(a.push(r.subarray(s,l),l===r.length),i>=r.length)return null;let d=t();d&&await d}return{parts:o,size:i}}}var ga=new Set(["application/xhtml+xml","text/html","application/xml","text/xml","application/oebps-package+xml","application/x-dtbncx+xml","text/css","text/plain","image/svg+xml","font/ttf","font/otf"]);function Jo(e,t,n){return e==="mimetype"||n==="store"?!1:n==="deflate"?!0:t?ga.has(t.split(";",1)[0].trim().toLowerCase()):/\.(?:x?html?|xml|opf|ncx|css|txt|svg|ttf|otf)$/i.test(e)}var va=4294967295,Zo=65535,en=128*1024,ya=0,ba=8,me=new TextEncoder,Zn=new Uint32Array(256);for(let e=0;e<Zn.length;e++){let t=e;for(let n=0;n<8;n++)t=t&1?3988292384^t>>>1:t>>>1;Zn[e]=t}async function wa(e,t){let n=4294967295;for(let r=0;r<e.length;r+=en){let o=Math.min(r+en,e.length);for(let a=r;a<o;a++)n=Zn[(n^e[a])&255]^n>>>8;let i=t();i&&await i}return(n^4294967295)>>>0}function xa(){let e=new Date,t=Math.max(1980,Math.min(2107,e.getFullYear()));return[e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1,t-1980<<9|e.getMonth()+1<<5|e.getDate()]}function ie(e,t){e.push(t&255,t>>>8&255)}function xe(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}function Sa(e,t,n,r,o,i,a,s){let l=[];ie(l,20),ie(l,2048),ie(l,t),ie(l,a),ie(l,s),xe(l,n),xe(l,o),xe(l,r),ie(l,e.length),ie(l,0);let d=[];xe(d,67324752),d.push(...l);let c=[];return xe(c,33639248),ie(c,20),c.push(...l),ie(c,0),ie(c,0),ie(c,0),xe(c,0),xe(c,i),[new Uint8Array(d),new Uint8Array(c)]}function Ko(e){if(e>=va)throw new RangeError("EPUB 超出 ZIP32 容量限制")}async function Ea(e,t,n,r){let o=[e,t];for(let i of n)for(let a=0;a<i.length;a+=en){o.push(new Blob([i.subarray(a,a+en)]));let s=r();s&&await s}return new Blob(o)}var tn=class{constructor(){this.entries=[]}add(t,n,{type:r,compression:o="auto"}={}){if(this.entries.length>=Zo-1)throw new RangeError("EPUB 超出 ZIP32 文件数量限制");if(!(n instanceof Uint8Array))throw new TypeError("Expected Uint8Array for EPUB resource");if(!["auto","store","deflate"].includes(o))throw new TypeError("Invalid ZIP compression policy");let i=me.encode(t);if(!i.length||i.length>Zo)throw new RangeError("EPUB 资源路径超出 ZIP32 限制");Ko(n.length),this.entries.push({path:t,name:i,data:n,type:r,compression:o})}clear(){this.entries.length=0}async generate({compress:t=!0,signal:n,onProgress:r}={}){let o=this.entries;this.entries=[];let i=Ve(n),a=Go(n,i),s=[],l=[],d=[],c=[],u=0,p=0,[f,h]=xa(),b=o.length;try{if(o[0]?.path!=="mimetype")throw new Error("EPUB mimetype 必须是第一个资源");w(n),r?.(0,b),await i(!0);for(let A=0;A<b;A++){let{path:U,name:k,data:C,type:M,compression:E}=o[A];w(n);let v;if(t&&C.length&&Jo(U,M,E))try{v=await a(C)}catch(O){if(w(n),O?.name==="AbortError")throw O}let y=v&&v.size<C.length,g=y?v.size:C.length,P=u+30+k.length+g;p+=46+k.length,Ko(P+p+22);let B=await wa(C,i),[z,W]=Sa(k,y?ba:ya,B,C.length,g,u,f,h);c.push(await Ea(z,k,y?v.parts:[C],i)),d.push(W,k),(c.length===128||A+1===b)&&(s.push(new Blob(c)),l.push(new Blob(d)),c.length=d.length=0),u=P,o[A]=null,r?.(A+1,b);let T=i();T&&await T}let x=[];return xe(x,101010256),ie(x,0),ie(x,0),ie(x,b),ie(x,b),xe(x,p),xe(x,u),ie(x,0),new Blob([...s,...l,new Uint8Array(x)],{type:"application/epub+zip"})}finally{o.length=0}}};function Yo({html:e,images:t},n){if(!t?.length)return e;let o=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return o.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let s=n.get(a.slice(7));s?i.setAttribute("src",s.href):i.replaceWith("[图片下载失败]")}),Dn(o)}async function Qo(e,t,n,r,{contentsLanguage:o,embedContents:i,synopsis:a,descriptionSource:s,tags:l=[],runChapterTask:d,imageConcurrency:c,compress:u=!0,signal:p,onHandoff:f}){let h=Dt(()=>c),b=h(()=>Lo(p),p);b.catch(()=>{});try{return await x()}finally{await b.catch(()=>{})}async function x(){let A={n:0},U={},k=xo(a,A,U,n),C=[...k?.images??[]],M=0,E=await vt(e,d,async S=>{let V=n?n(S.title):S.title;try{let Q=await Bt(S,p),J=vo(Q,A,U,n);if(J===null)throw new Error("未找到正文");return J.images.forEach(le=>C.push(le)),{title:V,...J}}catch(Q){return w(p),M++,{title:V,html:'<div class="chapter"><p>[抓取失败: '+ee(Q&&Q.message)+" "+ee(S.url)+"]</p></div>"}}},r,p),v=[],y=new Set;C.forEach(S=>{y.has(S.url)||(y.add(S.url),v.push(S))});let P=(await vt(v,h,async S=>{try{let{blob:V,extension:Q}=await Mo(await To(S.url,p),S.url,p),J=`images/${S.id}.${Q}`;return{id:S.id,href:J,type:it[Q],data:new Uint8Array(await V.arrayBuffer())}}catch{w(p)}},(S,V)=>{V&&r(S,V,"images")},p)).filter(Boolean),B=new Map(P.map(S=>[S.id,S]));r(0,0,"cover");let z=await b;r(0,0,"packing");let W=Ve(p);await W(!0);let T=new tn;T.add("mimetype",me.encode("application/epub+zip")),T.add("META-INF/container.xml",me.encode(lo()));let O="esj-"+Date.now();z.data&&(T.add("OEBPS/"+Le.href,z.data,{type:Le.type}),T.add("OEBPS/"+Nn.href,me.encode(uo(t.title)))),P.forEach(S=>T.add("OEBPS/"+S.href,S.data,{type:S.type})),P.forEach(S=>{delete S.data});let N=[];for(let[S,V]of E.entries()){let Q="chapter"+(S+1)+".xhtml";T.add("OEBPS/"+Q,me.encode(Rn(V.title,Yo(V,B)))),N.push({id:"chapter"+(S+1),href:Q,title:V.title,sections:e[S].sections}),E[S]=null;let J=W();J&&await J}let R=z.data?[Nn]:[],q=await o==="zh-Hant",G=q?"目錄":"目录";if(k){let S=q?"簡介":"简介";R.push({...qn,title:S}),T.add("OEBPS/"+qn.href,me.encode(Rn(S,Yo(k,B))))}i&&R.push({...Vt,title:G}),R.push(...N);let K=z.data?[Le,...P]:P,F=fo(R,n);i&&T.add("OEBPS/"+Vt.href,me.encode(Un(F,G,t.language))),T.add("OEBPS/"+Ft.href,me.encode(Un(F,G,t.language,{navigationDocument:!0}))),T.add("OEBPS/toc.ncx",me.encode(ho(O,t.title,F)));let Y=new Set(l.map(S=>Pe(S).trim())),ne=new Set;for(let S of Y){if(!S)continue;let V=n?Pe(n(S)).trim():S;V&&ne.add(V)}let te=Eo(s,n);T.add("OEBPS/package.opf",me.encode(po(O,{...t,subjects:[...ne],description:te},R,K,!!z.data)));let H=await T.generate({compress:u,signal:p,onProgress:(S,V)=>r(S,V,"packingProgress")});return w(p),Ht(t.title+".epub",H,{signal:p,onHandoff:f}),{images:P.length,coverStatus:z.status,failedChapters:M,failedImages:v.length-P.length}}}var ja={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},_o={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function ei(e,t,n){let{trigger:r,triggerLabel:o,root:i,dialog:a,dialogTitle:s,form:l,fields:d,close:c,moreSettings:u,titleInput:p,authorInput:f,rangeHint:h,rangePreview:b,status:x,elapsed:A,from:U,to:k,scriptOption:C,engineOptions:M,enginePanel:E,idiomsOption:v,originalOption:y}=Fr(e),g,P,B,z,W=0,T=0,O,N=Z,R,q,G,K,F,Y,ne,te=l.querySelector(".esj-options"),H=l.querySelector(".esj-progress-area"),S=l.querySelector(".esj-progress-track"),V=S.closest(".esj-track-motion"),Q=l.querySelector(".esj-tip-motion"),J=l.querySelector("[data-cancel-download]"),le=l.querySelector("[data-return-download]"),$e=l.querySelector(".esj-tip"),Se=Hr($e,$e.querySelector("span"),()=>L),L,de=()=>"",Ee=Dt(()=>N.chapterConcurrency),ge=Wr(m=>{A.textContent!==m&&(A.textContent=m,A.hidden=A.parentElement.hidden=!m)},Vr);function dt(m){m.preventDefault(),m.returnValue=!0}function X(m,...j){return Ye[m][L==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,($,_)=>j[_])}function tr(){if(L=ye(),o.textContent!==X("download")&&(o.textContent=X("download")),r.lang=L,a.lang!==L){a.lang=L;for(let m of a.querySelectorAll("[data-text]"))m.textContent=X(m.dataset.text);for(let m of a.querySelectorAll("[data-aria]"))m.setAttribute("aria-label",X(m.dataset.aria));f.placeholder=X(f.dataset.placeholder),Se.render(),a.open&&(xt(),x.textContent=de())}}pe(tr);function re(m=()=>"",j=!1){de=m;let $=m();x.textContent!==$&&(x.textContent=$),x.toggleAttribute("data-error",j)}function wt(){let m=U.valueAsNumber,j=k.valueAsNumber;return!Number.isInteger(m)||!Number.isInteger(j)||m<1||m>j||j>g.chapters.length?null:{start:m,end:j}}function xt(){let m=g.chapters.length,j=wt(),_=j?.start===1&&j.end===m&&g.extras.length?X("extras",g.extras.length):"";if(h.textContent=X("range",m)+_,b.textContent="",!j)return;let he=g.chapters[j.start-1].title,ve=g.chapters[j.end-1].title;b.textContent=j.start===j.end?`「${he}」`:`「${he}」至「${ve}」`}function ut(m){y.dataset.text=m,y.textContent=X(m)}function rn({start:m,end:j},$){let _=new Set([m-1,Math.floor((m+j)/2)-1,j-1]);return ao(Array.from(_,he=>g.chapters[he]),Ee,$)}function nr(){We(!1);let m=T,j=wt();if(!j){ut("original");return}ut("originalPending"),O=setTimeout(async()=>{let $=K??(K=new AbortController);try{let _=await rn(j,$.signal);if(!a.open||m!==T||q)return;ut(_),or(_)&&an()}catch(_){if(!$.signal.aborted)throw _}},250)}function We(m=!0){clearTimeout(O),T++,m&&(K?.abort(),K=void 0)}function ui(m,j=!0){let $=g.chapters.length;U.max=k.max=String($||1),U.value=$?"1":"",k.value=$?String($):"",d.disabled=!$,p.value=B=z=m.title,f.value=m.author,P={...m,tags:j?m.tags:[],descriptionSource:j?m.synopsis:void 0},xt()}function rr(){let m=C.value!=="original",j=v.closest(".esj-idioms-motion"),$=m&&M.value==="opencc";(!m&&E.contains(i.activeElement)||!$&&j.contains(i.activeElement))&&C.focus(),fe(E,m),fe(j,$);for(let _ of M)_.disabled=!m||_.value==="fanhuaji";v.disabled=!$}function on({script:m,engine:j,idioms:$}){let _=C.value!==m||M.value!==j||v.checked!==$;return C.value=m,M.value=j,v.checked=$,rr(),_}function or(m){if(N.exportMode!=="auto"||R)return!1;let j=_o[m];return on(j&&j!==L?N:Z)}function ir(m){let j=M.value;return io(C.value,j,v.checked,X(j==="opencc"?"noOpenCC":"noConverter"),m)}function ar(m){F=!1,l.removeAttribute("data-original-pending");let j=!m||[...g.chapters,...g.extras].some($=>!m.chapters.has($.url));if(Y=j&&ne,m&&!Y){let $=P;g=qt(document,m.chapters),B===$.title&&p.value===z&&(p.value=B=z=m.book.title),f.value===$.author&&(f.value=m.book.author),P={...m.book,descriptionSource:m.book.synopsis},xt()}return Y?"originalRequired":j?"originalUnavailable":void 0}r.addEventListener("click",async()=>{if(a.open)return;let m=++W;if(await t,W!==m||a.open)return;tr(),ge.reset(),cr(),G?.abort(),We(),G=new AbortController;let j=G;g=qt(),l.reset(),R=!1,on(Z);let $=g.chapters.length;if(ne=n(),F=!!($&&(ne||Re()!=="0")),Y=!1,l.toggleAttribute("data-original-pending",F),ui(En(),!F),d.disabled=!0,re($?F?()=>X("loadingOriginal"):void 0:()=>X("noChapters"),!$),a.showModal(),i.activeElement!==s&&s.focus({preventScroll:!0}),!$)return;let _=F?jn(j.signal).catch(()=>null):null,he=await Oe();if(!(!a.open||j.signal.aborted)){if(N=he,on(N.exportMode==="override"?N:Z),d.disabled=!1,_){let ve=await _;if(!a.open||j.signal.aborted||q||!F)return;let se=ar(ve);if(d.disabled=Y,re(se?()=>X(se):void 0,Y),Y)return}C.value!=="original"&&an(),nr()}}),c.addEventListener("click",()=>a.close()),u.href=He(),u.addEventListener("click",m=>{if(q){m.preventDefault();return}!m.defaultPrevented&&m.button===0&&!m.ctrlKey&&!m.metaKey&&!m.shiftKey&&!m.altKey&&a.close()}),a.addEventListener("cancel",m=>{q&&m.preventDefault()}),a.addEventListener("close",()=>{a.open||(G?.abort(),G=void 0,W++,We(),ge.reset())});for(let m of[U,k])m.addEventListener("input",()=>{xt(),nr(),re()});for(let m of[p,f])m.addEventListener("input",()=>re());async function an(){rr();let m=++W,j=C.value!=="original"&&M.value==="opencc"&&!yr();re(j?()=>X("loadingOpenCC"):void 0);try{let $=await ir();if(!a.open||q||m!==W)return;p.value!==z&&(B=p.value),p.value=z=$?$(B):B,re()}catch($){a.open&&!q&&m===W&&re(()=>$.message,!0)}}l.addEventListener("change",m=>{["script","engine","idioms"].includes(m.target.name)&&(R=!0,an())});let sn,Ue,St;function cn(){if(Ue=void 0,!St)return;let{done:m,total:j,name:$}=St;re(()=>X($,m,j)),S.toggleAttribute("data-indeterminate",!j||!m),j?(S.style.setProperty("--esj-progress",m/j),S.setAttribute("aria-valuemax",j),S.setAttribute("aria-valuenow",m)):(S.removeAttribute("aria-valuemax"),S.removeAttribute("aria-valuenow"))}function sr(){cancelAnimationFrame(Ue),Ue=St=void 0}function ln(){S.toggleAttribute("data-paused",document.hidden||q?.controller.signal.aborted),!document.hidden&&(cancelAnimationFrame(Ue),cn())}function cr(){fe(te,!0),fe(H,!1),u.removeAttribute("tabindex"),re()}le.addEventListener("click",()=>{q||!H.hasAttribute("data-expanded")||(d.disabled=Y,ge.reset(),cr(),(d.disabled?s:l.querySelector('button[value="txt"]')).focus({preventScroll:!0}))});function dn(){!q||q.delivered||q.controller.signal.aborted||(sr(),J.disabled=!0,S.setAttribute("data-paused",""),Se.stop(),fe(Q,!1),re(()=>X("cancellingDownload")),We(),q.controller.abort())}J.addEventListener("click",dn),l.addEventListener("submit",async m=>{if(m.preventDefault(),q||d.disabled||!g.chapters.length)return;let j=p.value,$=j===z&&B===P.title,_=(j===z?B:j).trim();if(!_){re(()=>X("missingTitle"),!0),p.focus();return}let he=wt();if(!he){re(()=>X("invalidRange",g.chapters.length),!0);return}let ve={controller:new AbortController,delivered:!1};q=ve;let{signal:se}=ve.controller,pt=m.submitter?.value==="txt",pi=L,fi=N.exportMode==="auto"&&!R,Xe=(je,Ge,ze="chapterProgress")=>{if(q!==ve||se.aborted||ve.delivered)return;let Et=sn!==ze;sn=ze,St={done:je,total:Ge,name:ze},Et||document.hidden||Ge&&je===Ge?(cancelAnimationFrame(Ue),cn()):Ue===void 0&&(Ue=requestAnimationFrame(cn))},lr=()=>{ve.delivered=!0,J.disabled=!0};ge.start(),W++,We(!1),c.disabled=d.disabled=!0,u.setAttribute("tabindex","-1"),J.disabled=J.hidden=!1,le.hidden=!0,fe(te,!1),fe(H,!0),fe(V,!0),fe(Q,!0),J.focus({preventScroll:!0}),ln(),sn=void 0,Se.start(),Xe(0,0,"preparing"),document.addEventListener("visibilitychange",ln),window.addEventListener("beforeunload",dt),window.addEventListener("pagehide",dn);try{if(F){Xe(0,0,"loadingOriginal");let fn=jn(se);G?.abort();let gi=await fn;w(se);let vi=ar(gi);if(Y){re(()=>X(vi),!0);return}if(!wt())throw new Error(X("invalidRange",g.chapters.length))}let je;fi&&(Xe(0,0,"detectingPreferences"),je=await rn(he,se),ut(je),or(je)),Xe(0,0,"preparing");let Ge=C.value,ze=await ir(se);w(se);let Et=$?B.trim():_,un={title:ze?ze(Et):Et,author:f.value.trim(),language:ja[Ge]},{selection:dr,chapterCount:hi,extraCount:mi}=Zr(g,he,pt?"txt":"epub"),pn=!pt&&Ge==="original"?Promise.resolve(je??rn(he,se)).then(fn=>_o[fn]??pi):un.language;typeof pn!="string"&&pn.catch(()=>{});let Je=pt?await co(dr,un,hi,mi,ze,Xe,Ee,{signal:se,onHandoff:lr}):await Qo(dr,{...un,source:P.source},ze,Xe,{contentsLanguage:pn,embedContents:N.embedContents,compress:N.compressEpub,synopsis:N.embedSynopsis?P.synopsis:null,descriptionSource:P.descriptionSource,tags:N.embedTags?P.tags:[],runChapterTask:Ee,imageConcurrency:N.imageConcurrency,signal:se,onHandoff:lr});w(se),re(()=>[pt?X("doneTxt"):X("doneEpub",Je.images),!pt&&X(Je.coverStatus),Je.failedChapters&&X("failedChapters",Je.failedChapters),Je.failedImages&&X("failedImages",Je.failedImages)].filter(Boolean).join(" "))}catch(je){se.aborted?re(()=>X("cancelledDownload")):re(()=>X("exportError",je.message),!0)}finally{We(),y.dataset.text==="originalPending"&&ut("original"),ve.controller.abort(),sr(),Se.stop(),S.setAttribute("data-paused",""),fe(V,!1),fe(Q,!1),J.hidden=!0,le.hidden=c.disabled=!1,window.removeEventListener("beforeunload",dt),window.removeEventListener("pagehide",dn),document.removeEventListener("visibilitychange",ln),ge.stop(),q=void 0,le.focus({preventScroll:!0})}})}var ti=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",Rt].join(","),ni=/\p{Script=Han}/u;function ri(e,t){return rt(e,t?`${ti}, .forum-content`:ti)}async function oi(e,t){let[n,r]=await Promise.all([tt(),Fe()]);t||(t=oe(n.querySelector(".forum-content")));let o=e==="1"?[r.simplified]:e==="2"?[r.traditional]:Object.values(r),i=new Map;for(let a of ri(n.body,t)){let s=a.map(c=>c.data);if(!s.some(c=>ni.test(c)))continue;let l=JSON.stringify(s),d=o.map(c=>s.map(u=>Array.from(u,p=>c.get(p)??p).join("")));for(let c of[l,...d.map(u=>JSON.stringify(u))])i.has(c)?JSON.stringify(i.get(c))!==l&&i.set(c,null):i.set(c,s)}return{sources:i,preserveChapter:t}}function ii(e,t,n,r,o){let i=[];for(let a of ri(e,r)){let s=a.map(c=>c.data);if(!s.some(c=>ni.test(c)))continue;let l=o?s:n?.get(JSON.stringify(s));if(!l)continue;let d=On(l,t);for(let[c,u]of a.entries())u.data!==d[c]&&i.push({node:u,before:u.data,after:d[c]})}return i}var Kn=".offcanvas-wrapper .forum-content",Yn=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Qn(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function _n(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function Ca(){let e=Qn();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${Yn}`)].some(t=>_n(t,e)))}function ka(e,t,n){let r=n?t.cloneNode(!0):t;n&&ot(r,n);let o=rt(e),i=rt(r);if(o.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[s,l]of o.entries()){let d=i[s];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[c,u]of l.entries()){let p=d[c];if(u.parentElement.localName!==p.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==p.data&&a.push({node:u,before:u.data,after:p.data})}}return a}function ai(e,t,n){let r=Z,o=0,i=!1,a=!1,s,l,d,c=0,u=[],p,f;function h(){for(let{node:E,before:v,after:y}of u)E.data===y&&(E.data=v);u=[]}function b(){return l||(l=Re()==="0"?Promise.resolve(s.cloneNode(!0)):tt().then(E=>{let v=E.querySelector(Kn);if(!v||v.querySelector("#oops"))throw new Error("Original chapter unavailable");return v}).catch(E=>{throw l=void 0,E})),l}function x(){let{readingScope:E,readingScript:v,readingIdioms:y}=r;if(E!=="site"){p=f=void 0,e.setConverter(void 0);return}let g=`${v}:${y}`;if(p===g)return;p=g;let P=f=Be(v,y);P.then(B=>{P===f&&e.setConverter(B)},()=>{P===f&&(p=f=void 0,e.setConverter(void 0))})}function A(){if(i||!a||r.readingScope!=="chapter"||r.readingMode!=="override")return;let E=document.querySelector(Kn);E&&!E.querySelector("#oops")&&!oe(E)&&De().catch(()=>{})}async function U(){let{readingScope:E,readingMode:v,readingScript:y,readingIdioms:g}=r,P=Re(),B=E!=="default"&&oe(s),z=`${E}:${v}:${y}:${P}:${g}:${B}`;if(d===z)return;d=z;let W=++c;if(h(),!(E==="default"||E==="chapter"&&(!s?.isConnected||B)))try{if(E==="site"){let T=P==="0",[O,N]=await Promise.all([f??Be(y,g),T?void 0:oi(P,B)]);if(W!==c)return;u=ii(document.body,O,N?.sources,B||N?.preserveChapter||oe(s),T),T&&u.length&&location.pathname.startsWith("/detail/")&&Jr()}else{let T=s,O,N;if(v==="auto"){let R;if([O,R]=await Promise.all([b(),Fe().catch(()=>{})]),W!==c||!R||oe(O)||oe(T))return;let q=zn(O.textContent,R);if(q!=="originalSimplified"&&q!=="originalTraditional")return;(q==="originalSimplified"?"simplified":"traditional")!==y&&(N=await Be(y,g))}else[O,N]=await Promise.all([b(),Be(y,g)]);if(W!==c||!T.isConnected||oe(O)||oe(T))return;u=ka(T,O,N)}for(let{node:T,after:O}of u)T.data=O}catch(T){if(W!==c)return;d=void 0,console.warn("ESJ Helper: online reading conversion unavailable",T)}}function k(E){r=E,t?.(r.readingScope),x(),M()}async function C(E=Oe()){let v=++o,y=await E;v===o&&k(y)}function M(){if(!i){A();return}let v=r.readingScope==="site"||r.readingScope==="chapter"&&(a||Ca())?document.querySelector(Kn):null,y=v?.querySelector("#oops")?null:v;y!==s&&(s=y,l=void 0,d=void 0),U()}return document.addEventListener("click",E=>{!E.target.closest?.(".customizer-text-switch > .trans[data-encode]")||r.readingScope==="default"||(c++,d=void 0,h(),setTimeout(()=>{x(),M()},0))},!0),pe(M),$r(E=>{o++,k(E)}),window.addEventListener("pageshow",E=>{E.persisted&&C()}),document.addEventListener("visibilitychange",()=>{document.hidden||C()}),C(n),{hasSiteConversion:()=>r.readingScope==="site"&&u.length>0,confirmChapter(){a=!0,M()},refreshStructure:M,start(){i=!0,M()}}}function si(){let e=document.title,t=e,n,r,o,i;function a(){if(document.title!==t&&(e=document.title),n===void 0&&r&&o!==e){o=e,i=e;try{i=r(e)}catch{}}t=n??(r?i:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(s){n=s,a()},setConverter(s){if(r===s){document.title!==t&&a();return}r=s,o=void 0,a()}}}var Ta=2e3,er=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Aa=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],Ma=Aa.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),nn=`a:is(${Ma.join(",")}, [href^="mqqapi:" i])`,ci="esj-community-wrapper";function li(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(ci,!!n.firstElementChild?.matches(`${nn}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function di(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${er} > :is(.discord, .qq, .${ci}, ${nn}),
    ${er} > * > ${nn}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${er} > :has(> ${nn}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:s}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",s)}let n=Pr();t(n);let r=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(Z),Math.min(Ta,n.expiresAt-Date.now())):void 0,o=0;async function i(){let a=++o,s=await Oe();return a===o&&(clearTimeout(r),t(s)),s}return zr(a=>{o++,clearTimeout(r),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&i()}),document.addEventListener("visibilitychange",()=>{document.hidden||i()}),i()}function La(e){if(!jr()){e?.();return}let t=di();Rr(),Sr();let n=gr(),r=si(),o=location.pathname.startsWith("/detail/"),i=Qn(),a=new Promise(wr),s,l,d,c,u="default",p,f=ai(r,x=>{u=x,d?.setReadingScope(x)},t);function h(){!s||!l||(d=Cr(n,s,l),d.setReadingScope(u),c&&d.attachReadingHint(c))}function b(x){ke(x,[[".customizer-body",A=>{s=A,h()}],[".customizer-toggle",A=>{l=A,h()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",A=>{c=A.parentElement,pr(c),d?.attachReadingHint(c)}]])}ft(()=>document.body,x=>{let A=Er(x),U=[[".customizer",b],[".navbar .toolbar .tools",li],["body > .offcanvas-wrapper",k=>{if(o||i){let M=o?".book-detail":`${Yn}[href*="${i}"]`;ke(k,[[M,E=>{(o||_n(E,i))&&(k.classList.add("esj-novel-comments"),o||f.confirmChapter())}]]),i&&ke(k,[[".forum-content",f.refreshStructure]])}let C;try{C=Dr(n,r,k,A),ke(k,[[".site-footer .footer-copyright",C]])}catch(M){console.warn("ESJ Helper: settings page unavailable",M)}finally{e?.(!!C)}}]];o&&U.push([".book-detail .sp-buttons",k=>{p=k,ei(k,a,f.hasSiteConversion),t.then(({exportMode:C,engine:M,script:E})=>{C==="override"&&M==="opencc"&&E!=="original"&&De().catch(()=>{})})}]),ke(x,U),a.then(()=>{fr(),d?.finishLayout();let k=document.getElementById("esj-download-trigger");k?.nextElementSibling&&p.append(k),f.start()})})}if(window.self===window.top){let e=Ur();ft(()=>document.head,()=>{try{La(e)}catch(t){throw e?.(),t}})}})();
})();
