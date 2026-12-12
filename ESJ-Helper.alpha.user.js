// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.6.2-alpha.1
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
(()=>{var Tt,jt=!1,gr=new Set;function Ai(){if(!jt||!Tt)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(l=>l.startsWith(t)),o=n[r]?.slice(t.length),i=o==="2"?"1":o==="1"?"2":void 0;if(!i||r>0&&De()===i){jt=!1;return}let a=Tt.querySelector(`.trans[data-encode="${i}"]`);if(!a)return;jt=!1;let s=new MouseEvent("click",{bubbles:!0,cancelable:!0});s.preventDefault(),a.dispatchEvent(s)}function kt(){Ai();for(let e of gr)e()}function vr(e){Tt=e,new MutationObserver(kt).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),kt()}function yr(){jt=!0,window.addEventListener("pageshow",kt),kt()}function De(){return Tt?.querySelector(".trans.active[data-encode]")?.dataset.encode}function be(){let e=De();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function fe(e){gr.add(e),e()}function w(e){if(e?.aborted)throw e.reason??new DOMException("Aborted","AbortError")}function hn(e,t){return t?new Promise((n,r)=>{function o(){t.removeEventListener("abort",o);try{w(t)}catch(a){r(a)}}function i(a){return s=>{t.removeEventListener("abort",o),t.aborted?o():a(s)}}Promise.resolve(e).then(i(n),i(r)),t.aborted?o():t.addEventListener("abort",o,{once:!0})}):e}function Ye(e,t){let n;return async r=>{if(w(r),!n){let i=new AbortController,a={controller:i,readers:0,settled:!1};a.promise=Promise.resolve().then(()=>e(i.signal)).then(s=>(a.settled=!0,s),s=>{throw a.settled=!0,n===a&&(n=void 0),s}),n=a}let o=n;o.readers++;try{return await hn(o.promise,r)}finally{!--o.readers&&!o.settled&&(n===o&&(n=void 0),t?.(),o.controller.abort())}}}var At=2e4,_e=6e3;function Mt(e,t){return new Promise((n,r)=>{w(t);let o=setTimeout(()=>{t?.removeEventListener("abort",i),n()},e);function i(){clearTimeout(o);try{w(t)}catch(a){r(a)}}t?.addEventListener("abort",i,{once:!0})})}async function ue(e,t,n,r){let o=t?.signal;w(o);let i=new AbortController,a=()=>i.abort();o?.addEventListener("abort",a,{once:!0});let s=setTimeout(()=>i.abort(),n);try{let l=await fetch(e,{...t,signal:i.signal});if(!l.ok)throw Object.assign(new Error("HTTP "+l.status),{status:l.status,url:l.url});let d=await r(l);return w(o),d}catch(l){throw w(o),i.signal.aborted?new Error("请求超时"):l}finally{clearTimeout(s),o?.removeEventListener("abort",a)}}function mn(e,t,n){let r=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return r?new Promise((o,i)=>{w(n);let a,s=!1,l=setTimeout(()=>{c(new Error("图片请求超时")),u()},t);function d(h,m){s||(s=!0,clearTimeout(l),n?.removeEventListener("abort",f),h(m))}function c(h){d(i,h)}function u(){try{a?.abort?.()}catch{}}function f(){try{w(n)}catch(h){c(h)}u()}n?.addEventListener("abort",f,{once:!0});function p(h){if(s)return;if(h.status<200||h.status>=300){c(new Error("图片请求失败：HTTP "+h.status));return}let m=h.response,b=m?.type?.split(";")[0].trim();if(!m?.size||b&&!b.startsWith("image/")&&b!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}d(o,m)}try{a=r({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:p,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof a?.then=="function"&&a.then(p,c),n?.aborted&&u()}catch(h){c(h)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var Ce="2.6.2-alpha.1",Mi="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",wr="esj-helper-release-check",Li=360*60*1e3,Pi=900*1e3;function gn(e,t){let n=a=>{let s=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!s)throw new Error("Invalid script version");let l=s[4]==="alpha"?0:s[4]==="beta"?1:2;return[Number(s[1]),Number(s[2]),Number(s[3]),l,Number(s[5]??0)]},r=n(e),o=n(t),i=r.findIndex((a,s)=>a!==o[s]);return i===-1?0:Math.sign(r[i]-o[i])}function br(){try{let e=JSON.parse(localStorage.getItem(wr));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&gn(Ce,e.version),e}catch{}return{version:null,nextCheck:0}}function xr(){let e=br(),t,n=new Set;function r(){for(let d of n)d()}function o(d,c){e={version:d,nextCheck:Date.now()+c},r();try{localStorage.setItem(wr,JSON.stringify(e))}catch{}}async function i(){let d=await ue(Mi,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},_e,f=>f.text()),c=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=gn(Ce,c);return{version:c,comparison:u}}function a(){return t||(t=i().then(d=>(o(d.version,Li),d),d=>{throw o(e.version,Pi),d}).finally(()=>{t=void 0})),t}function s(){let d=br();d.nextCheck>e.nextCheck&&(e=d),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&gn(Ce,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:s,hasUpdate:l,subscribe:d=>n.add(d)}}var Ii="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",$i="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN",Oi=12e3,vn=new Map,Sr,yn;function zi(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:o,input:i}=t.dataset,a=r+":"+o;n.has(a)||n.set(a,e.Converter({from:r,to:o})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function Ni(){let e=document.createElement("script");if(e.textContent=`(${zi.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function Be(){return yn||(yn=new Promise((e,t)=>{let n=document.createElement("script"),r=(i,a)=>{clearTimeout(o),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},o=setTimeout(()=>r(new Error("OpenCC load timed out")),Oi);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:Ni())}catch(i){r(i)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=$i;try{n.src=Ii,document.head.appendChild(n)}catch(i){r(i)}}).then(e=>(Sr=e,e)).catch(e=>{throw yn=void 0,e})),yn}async function Fe(e,t,n){let r=await hn(Be(),n);w(n);let o=e+":"+t;if(!vn.has(o)){let i=t?"twp":"tw",a=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};vn.set(o,r.Converter(a))}return vn.get(o)}function Er(){return!!Sr}var Qe={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],elapsedLabel:["已用時","已用时"],cancelDownload:["取消下載","取消下载"],cancellingDownload:["正在取消…","正在取消…"],cancelledDownload:["下載已取消","下载已取消"],returnDownload:["返回下載設定","返回下载设置"],writingTxt:["正在產生 TXT…","正在生成 TXT…"],elapsedTime:["匯出耗時","导出耗时"],chapterProgress:["正在下載章節 {0} / {1}","正在下载章节 {0} / {1}"],images:["正在下載插圖 {0} / {1}","正在下载插图 {0} / {1}"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],packingProgress:["正在打包 EPUB（{0} / {1}）","正在打包 EPUB（{0} / {1}）"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function ht(e,t){let n=e();if(n){t(n);return}let r=new MutationObserver(()=>{let i=e();i&&(r.disconnect(),t(i))}),o=document.documentElement;r.observe(o||document,{childList:!0,subtree:!o})}function jr(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var Cr=5e3;function je(e,t){let n=new Map(t),r,o=new MutationObserver(c=>{for(let{addedNodes:u}of c)for(let f of u)if(!(f.nodeType!==Node.ELEMENT_NODE||!e.contains(f))&&(a(p=>f.matches(p)?f:f.querySelector(p)),!n.size))return});function i(){o.disconnect(),clearTimeout(r)}function a(c){for(let[u,f]of n){let p=c(u);p&&(n.delete(u),f(p))}n.size||(i(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",i))}function s(){a(c=>e.querySelector(c))}function l(){clearTimeout(r),s(),n.size&&(r=setTimeout(i,Cr))}function d(c){c.persisted&&(o.observe(e,{childList:!0,subtree:!0}),l())}s(),n.size&&(o.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",i),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):r=setTimeout(i,Cr))}var mt="esj-helper-compact-nav",et="#esj-helper-settings-view";function He(){return new URL(et,location.href).href}function bn(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function Lt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function kr(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${mt} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${mt} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function Tr(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function qi(e,t,n){let r=e.closest(".navbar"),o=t.closest(".site-branding"),i;function a(){let{width:d,left:c,right:u}=e.getBoundingClientRect();if(!d){r.classList.remove(mt);return}let f=r.classList.contains(mt)?t.getBoundingClientRect().width:0,p=-1/0;for(let m of o.querySelectorAll(".site-logo, .offcanvas-toggle")){if(m===t)continue;let b=Tr(m);if(!b)continue;let C=m.parentElement===t.parentElement&&t.compareDocumentPosition(m)&Node.DOCUMENT_POSITION_FOLLOWING;p=Math.max(p,b.right-(C?f:0))}let h=1/0;for(let m of n.children){let b=Tr(m);b&&(h=Math.min(h,b.left))}r.classList.toggle(mt,c<p+8||u>h-8)}function s(){i===void 0&&(i=requestAnimationFrame(()=>{i=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(s);for(let c of[r,o,e,n])d.observe(c)}let l=new MutationObserver(s);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",s),window.addEventListener("orientationchange",s),window.addEventListener("pageshow",s),a()}function Ar(e){let t=[],n,r=!1,o,i;function a({link:c,label:u}){c.lang=n;let f=bn(n);u.textContent!==f&&(u.textContent=f)}function s({menu:c,item:u,link:f,activeItems:p}){if(u.classList.toggle("active",r),r){for(let h of c.querySelectorAll(":scope > li.active"))h!==u&&(p.add(h),h.classList.remove("active"));f.setAttribute("aria-current","page")}else{for(let h of p)h.classList.add("active");p.clear(),f.removeAttribute("aria-current")}}function l(c,u){function f(){[...c.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(j=>j.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}f();let p=document.createElement("li"),h=document.createElement("a"),m=document.createElement("span");h.href=He(),h.className="esj-helper-settings-link",u?(m.append(h),p.append(m),h.addEventListener("click",Lt)):(h.append(m),p.append(h));let b={menu:c,item:p,link:h,label:u?h:m,activeItems:new Set};t.push(b),a(b),c.append(p),s(b),new MutationObserver(()=>{p.parentElement===c&&(c.lastElementChild!==p&&(c.append(p),f()),r&&s(b))}).observe(c,{childList:!0})}function d(){if(!i||!o)return;let c,u;function f(){c&&u&&qi(o,c,u)}je(o.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',p=>{c=p,f()}],[".toolbar .tools",p=>{u=p,f()}]])}return fe(()=>{n=be();for(let c of t)a(c)}),je(e,[["#mobile-menu .offcanvas-menu > ul.menu",c=>{i=c,l(c,!0),d()}],[".navbar .site-menu > ul",c=>{o=c,l(c,!1),d()}]]),c=>{r=c;for(let u of t)s(u)}}var Pt=["正在檢查更新…","正在检查更新…"];function It(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function $t(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var tt='"Maven Pro", Helvetica, Arial, sans-serif';function Mr(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${tt} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function Lr(e,t,n){let r=document.createElement("span");r.className="esj-helper-update-dot",r.hidden=!0,r.setAttribute("role","img"),r.setAttribute("aria-label","有新版本"),n.appendChild(r);let o=document.createElement("style");o.textContent=`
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
    `,document.head.appendChild(o),t.classList.add("esj-helper-customizer");let i=document.createElement("p");i.className="esj-customizer-reading-hint",i.hidden=!0;let a=document.createElement("span");a.style.fontFamily=tt,i.attachShadow({mode:"open"}).append(a);let s=document.createElement("div");s.id="esj-helper-settings";let l=s.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${tt}; }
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
      </p>`,t.appendChild(s);let d=l.getElementById("diagnostics"),c=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=He();let f=c.querySelector(".update-label"),p=c.querySelector(".update-action-dot"),h=l.querySelector(".result"),m=h.querySelector("span"),b=h.querySelector("a"),C=[d,c],P,j=!1;e.subscribe(E);function E(){let x=e.hasUpdate(),y=s.lang==="zh-Hans",g=y?"检查更新":"檢查更新",T=y?"[发现新版本]":"[發現新版本]";f.textContent=x?g+T:g,r.hidden=p.hidden=!x}function M(){let x=be(),y=x==="zh-Hans";s.lang=i.lang=x,d.textContent=y?"诊断":"診斷",u.textContent=Qe.moreSettings[Number(y)],a.textContent=y?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",E(),P&&(m.textContent=P(y)),b.href=It(y),b.hidden=!j}async function U(x,y){j=!1,P=x,C.forEach(g=>{g.disabled=!0}),h.hidden=!1,M();try{P=await y()}finally{M(),C.forEach(g=>{g.disabled=!1})}}return d.addEventListener("click",()=>U(x=>x?"正在诊断…":"正在診斷…",async()=>{let x=await Be().then(()=>!0,()=>!1);return y=>y?`网页注入已加载
OpenCC依赖库${x?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${x?"已載入":"載入失敗"}`})),c.addEventListener("click",()=>U(x=>Pt[Number(x)],async()=>{let{message:x,available:y}=await $t(e);return j=y===!0,g=>x[Number(g)]})),fe(M),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(x){x.after(i)},setReadingScope(x){i.hidden=x==="default"},finishLayout(){s.nextElementSibling&&t.append(s)}}}var nt="esj-helper-preferences",wn="esj-helper-early-styles";var vt={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},Z=Object.freeze({embedSynopsis:!0,embedContents:!0,embedTags:!0,compressEpub:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:vt.chapterConcurrency[1],imageConcurrency:vt.imageConcurrency[1]});function Ri(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(nt,null),write:e=>GM.setValue(nt,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(nt,null),write:e=>GM_setValue(nt,e)}}var Te=Ri(),Ot=new EventTarget,$r=!!Te,zt,Pr=Promise.resolve();function Or(e){let t=Pr.then(e);return Pr=t.catch(()=>{}),t}function Ir(e,t){let n=Z[t];return!Number.isInteger(e)||e<1||e>6?n:vt[t].reduce((r,o)=>Math.abs(o-e)<Math.abs(r-e)?o:r,n)}function zr(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,embedTags:t.embedTags!==!1,compressEpub:t.compressEpub!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:Z.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:Z.script,engine:t.engine==="opencc"?"opencc":Z.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:Z.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:Z.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Ir(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Ir(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function xn(){try{return zr(localStorage.getItem(nt))}catch{return null}}function gt(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function Nr(){if(!Te)return gt(xn()??Z);try{let e=JSON.parse(localStorage.getItem(wn)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...gt(e),expiresAt:e.expiresAt}}catch{}return gt(Z)}function Nt(e){if(Te)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(wn,JSON.stringify({...gt(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(wn)}catch{}}function Ne(){return Or(async()=>{if(zt)return zt;if(Te)try{let e=zr(await Te.read()),t=e?null:xn();t&&await Te.write(JSON.stringify(t));let n=e??t??Z;return Nt(n),n}catch{Nt()}return xn()??Z})}function qr(e){return Ot.dispatchEvent(new CustomEvent("early-styles",{detail:gt(e)})),Ot.dispatchEvent(new CustomEvent("change",{detail:e})),Or(async()=>{try{let t=JSON.stringify(e);return Te?await Te.write(t):localStorage.setItem(nt,t),zt=void 0,Nt(e),Te?"shared":"local"}catch{return zt=e,Nt(),"temporary"}})}function Rr(e){Ot.addEventListener("change",t=>e(t.detail))}function Ur(e){Ot.addEventListener("early-styles",t=>e(t.detail))}var qe={...Qe,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],embedTags:["嵌入作品標籤","嵌入作品标签"],tagsHint:["將網站的作品標籤寫入 EPUB 中繼資料","将网站的作品标签写入 EPUB 元数据"],compressEpub:["EPUB 無損壓縮","EPUB 无损压缩"],compressHint:["在不降低內容品質的情況下縮小檔案體積","在不降低内容质量的情况下减小文件体积"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Sn(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function Dr(e){return vt[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function Br(e,t){e.innerHTML=`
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
              <select class="form-control" name="chapterConcurrency">${Dr("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${Dr("imageConcurrency")}</select>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${$r?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:o,embedTags:i,compressEpub:a,exportMode:s,script:l,engine:d,idioms:c}=n.elements,u=e.querySelector("#esj-reading-preferences"),{hideComments:f,hideSocialIcons:p,readingScope:h,readingMode:m,readingScript:b,readingIdioms:C}=u.elements,P=e.querySelector("#esj-network-preferences"),{chapterConcurrency:j,imageConcurrency:E}=P.elements,M=e.querySelectorAll("[data-preference-fields]"),U=n.querySelector("#esj-export-mode-hint"),x=n.querySelector("[data-option-group]"),y=u.querySelector("#esj-reading-mode-hint"),g=u.querySelector("#esj-reading-scope-hint"),T=u.querySelector("[data-reading-modes]"),D=u.querySelector("[data-reading-options]"),$=n.querySelector("[data-save-status]"),B=e.querySelector("[data-reset-status]"),S=e.querySelector("[data-reset-preferences]"),O=e.querySelector(".esj-reset-dialog"),L=e.querySelector("[data-check-updates]"),I=e.querySelector("[data-update-result]"),N=e.querySelector("[data-update-status]"),F=e.querySelector("[data-update-link]"),W=0,X,K,re=0,te=0,G;function k(){let q=l.value==="original";x.disabled=s.value==="default",d.disabled=q,c.closest("[data-idioms-row]").hidden=d.value!=="opencc"||q,U.textContent=qe[s.value+"Hint"][W],T.hidden=h.value!=="chapter",D.hidden=h.value==="default",g.textContent=qe[h.value+"ScopeHint"][W],y.textContent=qe[m.value==="override"?"readingOverrideHint":"readingAutoHint"][W]}function V(){$.textContent=qe[X]?.[W]??"",B.textContent=qe[K]?.[W]??""}async function Q(q,ee=!1){let Ie=++te;X=K=void 0,V();let $e=await qr(q);if(Ie!==te)return;let Oe=$e==="temporary"?"saveFailed":$e==="local"?"saveLocal":void 0;ee?K=$e==="shared"?"resetDone":$e==="local"?"resetLocal":Oe:X=Oe,V()}function ne(q){$.textContent="",$=q.currentTarget.querySelector("[data-save-status]"),Q({embedSynopsis:r.checked,embedContents:o.checked,embedTags:i.checked,compressEpub:a.checked,exportMode:s.value,script:l.value,engine:d.value,idioms:c.checked,hideComments:f.checked,hideSocialIcons:p.checked,readingScope:h.value,readingMode:m.value,readingScript:b.value,readingIdioms:C.checked,chapterConcurrency:Number(j.value),imageConcurrency:Number(E.value)}),k()}n.addEventListener("change",ne),u.addEventListener("change",ne),P.addEventListener("change",ne);function oe(){N.textContent=G?.message[W]?.replace(/。/g,"")??"",F.href=It(W===1),F.hidden=G?.available!==!0,I.hidden=!G}L.addEventListener("click",async()=>{L.disabled=!0,G={message:Pt},oe(),G=await $t(t),L.disabled=!1,oe()});function ve(q){r.checked=q.embedSynopsis,o.checked=q.embedContents,i.checked=q.embedTags,a.checked=q.compressEpub,s.value=q.exportMode,l.value=q.script,d.value=q.engine,c.checked=q.idioms,f.checked=q.hideComments,p.checked=q.hideSocialIcons,h.value=q.readingScope,m.value=q.readingMode,b.value=q.readingScript,C.checked=q.readingIdioms,j.value=q.chapterConcurrency,E.value=q.imageConcurrency,k()}S.addEventListener("click",()=>{O.showModal()}),O.addEventListener("submit",q=>{q.preventDefault(),O.open&&(O.close(),q.submitter?.value==="reset"&&(ve(Z),Q(Z,!0)))});async function Xe(){let q=++re;S.disabled=!0;for(let Ie of M)Ie.disabled=!0;let ee=await Ne();if(q===re){ve(ee),S.disabled=!1;for(let Ie of M)Ie.disabled=!1}}return fe(()=>{W=be()==="zh-Hans"?1:0;for(let q of e.querySelectorAll("[data-label]"))q.textContent=qe[q.dataset.label][W];for(let q of[j,E]){let ee=q.options[1];ee.textContent=`${ee.value}（${qe.defaultMode[W]}）`}x.setAttribute("aria-label",qe.exportPreferences[W]),k(),V(),oe()}),{loadPreferences:Xe,closeResetDialog:()=>O.close()}}var z="esj-helper-settings-page",ke="esj-helper-settings-open",qt="esj-helper-settings-route-style",Fr=`
    :root.${ke} body > .offcanvas-wrapper > :not(#${z}),
    :root.${ke} body > .navbar > .customizer,
    :root.${ke} body > .navbar > .customizer-backdrop,
    :root.${ke} body > .scroll-to-top-btn,
    :root.${ke} body > .scroll-to-end-btn { display: none !important; }
`;function Hr(){if(location.hash!==et)return;let e,t,n=!0;function r(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(ke),window.removeEventListener("hashchange",i),window.removeEventListener("pagehide",o))}function o(){r()}function i(){location.hash!==et&&o()}return ht(()=>document.documentElement,a=>{if(!n||location.hash!==et||document.getElementById(qt))return;let s=document.createElement("style");s.id=qt,s.textContent=Fr,(document.head||a).append(s),e=a,e.classList.add(ke),t=setTimeout(o,4e3),window.addEventListener("hashchange",i),window.addEventListener("pagehide",o)}),r}function Wr(){let e=document.createElement("style"),t=!document.getElementById(qt);t&&(e.id=qt),e.textContent=`${t?Fr:""}
    #${z}[hidden],
    #${z} [hidden] { display: none !important; }

    #${z} .page-title { margin-bottom: 32px; }
    #${z} .esj-settings-panels { max-width: 830px; }
    #${z} .esj-settings-card + .esj-settings-card { margin-top: 16px; }
    #${z} .card-body { padding: 1rem 1.25rem; }
    #${z} .esj-settings-card fieldset { min-width: 0; }
    #${z} .esj-setting-options:disabled { color: #677580; }
    #${z} .esj-setting-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0;
    }
    #${z} .esj-embed-row { align-items: flex-end; }
    #${z} .esj-reset-footer,
    #${z} .esj-reset-dialog form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
    #${z} .esj-reset-dialog form { justify-content: flex-end; }
    #${z} .esj-reset-footer .btn,
    #${z} .esj-reset-dialog .btn { margin: 0; }
    #${z} .esj-reset-dialog:not([open]) { display: none; }
    #${z} .esj-reset-dialog {
      position: fixed; inset: 0; width: min(420px, calc(100% - 32px)); max-height: calc(100% - 32px);
      height: fit-content; padding: 0; margin: auto; overflow: auto;
    }
    #${z} .esj-reset-dialog::backdrop { background-color: rgb(0 0 0 / 32%); }
    #${z} .esj-setting-row small { display: block; color: #677580; }
    #${z} .esj-setting-row .form-control { width: min(58%, 17rem); min-width: 0; margin: 0; }
    #${z} .esj-setting-row .btn { flex-shrink: 0; margin: 0; }
    #${z} .esj-embed-options { padding-bottom: 16px; margin-bottom: 12px; border-bottom: 1px solid #e1e7ec; }
    #${z} :is(.esj-export-choices, .esj-reading-choices) legend { width: auto; margin-bottom: 6px; font-size: 1rem; font-weight: 600; }
    #${z} .esj-reading-details { margin-top: 12px; }
    #${z} .esj-setting-options { display: grid; gap: 10px; }
    #${z} .esj-setting-modes { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    #${z} .esj-setting-modes label { display: flex; align-items: center; gap: 6px; margin: 0; }
    #${z} .esj-setting-modes input {
      -webkit-appearance: none; appearance: none; box-sizing: border-box; flex: 0 0 16px;
      width: 16px; height: 16px; margin: 0; padding: 3px; border: 1px solid #75838e; border-radius: 50%;
      background-color: transparent; background-clip: content-box;
    }
    #${z} .esj-setting-modes input:checked { border-color: #087dab; background-color: #087dab; }
    #${z} .esj-setting-modes input:disabled { opacity: .45; }
    #${z} .esj-setting-modes input:disabled:checked { border-color: #75838e; background-color: #75838e; }
    #${z} .esj-setting-modes input:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${z} .esj-setting-hint { margin: 6px 0 12px; color: #677580; font-size: .875rem; }
    #${z} .esj-setting-hint:empty { display: none; }
    #${z} [data-update-result] { margin-bottom: 0; }
    #${z} [data-update-link] { margin-inline-start: .5em; }
    #${z} .esj-setting-switch {
      -webkit-appearance: none; appearance: none; position: relative; flex: 0 0 38px;
      width: 38px; height: 22px; margin: 0; background: #75838e; border: 0; border-radius: 11px; cursor: pointer;
    }
    #${z} .esj-setting-switch::before {
      position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      background: #fff; border-radius: 50%; content: '';
    }
    #${z} .esj-setting-switch:checked { background: #087dab; }
    #${z} .esj-setting-switch:checked::before { transform: translateX(16px); }
    #${z} .esj-setting-switch:focus-visible { outline: 2px solid #087dab; outline-offset: 2px; }
    #${z} .esj-setting-switch:disabled { opacity: .55; cursor: default; }
    .site-footer .footer-copyright .esj-footer-settings-link { color: inherit; font: inherit; text-decoration: none; }
    .site-footer .footer-copyright .esj-footer-settings-link:hover { text-decoration: underline; }
  `,document.head.append(e)}function Vr(e,t,n,r){let o=document.createElement("main");o.id=z,o.hidden=!0,o.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,o.setAttribute("aria-labelledby","esj-helper-settings-title");let i=o.querySelector("h1"),{loadPreferences:a,closeResetDialog:s}=Br(o.querySelector(".esj-settings-panels"),e);function l(){let c=be();o.lang=c,i.textContent=bn(c),o.hidden||t.setViewTitle(i.textContent+" - ESJ Zone")}function d(){let c=location.hash===et;document.documentElement.classList.toggle(ke,c),c!==!o.hidden&&(c||s(),o.hidden=!c,r(c),c?(a(),t.setViewTitle(i.textContent+" - ESJ Zone"),Lt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),i.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(o);try{d()}catch(c){throw document.documentElement.classList.remove(ke),o.remove(),r(!1),t.setViewTitle(void 0),c}return fe(l),document.addEventListener("click",c=>{if(o.hidden||c.defaultPrevented||c.button!==0||c.ctrlKey||c.metaKey||c.shiftKey||c.altKey)return;let u=c.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let f=new URL(location.href);f.hash="",u.href===f.href&&(c.preventDefault(),history.pushState(history.state,"",u.href),d(),Lt())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",c=>{c.persisted&&!o.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!o.hidden&&a()}),c=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=He(),u.textContent=`ESJ Helper V${Ce}`,c.prepend(u,document.createElement("br"))}}function Xr(e){let t=e;for(let n=0;n<3;n++)t-=(t*(1.26+t*(-.78+.52*t))-e)/(1.26+1.56*t*(t-1));return t*t*(3-2*t)}function Gr(e){let t=matchMedia("(prefers-reduced-motion: reduce)"),n=!1,r,o,i,a,s,l,d,c,u;function f(C,P){C!==c&&(e.style.left=(c=C)*100+"%"),P!==u&&(e.style.width=(u=P)*100+"%")}function p(){r!==void 0&&cancelAnimationFrame(r),r=o=void 0}function h(){r===void 0&&n&&!document.hidden&&!t.matches&&(r=requestAnimationFrame(m))}function m(C){if(r=void 0,!n||document.hidden||t.matches){o=void 0;return}let P=C-(o??C);o=C;let j=0,E=.3;if(a===null){l=(l+P)%1600;let M=l/(1600/2);j=(1-.3)*Xr(M<=1?M:2-M)}else s+=(a-s)*-Math.expm1(-P/120),a-s<2e-4&&(s=a),E=s;if(d)if(d.elapsed+=P,d.elapsed<400){let M=Xr(d.elapsed/400);j=d.left+(j-d.left)*M,E=d.width+(E-d.width)*M}else d=void 0;f(j,E),a===null||d||s<a?h():o=void 0}function b(){n&&(document.hidden?p():t.matches?(p(),d=void 0,l=0,s=a??0,f(0,a??.3)):(a===null||d||s<a)&&h())}return{start(){n=!0,i=d=void 0,l=s=0,a=null,f(0,.3),t.addEventListener("change",b),b()},update(C,P,j){let E=P&&C?Math.min(C/P,1):null;i===j&&a!==null?a=Math.max(a,E??0):(E!==null||a!==null)&&(d={left:c,width:u,elapsed:0},a=E,s=Math.min(u,a??0)),i=j,b()},sync:b,stop(){n=!1,p(),t.removeEventListener("change",b)}}}var Jr=[["少女祈禱中","少女祈祷中"],["冒險者公會登記中","冒险者公会登记中"],["魔王城攻略中","魔王城攻略中"],["正在接受女神的加護","正在接受女神的加护"],["正在等待轉生特典","正在等待转生特典"],["正在鑑定傳說級裝備","正在鉴定传说级装备"],["勇者正在迷路","勇者正在迷路"],["魔力恢復中","魔力恢复中"],["正在前往煙花大會","正在前往烟花大会"],["放學後的秘密約會","放学后的秘密约会"],["青春戀愛物語載入中","青春恋爱物语加载中"],["學生會緊急會議中","学生会紧急会议中"],["正在天台等待告白","正在天台等待告白"],["文化祭準備中","文化祭准备中"],["正在觸發青梅竹馬事件","正在触发青梅竹马事件"],["不小心進入了修羅場","不小心进入了修罗场"],["貓耳少女午睡中","猫耳少女午睡中"],["今天也是摸魚的一天","今天也是摸鱼的一天"],["狐娘正在搖尾巴","狐娘正在摇尾巴"],["正在補充可愛能量","正在补充可爱能量"],["大小姐賴床中","大小姐赖床中"],["魔女的下午茶時間","魔女的下午茶时间"],["正在捕捉野生史萊姆","正在捕捉野生史莱姆"],["女僕小姐準備中","女仆小姐准备中"],["世界線變動中","世界线变动中"],["好感度計算中","好感度计算中"],["隱藏劇情解鎖中","隐藏剧情解锁中"],["下一卷的故事準備中","下一卷的故事准备中"],["正在回收伏筆","正在回收伏笔"],["主人公光環充能中","主人公光环充能中"],["正在尋找正確的故事分支","正在寻找正确的故事分支"],["似乎觸發了新的支線劇情","似乎触发了新的支线剧情"]];var Ui="cubic-bezier(.42, 0, .32, 1)";function Zr(e,t){let n=e.querySelector(".esj-tip-text"),r=e.querySelector(".esj-tip-measure"),o=e.querySelector("svg"),i=matchMedia("(prefers-reduced-motion: reduce)"),a=CSS.supports("background-clip","text")||CSS.supports("-webkit-background-clip","text"),s=new Set,l,d=0,c,u=!1,f,p,h,m;function b(S){return Jr[S][t()==="zh-Hans"?1:0]+"…"}function C(){let S=Math.floor(Math.random()*(Jr.length-(l===void 0?0:1)));return l!==void 0&&S>=l?S+1:S}function P(S){m=S,o.style.transform=`translateX(${S}px)`}function j(S){return l=S,n.textContent=b(l),p=n.getBoundingClientRect().width,-10-p/2}function E(S,O,L,I,N,F){let W=S.animate([{[O]:L},{[O]:I}],{...N,fill:"forwards"});return s.add(W),W.finished.then(()=>{s.delete(W)&&(F(),W.cancel())},()=>{})}function M(S,O){if(m!==S)return E(o,"transform",o.style.transform,`translateX(${S}px)`,{duration:O,easing:Ui},()=>P(S))}function U(S,O,L,I=0){return E(n,"opacity",S,O,{duration:L,delay:I,easing:"ease"},()=>{n.style.opacity=O})}function x(){f=void 0;for(let S of s)S.cancel();s.clear(),n.style.opacity=""}function y(){clearTimeout(c),u&&!document.hidden&&(i.matches||!a)&&(c=setTimeout(g,6e3))}async function g(){if(!u||document.hidden||f)return;let S=C();if(i.matches||!n.animate){P(j(S)),y();return}let O=f={};try{r.textContent=b(S);let L=-10-r.getBoundingClientRect().width/2,I=L<m,N=Math.min(m,L+4);if(await Promise.all([U(1,0,90,I?80:0),I&&M(N,170)]),f!==O)return;let F=j(S);m>F+4&&P(F+4),await Promise.all([U(0,1,120),M(F,I?120:290)])}finally{f===O&&(x(),y())}}function T(S){S.animationName==="esj-tip-shimmer"&&++d%2===0&&g()}function D(){u&&(x(),h=e.getBoundingClientRect().width,P(j(l)),y())}let $=new ResizeObserver(S=>{u&&S.some(({target:O,contentRect:L})=>Math.abs(L.width-(O===e?h:p))>.01)&&D()});function B(){d=0,e.toggleAttribute("data-animating",u&&!document.hidden&&!i.matches),u&&!document.hidden?D():(x(),clearTimeout(c))}return{render:D,start(){u=!0,l=C(),e.setAttribute("data-showing",""),n.addEventListener("animationiteration",T),document.addEventListener("visibilitychange",B),i.addEventListener("change",B),$.observe(e),$.observe(n),B()},stop(){u=!1,e.removeAttribute("data-showing"),n.removeEventListener("animationiteration",T),document.removeEventListener("visibilitychange",B),i.removeEventListener("change",B),$.disconnect(),B()}}}function pe(e,t){e.toggleAttribute("data-expanded",t),e.toggleAttribute("inert",!t),e.setAttribute("aria-hidden",String(!t))}function Kr(e){let t=document.createElement("style");t.textContent=`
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
        background: #fff; color: #242424; font: inherit; font-family: ${tt};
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
      .esj-progress-capsule {
        position: absolute; inset: 0 auto 0 0; width: 30%;
        border-radius: inherit; background: #4f755d;
      }
      .esj-progress-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .esj-progress-actions button {
        min-height: 36px; padding: 5px 10px; border: 1px solid #d6d6d6; border-radius: 9px;
        background: #fff; color: #46564c; font-size: 14px; cursor: pointer;
      }
      .esj-progress-actions [data-cancel-download] { border-color: #c75151; color: #c75151; }
      .esj-tip {
        position: relative; display: grid; justify-items: center; align-items: center;
        margin: 0; padding-top: 8px; text-align: center; color: #586e60; font-size: 13px;
        visibility: hidden;
      }
      .esj-tip[data-showing] { visibility: inherit; }
      .esj-tip svg { position: absolute; left: 50%; inset-block: 8px 0; margin-block: auto; }
      .esj-tip-text, .esj-tip-measure {
        width: max-content; max-width: max(0px, calc(100% - 40px)); white-space: nowrap;
        overflow: hidden; text-overflow: ellipsis;
      }
      .esj-tip-text { transform: translateX(10px); }
      .esj-tip-measure { position: absolute; visibility: hidden; pointer-events: none; }
      @supports ((background-clip: text) or (-webkit-background-clip: text)) {
        .esj-tip[data-animating] .esj-tip-text {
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
        .esj-motion, .esj-motion[data-expanded] { transition: none; }
        .esj-tip[data-animating] .esj-tip-text { animation: none !important; }
        .esj-tip[data-animating] .esj-tip-text { color: inherit; }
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
                  <span class="esj-progress-capsule"></span>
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
                <span class="esj-tip-text"></span><span class="esj-tip-measure"></span>
              </p>
              </div></div>
            </div>
          </div></div>
        </div>
      </form>
    </dialog>`,document.body.appendChild(o);let a=i.querySelector("dialog"),s=i.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),c=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),f=l.elements.namedItem("title"),p=l.elements.namedItem("author"),h=a.querySelector("#esj-range-hint"),m=a.querySelector("#esj-range-preview"),b=a.querySelector(".esj-status"),C=a.querySelector("[role=timer]"),P=l.elements.namedItem("start"),j=l.elements.namedItem("end"),E=l.elements.namedItem("script"),M=l.elements.namedItem("engine"),U=l.querySelector(".esj-engine-motion"),x=l.elements.namedItem("idioms"),y=E.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:i,dialog:a,dialogTitle:s,form:l,fields:d,close:c,moreSettings:u,titleInput:f,authorInput:p,rangeHint:h,rangePreview:m,status:b,elapsed:C,from:P,to:j,scriptOption:E,engineOptions:M,enginePanel:U,idiomsOption:x,originalOption:y}}function Di(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=e%60;if(!t&&!n)return`${r}s`;let o=String(r).padStart(2,"0");return t?`${t}h${String(n).padStart(2,"0")}m${o}s`:`${n}m${o}s`}function Yr(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=o=>String(o).padStart(2,"0");return(t?r(t)+":":"")+r(n)+":"+r(e%60)}function _r(e,t=Di){let n,r;function o(){e(t(Math.floor((performance.now()-n)/1e3)))}function i(){document.hidden||o()}function a(){clearInterval(r),r=n=void 0,document.removeEventListener("visibilitychange",i)}return{start(){a(),n=performance.now(),e(t(0)),r=setInterval(o,1e3),document.addEventListener("visibilitychange",i)},stop(){n!==void 0&&(o(),a())},reset(){a(),e("")}}}var rt=Ye(e=>{let t=new URL(location.pathname+location.search,location.origin);return ue(t,{credentials:"same-origin",signal:e},_e,async n=>{if(n.url&&new URL(n.url).pathname!==t.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await n.text(),"text/html")})});var Qr=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function Bi(e){let t=new Set;for(let n of e.querySelectorAll(".offcanvas-wrapper section.widget-tags")){let r=n.querySelector(":scope > .widget-title")?.textContent.trim();if(/^[内內]容[标標][签籤簽]$/.test(r))for(let o of n.querySelectorAll(':scope > a.tag[href^="/tags/"]')){let i=o.textContent.trim();i&&t.add(i)}}return[...t]}function Fi(){let e=new URL(location.href);if(["https:","http:"].includes(e.protocol)&&Qr.has(e.hostname)&&!e.username&&!e.password&&/^\/detail\/\d+\.html$/.test(e.pathname))return e.origin+e.pathname}function En(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(s=>s.textContent.replace(/\s+/g," ").trim()).find(s=>r.test(s))?.replace(r,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:i,synopsis:a,tags:Bi(e),source:Fi()}}function Rt(e=document,t=new Map){let n=[],r=[],o=e.getElementById("chapterList");if(!o)return{chapters:n,extras:r};let i=new Map;function a(l){if(!l||!o.contains(l))return[];if(!i.has(l)){let d=a(l.parentElement.closest("details")),c=l.querySelector(":scope > summary")?.textContent.trim();i.set(l,c?[...d,{title:c}]:d)}return i.get(l)}let s=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return o.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let c;try{c=new URL(l.getAttribute("href"),location.href)}catch{return}c.hash="";let u=Qr.has(c.hostname)&&["https:","http:"].includes(c.protocol)?location.origin+c.pathname+c.search:c.href,f=t.get(u),p=f?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!p)return;let h=f?.sections??a(l.closest("details")),m={title:p,url:u,sections:h,position:d};(s.test(p)?r:n).push(m)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var ot;function eo(e){let{chapters:t,extras:n}=Rt(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:En(e),chapters:new Map([...t,...n].map(r=>[r.url,r]))}}function to(){if(ot)return;let e=eo(document);e&&(ot=e)}async function Cn(e){if(w(e),ot)return ot;try{let t=await rt(e);return w(e),ot||(ot=eo(t)),ot}catch{return w(e),null}}function no(e,t,n){let r=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...r];return n==="epub"&&i.length&&a.some(s=>s.sections.length)&&a.sort((s,l)=>s.position-l.position),{selection:a,chapterCount:r.length,extraCount:i.length}}var Ln="/assets/js/chinese_convert.js",Pn="esj-helper-conversion-tables",In=1,Tn=`${Pn}-retry-${In}`,so=1440*60*1e3,ro=7*so,co=30*so,kn=60*1e3,we,Ae,An=0;function oo(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}function io(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Hi(e){try{let t=JSON.parse(localStorage.getItem(Pn));return t?.version!==In||t.source!==Ln||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=co||!io(t.simplified)||!io(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function Wi(e,t){try{localStorage.setItem(Pn,JSON.stringify({version:In,source:Ln,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function Mn(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:oo(t,e),traditional:oo(e,t)}}async function Vi(e,t){let n=await ue(new URL(Ln,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default",signal:t},At,i=>i.text()),r=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(n)?.[2],o=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(n)?.[2];return Mn(r,o)}function lo(e){let t=Date.now();return we={tables:e,savedAt:t},Wi(e,t),e}function uo(){return typeof unsafeWindow>"u"?window:unsafeWindow}function Xi(){let e=uo();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return Mn(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let r=document.currentScript;r.dataset.simplified=window.JTPYStr(),r.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),Mn(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function jn(e){try{let t=Number(localStorage.getItem(Tn));if(t>e&&t<=e+kn)return Math.max(An,t)}catch{}return An}function Ut(e){An=e;try{e?localStorage.setItem(Tn,String(e)):localStorage.removeItem(Tn)}catch{}}function ao(e,t){if(!Ae){let n=Ye(async r=>{w(r),Ut(Date.now()+kn);try{let o=await Vi(e,r);return w(r),Ut(0),lo(o)}catch(o){throw r.aborted||Ut(Date.now()+kn),o}finally{Ae===n&&(Ae=void 0)}},()=>{Ae===n&&(Ae=void 0,Ut(0))});Ae=n}return Ae(t)}async function We(e){w(e);let t=Date.now();if(!we||t>=we.savedAt+ro&&t>=jn(t)){let r=Hi(t);r&&(!we||r.savedAt>we.savedAt)&&(we=r)}if(we&&t<we.savedAt+co)return t>=we.savedAt+ro&&t>=jn(t)&&ao(!0).catch(()=>{}),we.tables;if(Ae)return Ae(e);let n=Xi();if(n)return lo(n);if(t<jn(t))throw new Error("站內簡繁字表暫時無法取得");return ao(!1,e)}async function fo(e,t){try{let n=(await We(t))[e];return r=>{let o="";for(let i=0;i<r.length;i++)o+=n.get(r[i])??r[i];return o}}catch(n){w(t);let r=uo(),o=e==="simplified"?r.Simplified??r.Simplized:r.Traditionalized;if(typeof o=="function")return i=>o.call(r,i);throw n}}async function po(e,t,n,r,o){if(w(o),e==="original")return null;try{return t==="opencc"?await Fe(e,n,o):await fo(e,o)}catch{throw w(o),new Error(r)}}function me(e,{status:t,url:n,challenge:r}={}){let o=/\/my\/login(?:[/?#]|$)/i;if(r||[403,429,451].includes(t)||e?.querySelector("#challenge-form, #cf-challenge-running, #ageGate, .age-gate")||/^(?:just a moment|access denied|attention required|request blocked|captcha)(?:\W|$)/i.test(e?.title??""))return{state:"restricted"};if(t===401||o.test(n??""))return{state:"login"};if(t>=400||/^(?:HTTP\s+)?[45]\d{2}(?:\s|$)|^(?:bad gateway|service unavailable|gateway timeout)\b/i.test(e?.title??""))return{state:"request-error"};if(!e)return{state:"missing"};let i=e.querySelector(".forum-content");if(i?.querySelector("#oops")){if(i.querySelector('input#pw, input[type="password"]')&&i.querySelector('button, input[type="submit"], input[type="button"], [role="button"], a[onclick]'))return{state:"locked",body:i};let s=i.querySelector("#oops");return s.querySelector('a[href*="/my/login"]')||/(?:請|请|需要|必須|必须|未)(?:先)?登[入录錄]|會員登入|会员登录/.test(s.textContent)?{state:"login",body:i}:{state:"restricted",body:i}}if(i){let{SHOW_ELEMENT:a,SHOW_TEXT:s,FILTER_ACCEPT:l,FILTER_REJECT:d,FILTER_SKIP:c}=NodeFilter;if(e.createTreeWalker(i,a|s,f=>f.nodeType===3?/[^\s\u200b\ufeff]/u.test(f.data)?l:d:f.matches("script, style, noscript, template, form, button, textarea, select, [hidden]")?d:f.matches("img")&&["src","data-src","data-original"].some(p=>f.getAttribute(p)?.trim())?l:c).nextNode())return{state:"readable",body:i}}return o.test(e.URL)||e.querySelector('form[action*="/my/login"] input[type="password"]')?{state:"login",body:i}:{state:"missing",body:i}}var Dt="encryptedfont",zn=".my-encrypted-content",ho=`${zn}, [style*="EncryptedFont" i]`,Gi='style, link[rel~="stylesheet" i][href^="data:text/css" i]',mo=/^\d+$/,$n=e=>e?.split(",")[0].trim().replace(/^['"]|['"]$/g,"").toLowerCase();function Ji(e){let t=e.indexOf(",");if(t<0)return"";try{let n=decodeURIComponent(e.slice(t+1));return/;base64$/i.test(e.slice(0,t))?new TextDecoder().decode(Uint8Array.from(atob(n),r=>r.charCodeAt(0))):n}catch{return""}}function Zi(e){let t=/^data:[^,]*;base64,([\s\S]+)$/i.exec(e)?.[1];if(!t)return;let n=t.replace(/\s/g,"");if(n.length<16||n.length%4||!/^[\w+/]+={0,2}$/.test(n)||n.includes("_"))return;let r=n.length/4*3-(n.endsWith("==")?2:Number(n.endsWith("="))),o=atob(n.slice(0,88)),i=o.slice(0,4),a=(c,u)=>{let f=0;for(let p=c;p<c+u;p++)f=f*256+o.charCodeAt(p);return f},s=i==="wOFF"||i==="wOF2"?o.slice(4,8):i;if(s!=="\0\0\0"&&s!=="OTTO"&&s!=="true")return;if(i==="wOFF"||i==="wOF2"){let c=a(12,2);if(a(8,4)!==r||!c||a(14,2)!==0||a(16,4)<12+c*16)return;if(i==="wOFF"){let f=a(48,4),p=a(52,4);return f>=44+c*20&&p>0&&p<=a(56,4)&&f+p<=r?"woff":void 0}let u=a(20,4);return r>48+c&&u>0&&u<=r-48-c?s==="OTTO"?"woff2-cff":"woff2":void 0}let l=a(4,2),d=12+l*16;if(!(!l||r<=d))for(let c=0;c<Math.min(l,3);c++){let u=a(20+16*c,4),f=a(24+16*c,4);if(u>=d&&f>0&&u+f<=r)return"sfnt"}}function Ki(e,t,n){if(!/@font-face\b|\bfont(?:-family)?\s*:/i.test(e))return;if(typeof CSSStyleSheet=="function"&&typeof CSSStyleSheet.prototype.replaceSync=="function")try{let i=function(a){for(let s of a)s.style?n(s.type===5?"@font-face":s.selectorText,s.style.fontFamily,s.style.getPropertyValue("src")):s.cssRules&&(!s.media||!t.defaultView||t.defaultView.matchMedia(s.media.mediaText).matches)&&i(s.cssRules)},o=new CSSStyleSheet;o.replaceSync(e),i(o.cssRules);return}catch{}let r=t.createElement("span").style;for(let[,o,i]of e.replace(/\/\*[\s\S]*?\*\//g,"").matchAll(/([^{}]+)\{([^{}]+)\}/g))r.cssText=i,n(o.trim(),r.fontFamily,/\bsrc\s*:\s*([^;]+(?:;base64,[^;]+)?)/i.exec(i)?.[1])}function Yi(e,t){try{return!!(e.closest(t)||[...e.querySelectorAll(t)].some(n=>!n.matches("style,script,link")&&/[^\s\u200b]/u.test(n.textContent)))}catch{return!1}}function On(e,t,n){return e===Dt||n&&t.has(e)||mo.test(e)&&t.get(e)?.some(r=>r.isDataCss)}function ae(e){if(!e)return"normal";let t=e.ownerDocument,n=!!(e.closest(zn)||e.querySelector(zn)),r='[style*="EncryptedFont" i]',o=n||e.closest(r)||e.querySelector(r),i=[...t.querySelectorAll(Gi)].map(c=>{let u=c.localName==="link";return{isDataCss:u,source:u?Ji(c.getAttribute("href")):c.textContent}});if(!o&&!i.some(({source:c})=>/@font-face\b|EncryptedFont/i.test(c)))return"normal";let a=new Map,s=[];for(let{source:c,isDataCss:u}of i)Ki(c,t,(f,p,h)=>{let m=$n(p);if(!(!m||!f))if(f==="@font-face"){if(m!==Dt&&!mo.test(m)&&!n)return;a.has(m)||a.set(m,[]),a.get(m).push({src:h,isDataCss:u})}else s.push({selector:f,family:m})});let l=new Set;for(let{selector:c,family:u}of s)On(u,a,n)&&Yi(e,c)&&l.add(u);if(a.size||o){let c=[e,...e.querySelectorAll("[style]")];for(let u=e.parentElement;u;u=u.parentElement)c.push(u);for(let u of c){let f=$n(u.style?.fontFamily);f&&On(f,a,n)&&!u.matches("style,script")&&/[^\s\u200b]/u.test(u.textContent)&&l.add(f)}if(!l.size&&a.size&&e.isConnected&&t.defaultView){let u=t.defaultView,f=t.createTreeWalker(e,4),p=new Set;for(let h=f.nextNode();h;h=f.nextNode()){let m=h.parentElement;if(p.has(m)||m.matches("style,script")||!h.data.trim())continue;p.add(m);let b=$n(u.getComputedStyle(m).fontFamily);b&&On(b,a,n)&&l.add(b)}}}let d=n;for(let c of l){c===Dt&&(d=!0);for(let{src:u,isDataCss:f}of a.get(c)??[]){let p=!1;for(let[,h]of(u??"").matchAll(/url\(\s*['"]?([^'"()]+?)['"]?\s*\)/gi)){let m=Zi(h);if(m&&(n||c===Dt||f&&m==="woff2-cff"))return"mapped";f&&m==="woff2"&&(d=!0),p||(p=!!m)}!p&&f&&(d=!0)}}return d?"uncertain":"normal"}function go(e,t){let n='style, link[rel~="stylesheet" i]',r=new MutationObserver(a=>{a.some(({type:s,target:l,addedNodes:d,removedNodes:c})=>{let u=l.nodeType===1?l:l.parentElement;return u?.matches(n)||!e.ownerDocument.head?.contains(u)&&s==="attributes"?!0:[...d,...c].some(f=>f.nodeType===1&&(e.contains(f)||f.matches(n)||f.querySelector(n)))})&&t()}),o=e.ownerDocument;o.head&&r.observe(o.head,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:["href","rel","media","disabled"]}),r.observe(e,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["style","class","href","rel"]});for(let a=e.parentElement;a&&a!==o.body;a=a.parentElement)r.observe(a,{attributes:!0,attributeFilter:["class","style"]});function i(a){a.target.matches?.(n)&&t()}return o.addEventListener("load",i,!0),()=>{r.disconnect(),o.removeEventListener("load",i,!0)}}function _i(e,t,n){let{state:r,body:o}=me(new DOMParser().parseFromString(e,"text/html"),{url:t.url,challenge:t.headers.get("cf-mitigated")==="challenge"});return r!=="readable"||ae(o)!=="normal"?"originalUnknown":(o.querySelectorAll("script, style, noscript").forEach(i=>i.remove()),qn(o.textContent,n))}function qn(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let o=0,i=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,c=t.traditional.get(l)||l;d===l&&c!==l&&o++,c===l&&d!==l&&i++}let a=Math.max(o,i),s=Math.min(o,i);return s>=3&&s*4>=a?"originalMixed":a<3||a<s*3?"originalUnknown":o>i?"originalSimplified":"originalTraditional"}var Nn=new Map;async function vo(e,t,n){try{let r=await We(n);w(n);let o=await Promise.all(e.map(({url:a})=>new URL(a).origin!==location.origin?"originalUnknown":(Nn.has(a)||Nn.set(a,Ye(s=>t(async()=>ue(a,{credentials:"same-origin",signal:s},_e,async l=>_i(await l.text(),l,r)),s))),Nn.get(a)(n).catch(()=>(w(n),"originalUnknown"))))),i=new Set(o.filter(a=>a!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return w(n),"originalUnknown"}}function Bt(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return(o,i)=>new Promise((a,s)=>{w(i);function l(){let c=t.indexOf(d);c>=0&&t.splice(c,1);try{w(i)}catch(u){s(u)}}async function d(){i?.removeEventListener("abort",l);try{w(i),a(await o())}catch(c){s(c)}finally{n--,r()}}t.push(d),i?.addEventListener("abort",l,{once:!0}),r()})}async function yt(e,t,n,r,o){let i=0;w(o),r(i,e.length);let a=await Promise.allSettled(e.map(l=>t(async()=>{w(o);let d=await n(l);return w(o),r(++i,e.length),d},o))),s=a.find(l=>l.status==="rejected");if(s)throw s.reason;return a.map(l=>l.value)}function Ve(e){let t=performance.now();return function(n=!1){if(w(e),n||performance.now()-t>=8)return Mt(0,e).then(()=>{w(e),t=performance.now()})}}var yo=3,Qi={locked:"章节需要密码",login:"章节需要登录",restricted:"章节访问受限",missing:"未找到正文"};function Rn(e,t){let n=Qi[e];return n?Object.assign(new Error(n+(t?"（"+t.message+"）":"")),{state:e}):Object.assign(t??new Error("章节请求失败"),{state:"request-error"})}async function Ft(e,t){for(let n=0;n<yo;n++){let r,o;try{[r,o]=await ue(e.url,{credentials:"include",signal:t},At,async s=>[new DOMParser().parseFromString(await s.text(),"text/html"),s])}catch(s){w(t);let{state:l}=me(null,{status:s.status,url:s.url});if(l==="login"||l==="restricted"||n===yo-1)throw Rn(l,s);await Mt(1500*(n+1),t);continue}let{state:i,body:a}=me(r,{status:o.status,url:o.url,challenge:o.headers?.get("cf-mitigated")==="challenge"});if(i!=="readable")throw Rn(i);if(o.url&&new URL(o.url).pathname!==new URL(e.url,location.href).pathname)throw Rn("missing");return a}}function Ht(e,t,{signal:n,onHandoff:r}={}){w(n);let o=document.createElement("a"),i=URL.createObjectURL(t);function a(){URL.revokeObjectURL(i),o.remove()}try{o.href=i,o.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(o),w(n),r?.(),o.click()}catch(s){throw a(),s}setTimeout(a,1e3)}async function ea(e,t,n){let r=[],o=Ve(n),i=e.querySelectorAll("p");for(let s of i.length?i:[e]){let l=s.cloneNode(!0);l.querySelectorAll("script,style,noscript,template,form,[hidden]").forEach(u=>u.remove()),l.querySelectorAll("br").forEach(u=>u.replaceWith(`
`)),l.querySelectorAll("img").forEach(u=>u.replaceWith("[图]"));let d=l.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();r.push(d);let c=o();c&&await c}let a=r.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&ae(e)==="normal"?t(a):a}async function bo(e,t,n,r,o,i,a,{signal:s,onHandoff:l}={}){let d=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),c=0,u=await yt(e,a,async h=>{let m=o?o(h.title):h.title;try{let b=await Ft(h,s),C=await ea(b,o,s);if(!C)throw new Error("未找到正文");return m+`

`+C}catch(b){return w(s),c++,m+`

[抓取失败: `+(b&&b.message)+" "+h.url+"]"}},i,s);i(0,0,"writingTxt");let f=Ve(s);await f(!0);let p=["\uFEFF"+d+`

`];for(let h of u){if(!h)continue;p.length>1&&p.push(`


`),p.push(new Blob([h]));let m=f();m&&await m}return Ht(t.title+".txt",new Blob(p,{type:"text/plain;charset=utf-8"}),{signal:s,onHandoff:l}),{failedChapters:c}}function ta(e,t){let n=[[0,0]],r=0,o=e.length,i=t.length;for(;r<o&&r<i&&e[r]===t[r];)r++;for(r&&n.push([r,r]);o>r&&i>r&&e[o-1]===t[i-1];)o--,i--;let a=i-r+1,s=o-r+1;if(a>1&&s>1&&a*s<=32768){let l=new Uint16Array(a*s);for(let d=s-2;d>=0;d--)for(let c=a-2;c>=0;c--){let u=d*a+c;l[u]=e[r+d]===t[r+c]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,c=0;d<s-1&&c<a-1;){let u=d*a+c;e[r+d]===t[r+c]?n.push([r+ ++d,r+ ++c]):l[u+1]>l[u+a]?c++:d++}}return n.push([o,i],[e.length,t.length]),n}function Un(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),r=n.flat(),o=Array.from(t(e.join(""))),i=r.length===o.length?[[0,0],[r.length,o.length]]:ta(r,o),a=0,s=0,l=0;return n.map((d,c)=>{for(a+=d.length;l+1<i.length-1&&a>=i[l+1][0];)l++;let[u,f]=i[l],[p,h]=i[l+1],m=c===e.length-1||p===u?h:f+Math.round((a-u)*(h-f)/(p-u)),b=o.slice(s,m).join("");return s=m,b})}var na=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;function it(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',o=t?`${r},${t}`:r,i=[],a=[];function s(c){return c.matches(o)||c.localName==="rt"&&na.test(c.textContent)}function l(){a.length&&i.push(a),a=[]}function d(c){for(let u of c.childNodes)u.nodeType===Node.TEXT_NODE?a.push(u):u.nodeType===Node.ELEMENT_NODE&&(s(u)?l():u.matches(n)?d(u):(l(),d(u),l()))}return s(e)||d(e),l(),i}function at(e,t){for(let n of it(e)){let r=Un(n.map(o=>o.data),t);n.forEach((o,i)=>{o.data=r[i]})}}var Me={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},Dn={id:"cover-page",href:"cover.xhtml",title:"封面"},Vt={id:"contents",href:"contents.xhtml"},Bn={id:"synopsis",href:"synopsis.xhtml"},Wt={id:"navigation",href:"navigation.xhtml"};function Fn(e,t,n,{navigationDocument:r=!1}={}){function o(d){return"<ol>"+d.map(c=>`<li><a href="${_(c.href)}">${_(c.title)}</a>`+(c.children?o(c.children):"")+"</li>").join("")+"</ol>"}let i=r?e:e.filter(d=>d.id!==Vt.id),a=`<h1>${_(t)}</h1>${o(i)}`,s=r?`<nav epub:type="toc">${a}</nav>`:a,l=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${_(n)}">
<head><title>${_(t)}</title>${l}</head>
<body>${s}</body>
</html>`}function wo(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Hn(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${_(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${_(e)}</h1>
${t}
</body>
</html>`}function xo(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${Me.href}" alt="${_(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function So(e,t,n,r,o){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Wt.id}" href="${Wt.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(p=>`<item id="${p.id}" href="${p.href}" media-type="application/xhtml+xml"/>`),...r.map(p=>`<item id="${p.id}" href="${p.href}" media-type="${p.type}"${p.id===Me.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(p=>`<itemref idref="${p.id}"/>`).join(`
    `),s=t.author?`
    <dc:creator id="creator">${_(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=(t.subjects??[]).map(p=>`
    <dc:subject>${_(p)}</dc:subject>`).join(""),d=t.source?`
    <dc:source>${_(t.source)}</dc:source>`:"",c=t.description?`
    <dc:description>${_(t.description)}</dc:description>`:"",u=o?`
    <meta name="cover" content="${Me.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${_(t.title)}</dc:title>${s}
    <dc:language>${t.language}</dc:language>${l}${d}${c}
    <dc:identifier id="uid">${_(e)}</dc:identifier>${u}
  </metadata>
  <manifest>
    ${i}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function Eo(e,t){let n=[];for(let r of e){let o=n;for(let i of r.sections||[]){let a=o[o.length-1];if(a?.section!==i){let s=t?t(i.title):i.title;a={section:i,title:s,href:r.href,children:[]},o.push(a)}o=a.children}o.push(r)}return n}function Co(e,t,n){let r=new Map,o=0,i=1;function a(l,d){i=Math.max(i,d),r.has(l.href)||r.set(l.href,r.size+1);let c="nc"+ ++o,u="  ".repeat(d+1),f=l.children?.map(p=>a(p,d+1)).join("")||"";return`${u}<navPoint id="${c}" playOrder="${r.get(l.href)}">
${u}  <navLabel><text>${_(l.title)}</text></navLabel>
${u}  <content src="${_(l.href)}"/>
${f}${u}</navPoint>
`}let s=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${_(e)}"/>
    <meta name="dtb:depth" content="${i}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${_(t)}</text></docTitle>
  <navMap>
${s}  </navMap>
</ncx>`}function _(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}function Le(e){return e.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}var jo=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,ra="http://www.w3.org/2000/xmlns/",oa="p,div,center,blockquote,section,article",ia="span,b,strong,i,em,u,s,sub,sup,font";function Wn(e,t=!1){for(let i of e.querySelectorAll("*")){if(!jo.test(i.localName)){i.replaceWith(...i.childNodes);continue}for(let a of Array.from(i.attributes))(!jo.test(a.localName)||a.name==="xmlns"||a.namespaceURI===ra)&&i.removeAttributeNode(a)}let n=e.ownerDocument,r=n.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let i=r.nextNode();i;){let a=r.nextNode();i.remove(),i=a}aa(e);for(let i of e.querySelectorAll("hr"))if(i.parentElement.matches("em,strong,b,i,s,span,a,p")){let a=n.createElement("span");a.setAttribute("role","separator"),a.style.cssText="display:block;border-top:1px solid",i.replaceWith(a)}t&&sa(e),To(e);let o=n.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return Le(new XMLSerializer().serializeToString(o))}function aa(e){function t(n){if(!n.hasAttributes()){n.replaceWith(...n.childNodes);return}let r=n.ownerDocument.createElement("span");for(let o of Array.from(n.attributes))r.setAttributeNode(n.removeAttributeNode(o));r.append(...n.childNodes),n.replaceWith(r)}for(let n of Array.from(e.querySelectorAll("ruby")).reverse()){let r=[...n.querySelectorAll(":scope > rt")];r.some(o=>/[^\s\u200b]/u.test(Le(o.textContent)))||(r.forEach(o=>o.remove()),n.querySelectorAll(":scope > rp").forEach(t),t(n))}}function sa(e){let t=[];function n(){for(let o of t)o.remove();t.length=0}function r(o){for(let i=o.firstChild,a;i;i=a){if(a=i.nextSibling,i.nodeType===Node.TEXT_NODE){if(!/^[\s\u200b]*$/.test(i.data))return i.data=i.data.replace(/^[ \t\r\n\f\u200b]*[\r\n]/,""),!1;t.push(i);continue}if(i.nodeType!==Node.ELEMENT_NODE||i.attributes.length)return!1;let s=i.matches(oa);if((s||i.matches("hr,pre,table,ul,ol,dl,figure,h1,h2,h3,h4,h5,h6"))&&n(),i.localName==="br"){n(),i.remove();continue}if(!s&&!i.matches(ia)||!r(i))return!1;s&&n(),s||!i.hasChildNodes()?i.remove():t.push(i)}return!0}r(e)&&n()}function To(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(To(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function ko(e,t,n,r){let o=r&&ae(e)==="normal"?r:null;return Vn(e,t,n,o,{trimStart:!0})}function Vn(e,t,n,r,{preserveImageStyle:o=!1,trimStart:i=!1}={}){let a=e.ownerDocument;e.querySelectorAll("script,style").forEach(l=>l.remove()),r&&at(e,r);let s=[];return e.querySelectorAll("img").forEach(l=>{let d=l.closest("picture")||l,c=l.getAttribute("src")||l.getAttribute("data-src")||l.getAttribute("data-original");if(!c){d.remove();return}let u;try{u=new URL(c,location.href).href}catch{d.remove();return}let f=n[u]||(n[u]="img"+ ++t.n);s.push({url:u,id:f});let p=a.createElement("img");if(p.setAttribute("src","images/"+f),p.setAttribute("alt",l.getAttribute("alt")??""),o)for(let h of["style","width","height"])l.hasAttribute(h)&&p.setAttribute(h,l.getAttribute(h));d.replaceWith(p)}),{html:Wn(e,i),images:s}}var ca=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),la=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),da=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),ua={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]},Mo="script,style,noscript,template,iframe,object,svg,math,[hidden]",fa=`${Mo},applet,audio,canvas,embed,img,picture,source,track,video`,pa=new Set("blockquote div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul".split(" "));function Ao(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function ha(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let o=Number(e.getAttribute("size"));o>=1&&o<=7&&Number.isInteger(o)&&(n.fontSize=`${[10,13,16,18,24,32,48][o-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let o of da){let i=e.style.getPropertyValue(o);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(o,i)}}function Xn(e,t,n){let r=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(r.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches(n))return;let o=la.get(e.localName)??e.localName;if(!ca.has(o)){for(let a of e.childNodes)Xn(a,t,n);return}let i=r.createElement(o);ha(e,i);for(let a of["lang","dir"])e.hasAttribute(a)&&i.setAttribute(a,e.getAttribute(a));if(o==="a"){let a=Ao(e.getAttribute("href"),["http:","https:","mailto:"]);a&&i.setAttribute("href",a)}if(o==="img"){let a=["data-original","data-src","src"].map(s=>Ao(e.getAttribute(s),["http:","https:"])).find(Boolean);if(!a)return;i.setAttribute("src",a),i.setAttribute("alt",e.getAttribute("alt")??"")}for(let a of ua[o]??[]){let s=e.getAttribute(a);/^\d+$/.test(s)&&i.setAttribute(a,s)}for(let a of e.childNodes)Xn(a,i,n);t.append(i)}function Lo(e,t){let n=document.implementation.createHTMLDocument();return Xn(e,n.body,t),n.body}function Po(e,t,n,r){if(!e)return null;let o=Lo(e,Mo);return!o.textContent.replace(/[\s\u200b]/g,"")&&!o.querySelector("img")?null:Vn(o,t,n,r,{preserveImageStyle:!0})}function Io(e){if(e.nodeType===Node.TEXT_NODE)return e.data;let t=e.localName;if(t==="br")return`
`;if(t==="hr")return`
───
`;let n=Array.from(e.childNodes,Io).join("");return pa.has(t)?`

${n}

`:t==="li"||t==="dt"||t==="dd"||t==="tr"?`
${n}
`:t==="td"||t==="th"?`${n}	`:n}function $o(e,t){if(e)try{let n=Lo(e,fa);if(t){let o=n.ownerDocument.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let i=o.nextNode();i;i=o.nextNode())i.data=Le(i.data);at(n,t)}let r=Le(Io(n)).replace(/\r\n?/g,`
`).replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim();if(r.replace(/\u200b/g,"").trim())return r}catch{}}var Oo=15e3,ma=56e5,zo=8e3,st={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},No={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function qo(e,t){try{return await ue(e,{credentials:"omit",signal:t},Oo,n=>n.blob())}catch(n){if(w(t),n.name!=="TypeError")throw n;let r=new URL(e);if(!["http:","https:"].includes(r.protocol)||r.origin===location.origin||r.username||r.password)throw n;return mn(r.href,Oo,t)}}function ga(){let e=new Set;function t(r){if(!r?.trim())return;let o;try{o=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(o.protocol)||o.username||o.password)return;let i=o.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(o.hash="",e.add(o.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(o=>t(o.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let o=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(o)&&n(r)}),e}async function va(e,t){let n=new URL(e).origin===location.origin;try{return await ue(e,{credentials:n?"same-origin":"omit",referrerPolicy:"no-referrer",signal:t},zo,r=>r.blob())}catch(r){if(w(t),n)throw r;return mn(e,zo,t)}}async function Ro(e,t,n,r,o){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,r);try{let a=t===st.jpg,s=i.getContext("2d",{alpha:!a});a&&(s.fillStyle="#fff",s.fillRect(0,0,i.width,i.height)),s.drawImage(e,0,0,i.width,i.height);let l=await new Promise(d=>i.toBlob(d,t,.92));if(w(o),!l||l.type!==t)throw new Error("无法生成 EPUB 图片");return l}finally{i.width=i.height=1}}async function Uo(e,t,n){let r=new Uint8Array(await e.slice(0,8).arrayBuffer());w(n);let o=Object.keys(No).find(s=>No[s].every((l,d)=>r[d]===l));if(!o&&(e.type===st.svg||/\.svg$/i.test(new URL(t).pathname))){let s=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(w(n),s.localName==="svg"&&s.namespaceURI==="http://www.w3.org/2000/svg"&&!s.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=o?e.slice(0,e.size,st[o]):e,a=await createImageBitmap(i);try{w(n);let s=Math.min(1,Math.sqrt(ma/(a.width*a.height)));if(o&&s===1)return{blob:e,extension:o};let l=o==="jpg"?"jpg":"png",d=Math.floor(a.width*s),c=Math.floor(a.height*s);return{blob:await Ro(a,st[l],d,c,n),extension:l}}finally{a.close()}}async function ya(e,t){let n=await createImageBitmap(e);try{w(t);let r=Math.min(1,1600/Math.max(n.width,n.height)),o=await Ro(n,Me.type,Math.round(n.width*r),Math.round(n.height*r),t);return new Uint8Array(await o.arrayBuffer())}finally{n.close()}}async function Do(e){let t=ga();for(let n of t)try{return{data:await ya(await va(n,e),e),status:"coverIncluded"}}catch(r){w(e),console.warn("[ESJ Zone EPUB] 封面下载或转换失败",n,r)}return{data:null,status:t.size?"coverFailed":"coverMissing"}}var Bo={},ba=(function(e,t,n,r,o){var i=new Worker(Bo[t]||(Bo[t]=URL.createObjectURL(new Blob([e+';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'],{type:"text/javascript"}))));return i.onmessage=function(a){var s=a.data,l=s.$e$;if(l){var d=new Error(l[0]);d.code=l[1],d.stack=l[2],o(d,null)}else o(null,s)},i.postMessage(n,r),i}),ce=Uint8Array,de=Uint16Array,Yt=Int32Array,_t=new ce([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Qt=new ce([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Gn=new ce([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Ho=function(e,t){for(var n=new de(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var o=new Yt(n[30]),r=1;r<30;++r)for(var i=n[r];i<n[r+1];++i)o[i]=i-n[r]<<5|r;return{b:n,r:o}},Wo=Ho(_t,2),wa=Wo.b,Jt=Wo.r;wa[28]=258,Jt[258]=28;var Vo=Ho(Qt,0),Oc=Vo.b,Jn=Vo.r,Zt=new de(32768);for(H=0;H<32768;++H)Pe=(H&43690)>>1|(H&21845)<<1,Pe=(Pe&52428)>>2|(Pe&13107)<<2,Pe=(Pe&61680)>>4|(Pe&3855)<<4,Zt[H]=((Pe&65280)>>8|(Pe&255)<<8)>>1;var Pe,H,ut=(function(e,t,n){for(var r=e.length,o=0,i=new de(t);o<r;++o)e[o]&&++i[e[o]-1];var a=new de(t);for(o=1;o<t;++o)a[o]=a[o-1]+i[o-1]<<1;var s;if(n){s=new de(1<<t);var l=15-t;for(o=0;o<r;++o)if(e[o])for(var d=o<<4|e[o],c=t-e[o],u=a[e[o]-1]++<<c,f=u|(1<<c)-1;u<=f;++u)s[Zt[u]>>l]=d}else for(s=new de(r),o=0;o<r;++o)e[o]&&(s[o]=Zt[a[e[o]-1]++]>>15-e[o]);return s}),Re=new ce(288);for(H=0;H<144;++H)Re[H]=8;var H;for(H=144;H<256;++H)Re[H]=9;var H;for(H=256;H<280;++H)Re[H]=7;var H;for(H=280;H<288;++H)Re[H]=8;var H,bt=new ce(32);for(H=0;H<32;++H)bt[H]=5;var H,Xo=ut(Re,9,0);var Go=ut(bt,5,0);var Yn=function(e){return(e+7)/8|0},Jo=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new ce(e.subarray(t,n))};var xa=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],dt=function(e,t,n){var r=new Error(t||xa[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,dt),!n)throw r;return r};var xe=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},ct=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},Gt=function(e,t){for(var n=[],r=0;r<e.length;++r)e[r]&&n.push({s:r,f:e[r]});var o=n.length,i=n.slice();if(!o)return{t:wt,l:0};if(o==1){var a=new ce(n[0].s+1);return a[n[0].s]=1,{t:a,l:1}}n.sort(function(M,U){return M.f-U.f}),n.push({s:-1,f:25001});var s=n[0],l=n[1],d=0,c=1,u=2;for(n[0]={s:-1,f:s.f+l.f,l:s,r:l};c!=o-1;)s=n[n[d].f<n[u].f?d++:u++],l=n[d!=c&&n[d].f<n[u].f?d++:u++],n[c++]={s:-1,f:s.f+l.f,l:s,r:l};for(var f=i[0].s,r=1;r<o;++r)i[r].s>f&&(f=i[r].s);var p=new de(f+1),h=Kt(n[c-1],p,0);if(h>t){var r=0,m=0,b=h-t,C=1<<b;for(i.sort(function(U,x){return p[x.s]-p[U.s]||U.f-x.f});r<o;++r){var P=i[r].s;if(p[P]>t)m+=C-(1<<h-p[P]),p[P]=t;else break}for(m>>=b;m>0;){var j=i[r].s;p[j]<t?m-=1<<t-p[j]++-1:++r}for(;r>=0&&m;--r){var E=i[r].s;p[E]==t&&(--p[E],++m)}h=t}return{t:new ce(p),l:h}},Kt=function(e,t,n){return e.s==-1?Math.max(Kt(e.l,t,n+1),Kt(e.r,t,n+1)):t[e.s]=n},Zn=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new de(++t),r=0,o=e[0],i=1,a=function(l){n[r++]=l},s=1;s<=t;++s)if(e[s]==o&&s!=t)++i;else{if(!o&&i>2){for(;i>138;i-=138)a(32754);i>2&&(a(i>10?i-11<<5|28690:i-3<<5|12305),i=0)}else if(i>3){for(a(o),--i;i>6;i-=6)a(8304);i>2&&(a(i-3<<5|8208),i=0)}for(;i--;)a(o);i=1,o=e[s]}return{c:n.subarray(0,r),n:t}},lt=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},en=function(e,t,n){var r=n.length,o=Yn(t+2);e[o]=r&255,e[o+1]=r>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var i=0;i<r;++i)e[o+i+4]=n[i];return(o+4+r)*8},Kn=function(e,t,n,r,o,i,a,s,l,d,c){xe(t,c++,n),++o[256];for(var u=Gt(o,15),f=u.t,p=u.l,h=Gt(i,15),m=h.t,b=h.l,C=Zn(f),P=C.c,j=C.n,E=Zn(m),M=E.c,U=E.n,x=new de(19),y=0;y<P.length;++y)++x[P[y]&31];for(var y=0;y<M.length;++y)++x[M[y]&31];for(var g=Gt(x,7),T=g.t,D=g.l,$=19;$>4&&!T[Gn[$-1]];--$);var B=d+5<<3,S=lt(o,Re)+lt(i,bt)+a,O=lt(o,f)+lt(i,m)+a+14+3*$+lt(x,T)+2*x[16]+3*x[17]+7*x[18];if(l>=0&&B<=S&&B<=O)return en(t,c,e.subarray(l,l+d));var L,I,N,F;if(xe(t,c,1+(O<S)),c+=2,O<S){L=ut(f,p,0),I=f,N=ut(m,b,0),F=m;var W=ut(T,D,0);xe(t,c,j-257),xe(t,c+5,U-1),xe(t,c+10,$-4),c+=14;for(var y=0;y<$;++y)xe(t,c+3*y,T[Gn[y]]);c+=3*$;for(var X=[P,M],K=0;K<2;++K)for(var re=X[K],y=0;y<re.length;++y){var te=re[y]&31;xe(t,c,W[te]),c+=T[te],te>15&&(xe(t,c,re[y]>>5&127),c+=re[y]>>12)}}else L=Xo,I=Re,N=Go,F=bt;for(var y=0;y<s;++y){var G=r[y];if(G>255){var te=G>>18&31;ct(t,c,L[te+257]),c+=I[te+257],te>7&&(xe(t,c,G>>23&31),c+=_t[te]);var k=G&31;ct(t,c,N[k]),c+=F[k],k>3&&(ct(t,c,G>>5&8191),c+=Qt[k])}else ct(t,c,L[G]),c+=I[G]}return ct(t,c,L[256]),c+I[256]},Zo=new Yt([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),wt=new ce(0),Ko=function(e,t,n,r,o,i){var a=i.z||e.length,s=new ce(r+a+5*(1+Math.ceil(a/7e3))+o),l=s.subarray(r,s.length-o),d=i.l,c=(i.r||0)&7;if(t){c&&(l[0]=i.r>>3);for(var u=Zo[t-1],f=u>>13,p=u&8191,h=(1<<n)-1,m=i.p||new de(32768),b=i.h||new de(h+1),C=Math.ceil(n/3),P=2*C,j=function(ee){return(e[ee]^e[ee+1]<<C^e[ee+2]<<P)&h},E=new Yt(25e3),M=new de(288),U=new de(32),x=0,y=0,g=i.i||0,T=0,D=i.w||0,$=0;g+2<a;++g){var B=j(g),S=g&32767,O=b[B];if(m[S]=O,b[B]=S,D<=g){var L=a-g;if((x>7e3||T>24576)&&(L>423||!d)){c=Kn(e,l,0,E,M,U,y,T,$,g-$,c),T=x=y=0,$=g;for(var I=0;I<286;++I)M[I]=0;for(var I=0;I<30;++I)U[I]=0}var N=2,F=0,W=p,X=S-O&32767;if(L>2&&B==j(g-X))for(var K=Math.min(f,L)-1,re=Math.min(32767,g),te=Math.min(258,L);X<=re&&--W&&S!=O;){if(e[g+N]==e[g+N-X]){for(var G=0;G<te&&e[g+G]==e[g+G-X];++G);if(G>N){if(N=G,F=X,G>K)break;for(var k=Math.min(X,G-2),V=0,I=0;I<k;++I){var Q=g-X+I&32767,ne=m[Q],oe=Q-ne&32767;oe>V&&(V=oe,O=Q)}}}S=O,O=m[S],X+=S-O&32767}if(F){E[T++]=268435456|Jt[N]<<18|Jn[F];var ve=Jt[N]&31,Xe=Jn[F]&31;y+=_t[ve]+Qt[Xe],++M[257+ve],++U[Xe],D=g+N,++x}else E[T++]=e[g],++M[e[g]]}}for(g=Math.max(g,D);g<a;++g)E[T++]=e[g],++M[e[g]];c=Kn(e,l,d,E,M,U,y,T,$,g-$,c),d||(i.r=c&7|l[c/8|0]<<3,c-=7,i.h=b,i.p=m,i.i=g,i.w=D)}else{for(var g=i.w||0;g<a+d;g+=65535){var q=g+65535;q>=a&&(l[c/8|0]=d,q=a),c=en(l,c+1,e.subarray(g,q))}i.i=a}return Jo(s,0,r+Yn(c)+o)};var _n=function(e,t,n,r,o){if(!o&&(o={l:1},t.dictionary)){var i=t.dictionary.subarray(-32768),a=new ce(i.length+e.length);a.set(i),a.set(e,i.length),e=a,o.w=i.length}return Ko(e,t.level==null?6:t.level,t.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,r,o)},Sa=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},Fo=function(e,t,n){for(var r=e(),o=e.toString(),i=o.slice(o.indexOf("[")+1,o.lastIndexOf("]")).replace(/\s+/g,"").split(","),a=0;a<r.length;++a){var s=r[a],l=i[a];if(typeof s=="function"){t+=";"+l+"=";var d=s.toString();if(s.prototype)if(d.indexOf("[native code]")!=-1){var c=d.indexOf(" ",8)+1;t+=d.slice(c,d.indexOf("(",c))}else{t+=d;for(var u in s.prototype)t+=";"+l+".prototype."+u+"="+s.prototype[u].toString()}else t+=d}else n[l]=s}return t},Xt=[],Ea=function(e){var t=[];for(var n in e)e[n].buffer&&t.push((e[n]=new e[n].constructor(e[n])).buffer);return t},Ca=function(e,t,n,r){if(!Xt[n]){for(var o="",i={},a=e.length-1,s=0;s<a;++s)o=Fo(e[s],o,i);Xt[n]={c:Fo(e[a],o,i),e:i}}var l=Sa({},Xt[n].e);return ba(Xt[n].c+";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage="+t.toString()+"}",n,l,Ea(l),r)};var ja=function(){return[ce,de,Yt,_t,Qt,Gn,Jt,Jn,Xo,Re,Go,bt,Zt,Zo,wt,ut,xe,ct,Gt,Kt,Zn,lt,en,Kn,Yn,Jo,Ko,_n,ei,Yo]};var Yo=function(e){return postMessage(e,[e.buffer])};var Ta=function(e,t,n,r,o,i){var a=Ca(n,r,o,function(s,l){a.terminate(),i(s,l)});return a.postMessage([e,t],t.consume?[e.buffer]:[]),function(){a.terminate()}};var _o=(function(){function e(t,n){if(typeof t=="function"&&(n=t,t={}),this.ondata=n,this.o=t||{},this.s={l:0,i:32768,w:32768,z:32768},this.b=new ce(98304),this.o.dictionary){var r=this.o.dictionary.subarray(-32768);this.b.set(r,32768-r.length),this.s.i=32768-r.length}}return e.prototype.p=function(t,n){this.ondata(_n(t,this.o,0,0,this.s),n)},e.prototype.push=function(t,n){this.ondata||dt(5),this.s.l&&dt(4);var r=t.length+this.s.z;if(r>this.b.length){if(r>2*this.b.length-32768){var o=new ce(r&-32768);o.set(this.b.subarray(0,this.s.z)),this.b=o}var i=this.b.length-this.s.z;this.b.set(t.subarray(0,i),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(i),32768),this.s.z=t.length-i+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=n&1,(this.s.z>this.s.w+8191||n)&&(this.p(this.b,n||!1),this.s.w=this.s.i,this.s.i-=2),n&&(this.s=this.o={},this.b=wt)},e.prototype.flush=function(t){if(this.ondata||dt(5),this.s.l&&dt(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var n=new ce(6);n[0]=this.s.r>>3;var r=en(n,this.s.r,wt);this.s.r=0,this.ondata(n.subarray(0,r>>3),!1)}},e})();function Qo(e,t,n){return n||(n=t,t={}),typeof n!="function"&&dt(7),Ta(e,t,[ja],function(r){return Yo(ei(r.data[0],r.data[1]))},0,n)}function ei(e,t){return _n(e,t||{},0,0)}var ka=typeof TextDecoder<"u"&&new TextDecoder,Aa=0;try{ka.decode(wt,{stream:!0}),Aa=1}catch{}var ni=3,Ma=4*1024,La=4*1024*1024,ti=32*1024;function Pa(e,t){return new Promise((n,r)=>{let o,i=setTimeout(()=>{o?.(),s(void 0)},4e3);function a(){o?.(),s(void 0,!0)}function s(l,d=!1){clearTimeout(i),t?.removeEventListener("abort",a),d?r(t.reason??new DOMException("The operation was aborted","AbortError")):n(l)}t?.addEventListener("abort",a,{once:!0});try{o=Qo(e,{level:ni},(l,d)=>s(l?null:d))}catch{s(void 0)}})}function ri(e,t){let n=typeof Worker=="function";return async r=>{if(w(e),n&&r.length>=Ma&&r.length<=La){let s=await Pa(r,e);if(w(e),s instanceof Uint8Array)return{parts:[s],size:s.length};if(n=!1,s===null)return null}let o=[],i=0,a=new _o({level:ni},s=>{o.push(s),i+=s.length});for(let s=0;s<r.length;s+=ti){let l=Math.min(s+ti,r.length);if(a.push(r.subarray(s,l),l===r.length),i>=r.length)return null;let d=t();d&&await d}return{parts:o,size:i}}}var Ia=new Set(["application/xhtml+xml","text/html","application/xml","text/xml","application/oebps-package+xml","application/x-dtbncx+xml","text/css","text/plain","image/svg+xml","font/ttf","font/otf"]);function oi(e,t,n){return e==="mimetype"||n==="store"?!1:n==="deflate"?!0:t?Ia.has(t.split(";",1)[0].trim().toLowerCase()):/\.(?:x?html?|xml|opf|ncx|css|txt|svg|ttf|otf)$/i.test(e)}var $a=4294967295,ii=65535,tn=128*1024,Oa=0,za=8,ge=new TextEncoder,Qn=new Uint32Array(256);for(let e=0;e<Qn.length;e++){let t=e;for(let n=0;n<8;n++)t=t&1?3988292384^t>>>1:t>>>1;Qn[e]=t}async function Na(e,t){let n=4294967295;for(let r=0;r<e.length;r+=tn){let o=Math.min(r+tn,e.length);for(let a=r;a<o;a++)n=Qn[(n^e[a])&255]^n>>>8;let i=t();i&&await i}return(n^4294967295)>>>0}function qa(){let e=new Date,t=Math.max(1980,Math.min(2107,e.getFullYear()));return[e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1,t-1980<<9|e.getMonth()+1<<5|e.getDate()]}function se(e,t){e.push(t&255,t>>>8&255)}function Se(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}function Ra(e,t,n,r,o,i,a,s){let l=[];se(l,20),se(l,2048),se(l,t),se(l,a),se(l,s),Se(l,n),Se(l,o),Se(l,r),se(l,e.length),se(l,0);let d=[];Se(d,67324752),d.push(...l);let c=[];return Se(c,33639248),se(c,20),c.push(...l),se(c,0),se(c,0),se(c,0),Se(c,0),Se(c,i),[new Uint8Array(d),new Uint8Array(c)]}function ai(e){if(e>=$a)throw new RangeError("EPUB 超出 ZIP32 容量限制")}async function Ua(e,t,n,r){let o=[e,t];for(let i of n)for(let a=0;a<i.length;a+=tn){o.push(new Blob([i.subarray(a,a+tn)]));let s=r();s&&await s}return new Blob(o)}var nn=class{constructor(){this.entries=[]}add(t,n,{type:r,compression:o="auto"}={}){if(this.entries.length>=ii-1)throw new RangeError("EPUB 超出 ZIP32 文件数量限制");if(!(n instanceof Uint8Array))throw new TypeError("Expected Uint8Array for EPUB resource");if(!["auto","store","deflate"].includes(o))throw new TypeError("Invalid ZIP compression policy");let i=ge.encode(t);if(!i.length||i.length>ii)throw new RangeError("EPUB 资源路径超出 ZIP32 限制");ai(n.length),this.entries.push({path:t,name:i,data:n,type:r,compression:o})}clear(){this.entries.length=0}async generate({compress:t=!0,signal:n,onProgress:r}={}){let o=this.entries;this.entries=[];let i=Ve(n),a=ri(n,i),s=[],l=[],d=[],c=[],u=0,f=0,[p,h]=qa(),m=o.length;try{if(o[0]?.path!=="mimetype")throw new Error("EPUB mimetype 必须是第一个资源");w(n),r?.(0,m),await i(!0);for(let C=0;C<m;C++){let{path:P,name:j,data:E,type:M,compression:U}=o[C];w(n);let x;if(t&&E.length&&oi(P,M,U))try{x=await a(E)}catch(O){if(w(n),O?.name==="AbortError")throw O}let y=x&&x.size<E.length,g=y?x.size:E.length,T=u+30+j.length+g;f+=46+j.length,ai(T+f+22);let D=await Na(E,i),[$,B]=Ra(j,y?za:Oa,D,E.length,g,u,p,h);c.push(await Ua($,j,y?x.parts:[E],i)),d.push(B,j),(c.length===128||C+1===m)&&(s.push(new Blob(c)),l.push(new Blob(d)),c.length=d.length=0),u=T,o[C]=null,r?.(C+1,m);let S=i();S&&await S}let b=[];return Se(b,101010256),se(b,0),se(b,0),se(b,m),se(b,m),Se(b,f),Se(b,u),se(b,0),new Blob([...s,...l,new Uint8Array(b)],{type:"application/epub+zip"})}finally{o.length=0}}};function si({html:e,images:t},n){if(!t?.length)return e;let o=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return o.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let s=n.get(a.slice(7));s?i.setAttribute("src",s.href):i.replaceWith("[图片下载失败]")}),Wn(o)}async function ci(e,t,n,r,{contentsLanguage:o,embedContents:i,synopsis:a,descriptionSource:s,tags:l=[],runChapterTask:d,imageConcurrency:c,compress:u=!0,signal:f,onHandoff:p}){let h=Bt(()=>c),m=h(()=>Do(f),f);m.catch(()=>{});try{return await b()}finally{await m.catch(()=>{})}async function b(){let C={n:0},P={},j=Po(a,C,P,n),E=[...j?.images??[]],M=0,U=await yt(e,d,async k=>{let V=n?n(k.title):k.title;try{let Q=await Ft(k,f),ne=ko(Q,C,P,n);return ne.images.forEach(oe=>E.push(oe)),{title:V,...ne}}catch(Q){return w(f),M++,{title:V,html:'<div class="chapter"><p>[抓取失败: '+_(Q&&Q.message)+" "+_(k.url)+"]</p></div>"}}},r,f),x=[],y=new Set;E.forEach(k=>{y.has(k.url)||(y.add(k.url),x.push(k))});let T=(await yt(x,h,async k=>{try{let{blob:V,extension:Q}=await Uo(await qo(k.url,f),k.url,f),ne=`images/${k.id}.${Q}`;return{id:k.id,href:ne,type:st[Q],data:new Uint8Array(await V.arrayBuffer())}}catch{w(f)}},(k,V)=>{V&&r(k,V,"images")},f)).filter(Boolean),D=new Map(T.map(k=>[k.id,k]));r(0,0,"cover");let $=await m;r(0,0,"packing");let B=Ve(f);await B(!0);let S=new nn;S.add("mimetype",ge.encode("application/epub+zip")),S.add("META-INF/container.xml",ge.encode(wo()));let O="esj-"+Date.now();$.data&&(S.add("OEBPS/"+Me.href,$.data,{type:Me.type}),S.add("OEBPS/"+Dn.href,ge.encode(xo(t.title)))),T.forEach(k=>S.add("OEBPS/"+k.href,k.data,{type:k.type})),T.forEach(k=>{delete k.data});let L=[];for(let[k,V]of U.entries()){let Q="chapter"+(k+1)+".xhtml";S.add("OEBPS/"+Q,ge.encode(Hn(V.title,si(V,D)))),L.push({id:"chapter"+(k+1),href:Q,title:V.title,sections:e[k].sections}),U[k]=null;let ne=B();ne&&await ne}let I=$.data?[Dn]:[],N=await o==="zh-Hant",F=N?"目錄":"目录";if(j){let k=N?"簡介":"简介";I.push({...Bn,title:k}),S.add("OEBPS/"+Bn.href,ge.encode(Hn(k,si(j,D))))}i&&I.push({...Vt,title:F}),I.push(...L);let W=$.data?[Me,...T]:T,X=Eo(I,n);i&&S.add("OEBPS/"+Vt.href,ge.encode(Fn(X,F,t.language))),S.add("OEBPS/"+Wt.href,ge.encode(Fn(X,F,t.language,{navigationDocument:!0}))),S.add("OEBPS/toc.ncx",ge.encode(Co(O,t.title,X)));let K=new Set(l.map(k=>Le(k).trim())),re=new Set;for(let k of K){if(!k)continue;let V=n?Le(n(k)).trim():k;V&&re.add(V)}let te=$o(s,n);S.add("OEBPS/package.opf",ge.encode(So(O,{...t,subjects:[...re],description:te},I,W,!!$.data)));let G=await S.generate({compress:u,signal:f,onProgress:(k,V)=>r(k,V,"packingProgress")});return w(f),Ht(t.title+".epub",G,{signal:f,onHandoff:p}),{images:T.length,coverStatus:$.status,failedChapters:M,failedImages:x.length-T.length}}}var Da={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},li={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function di(e,t,n){let{trigger:r,triggerLabel:o,root:i,dialog:a,dialogTitle:s,form:l,fields:d,close:c,moreSettings:u,titleInput:f,authorInput:p,rangeHint:h,rangePreview:m,status:b,elapsed:C,from:P,to:j,scriptOption:E,engineOptions:M,enginePanel:U,idiomsOption:x,originalOption:y}=Kr(e),g,T,D,$,B=0,S=0,O,L=Z,I,N,F,W,X,K,re,te=l.querySelector(".esj-options"),G=l.querySelector(".esj-progress-area"),k=l.querySelector(".esj-progress-track"),V=Gr(k.firstElementChild),Q=k.closest(".esj-track-motion"),ne=l.querySelector(".esj-tip-motion"),oe=l.querySelector("[data-cancel-download]"),ve=l.querySelector("[data-return-download]"),Xe=l.querySelector(".esj-tip"),q=Zr(Xe,()=>ee),ee,Ie=()=>"",$e=Bt(()=>L.chapterConcurrency),Oe=_r(v=>{C.textContent!==v&&(C.textContent=v,C.hidden=C.parentElement.hidden=!v)},Yr);function or(v){v.preventDefault(),v.returnValue=!0}function J(v,...A){return Qe[v][ee==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(R,Y)=>A[Y])}function ir(){if(ee=be(),o.textContent!==J("download")&&(o.textContent=J("download")),r.lang=ee,a.lang!==ee){a.lang=ee;for(let v of a.querySelectorAll("[data-text]"))v.textContent=J(v.dataset.text);for(let v of a.querySelectorAll("[data-aria]"))v.setAttribute("aria-label",J(v.dataset.aria));p.placeholder=J(p.dataset.placeholder),q.render(),a.open&&(St(),b.textContent=Ie())}}fe(ir);function ie(v=()=>"",A=!1){Ie=v;let R=v();b.textContent!==R&&(b.textContent=R),b.toggleAttribute("data-error",A)}function xt(){let v=P.valueAsNumber,A=j.valueAsNumber;return!Number.isInteger(v)||!Number.isInteger(A)||v<1||v>A||A>g.chapters.length?null:{start:v,end:A}}function St(){let v=g.chapters.length,A=xt(),Y=A?.start===1&&A.end===v&&g.extras.length?J("extras",g.extras.length):"";if(h.textContent=J("range",v)+Y,m.textContent="",!A)return;let he=g.chapters[A.start-1].title,ye=g.chapters[A.end-1].title;m.textContent=A.start===A.end?`「${he}」`:`「${he}」至「${ye}」`}function ft(v){y.dataset.text=v,y.textContent=J(v)}function on({start:v,end:A},R){let Y=new Set([v-1,Math.floor((v+A)/2)-1,A-1]);return vo(Array.from(Y,he=>g.chapters[he]),$e,R)}function ar(){Ge(!1);let v=S,A=xt();if(!A){ft("original");return}ft("originalPending"),O=setTimeout(async()=>{let R=W??(W=new AbortController);try{let Y=await on(A,R.signal);if(!a.open||v!==S||N)return;ft(Y),cr(Y)&&sn()}catch(Y){if(!R.signal.aborted)throw Y}},250)}function Ge(v=!0){clearTimeout(O),S++,v&&(W?.abort(),W=void 0)}function xi(v,A=!0){let R=g.chapters.length;P.max=j.max=String(R||1),P.value=R?"1":"",j.value=R?String(R):"",d.disabled=!R,f.value=D=$=v.title,p.value=v.author,T={...v,tags:A?v.tags:[],descriptionSource:A?v.synopsis:void 0},St()}function sr(){let v=E.value!=="original",A=x.closest(".esj-idioms-motion"),R=v&&M.value==="opencc";(!v&&U.contains(i.activeElement)||!R&&A.contains(i.activeElement))&&E.focus(),pe(U,v),pe(A,R);for(let Y of M)Y.disabled=!v||Y.value==="fanhuaji";x.disabled=!R}function an({script:v,engine:A,idioms:R}){let Y=E.value!==v||M.value!==A||x.checked!==R;return E.value=v,M.value=A,x.checked=R,sr(),Y}function cr(v){if(L.exportMode!=="auto"||I)return!1;let A=li[v];return an(A&&A!==ee?L:Z)}function lr(v){let A=M.value;return po(E.value,A,x.checked,J(A==="opencc"?"noOpenCC":"noConverter"),v)}function dr(v){X=!1,l.removeAttribute("data-original-pending");let A=!v||[...g.chapters,...g.extras].some(R=>!v.chapters.has(R.url));if(K=A&&re,v&&!K){let R=T;g=Rt(document,v.chapters),D===R.title&&f.value===$&&(f.value=D=$=v.book.title),p.value===R.author&&(p.value=v.book.author),T={...v.book,descriptionSource:v.book.synopsis},St()}return K?"originalRequired":A?"originalUnavailable":void 0}r.addEventListener("click",async()=>{if(a.open)return;let v=++B;if(await t,B!==v||a.open)return;ir(),Oe.reset(),pr(),F?.abort(),Ge(),F=new AbortController;let A=F;g=Rt(),l.reset(),I=!1,an(Z);let R=g.chapters.length;if(re=n(),X=!!(R&&(re||De()!=="0")),K=!1,l.toggleAttribute("data-original-pending",X),xi(En(),!X),d.disabled=!0,ie(R?X?()=>J("loadingOriginal"):void 0:()=>J("noChapters"),!R),a.showModal(),i.activeElement!==s&&s.focus({preventScroll:!0}),!R)return;let Y=X?Cn(A.signal).catch(()=>null):null,he=await Ne();if(!(!a.open||A.signal.aborted)){if(L=he,an(L.exportMode==="override"?L:Z),d.disabled=!1,Y){let ye=await Y;if(!a.open||A.signal.aborted||N||!X)return;let le=dr(ye);if(d.disabled=K,ie(le?()=>J(le):void 0,K),K)return}E.value!=="original"&&sn(),ar()}}),c.addEventListener("click",()=>a.close()),u.href=He(),u.addEventListener("click",v=>{if(N){v.preventDefault();return}!v.defaultPrevented&&v.button===0&&!v.ctrlKey&&!v.metaKey&&!v.shiftKey&&!v.altKey&&a.close()}),a.addEventListener("cancel",v=>{N&&v.preventDefault()}),a.addEventListener("close",()=>{a.open||(F?.abort(),F=void 0,B++,Ge(),Oe.reset())});for(let v of[P,j])v.addEventListener("input",()=>{St(),ar(),ie()});for(let v of[f,p])v.addEventListener("input",()=>ie());async function sn(){sr();let v=++B,A=E.value!=="original"&&M.value==="opencc"&&!Er();ie(A?()=>J("loadingOpenCC"):void 0);try{let R=await lr();if(!a.open||N||v!==B)return;f.value!==$&&(D=f.value),f.value=$=R?R(D):D,ie()}catch(R){a.open&&!N&&v===B&&ie(()=>R.message,!0)}}l.addEventListener("change",v=>{["script","engine","idioms"].includes(v.target.name)&&(I=!0,sn())});let cn,Ue,Et;function ln(){if(Ue=void 0,!Et)return;let{done:v,total:A,name:R}=Et;ie(()=>J(R,v,A)),V.update(v,A,R),A?(k.setAttribute("aria-valuemax",A),k.setAttribute("aria-valuenow",v)):(k.removeAttribute("aria-valuemax"),k.removeAttribute("aria-valuenow"))}function ur(){cancelAnimationFrame(Ue),Ue=Et=void 0}function fr(){cancelAnimationFrame(Ue),ln(),V.sync()}function pr(){pe(te,!0),pe(G,!1),u.removeAttribute("tabindex"),ie()}ve.addEventListener("click",()=>{N||!G.hasAttribute("data-expanded")||(d.disabled=K,Oe.reset(),pr(),(d.disabled?s:l.querySelector('button[value="txt"]')).focus({preventScroll:!0}))});function dn(){!N||N.delivered||N.controller.signal.aborted||(ur(),oe.disabled=!0,V.stop(),q.stop(),pe(ne,!1),ie(()=>J("cancellingDownload")),Ge(),N.controller.abort())}oe.addEventListener("click",dn),l.addEventListener("submit",async v=>{if(v.preventDefault(),N||d.disabled||!g.chapters.length)return;let A=f.value,R=A===$&&D===T.title,Y=(A===$?D:A).trim();if(!Y){ie(()=>J("missingTitle"),!0),f.focus();return}let he=xt();if(!he){ie(()=>J("invalidRange",g.chapters.length),!0);return}let ye={controller:new AbortController,delivered:!1};N=ye;let{signal:le}=ye.controller,pt=v.submitter?.value==="txt",Si=ee,Ei=L.exportMode==="auto"&&!I,Je=(Ee,Ze,ze="chapterProgress")=>{if(N!==ye||le.aborted||ye.delivered)return;let Ct=cn!==ze;cn=ze,Et={done:Ee,total:Ze,name:ze},Ct||document.hidden||Ze&&Ee===Ze?(cancelAnimationFrame(Ue),ln()):Ue===void 0&&(Ue=requestAnimationFrame(ln))},hr=()=>{ye.delivered=!0,oe.disabled=!0};Oe.start(),B++,Ge(!1),c.disabled=d.disabled=!0,u.setAttribute("tabindex","-1"),oe.disabled=oe.hidden=!1,ve.hidden=!0,pe(te,!1),pe(G,!0),pe(Q,!0),pe(ne,!0),oe.focus({preventScroll:!0}),V.start(),cn=void 0,q.start(),Je(0,0,"preparing"),document.addEventListener("visibilitychange",fr),window.addEventListener("beforeunload",or),window.addEventListener("pagehide",dn);try{if(X){Je(0,0,"loadingOriginal");let pn=Cn(le);F?.abort();let Ti=await pn;w(le);let ki=dr(Ti);if(K){ie(()=>J(ki),!0);return}if(!xt())throw new Error(J("invalidRange",g.chapters.length))}let Ee;Ei&&(Je(0,0,"detectingPreferences"),Ee=await on(he,le),ft(Ee),cr(Ee)),Je(0,0,"preparing");let Ze=E.value,ze=await lr(le);w(le);let Ct=R?D.trim():Y,un={title:ze?ze(Ct):Ct,author:p.value.trim(),language:Da[Ze]},{selection:mr,chapterCount:Ci,extraCount:ji}=no(g,he,pt?"txt":"epub"),fn=!pt&&Ze==="original"?Promise.resolve(Ee??on(he,le)).then(pn=>li[pn]??Si):un.language;typeof fn!="string"&&fn.catch(()=>{});let Ke=pt?await bo(mr,un,Ci,ji,ze,Je,$e,{signal:le,onHandoff:hr}):await ci(mr,{...un,source:T.source},ze,Je,{contentsLanguage:fn,embedContents:L.embedContents,compress:L.compressEpub,synopsis:L.embedSynopsis?T.synopsis:null,descriptionSource:T.descriptionSource,tags:L.embedTags?T.tags:[],runChapterTask:$e,imageConcurrency:L.imageConcurrency,signal:le,onHandoff:hr});w(le),ie(()=>[pt?J("doneTxt"):J("doneEpub",Ke.images),!pt&&J(Ke.coverStatus),Ke.failedChapters&&J("failedChapters",Ke.failedChapters),Ke.failedImages&&J("failedImages",Ke.failedImages)].filter(Boolean).join(" "))}catch(Ee){le.aborted?ie(()=>J("cancelledDownload")):ie(()=>J("exportError",Ee.message),!0)}finally{Ge(),y.dataset.text==="originalPending"&&ft("original"),ye.controller.abort(),ur(),q.stop(),V.stop(),pe(Q,!1),pe(ne,!1),oe.hidden=!0,ve.hidden=c.disabled=!1,window.removeEventListener("beforeunload",or),window.removeEventListener("pagehide",dn),document.removeEventListener("visibilitychange",fr),Oe.stop(),N=void 0,ve.focus({preventScroll:!0})}})}var ui=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",ho].join(","),fi=/\p{Script=Han}/u;function pi(e,t){return it(e,t?`${ui}, .forum-content`:ui)}async function hi(e,t){let[n,r]=await Promise.all([rt(),We()]),{body:o,state:i}=me(n);t||(t=!!(o&&(i!=="readable"||ae(o)!=="normal")));let a=e==="1"?[r.simplified]:e==="2"?[r.traditional]:Object.values(r),s=new Map;for(let l of pi(n.body,t)){let d=l.map(f=>f.data);if(!d.some(f=>fi.test(f)))continue;let c=JSON.stringify(d),u=a.map(f=>d.map(p=>Array.from(p,h=>f.get(h)??h).join("")));for(let f of[c,...u.map(p=>JSON.stringify(p))])s.has(f)?JSON.stringify(s.get(f))!==c&&s.set(f,null):s.set(f,d)}return{sources:s,preserveChapter:t}}function mi(e,t,n,r,o){let i=[];for(let a of pi(e,r)){let s=a.map(c=>c.data);if(!s.some(c=>fi.test(c)))continue;let l=o?s:n?.get(JSON.stringify(s));if(!l)continue;let d=Un(l,t);for(let[c,u]of a.entries())u.data!==d[c]&&i.push({node:u,before:u.data,after:d[c]})}return i}var Ba=".offcanvas-wrapper .forum-content",er=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function tr(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function nr(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function Fa(){let e=tr();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${er}`)].some(t=>nr(t,e)))}function Ha(e,t,n){let r=n?t.cloneNode(!0):t;n&&at(r,n);let o=it(e),i=it(r);if(o.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[s,l]of o.entries()){let d=i[s];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[c,u]of l.entries()){let f=d[c];if(u.parentElement.localName!==f.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==f.data&&a.push({node:u,before:u.data,after:f.data})}}return a}function gi(e,t,n){let r=Z,o=0,i=!1,a=!1,s,l=!1,d,c,u,f=0,p=[],h,m;function b(){for(let{node:y,before:g,after:T}of p)y.data===T&&(y.data=g);p=[]}function C(){return c||(c=De()==="0"?Promise.resolve(s.cloneNode(!0)):rt().then(y=>{let{state:g,body:T}=me(y);if(g!=="readable")throw new Error("Original chapter unavailable");return T}).catch(y=>{throw c=void 0,y})),c}function P(){let{readingScope:y,readingScript:g,readingIdioms:T}=r;if(y!=="site"){h=m=void 0,e.setConverter(void 0);return}let D=`${g}:${T}`;if(h===D)return;h=D;let $=m=Fe(g,T);$.then(B=>{$===m&&e.setConverter(B)},()=>{$===m&&(h=m=void 0,e.setConverter(void 0))})}function j(){if(i||!a||r.readingScope!=="chapter"||r.readingMode!=="override")return;let{state:y,body:g}=me(document);y==="readable"&&ae(g)==="normal"&&Be().catch(()=>{})}async function E(){let{readingScope:y,readingMode:g,readingScript:T,readingIdioms:D}=r,$=De(),B=y!=="default"&&!!(s&&(!l||ae(s)!=="normal")),S=`${y}:${g}:${T}:${$}:${D}:${B}`;if(u===S)return;u=S;let O=++f;if(b(),!(y==="default"||y==="chapter"&&(!s?.isConnected||B)))try{if(y==="site"){let L=$==="0",[I,N]=await Promise.all([m??Fe(T,D),L?void 0:hi($,B)]);if(O!==f)return;p=mi(document.body,I,N?.sources,B||N?.preserveChapter||ae(s)!=="normal",L),L&&p.length&&location.pathname.startsWith("/detail/")&&to()}else{let L=s,I,N;if(g==="auto"){let F;if([I,F]=await Promise.all([C(),We().catch(()=>{})]),O!==f||!F||ae(I)!=="normal"||ae(L)!=="normal")return;let W=qn(I.textContent,F);if(W!=="originalSimplified"&&W!=="originalTraditional")return;(W==="originalSimplified"?"simplified":"traditional")!==T&&(N=await Fe(T,D))}else[I,N]=await Promise.all([C(),Fe(T,D)]);if(O!==f||!L.isConnected||ae(I)!=="normal"||ae(L)!=="normal")return;p=Ha(L,I,N)}for(let{node:L,after:I}of p)L.data=I}catch(L){if(O!==f)return;u=void 0,console.warn("ESJ Helper: online reading conversion unavailable",L)}}function M(y){r=y,t?.(r.readingScope),P(),x()}async function U(y=Ne()){let g=++o,T=await y;g===o&&M(T)}function x(){if(!i){j();return}let g=r.readingScope==="site"||r.readingScope==="chapter"&&(a||Fa())?document.querySelector(Ba):null,T=!!(g&&me(document).state==="readable");(g!==s||T!==l)&&(g!==s&&(d?.(),d=g&&go(g,x)),s=g,l=T,c=void 0,u=void 0),E()}return document.addEventListener("click",y=>{!y.target.closest?.(".customizer-text-switch > .trans[data-encode]")||r.readingScope==="default"||(f++,u=void 0,b(),setTimeout(()=>{P(),x()},0))},!0),fe(x),Rr(y=>{o++,M(y)}),window.addEventListener("pageshow",y=>{y.persisted&&U()}),document.addEventListener("visibilitychange",()=>{document.hidden||U()}),U(n),{hasSiteConversion:()=>r.readingScope==="site"&&p.length>0,confirmChapter(){a=!0,x()},refreshStructure:x,start(){i=!0,x()}}}function vi(){let e=document.title,t=e,n,r,o,i;function a(){if(document.title!==t&&(e=document.title),n===void 0&&r&&o!==e){o=e,i=e;try{i=r(e)}catch{}}t=n??(r?i:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(s){n=s,a()},setConverter(s){if(r===s){document.title!==t&&a();return}r=s,o=void 0,a()}}}var Wa=2e3,rr=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Va=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],Xa=Va.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),rn=`a:is(${Xa.join(",")}, [href^="mqqapi:" i])`,yi="esj-community-wrapper";function bi(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(yi,!!n.firstElementChild?.matches(`${rn}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function wi(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${rr} > :is(.discord, .qq, .${yi}, ${rn}),
    ${rr} > * > ${rn}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${rr} > :has(> ${rn}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:s}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",s)}let n=Nr();t(n);let r=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(Z),Math.min(Wa,n.expiresAt-Date.now())):void 0,o=0;async function i(){let a=++o,s=await Ne();return a===o&&(clearTimeout(r),t(s)),s}return Ur(a=>{o++,clearTimeout(r),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&i()}),document.addEventListener("visibilitychange",()=>{document.hidden||i()}),i()}function Ga(e){if(!Mr()){e?.();return}let t=wi();Wr(),kr();let n=xr(),r=vi(),o=location.pathname.startsWith("/detail/"),i=tr(),a=new Promise(jr),s,l,d,c,u="default",f,p=gi(r,b=>{u=b,d?.setReadingScope(b)},t);function h(){!s||!l||(d=Lr(n,s,l),d.setReadingScope(u),c&&d.attachReadingHint(c))}function m(b){je(b,[[".customizer-body",C=>{s=C,h()}],[".customizer-toggle",C=>{l=C,h()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",C=>{c=C.parentElement,vr(c),d?.attachReadingHint(c)}]])}ht(()=>document.body,b=>{let C=Ar(b),P=[[".customizer",m],[".navbar .toolbar .tools",bi],["body > .offcanvas-wrapper",j=>{if(o||i){let M=o?".book-detail":`${er}[href*="${i}"]`;je(j,[[M,U=>{(o||nr(U,i))&&(j.classList.add("esj-novel-comments"),o||p.confirmChapter())}]]),i&&je(j,[[".forum-content",p.refreshStructure]])}let E;try{E=Vr(n,r,j,C),je(j,[[".site-footer .footer-copyright",E]])}catch(M){console.warn("ESJ Helper: settings page unavailable",M)}finally{e?.(!!E)}}]];o&&P.push([".book-detail .sp-buttons",j=>{f=j,di(j,a,p.hasSiteConversion),t.then(({exportMode:E,engine:M,script:U})=>{E==="override"&&M==="opencc"&&U!=="original"&&Be().catch(()=>{})})}]),je(b,P),a.then(()=>{yr(),d?.finishLayout();let j=document.getElementById("esj-download-trigger");j?.nextElementSibling&&f.append(j),p.start()})})}if(window.self===window.top){let e=Hr();ht(()=>document.head,()=>{try{Ga(e)}catch(t){throw e?.(),t}})}})();
})();
