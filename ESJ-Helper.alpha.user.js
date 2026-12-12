// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.6.1-alpha.4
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
(()=>{var jt,Ct=!1,fr=new Set;function xi(){if(!Ct||!jt)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),r=n.findIndex(l=>l.startsWith(t)),o=n[r]?.slice(t.length),i=o==="2"?"1":o==="1"?"2":void 0;if(!i||r>0&&Ue()===i){Ct=!1;return}let a=jt.querySelector(`.trans[data-encode="${i}"]`);if(!a)return;Ct=!1;let s=new MouseEvent("click",{bubbles:!0,cancelable:!0});s.preventDefault(),a.dispatchEvent(s)}function Tt(){xi();for(let e of fr)e()}function pr(e){jt=e,new MutationObserver(Tt).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Tt()}function hr(){Ct=!0,window.addEventListener("pageshow",Tt),Tt()}function Ue(){return jt?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ye(){let e=Ue();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function fe(e){fr.add(e),e()}function S(e){if(e?.aborted)throw e.reason??new DOMException("Aborted","AbortError")}function pn(e,t){return t?new Promise((n,r)=>{function o(){t.removeEventListener("abort",o);try{S(t)}catch(a){r(a)}}function i(a){return s=>{t.removeEventListener("abort",o),t.aborted?o():a(s)}}Promise.resolve(e).then(i(n),i(r)),t.aborted?o():t.addEventListener("abort",o,{once:!0})}):e}function Ke(e,t){let n;return async r=>{if(S(r),!n){let i=new AbortController,a={controller:i,readers:0,settled:!1};a.promise=Promise.resolve().then(()=>e(i.signal)).then(s=>(a.settled=!0,s),s=>{throw a.settled=!0,n===a&&(n=void 0),s}),n=a}let o=n;o.readers++;try{return await pn(o.promise,r)}finally{!--o.readers&&!o.settled&&(n===o&&(n=void 0),t?.(),o.controller.abort())}}}var kt=2e4,Ye=6e3;function At(e,t){return new Promise((n,r)=>{S(t);let o=setTimeout(()=>{t?.removeEventListener("abort",i),n()},e);function i(){clearTimeout(o);try{S(t)}catch(a){r(a)}}t?.addEventListener("abort",i,{once:!0})})}async function ue(e,t,n,r){let o=t?.signal;S(o);let i=new AbortController,a=()=>i.abort();o?.addEventListener("abort",a,{once:!0});let s=setTimeout(()=>i.abort(),n);try{let l=await fetch(e,{...t,signal:i.signal});if(!l.ok)throw new Error("HTTP "+l.status);let d=await r(l);return S(o),d}catch(l){throw S(o),i.signal.aborted?new Error("请求超时"):l}finally{clearTimeout(s),o?.removeEventListener("abort",a)}}function hn(e,t,n){let r=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return r?new Promise((o,i)=>{S(n);let a,s=!1,l=setTimeout(()=>{c(new Error("图片请求超时")),u()},t);function d(h,g){s||(s=!0,clearTimeout(l),n?.removeEventListener("abort",f),h(g))}function c(h){d(i,h)}function u(){try{a?.abort?.()}catch{}}function f(){try{S(n)}catch(h){c(h)}u()}n?.addEventListener("abort",f,{once:!0});function p(h){if(s)return;if(h.status<200||h.status>=300){c(new Error("图片请求失败：HTTP "+h.status));return}let g=h.response,x=g?.type?.split(";")[0].trim();if(!g?.size||x&&!x.startsWith("image/")&&x!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}d(o,g)}try{a=r({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:p,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof a?.then=="function"&&a.then(p,c),n?.aborted&&u()}catch(h){c(h)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var Ee="2.6.1-alpha.4",Si="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",gr="esj-helper-release-check",Ei=360*60*1e3,Ci=900*1e3;function mn(e,t){let n=a=>{let s=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!s)throw new Error("Invalid script version");let l=s[4]==="alpha"?0:s[4]==="beta"?1:2;return[Number(s[1]),Number(s[2]),Number(s[3]),l,Number(s[5]??0)]},r=n(e),o=n(t),i=r.findIndex((a,s)=>a!==o[s]);return i===-1?0:Math.sign(r[i]-o[i])}function mr(){try{let e=JSON.parse(localStorage.getItem(gr));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&mn(Ee,e.version),e}catch{}return{version:null,nextCheck:0}}function vr(){let e=mr(),t,n=new Set;function r(){for(let d of n)d()}function o(d,c){e={version:d,nextCheck:Date.now()+c},r();try{localStorage.setItem(gr,JSON.stringify(e))}catch{}}async function i(){let d=await ue(Si,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},Ye,f=>f.text()),c=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=mn(Ee,c);return{version:c,comparison:u}}function a(){return t||(t=i().then(d=>(o(d.version,Ei),d),d=>{throw o(e.version,Ci),d}).finally(()=>{t=void 0})),t}function s(){let d=mr();d.nextCheck>e.nextCheck&&(e=d),r(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&mn(Ee,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:s,hasUpdate:l,subscribe:d=>n.add(d)}}var ji="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",Ti="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN",ki=12e3,gn=new Map,yr,vn;function Ai(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:r,to:o,input:i}=t.dataset,a=r+":"+o;n.has(a)||n.set(a,e.Converter({from:r,to:o})),t.dataset.output=n.get(a)(i)}),t.dataset.ready=""}function Mi(){let e=document.createElement("script");if(e.textContent=`(${Ai.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>r=>{Object.assign(e.dataset,{from:t,to:n,input:r});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function De(){return vn||(vn=new Promise((e,t)=>{let n=document.createElement("script"),r=(i,a)=>{clearTimeout(o),n.onload=n.onerror=null,n.remove(),i?t(i):e(a)},o=setTimeout(()=>r(new Error("OpenCC load timed out")),ki);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;r(null,typeof a?.Converter=="function"?a:Mi())}catch(i){r(i)}},n.onerror=()=>r(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=Ti;try{n.src=ji,document.head.appendChild(n)}catch(i){r(i)}}).then(e=>(yr=e,e)).catch(e=>{throw vn=void 0,e})),vn}async function Be(e,t,n){let r=await pn(De(),n);S(n);let o=e+":"+t;if(!gn.has(o)){let i=t?"twp":"tw",a=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};gn.set(o,r.Converter(a))}return gn.get(o)}function br(){return!!yr}var Qe={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],elapsedLabel:["已用時","已用时"],cancelDownload:["取消下載","取消下载"],cancellingDownload:["正在取消…","正在取消…"],cancelledDownload:["下載已取消","下载已取消"],returnDownload:["返回下載設定","返回下载设置"],writingTxt:["正在產生 TXT…","正在生成 TXT…"],elapsedTime:["匯出耗時","导出耗时"],chapterProgress:["正在下載章節 {0} / {1}","正在下载章节 {0} / {1}"],images:["正在下載插圖 {0} / {1}","正在下载插图 {0} / {1}"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],packingProgress:["正在打包 EPUB（{0} / {1}）","正在打包 EPUB（{0} / {1}）"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function pt(e,t){let n=e();if(n){t(n);return}let r=new MutationObserver(()=>{let i=e();i&&(r.disconnect(),t(i))}),o=document.documentElement;r.observe(o||document,{childList:!0,subtree:!o})}function xr(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var wr=5e3;function Ce(e,t){let n=new Map(t),r,o=new MutationObserver(c=>{for(let{addedNodes:u}of c)for(let f of u)if(!(f.nodeType!==Node.ELEMENT_NODE||!e.contains(f))&&(a(p=>f.matches(p)?f:f.querySelector(p)),!n.size))return});function i(){o.disconnect(),clearTimeout(r)}function a(c){for(let[u,f]of n){let p=c(u);p&&(n.delete(u),f(p))}n.size||(i(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",i))}function s(){a(c=>e.querySelector(c))}function l(){clearTimeout(r),s(),n.size&&(r=setTimeout(i,wr))}function d(c){c.persisted&&(o.observe(e,{childList:!0,subtree:!0}),l())}s(),n.size&&(o.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",i),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):r=setTimeout(i,wr))}var ht="esj-helper-compact-nav",_e="#esj-helper-settings-view";function He(){return new URL(_e,location.href).href}function yn(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function Mt(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function Er(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${ht} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${ht} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function Sr(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function Li(e,t,n){let r=e.closest(".navbar"),o=t.closest(".site-branding"),i;function a(){let{width:d,left:c,right:u}=e.getBoundingClientRect();if(!d){r.classList.remove(ht);return}let f=r.classList.contains(ht)?t.getBoundingClientRect().width:0,p=-1/0;for(let g of o.querySelectorAll(".site-logo, .offcanvas-toggle")){if(g===t)continue;let x=Sr(g);if(!x)continue;let T=g.parentElement===t.parentElement&&t.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING;p=Math.max(p,x.right-(T?f:0))}let h=1/0;for(let g of n.children){let x=Sr(g);x&&(h=Math.min(h,x.left))}r.classList.toggle(ht,c<p+8||u>h-8)}function s(){i===void 0&&(i=requestAnimationFrame(()=>{i=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(s);for(let c of[r,o,e,n])d.observe(c)}let l=new MutationObserver(s);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",s),window.addEventListener("orientationchange",s),window.addEventListener("pageshow",s),a()}function Cr(e){let t=[],n,r=!1,o,i;function a({link:c,label:u}){c.lang=n;let f=yn(n);u.textContent!==f&&(u.textContent=f)}function s({menu:c,item:u,link:f,activeItems:p}){if(u.classList.toggle("active",r),r){for(let h of c.querySelectorAll(":scope > li.active"))h!==u&&(p.add(h),h.classList.remove("active"));f.setAttribute("aria-current","page")}else{for(let h of p)h.classList.add("active");p.clear(),f.removeAttribute("aria-current")}}function l(c,u){function f(){[...c.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(j=>j.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}f();let p=document.createElement("li"),h=document.createElement("a"),g=document.createElement("span");h.href=He(),h.className="esj-helper-settings-link",u?(g.append(h),p.append(g),h.addEventListener("click",Mt)):(h.append(g),p.append(h));let x={menu:c,item:p,link:h,label:u?h:g,activeItems:new Set};t.push(x),a(x),c.append(p),s(x),new MutationObserver(()=>{p.parentElement===c&&(c.lastElementChild!==p&&(c.append(p),f()),r&&s(x))}).observe(c,{childList:!0})}function d(){if(!i||!o)return;let c,u;function f(){c&&u&&Li(o,c,u)}Ce(o.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',p=>{c=p,f()}],[".toolbar .tools",p=>{u=p,f()}]])}return fe(()=>{n=ye();for(let c of t)a(c)}),Ce(e,[["#mobile-menu .offcanvas-menu > ul.menu",c=>{i=c,l(c,!0),d()}],[".navbar .site-menu > ul",c=>{o=c,l(c,!1),d()}]]),c=>{r=c;for(let u of t)s(u)}}var Lt=["正在檢查更新…","正在检查更新…"];function Pt(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function It(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var et='"Maven Pro", Helvetica, Arial, sans-serif';function jr(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${et} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function Tr(e,t,n){let r=document.createElement("span");r.className="esj-helper-update-dot",r.hidden=!0,r.setAttribute("role","img"),r.setAttribute("aria-label","有新版本"),n.appendChild(r);let o=document.createElement("style");o.textContent=`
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
    `,document.head.appendChild(o),t.classList.add("esj-helper-customizer");let i=document.createElement("p");i.className="esj-customizer-reading-hint",i.hidden=!0;let a=document.createElement("span");a.style.fontFamily=et,i.attachShadow({mode:"open"}).append(a);let s=document.createElement("div");s.id="esj-helper-settings";let l=s.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${et}; }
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
      <p class="version">ESJ Helper V${Ee}</p>
      <div class="actions">
        <button type="button" id="diagnostics"></button>
        <span class="separator" aria-hidden="true"></span>
        <button type="button" id="check-update"><span class="update-label"></span><span class="update-action-dot" aria-hidden="true" hidden></span></button>
      </div>
      <div class="actions"><a id="more-settings"></a></div>
      <p class="result" role="status" hidden>
        <span></span>
        <a target="_blank" rel="noopener noreferrer" hidden>查看新版</a>
      </p>`,t.appendChild(s);let d=l.getElementById("diagnostics"),c=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=He();let f=c.querySelector(".update-label"),p=c.querySelector(".update-action-dot"),h=l.querySelector(".result"),g=h.querySelector("span"),x=h.querySelector("a"),T=[d,c],L,j=!1;e.subscribe(E);function E(){let y=e.hasUpdate(),b=s.lang==="zh-Hans",v=b?"检查更新":"檢查更新",I=b?"[发现新版本]":"[發現新版本]";f.textContent=y?v+I:v,r.hidden=p.hidden=!y}function A(){let y=ye(),b=y==="zh-Hans";s.lang=i.lang=y,d.textContent=b?"诊断":"診斷",u.textContent=Qe.moreSettings[Number(b)],a.textContent=b?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",E(),L&&(g.textContent=L(b)),x.href=Pt(b),x.hidden=!j}async function C(y,b){j=!1,L=y,T.forEach(v=>{v.disabled=!0}),h.hidden=!1,A();try{L=await b()}finally{A(),T.forEach(v=>{v.disabled=!1})}}return d.addEventListener("click",()=>C(y=>y?"正在诊断…":"正在診斷…",async()=>{let y=await De().then(()=>!0,()=>!1);return b=>b?`网页注入已加载
OpenCC依赖库${y?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${y?"已載入":"載入失敗"}`})),c.addEventListener("click",()=>C(y=>Lt[Number(y)],async()=>{let{message:y,available:b}=await It(e);return j=b===!0,v=>y[Number(v)]})),fe(A),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(y){y.after(i)},setReadingScope(y){i.hidden=y==="default"},finishLayout(){s.nextElementSibling&&t.append(s)}}}var tt="esj-helper-preferences",bn="esj-helper-early-styles";var gt={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},Z=Object.freeze({embedSynopsis:!0,embedContents:!0,embedTags:!0,compressEpub:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:gt.chapterConcurrency[1],imageConcurrency:gt.imageConcurrency[1]});function Pi(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(tt,null),write:e=>GM.setValue(tt,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(tt,null),write:e=>GM_setValue(tt,e)}}var je=Pi(),$t=new EventTarget,Mr=!!je,zt,kr=Promise.resolve();function Lr(e){let t=kr.then(e);return kr=t.catch(()=>{}),t}function Ar(e,t){let n=Z[t];return!Number.isInteger(e)||e<1||e>6?n:gt[t].reduce((r,o)=>Math.abs(o-e)<Math.abs(r-e)?o:r,n)}function Pr(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,embedTags:t.embedTags!==!1,compressEpub:t.compressEpub!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:Z.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:Z.script,engine:t.engine==="opencc"?"opencc":Z.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:Z.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:Z.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:Ar(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:Ar(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function wn(){try{return Pr(localStorage.getItem(tt))}catch{return null}}function mt(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function Ir(){if(!je)return mt(wn()??Z);try{let e=JSON.parse(localStorage.getItem(bn)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...mt(e),expiresAt:e.expiresAt}}catch{}return mt(Z)}function Ot(e){if(je)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(bn,JSON.stringify({...mt(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(bn)}catch{}}function Oe(){return Lr(async()=>{if(zt)return zt;if(je)try{let e=Pr(await je.read()),t=e?null:wn();t&&await je.write(JSON.stringify(t));let n=e??t??Z;return Ot(n),n}catch{Ot()}return wn()??Z})}function $r(e){return $t.dispatchEvent(new CustomEvent("early-styles",{detail:mt(e)})),$t.dispatchEvent(new CustomEvent("change",{detail:e})),Lr(async()=>{try{let t=JSON.stringify(e);return je?await je.write(t):localStorage.setItem(tt,t),zt=void 0,Ot(e),je?"shared":"local"}catch{return zt=e,Ot(),"temporary"}})}function zr(e){$t.addEventListener("change",t=>e(t.detail))}function Or(e){$t.addEventListener("early-styles",t=>e(t.detail))}var Ne={...Qe,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],embedTags:["嵌入作品標籤","嵌入作品标签"],tagsHint:["將網站的作品標籤寫入 EPUB 中繼資料","将网站的作品标签写入 EPUB 元数据"],compressEpub:["EPUB 無損壓縮","EPUB 无损压缩"],compressHint:["在不降低內容品質的情況下縮小檔案體積","在不降低内容质量的情况下减小文件体积"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function xn(e,t=["default","auto","override"]){return t.map((n,r)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${r===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function Nr(e){return gt[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function qr(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${xn("exportMode")}</div>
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
              <div class="esj-setting-modes">${xn("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${xn("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${Nr("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${Nr("imageConcurrency")}</select>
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
          <span><span data-label="installed"></span> <strong>V${Ee}</strong></span>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${Mr?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:r,embedContents:o,embedTags:i,compressEpub:a,exportMode:s,script:l,engine:d,idioms:c}=n.elements,u=e.querySelector("#esj-reading-preferences"),{hideComments:f,hideSocialIcons:p,readingScope:h,readingMode:g,readingScript:x,readingIdioms:T}=u.elements,L=e.querySelector("#esj-network-preferences"),{chapterConcurrency:j,imageConcurrency:E}=L.elements,A=e.querySelectorAll("[data-preference-fields]"),C=n.querySelector("#esj-export-mode-hint"),y=n.querySelector("[data-option-group]"),b=u.querySelector("#esj-reading-mode-hint"),v=u.querySelector("#esj-reading-scope-hint"),I=u.querySelector("[data-reading-modes]"),D=u.querySelector("[data-reading-options]"),R=n.querySelector("[data-save-status]"),B=e.querySelector("[data-reset-status]"),w=e.querySelector("[data-reset-preferences]"),P=e.querySelector(".esj-reset-dialog"),$=e.querySelector("[data-check-updates]"),O=e.querySelector("[data-update-result]"),U=e.querySelector("[data-update-status]"),W=e.querySelector("[data-update-link]"),G=0,X,K,re=0,te=0,V;function k(){let N=l.value==="original";y.disabled=s.value==="default",d.disabled=N,c.closest("[data-idioms-row]").hidden=d.value!=="opencc"||N,C.textContent=Ne[s.value+"Hint"][G],I.hidden=h.value!=="chapter",D.hidden=h.value==="default",v.textContent=Ne[h.value+"ScopeHint"][G],b.textContent=Ne[g.value==="override"?"readingOverrideHint":"readingAutoHint"][G]}function F(){R.textContent=Ne[X]?.[G]??"",B.textContent=Ne[K]?.[G]??""}async function _(N,ee=!1){let Pe=++te;X=K=void 0,F();let Ie=await $r(N);if(Pe!==te)return;let $e=Ie==="temporary"?"saveFailed":Ie==="local"?"saveLocal":void 0;ee?K=Ie==="shared"?"resetDone":Ie==="local"?"resetLocal":$e:X=$e,F()}function ne(N){R.textContent="",R=N.currentTarget.querySelector("[data-save-status]"),_({embedSynopsis:r.checked,embedContents:o.checked,embedTags:i.checked,compressEpub:a.checked,exportMode:s.value,script:l.value,engine:d.value,idioms:c.checked,hideComments:f.checked,hideSocialIcons:p.checked,readingScope:h.value,readingMode:g.value,readingScript:x.value,readingIdioms:T.checked,chapterConcurrency:Number(j.value),imageConcurrency:Number(E.value)}),k()}n.addEventListener("change",ne),u.addEventListener("change",ne),L.addEventListener("change",ne);function oe(){U.textContent=V?.message[G]?.replace(/。/g,"")??"",W.href=Pt(G===1),W.hidden=V?.available!==!0,O.hidden=!V}$.addEventListener("click",async()=>{$.disabled=!0,V={message:Lt},oe(),V=await It(t),$.disabled=!1,oe()});function ge(N){r.checked=N.embedSynopsis,o.checked=N.embedContents,i.checked=N.embedTags,a.checked=N.compressEpub,s.value=N.exportMode,l.value=N.script,d.value=N.engine,c.checked=N.idioms,f.checked=N.hideComments,p.checked=N.hideSocialIcons,h.value=N.readingScope,g.value=N.readingMode,x.value=N.readingScript,T.checked=N.readingIdioms,j.value=N.chapterConcurrency,E.value=N.imageConcurrency,k()}w.addEventListener("click",()=>{P.showModal()}),P.addEventListener("submit",N=>{N.preventDefault(),P.open&&(P.close(),N.submitter?.value==="reset"&&(ge(Z),_(Z,!0)))});async function Ve(){let N=++re;w.disabled=!0;for(let Pe of A)Pe.disabled=!0;let ee=await Oe();if(N===re){ge(ee),w.disabled=!1;for(let Pe of A)Pe.disabled=!1}}return fe(()=>{G=ye()==="zh-Hans"?1:0;for(let N of e.querySelectorAll("[data-label]"))N.textContent=Ne[N.dataset.label][G];for(let N of[j,E]){let ee=N.options[1];ee.textContent=`${ee.value}（${Ne.defaultMode[G]}）`}y.setAttribute("aria-label",Ne.exportPreferences[G]),k(),F(),oe()}),{loadPreferences:Ve,closeResetDialog:()=>P.close()}}var z="esj-helper-settings-page",Te="esj-helper-settings-open",Nt="esj-helper-settings-route-style",Rr=`
    :root.${Te} body > .offcanvas-wrapper > :not(#${z}),
    :root.${Te} body > .navbar > .customizer,
    :root.${Te} body > .navbar > .customizer-backdrop,
    :root.${Te} body > .scroll-to-top-btn,
    :root.${Te} body > .scroll-to-end-btn { display: none !important; }
`;function Ur(){if(location.hash!==_e)return;let e,t,n=!0;function r(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(Te),window.removeEventListener("hashchange",i),window.removeEventListener("pagehide",o))}function o(){r()}function i(){location.hash!==_e&&o()}return pt(()=>document.documentElement,a=>{if(!n||location.hash!==_e||document.getElementById(Nt))return;let s=document.createElement("style");s.id=Nt,s.textContent=Rr,(document.head||a).append(s),e=a,e.classList.add(Te),t=setTimeout(o,4e3),window.addEventListener("hashchange",i),window.addEventListener("pagehide",o)}),r}function Dr(){let e=document.createElement("style"),t=!document.getElementById(Nt);t&&(e.id=Nt),e.textContent=`${t?Rr:""}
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
  `,document.head.append(e)}function Br(e,t,n,r){let o=document.createElement("main");o.id=z,o.hidden=!0,o.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,o.setAttribute("aria-labelledby","esj-helper-settings-title");let i=o.querySelector("h1"),{loadPreferences:a,closeResetDialog:s}=qr(o.querySelector(".esj-settings-panels"),e);function l(){let c=ye();o.lang=c,i.textContent=yn(c),o.hidden||t.setViewTitle(i.textContent+" - ESJ Zone")}function d(){let c=location.hash===_e;document.documentElement.classList.toggle(Te,c),c!==!o.hidden&&(c||s(),o.hidden=!c,r(c),c?(a(),t.setViewTitle(i.textContent+" - ESJ Zone"),Mt(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),i.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(o);try{d()}catch(c){throw document.documentElement.classList.remove(Te),o.remove(),r(!1),t.setViewTitle(void 0),c}return fe(l),document.addEventListener("click",c=>{if(o.hidden||c.defaultPrevented||c.button!==0||c.ctrlKey||c.metaKey||c.shiftKey||c.altKey)return;let u=c.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let f=new URL(location.href);f.hash="",u.href===f.href&&(c.preventDefault(),history.pushState(history.state,"",u.href),d(),Mt())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",c=>{c.persisted&&!o.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!o.hidden&&a()}),c=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=He(),u.textContent=`ESJ Helper V${Ee}`,c.prepend(u,document.createElement("br"))}}function Hr(e){let t=e;for(let n=0;n<3;n++)t-=(t*(1.26+t*(-.78+.52*t))-e)/(1.26+1.56*t*(t-1));return t*t*(3-2*t)}function Fr(e){let t=matchMedia("(prefers-reduced-motion: reduce)"),n=!1,r,o,i,a,s,l,d,c,u;function f(T,L){T!==c&&(e.style.left=(c=T)*100+"%"),L!==u&&(e.style.width=(u=L)*100+"%")}function p(){r!==void 0&&cancelAnimationFrame(r),r=o=void 0}function h(){r===void 0&&n&&!document.hidden&&!t.matches&&(r=requestAnimationFrame(g))}function g(T){if(r=void 0,!n||document.hidden||t.matches){o=void 0;return}let L=T-(o??T);o=T;let j=0,E=.3;if(a===null){l=(l+L)%1600;let A=l/(1600/2);j=(1-.3)*Hr(A<=1?A:2-A)}else s+=(a-s)*-Math.expm1(-L/120),a-s<2e-4&&(s=a),E=s;if(d)if(d.elapsed+=L,d.elapsed<400){let A=Hr(d.elapsed/400);j=d.left+(j-d.left)*A,E=d.width+(E-d.width)*A}else d=void 0;f(j,E),a===null||d||s<a?h():o=void 0}function x(){n&&(document.hidden?p():t.matches?(p(),d=void 0,l=0,s=a??0,f(0,a??.3)):(a===null||d||s<a)&&h())}return{start(){n=!0,i=d=void 0,l=s=0,a=null,f(0,.3),t.addEventListener("change",x),x()},update(T,L,j){let E=L&&T?Math.min(T/L,1):null;i===j&&a!==null?a=Math.max(a,E??0):(E!==null||a!==null)&&(d={left:c,width:u,elapsed:0},a=E,s=Math.min(u,a??0)),i=j,x()},sync:x,stop(){n=!1,p(),t.removeEventListener("change",x)}}}var Wr=[["少女祈禱中","少女祈祷中"],["冒險者公會登記中","冒险者公会登记中"],["魔王城攻略中","魔王城攻略中"],["正在接受女神的加護","正在接受女神的加护"],["正在等待轉生特典","正在等待转生特典"],["正在鑑定傳說級裝備","正在鉴定传说级装备"],["勇者正在迷路","勇者正在迷路"],["魔力恢復中","魔力恢复中"],["正在前往煙花大會","正在前往烟花大会"],["放學後的秘密約會","放学后的秘密约会"],["青春戀愛物語載入中","青春恋爱物语加载中"],["學生會緊急會議中","学生会紧急会议中"],["正在天台等待告白","正在天台等待告白"],["文化祭準備中","文化祭准备中"],["正在觸發青梅竹馬事件","正在触发青梅竹马事件"],["不小心進入了修羅場","不小心进入了修罗场"],["貓耳少女午睡中","猫耳少女午睡中"],["今天也是摸魚的一天","今天也是摸鱼的一天"],["狐娘正在搖尾巴","狐娘正在摇尾巴"],["正在補充可愛能量","正在补充可爱能量"],["大小姐賴床中","大小姐赖床中"],["魔女的下午茶時間","魔女的下午茶时间"],["正在捕捉野生史萊姆","正在捕捉野生史莱姆"],["女僕小姐準備中","女仆小姐准备中"],["世界線變動中","世界线变动中"],["好感度計算中","好感度计算中"],["隱藏劇情解鎖中","隐藏剧情解锁中"],["下一卷的故事準備中","下一卷的故事准备中"],["正在回收伏筆","正在回收伏笔"],["主人公光環充能中","主人公光环充能中"],["正在尋找正確的故事分支","正在寻找正确的故事分支"],["似乎觸發了新的支線劇情","似乎触发了新的支线剧情"]];var Ii="cubic-bezier(.42, 0, .32, 1)";function Vr(e,t){let n=e.querySelector(".esj-tip-text"),r=e.querySelector(".esj-tip-measure"),o=e.querySelector("svg"),i=matchMedia("(prefers-reduced-motion: reduce)"),a=CSS.supports("background-clip","text")||CSS.supports("-webkit-background-clip","text"),s=new Set,l,d=0,c,u=!1,f,p,h,g;function x(w){return Wr[w][t()==="zh-Hans"?1:0]+"…"}function T(){let w=Math.floor(Math.random()*(Wr.length-(l===void 0?0:1)));return l!==void 0&&w>=l?w+1:w}function L(w){g=w,o.style.transform=`translateX(${w}px)`}function j(w){return l=w,n.textContent=x(l),p=n.getBoundingClientRect().width,-10-p/2}function E(w,P,$,O,U,W){let G=w.animate([{[P]:$},{[P]:O}],{...U,fill:"forwards"});return s.add(G),G.finished.then(()=>{s.delete(G)&&(W(),G.cancel())},()=>{})}function A(w,P){if(g!==w)return E(o,"transform",o.style.transform,`translateX(${w}px)`,{duration:P,easing:Ii},()=>L(w))}function C(w,P,$,O=0){return E(n,"opacity",w,P,{duration:$,delay:O,easing:"ease"},()=>{n.style.opacity=P})}function y(){f=void 0;for(let w of s)w.cancel();s.clear(),n.style.opacity=""}function b(){clearTimeout(c),u&&!document.hidden&&(i.matches||!a)&&(c=setTimeout(v,6e3))}async function v(){if(!u||document.hidden||f)return;let w=T();if(i.matches||!n.animate){L(j(w)),b();return}let P=f={};try{r.textContent=x(w);let $=-10-r.getBoundingClientRect().width/2,O=$<g,U=Math.min(g,$+4);if(await Promise.all([C(1,0,90,O?80:0),O&&A(U,170)]),f!==P)return;let W=j(w);g>W+4&&L(W+4),await Promise.all([C(0,1,120),A(W,O?120:290)])}finally{f===P&&(y(),b())}}function I(w){w.animationName==="esj-tip-shimmer"&&++d%2===0&&v()}function D(){u&&(y(),h=e.getBoundingClientRect().width,L(j(l)),b())}let R=new ResizeObserver(w=>{u&&w.some(({target:P,contentRect:$})=>Math.abs($.width-(P===e?h:p))>.01)&&D()});function B(){d=0,e.toggleAttribute("data-animating",u&&!document.hidden&&!i.matches),u&&!document.hidden?D():(y(),clearTimeout(c))}return{render:D,start(){u=!0,l=T(),e.setAttribute("data-showing",""),n.addEventListener("animationiteration",I),document.addEventListener("visibilitychange",B),i.addEventListener("change",B),R.observe(e),R.observe(n),B()},stop(){u=!1,e.removeAttribute("data-showing"),n.removeEventListener("animationiteration",I),document.removeEventListener("visibilitychange",B),i.removeEventListener("change",B),R.disconnect(),B()}}}function pe(e,t){e.toggleAttribute("data-expanded",t),e.toggleAttribute("inert",!t),e.setAttribute("aria-hidden",String(!t))}function Xr(e){let t=document.createElement("style");t.textContent=`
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
        background: #fff; color: #242424; font: inherit; font-family: ${et};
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
    </dialog>`,document.body.appendChild(o);let a=i.querySelector("dialog"),s=i.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),c=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),f=l.elements.namedItem("title"),p=l.elements.namedItem("author"),h=a.querySelector("#esj-range-hint"),g=a.querySelector("#esj-range-preview"),x=a.querySelector(".esj-status"),T=a.querySelector("[role=timer]"),L=l.elements.namedItem("start"),j=l.elements.namedItem("end"),E=l.elements.namedItem("script"),A=l.elements.namedItem("engine"),C=l.querySelector(".esj-engine-motion"),y=l.elements.namedItem("idioms"),b=E.querySelector('[value="original"]');return{trigger:n,triggerLabel:r,root:i,dialog:a,dialogTitle:s,form:l,fields:d,close:c,moreSettings:u,titleInput:f,authorInput:p,rangeHint:h,rangePreview:g,status:x,elapsed:T,from:L,to:j,scriptOption:E,engineOptions:A,enginePanel:C,idiomsOption:y,originalOption:b}}function $i(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=e%60;if(!t&&!n)return`${r}s`;let o=String(r).padStart(2,"0");return t?`${t}h${String(n).padStart(2,"0")}m${o}s`:`${n}m${o}s`}function Gr(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,r=o=>String(o).padStart(2,"0");return(t?r(t)+":":"")+r(n)+":"+r(e%60)}function Jr(e,t=$i){let n,r;function o(){e(t(Math.floor((performance.now()-n)/1e3)))}function i(){document.hidden||o()}function a(){clearInterval(r),r=n=void 0,document.removeEventListener("visibilitychange",i)}return{start(){a(),n=performance.now(),e(t(0)),r=setInterval(o,1e3),document.addEventListener("visibilitychange",i)},stop(){n!==void 0&&(o(),a())},reset(){a(),e("")}}}var nt=Ke(e=>{let t=new URL(location.pathname+location.search,location.origin);return ue(t,{credentials:"same-origin",signal:e},Ye,async n=>{if(n.url&&new URL(n.url).pathname!==t.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await n.text(),"text/html")})});var Zr=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function zi(e){let t=new Set;for(let n of e.querySelectorAll(".offcanvas-wrapper section.widget-tags")){let r=n.querySelector(":scope > .widget-title")?.textContent.trim();if(/^[内內]容[标標][签籤簽]$/.test(r))for(let o of n.querySelectorAll(':scope > a.tag[href^="/tags/"]')){let i=o.textContent.trim();i&&t.add(i)}}return[...t]}function Oi(){let e=new URL(location.href);if(["https:","http:"].includes(e.protocol)&&Zr.has(e.hostname)&&!e.username&&!e.password&&/^\/detail\/\d+\.html$/.test(e.pathname))return e.origin+e.pathname}function Sn(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",r=/^作者\s*[:：]\s*/,i=Array.from(e.querySelectorAll("ul.book-detail > li")).map(s=>s.textContent.replace(/\s+/g," ").trim()).find(s=>r.test(s))?.replace(r,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:i,synopsis:a,tags:zi(e),source:Oi()}}function qt(e=document,t=new Map){let n=[],r=[],o=e.getElementById("chapterList");if(!o)return{chapters:n,extras:r};let i=new Map;function a(l){if(!l||!o.contains(l))return[];if(!i.has(l)){let d=a(l.parentElement.closest("details")),c=l.querySelector(":scope > summary")?.textContent.trim();i.set(l,c?[...d,{title:c}]:d)}return i.get(l)}let s=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return o.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let c;try{c=new URL(l.getAttribute("href"),location.href)}catch{return}c.hash="";let u=Zr.has(c.hostname)&&["https:","http:"].includes(c.protocol)?location.origin+c.pathname+c.search:c.href,f=t.get(u),p=f?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!p)return;let h=f?.sections??a(l.closest("details")),g={title:p,url:u,sections:h,position:d};(s.test(p)?r:n).push(g)}),n.length?{chapters:n,extras:r}:{chapters:r,extras:[]}}var rt;function Kr(e){let{chapters:t,extras:n}=qt(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:Sn(e),chapters:new Map([...t,...n].map(r=>[r.url,r]))}}function Yr(){if(rt)return;let e=Kr(document);e&&(rt=e)}async function En(e){if(S(e),rt)return rt;try{let t=await nt(e);return S(e),rt||(rt=Kr(t)),rt}catch{return S(e),null}}function Qr(e,t,n){let r=e.chapters.slice(t.start-1,t.end),i=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...i,...r];return n==="epub"&&i.length&&a.some(s=>s.sections.length)&&a.sort((s,l)=>s.position-l.position),{selection:a,chapterCount:r.length,extraCount:i.length}}var Mn="/assets/js/chinese_convert.js",Ln="esj-helper-conversion-tables",Pn=1,jn=`${Ln}-retry-${Pn}`,ro=1440*60*1e3,_r=7*ro,oo=30*ro,Tn=60*1e3,be,ke,kn=0;function eo(e,t){let n=new Map;for(let r=0;r<e.length;r++)e.charCodeAt(r)>1e4&&!n.has(e[r])&&n.set(e[r],t[r]);return n}function to(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Ni(e){try{let t=JSON.parse(localStorage.getItem(Ln));return t?.version!==Pn||t.source!==Mn||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=oo||!to(t.simplified)||!to(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function qi(e,t){try{localStorage.setItem(Ln,JSON.stringify({version:Pn,source:Mn,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function An(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:eo(t,e),traditional:eo(e,t)}}async function Ri(e,t){let n=await ue(new URL(Mn,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default",signal:t},kt,i=>i.text()),r=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(n)?.[2],o=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(n)?.[2];return An(r,o)}function io(e){let t=Date.now();return be={tables:e,savedAt:t},qi(e,t),e}function ao(){return typeof unsafeWindow>"u"?window:unsafeWindow}function Ui(){let e=ao();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return An(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let r=document.currentScript;r.dataset.simplified=window.JTPYStr(),r.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),An(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function Cn(e){try{let t=Number(localStorage.getItem(jn));if(t>e&&t<=e+Tn)return Math.max(kn,t)}catch{}return kn}function Rt(e){kn=e;try{e?localStorage.setItem(jn,String(e)):localStorage.removeItem(jn)}catch{}}function no(e,t){if(!ke){let n=Ke(async r=>{S(r),Rt(Date.now()+Tn);try{let o=await Ri(e,r);return S(r),Rt(0),io(o)}catch(o){throw r.aborted||Rt(Date.now()+Tn),o}finally{ke===n&&(ke=void 0)}},()=>{ke===n&&(ke=void 0,Rt(0))});ke=n}return ke(t)}async function Fe(e){S(e);let t=Date.now();if(!be||t>=be.savedAt+_r&&t>=Cn(t)){let r=Ni(t);r&&(!be||r.savedAt>be.savedAt)&&(be=r)}if(be&&t<be.savedAt+oo)return t>=be.savedAt+_r&&t>=Cn(t)&&no(!0).catch(()=>{}),be.tables;if(ke)return ke(e);let n=Ui();if(n)return io(n);if(t<Cn(t))throw new Error("站內簡繁字表暫時無法取得");return no(!1,e)}async function so(e,t){try{let n=(await Fe(t))[e];return r=>{let o="";for(let i=0;i<r.length;i++)o+=n.get(r[i])??r[i];return o}}catch(n){S(t);let r=ao(),o=e==="simplified"?r.Simplified??r.Simplized:r.Traditionalized;if(typeof o=="function")return i=>o.call(r,i);throw n}}async function co(e,t,n,r,o){if(S(o),e==="original")return null;try{return t==="opencc"?await Be(e,n,o):await so(e,o)}catch{throw S(o),new Error(r)}}var Di="EncryptedFont",Ut=`.my-encrypted-content, [style*="${Di}" i]`;function ae(e){if(!e)return!1;if(e.closest(Ut)||e.querySelector(Ut))return!0;let t=e.ownerDocument;return t===document&&Array.from(document.fonts??[]).some(n=>n.family.replace(/['"]/g,"").toLowerCase()==="encryptedfont")?!0:Array.from(t.querySelectorAll("style")).some(n=>/font-family\s*:\s*['"]?EncryptedFont\b/i.test(n.textContent))}function Bi(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return!n||ae(n)?"originalUnknown":(n.querySelectorAll("script, style, noscript").forEach(r=>r.remove()),$n(n.textContent,t))}function $n(e,t){let n=e.slice(0,6e3),r=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(r>=5&&r*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let o=0,i=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,c=t.traditional.get(l)||l;d===l&&c!==l&&o++,c===l&&d!==l&&i++}let a=Math.max(o,i),s=Math.min(o,i);return s>=3&&s*4>=a?"originalMixed":a<3||a<s*3?"originalUnknown":o>i?"originalSimplified":"originalTraditional"}var In=new Map;async function lo(e,t,n){try{let r=await Fe(n);S(n);let o=await Promise.all(e.map(({url:a})=>new URL(a).origin!==location.origin?"originalUnknown":(In.has(a)||In.set(a,Ke(s=>t(async()=>{let l=await ue(a,{credentials:"same-origin",signal:s},Ye,d=>d.text());return Bi(l,r)},s))),In.get(a)(n).catch(()=>(S(n),"originalUnknown"))))),i=new Set(o.filter(a=>a!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return S(n),"originalUnknown"}}function Dt(e){let t=[],n=0;function r(){for(;t.length&&n<e();)n++,t.shift()()}return(o,i)=>new Promise((a,s)=>{S(i);function l(){let c=t.indexOf(d);c>=0&&t.splice(c,1);try{S(i)}catch(u){s(u)}}async function d(){i?.removeEventListener("abort",l);try{S(i),a(await o())}catch(c){s(c)}finally{n--,r()}}t.push(d),i?.addEventListener("abort",l,{once:!0}),r()})}async function vt(e,t,n,r,o){let i=0;S(o),r(i,e.length);let a=await Promise.allSettled(e.map(l=>t(async()=>{S(o);let d=await n(l);return S(o),r(++i,e.length),d},o))),s=a.find(l=>l.status==="rejected");if(s)throw s.reason;return a.map(l=>l.value)}function We(e){let t=performance.now();return function(n=!1){if(S(e),n||performance.now()-t>=8)return At(0,e).then(()=>{S(e),t=performance.now()})}}var uo=3;async function Bt(e,t){for(let n=0;n<uo;n++)try{return await ue(e.url,{credentials:"include",signal:t},kt,r=>r.text())}catch(r){if(S(t),n===uo-1)throw r;await At(1500*(n+1),t)}}function Ht(e,t,{signal:n,onHandoff:r}={}){S(n);let o=document.createElement("a"),i=URL.createObjectURL(t);function a(){URL.revokeObjectURL(i),o.remove()}try{o.href=i,o.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(o),S(n),r?.(),o.click()}catch(s){throw a(),s}setTimeout(a,1e3)}async function Hi(e,t,n){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!o)return null;let i=[],a=We(n);for(let l of o.querySelectorAll("p")){let d=l.cloneNode(!0);d.querySelectorAll("br").forEach(f=>f.replaceWith(`
`)),d.querySelectorAll("img").forEach(f=>f.replaceWith("[图]"));let c=d.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();i.push(c);let u=a();u&&await u}let s=i.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&!ae(o)?t(s):s}async function fo(e,t,n,r,o,i,a,{signal:s,onHandoff:l}={}){let d=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(r?"，附录 "+r+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),c=0,u=await vt(e,a,async h=>{let g=o?o(h.title):h.title;try{let x=await Bt(h,s),T=await Hi(x,o,s);if(T===null)throw new Error("未找到正文");return g+`

`+T}catch(x){return S(s),c++,g+`

[抓取失败: `+(x&&x.message)+" "+h.url+"]"}},i,s);i(0,0,"writingTxt");let f=We(s);await f(!0);let p=["\uFEFF"+d+`

`];for(let h of u){if(!h)continue;p.length>1&&p.push(`


`),p.push(new Blob([h]));let g=f();g&&await g}return Ht(t.title+".txt",new Blob(p,{type:"text/plain;charset=utf-8"}),{signal:s,onHandoff:l}),{failedChapters:c}}function Fi(e,t){let n=[[0,0]],r=0,o=e.length,i=t.length;for(;r<o&&r<i&&e[r]===t[r];)r++;for(r&&n.push([r,r]);o>r&&i>r&&e[o-1]===t[i-1];)o--,i--;let a=i-r+1,s=o-r+1;if(a>1&&s>1&&a*s<=32768){let l=new Uint16Array(a*s);for(let d=s-2;d>=0;d--)for(let c=a-2;c>=0;c--){let u=d*a+c;l[u]=e[r+d]===t[r+c]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,c=0;d<s-1&&c<a-1;){let u=d*a+c;e[r+d]===t[r+c]?n.push([r+ ++d,r+ ++c]):l[u+1]>l[u+a]?c++:d++}}return n.push([o,i],[e.length,t.length]),n}function zn(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),r=n.flat(),o=Array.from(t(e.join(""))),i=r.length===o.length?[[0,0],[r.length,o.length]]:Fi(r,o),a=0,s=0,l=0;return n.map((d,c)=>{for(a+=d.length;l+1<i.length-1&&a>=i[l+1][0];)l++;let[u,f]=i[l],[p,h]=i[l+1],g=c===e.length-1||p===u?h:f+Math.round((a-u)*(h-f)/(p-u)),x=o.slice(s,g).join("");return s=g,x})}var Wi=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;function ot(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",r='code,pre,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',o=t?`${r},${t}`:r,i=[],a=[];function s(c){return c.matches(o)||c.localName==="rt"&&Wi.test(c.textContent)}function l(){a.length&&i.push(a),a=[]}function d(c){for(let u of c.childNodes)u.nodeType===Node.TEXT_NODE?a.push(u):u.nodeType===Node.ELEMENT_NODE&&(s(u)?l():u.matches(n)?d(u):(l(),d(u),l()))}return s(e)||d(e),l(),i}function it(e,t){for(let n of ot(e)){let r=zn(n.map(o=>o.data),t);n.forEach((o,i)=>{o.data=r[i]})}}var Ae={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},On={id:"cover-page",href:"cover.xhtml",title:"封面"},Wt={id:"contents",href:"contents.xhtml"},Nn={id:"synopsis",href:"synopsis.xhtml"},Ft={id:"navigation",href:"navigation.xhtml"};function qn(e,t,n,{navigationDocument:r=!1}={}){function o(d){return"<ol>"+d.map(c=>`<li><a href="${Q(c.href)}">${Q(c.title)}</a>`+(c.children?o(c.children):"")+"</li>").join("")+"</ol>"}let i=r?e:e.filter(d=>d.id!==Wt.id),a=`<h1>${Q(t)}</h1>${o(i)}`,s=r?`<nav epub:type="toc">${a}</nav>`:a,l=r?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${Q(n)}">
<head><title>${Q(t)}</title>${l}</head>
<body>${s}</body>
</html>`}function po(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Rn(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${Q(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${Q(e)}</h1>
${t}
</body>
</html>`}function ho(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${Ae.href}" alt="${Q(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function mo(e,t,n,r,o){let i=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${Ft.id}" href="${Ft.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(p=>`<item id="${p.id}" href="${p.href}" media-type="application/xhtml+xml"/>`),...r.map(p=>`<item id="${p.id}" href="${p.href}" media-type="${p.type}"${p.id===Ae.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(p=>`<itemref idref="${p.id}"/>`).join(`
    `),s=t.author?`
    <dc:creator id="creator">${Q(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=(t.subjects??[]).map(p=>`
    <dc:subject>${Q(p)}</dc:subject>`).join(""),d=t.source?`
    <dc:source>${Q(t.source)}</dc:source>`:"",c=t.description?`
    <dc:description>${Q(t.description)}</dc:description>`:"",u=o?`
    <meta name="cover" content="${Ae.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${Q(t.title)}</dc:title>${s}
    <dc:language>${t.language}</dc:language>${l}${d}${c}
    <dc:identifier id="uid">${Q(e)}</dc:identifier>${u}
  </metadata>
  <manifest>
    ${i}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function go(e,t){let n=[];for(let r of e){let o=n;for(let i of r.sections||[]){let a=o[o.length-1];if(a?.section!==i){let s=t?t(i.title):i.title;a={section:i,title:s,href:r.href,children:[]},o.push(a)}o=a.children}o.push(r)}return n}function vo(e,t,n){let r=new Map,o=0,i=1;function a(l,d){i=Math.max(i,d),r.has(l.href)||r.set(l.href,r.size+1);let c="nc"+ ++o,u="  ".repeat(d+1),f=l.children?.map(p=>a(p,d+1)).join("")||"";return`${u}<navPoint id="${c}" playOrder="${r.get(l.href)}">
${u}  <navLabel><text>${Q(l.title)}</text></navLabel>
${u}  <content src="${Q(l.href)}"/>
${f}${u}</navPoint>
`}let s=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${Q(e)}"/>
    <meta name="dtb:depth" content="${i}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${Q(t)}</text></docTitle>
  <navMap>
${s}  </navMap>
</ncx>`}function Q(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}function Me(e){return e.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}var yo=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,Vi="http://www.w3.org/2000/xmlns/",Xi="p,div,center,blockquote,section,article",Gi="span,b,strong,i,em,u,s,sub,sup,font";function Un(e,t=!1){for(let i of e.querySelectorAll("*")){if(!yo.test(i.localName)){i.replaceWith(...i.childNodes);continue}for(let a of Array.from(i.attributes))(!yo.test(a.localName)||a.name==="xmlns"||a.namespaceURI===Vi)&&i.removeAttributeNode(a)}let n=e.ownerDocument,r=n.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let i=r.nextNode();i;){let a=r.nextNode();i.remove(),i=a}Ji(e);for(let i of e.querySelectorAll("hr"))if(i.parentElement.matches("em,strong,b,i,s,span,a,p")){let a=n.createElement("span");a.setAttribute("role","separator"),a.style.cssText="display:block;border-top:1px solid",i.replaceWith(a)}t&&Zi(e),bo(e);let o=n.createElement("div");for(o.className="chapter";e.firstChild;)o.appendChild(e.firstChild);return Me(new XMLSerializer().serializeToString(o))}function Ji(e){function t(n){if(!n.hasAttributes()){n.replaceWith(...n.childNodes);return}let r=n.ownerDocument.createElement("span");for(let o of Array.from(n.attributes))r.setAttributeNode(n.removeAttributeNode(o));r.append(...n.childNodes),n.replaceWith(r)}for(let n of Array.from(e.querySelectorAll("ruby")).reverse()){let r=[...n.querySelectorAll(":scope > rt")];r.some(o=>/[^\s\u200b]/u.test(Me(o.textContent)))||(r.forEach(o=>o.remove()),n.querySelectorAll(":scope > rp").forEach(t),t(n))}}function Zi(e){let t=[];function n(){for(let o of t)o.remove();t.length=0}function r(o){for(let i=o.firstChild,a;i;i=a){if(a=i.nextSibling,i.nodeType===Node.TEXT_NODE){if(!/^[\s\u200b]*$/.test(i.data))return i.data=i.data.replace(/^[ \t\r\n\f\u200b]*[\r\n]/,""),!1;t.push(i);continue}if(i.nodeType!==Node.ELEMENT_NODE||i.attributes.length)return!1;let s=i.matches(Xi);if((s||i.matches("hr,pre,table,ul,ol,dl,figure,h1,h2,h3,h4,h5,h6"))&&n(),i.localName==="br"){n(),i.remove();continue}if(!s&&!i.matches(Gi)||!r(i))return!1;s&&n(),s||!i.hasChildNodes()?i.remove():t.push(i)}return!0}r(e)&&n()}function bo(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(bo(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function wo(e,t,n,r){let i=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return i?Dn(i,t,n,r&&!ae(i)?r:null,{trimStart:!0}):null}function Dn(e,t,n,r,{preserveImageStyle:o=!1,trimStart:i=!1}={}){let a=e.ownerDocument;e.querySelectorAll("script,style").forEach(l=>l.remove()),r&&it(e,r);let s=[];return e.querySelectorAll("img").forEach(l=>{let d=l.closest("picture")||l,c=l.getAttribute("src")||l.getAttribute("data-src")||l.getAttribute("data-original");if(!c){d.remove();return}let u;try{u=new URL(c,location.href).href}catch{d.remove();return}let f=n[u]||(n[u]="img"+ ++t.n);s.push({url:u,id:f});let p=a.createElement("img");if(p.setAttribute("src","images/"+f),p.setAttribute("alt",l.getAttribute("alt")??""),o)for(let h of["style","width","height"])l.hasAttribute(h)&&p.setAttribute(h,l.getAttribute(h));d.replaceWith(p)}),{html:Un(e,i),images:s}}var Ki=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),Yi=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),Qi=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),_i={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]},So="script,style,noscript,template,iframe,object,svg,math,[hidden]",ea=`${So},applet,audio,canvas,embed,img,picture,source,track,video`,ta=new Set("blockquote div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul".split(" "));function xo(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function na(e,t){let n=t.style,r=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),r&&(n.textAlign=r),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let o=Number(e.getAttribute("size"));o>=1&&o<=7&&Number.isInteger(o)&&(n.fontSize=`${[10,13,16,18,24,32,48][o-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let o of Qi){let i=e.style.getPropertyValue(o);i&&!/\b(?:url|var)\s*\(/i.test(i)&&n.setProperty(o,i)}}function Bn(e,t,n){let r=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(r.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches(n))return;let o=Yi.get(e.localName)??e.localName;if(!Ki.has(o)){for(let a of e.childNodes)Bn(a,t,n);return}let i=r.createElement(o);na(e,i);for(let a of["lang","dir"])e.hasAttribute(a)&&i.setAttribute(a,e.getAttribute(a));if(o==="a"){let a=xo(e.getAttribute("href"),["http:","https:","mailto:"]);a&&i.setAttribute("href",a)}if(o==="img"){let a=["data-original","data-src","src"].map(s=>xo(e.getAttribute(s),["http:","https:"])).find(Boolean);if(!a)return;i.setAttribute("src",a),i.setAttribute("alt",e.getAttribute("alt")??"")}for(let a of _i[o]??[]){let s=e.getAttribute(a);/^\d+$/.test(s)&&i.setAttribute(a,s)}for(let a of e.childNodes)Bn(a,i,n);t.append(i)}function Eo(e,t){let n=document.implementation.createHTMLDocument();return Bn(e,n.body,t),n.body}function Co(e,t,n,r){if(!e)return null;let o=Eo(e,So);return!o.textContent.replace(/[\s\u200b]/g,"")&&!o.querySelector("img")?null:Dn(o,t,n,r,{preserveImageStyle:!0})}function jo(e){if(e.nodeType===Node.TEXT_NODE)return e.data;let t=e.localName;if(t==="br")return`
`;if(t==="hr")return`
───
`;let n=Array.from(e.childNodes,jo).join("");return ta.has(t)?`

${n}

`:t==="li"||t==="dt"||t==="dd"||t==="tr"?`
${n}
`:t==="td"||t==="th"?`${n}	`:n}function To(e,t){if(e)try{let n=Eo(e,ea);if(t){let o=n.ownerDocument.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let i=o.nextNode();i;i=o.nextNode())i.data=Me(i.data);it(n,t)}let r=Me(jo(n)).replace(/\r\n?/g,`
`).replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim();if(r.replace(/\u200b/g,"").trim())return r}catch{}}var ko=15e3,ra=56e5,Ao=8e3,at={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},Mo={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function Lo(e,t){try{return await ue(e,{credentials:"omit",signal:t},ko,n=>n.blob())}catch(n){if(S(t),n.name!=="TypeError")throw n;let r=new URL(e);if(!["http:","https:"].includes(r.protocol)||r.origin===location.origin||r.username||r.password)throw n;return hn(r.href,ko,t)}}function oa(){let e=new Set;function t(r){if(!r?.trim())return;let o;try{o=new URL(r.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(o.protocol)||o.username||o.password)return;let i=o.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(i)||(o.hash="",e.add(o.href))}function n(r){t(r.getAttribute("data-original")),t(r.getAttribute("data-src")),t(r.currentSrc),t(r.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let r of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(r).forEach(o=>t(o.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(r=>{let o=[r.getAttribute("alt"),r.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(o)&&n(r)}),e}async function ia(e,t){let n=new URL(e).origin===location.origin;try{return await ue(e,{credentials:n?"same-origin":"omit",referrerPolicy:"no-referrer",signal:t},Ao,r=>r.blob())}catch(r){if(S(t),n)throw r;return hn(e,Ao,t)}}async function Po(e,t,n,r,o){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,r);try{let a=t===at.jpg,s=i.getContext("2d",{alpha:!a});a&&(s.fillStyle="#fff",s.fillRect(0,0,i.width,i.height)),s.drawImage(e,0,0,i.width,i.height);let l=await new Promise(d=>i.toBlob(d,t,.92));if(S(o),!l||l.type!==t)throw new Error("无法生成 EPUB 图片");return l}finally{i.width=i.height=1}}async function Io(e,t,n){let r=new Uint8Array(await e.slice(0,8).arrayBuffer());S(n);let o=Object.keys(Mo).find(s=>Mo[s].every((l,d)=>r[d]===l));if(!o&&(e.type===at.svg||/\.svg$/i.test(new URL(t).pathname))){let s=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(S(n),s.localName==="svg"&&s.namespaceURI==="http://www.w3.org/2000/svg"&&!s.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=o?e.slice(0,e.size,at[o]):e,a=await createImageBitmap(i);try{S(n);let s=Math.min(1,Math.sqrt(ra/(a.width*a.height)));if(o&&s===1)return{blob:e,extension:o};let l=o==="jpg"?"jpg":"png",d=Math.floor(a.width*s),c=Math.floor(a.height*s);return{blob:await Po(a,at[l],d,c,n),extension:l}}finally{a.close()}}async function aa(e,t){let n=await createImageBitmap(e);try{S(t);let r=Math.min(1,1600/Math.max(n.width,n.height)),o=await Po(n,Ae.type,Math.round(n.width*r),Math.round(n.height*r),t);return new Uint8Array(await o.arrayBuffer())}finally{n.close()}}async function $o(e){let t=oa();for(let n of t)try{return{data:await aa(await ia(n,e),e),status:"coverIncluded"}}catch(r){S(e),console.warn("[ESJ Zone EPUB] 封面下载或转换失败",n,r)}return{data:null,status:t.size?"coverFailed":"coverMissing"}}var zo={},sa=(function(e,t,n,r,o){var i=new Worker(zo[t]||(zo[t]=URL.createObjectURL(new Blob([e+';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'],{type:"text/javascript"}))));return i.onmessage=function(a){var s=a.data,l=s.$e$;if(l){var d=new Error(l[0]);d.code=l[1],d.stack=l[2],o(d,null)}else o(null,s)},i.postMessage(n,r),i}),ce=Uint8Array,de=Uint16Array,Kt=Int32Array,Yt=new ce([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Qt=new ce([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Hn=new ce([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),No=function(e,t){for(var n=new de(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var o=new Kt(n[30]),r=1;r<30;++r)for(var i=n[r];i<n[r+1];++i)o[i]=i-n[r]<<5|r;return{b:n,r:o}},qo=No(Yt,2),ca=qo.b,Gt=qo.r;ca[28]=258,Gt[258]=28;var Ro=No(Qt,0),yc=Ro.b,Fn=Ro.r,Jt=new de(32768);for(H=0;H<32768;++H)Le=(H&43690)>>1|(H&21845)<<1,Le=(Le&52428)>>2|(Le&13107)<<2,Le=(Le&61680)>>4|(Le&3855)<<4,Jt[H]=((Le&65280)>>8|(Le&255)<<8)>>1;var Le,H,dt=(function(e,t,n){for(var r=e.length,o=0,i=new de(t);o<r;++o)e[o]&&++i[e[o]-1];var a=new de(t);for(o=1;o<t;++o)a[o]=a[o-1]+i[o-1]<<1;var s;if(n){s=new de(1<<t);var l=15-t;for(o=0;o<r;++o)if(e[o])for(var d=o<<4|e[o],c=t-e[o],u=a[e[o]-1]++<<c,f=u|(1<<c)-1;u<=f;++u)s[Jt[u]>>l]=d}else for(s=new de(r),o=0;o<r;++o)e[o]&&(s[o]=Jt[a[e[o]-1]++]>>15-e[o]);return s}),qe=new ce(288);for(H=0;H<144;++H)qe[H]=8;var H;for(H=144;H<256;++H)qe[H]=9;var H;for(H=256;H<280;++H)qe[H]=7;var H;for(H=280;H<288;++H)qe[H]=8;var H,yt=new ce(32);for(H=0;H<32;++H)yt[H]=5;var H,Uo=dt(qe,9,0);var Do=dt(yt,5,0);var Xn=function(e){return(e+7)/8|0},Bo=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new ce(e.subarray(t,n))};var la=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],lt=function(e,t,n){var r=new Error(t||la[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,lt),!n)throw r;return r};var we=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},st=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},Xt=function(e,t){for(var n=[],r=0;r<e.length;++r)e[r]&&n.push({s:r,f:e[r]});var o=n.length,i=n.slice();if(!o)return{t:bt,l:0};if(o==1){var a=new ce(n[0].s+1);return a[n[0].s]=1,{t:a,l:1}}n.sort(function(A,C){return A.f-C.f}),n.push({s:-1,f:25001});var s=n[0],l=n[1],d=0,c=1,u=2;for(n[0]={s:-1,f:s.f+l.f,l:s,r:l};c!=o-1;)s=n[n[d].f<n[u].f?d++:u++],l=n[d!=c&&n[d].f<n[u].f?d++:u++],n[c++]={s:-1,f:s.f+l.f,l:s,r:l};for(var f=i[0].s,r=1;r<o;++r)i[r].s>f&&(f=i[r].s);var p=new de(f+1),h=Zt(n[c-1],p,0);if(h>t){var r=0,g=0,x=h-t,T=1<<x;for(i.sort(function(C,y){return p[y.s]-p[C.s]||C.f-y.f});r<o;++r){var L=i[r].s;if(p[L]>t)g+=T-(1<<h-p[L]),p[L]=t;else break}for(g>>=x;g>0;){var j=i[r].s;p[j]<t?g-=1<<t-p[j]++-1:++r}for(;r>=0&&g;--r){var E=i[r].s;p[E]==t&&(--p[E],++g)}h=t}return{t:new ce(p),l:h}},Zt=function(e,t,n){return e.s==-1?Math.max(Zt(e.l,t,n+1),Zt(e.r,t,n+1)):t[e.s]=n},Wn=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new de(++t),r=0,o=e[0],i=1,a=function(l){n[r++]=l},s=1;s<=t;++s)if(e[s]==o&&s!=t)++i;else{if(!o&&i>2){for(;i>138;i-=138)a(32754);i>2&&(a(i>10?i-11<<5|28690:i-3<<5|12305),i=0)}else if(i>3){for(a(o),--i;i>6;i-=6)a(8304);i>2&&(a(i-3<<5|8208),i=0)}for(;i--;)a(o);i=1,o=e[s]}return{c:n.subarray(0,r),n:t}},ct=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},_t=function(e,t,n){var r=n.length,o=Xn(t+2);e[o]=r&255,e[o+1]=r>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var i=0;i<r;++i)e[o+i+4]=n[i];return(o+4+r)*8},Vn=function(e,t,n,r,o,i,a,s,l,d,c){we(t,c++,n),++o[256];for(var u=Xt(o,15),f=u.t,p=u.l,h=Xt(i,15),g=h.t,x=h.l,T=Wn(f),L=T.c,j=T.n,E=Wn(g),A=E.c,C=E.n,y=new de(19),b=0;b<L.length;++b)++y[L[b]&31];for(var b=0;b<A.length;++b)++y[A[b]&31];for(var v=Xt(y,7),I=v.t,D=v.l,R=19;R>4&&!I[Hn[R-1]];--R);var B=d+5<<3,w=ct(o,qe)+ct(i,yt)+a,P=ct(o,f)+ct(i,g)+a+14+3*R+ct(y,I)+2*y[16]+3*y[17]+7*y[18];if(l>=0&&B<=w&&B<=P)return _t(t,c,e.subarray(l,l+d));var $,O,U,W;if(we(t,c,1+(P<w)),c+=2,P<w){$=dt(f,p,0),O=f,U=dt(g,x,0),W=g;var G=dt(I,D,0);we(t,c,j-257),we(t,c+5,C-1),we(t,c+10,R-4),c+=14;for(var b=0;b<R;++b)we(t,c+3*b,I[Hn[b]]);c+=3*R;for(var X=[L,A],K=0;K<2;++K)for(var re=X[K],b=0;b<re.length;++b){var te=re[b]&31;we(t,c,G[te]),c+=I[te],te>15&&(we(t,c,re[b]>>5&127),c+=re[b]>>12)}}else $=Uo,O=qe,U=Do,W=yt;for(var b=0;b<s;++b){var V=r[b];if(V>255){var te=V>>18&31;st(t,c,$[te+257]),c+=O[te+257],te>7&&(we(t,c,V>>23&31),c+=Yt[te]);var k=V&31;st(t,c,U[k]),c+=W[k],k>3&&(st(t,c,V>>5&8191),c+=Qt[k])}else st(t,c,$[V]),c+=O[V]}return st(t,c,$[256]),c+O[256]},Ho=new Kt([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),bt=new ce(0),Fo=function(e,t,n,r,o,i){var a=i.z||e.length,s=new ce(r+a+5*(1+Math.ceil(a/7e3))+o),l=s.subarray(r,s.length-o),d=i.l,c=(i.r||0)&7;if(t){c&&(l[0]=i.r>>3);for(var u=Ho[t-1],f=u>>13,p=u&8191,h=(1<<n)-1,g=i.p||new de(32768),x=i.h||new de(h+1),T=Math.ceil(n/3),L=2*T,j=function(ee){return(e[ee]^e[ee+1]<<T^e[ee+2]<<L)&h},E=new Kt(25e3),A=new de(288),C=new de(32),y=0,b=0,v=i.i||0,I=0,D=i.w||0,R=0;v+2<a;++v){var B=j(v),w=v&32767,P=x[B];if(g[w]=P,x[B]=w,D<=v){var $=a-v;if((y>7e3||I>24576)&&($>423||!d)){c=Vn(e,l,0,E,A,C,b,I,R,v-R,c),I=y=b=0,R=v;for(var O=0;O<286;++O)A[O]=0;for(var O=0;O<30;++O)C[O]=0}var U=2,W=0,G=p,X=w-P&32767;if($>2&&B==j(v-X))for(var K=Math.min(f,$)-1,re=Math.min(32767,v),te=Math.min(258,$);X<=re&&--G&&w!=P;){if(e[v+U]==e[v+U-X]){for(var V=0;V<te&&e[v+V]==e[v+V-X];++V);if(V>U){if(U=V,W=X,V>K)break;for(var k=Math.min(X,V-2),F=0,O=0;O<k;++O){var _=v-X+O&32767,ne=g[_],oe=_-ne&32767;oe>F&&(F=oe,P=_)}}}w=P,P=g[w],X+=w-P&32767}if(W){E[I++]=268435456|Gt[U]<<18|Fn[W];var ge=Gt[U]&31,Ve=Fn[W]&31;b+=Yt[ge]+Qt[Ve],++A[257+ge],++C[Ve],D=v+U,++y}else E[I++]=e[v],++A[e[v]]}}for(v=Math.max(v,D);v<a;++v)E[I++]=e[v],++A[e[v]];c=Vn(e,l,d,E,A,C,b,I,R,v-R,c),d||(i.r=c&7|l[c/8|0]<<3,c-=7,i.h=x,i.p=g,i.i=v,i.w=D)}else{for(var v=i.w||0;v<a+d;v+=65535){var N=v+65535;N>=a&&(l[c/8|0]=d,N=a),c=_t(l,c+1,e.subarray(v,N))}i.i=a}return Bo(s,0,r+Xn(c)+o)};var Gn=function(e,t,n,r,o){if(!o&&(o={l:1},t.dictionary)){var i=t.dictionary.subarray(-32768),a=new ce(i.length+e.length);a.set(i),a.set(e,i.length),e=a,o.w=i.length}return Fo(e,t.level==null?6:t.level,t.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,r,o)},da=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},Oo=function(e,t,n){for(var r=e(),o=e.toString(),i=o.slice(o.indexOf("[")+1,o.lastIndexOf("]")).replace(/\s+/g,"").split(","),a=0;a<r.length;++a){var s=r[a],l=i[a];if(typeof s=="function"){t+=";"+l+"=";var d=s.toString();if(s.prototype)if(d.indexOf("[native code]")!=-1){var c=d.indexOf(" ",8)+1;t+=d.slice(c,d.indexOf("(",c))}else{t+=d;for(var u in s.prototype)t+=";"+l+".prototype."+u+"="+s.prototype[u].toString()}else t+=d}else n[l]=s}return t},Vt=[],ua=function(e){var t=[];for(var n in e)e[n].buffer&&t.push((e[n]=new e[n].constructor(e[n])).buffer);return t},fa=function(e,t,n,r){if(!Vt[n]){for(var o="",i={},a=e.length-1,s=0;s<a;++s)o=Oo(e[s],o,i);Vt[n]={c:Oo(e[a],o,i),e:i}}var l=da({},Vt[n].e);return sa(Vt[n].c+";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage="+t.toString()+"}",n,l,ua(l),r)};var pa=function(){return[ce,de,Kt,Yt,Qt,Hn,Gt,Fn,Uo,qe,Do,yt,Jt,Ho,bt,dt,we,st,Xt,Zt,Wn,ct,_t,Vn,Xn,Bo,Fo,Gn,Go,Wo]};var Wo=function(e){return postMessage(e,[e.buffer])};var ha=function(e,t,n,r,o,i){var a=fa(n,r,o,function(s,l){a.terminate(),i(s,l)});return a.postMessage([e,t],t.consume?[e.buffer]:[]),function(){a.terminate()}};var Vo=(function(){function e(t,n){if(typeof t=="function"&&(n=t,t={}),this.ondata=n,this.o=t||{},this.s={l:0,i:32768,w:32768,z:32768},this.b=new ce(98304),this.o.dictionary){var r=this.o.dictionary.subarray(-32768);this.b.set(r,32768-r.length),this.s.i=32768-r.length}}return e.prototype.p=function(t,n){this.ondata(Gn(t,this.o,0,0,this.s),n)},e.prototype.push=function(t,n){this.ondata||lt(5),this.s.l&&lt(4);var r=t.length+this.s.z;if(r>this.b.length){if(r>2*this.b.length-32768){var o=new ce(r&-32768);o.set(this.b.subarray(0,this.s.z)),this.b=o}var i=this.b.length-this.s.z;this.b.set(t.subarray(0,i),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(i),32768),this.s.z=t.length-i+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=n&1,(this.s.z>this.s.w+8191||n)&&(this.p(this.b,n||!1),this.s.w=this.s.i,this.s.i-=2),n&&(this.s=this.o={},this.b=bt)},e.prototype.flush=function(t){if(this.ondata||lt(5),this.s.l&&lt(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var n=new ce(6);n[0]=this.s.r>>3;var r=_t(n,this.s.r,bt);this.s.r=0,this.ondata(n.subarray(0,r>>3),!1)}},e})();function Xo(e,t,n){return n||(n=t,t={}),typeof n!="function"&&lt(7),ha(e,t,[pa],function(r){return Wo(Go(r.data[0],r.data[1]))},0,n)}function Go(e,t){return Gn(e,t||{},0,0)}var ma=typeof TextDecoder<"u"&&new TextDecoder,ga=0;try{ma.decode(bt,{stream:!0}),ga=1}catch{}var Zo=3,va=4*1024,ya=4*1024*1024,Jo=32*1024;function ba(e,t){return new Promise((n,r)=>{let o,i=setTimeout(()=>{o?.(),s(void 0)},4e3);function a(){o?.(),s(void 0,!0)}function s(l,d=!1){clearTimeout(i),t?.removeEventListener("abort",a),d?r(t.reason??new DOMException("The operation was aborted","AbortError")):n(l)}t?.addEventListener("abort",a,{once:!0});try{o=Xo(e,{level:Zo},(l,d)=>s(l?null:d))}catch{s(void 0)}})}function Ko(e,t){let n=typeof Worker=="function";return async r=>{if(S(e),n&&r.length>=va&&r.length<=ya){let s=await ba(r,e);if(S(e),s instanceof Uint8Array)return{parts:[s],size:s.length};if(n=!1,s===null)return null}let o=[],i=0,a=new Vo({level:Zo},s=>{o.push(s),i+=s.length});for(let s=0;s<r.length;s+=Jo){let l=Math.min(s+Jo,r.length);if(a.push(r.subarray(s,l),l===r.length),i>=r.length)return null;let d=t();d&&await d}return{parts:o,size:i}}}var wa=new Set(["application/xhtml+xml","text/html","application/xml","text/xml","application/oebps-package+xml","application/x-dtbncx+xml","text/css","text/plain","image/svg+xml","font/ttf","font/otf"]);function Yo(e,t,n){return e==="mimetype"||n==="store"?!1:n==="deflate"?!0:t?wa.has(t.split(";",1)[0].trim().toLowerCase()):/\.(?:x?html?|xml|opf|ncx|css|txt|svg|ttf|otf)$/i.test(e)}var xa=4294967295,Qo=65535,en=128*1024,Sa=0,Ea=8,me=new TextEncoder,Jn=new Uint32Array(256);for(let e=0;e<Jn.length;e++){let t=e;for(let n=0;n<8;n++)t=t&1?3988292384^t>>>1:t>>>1;Jn[e]=t}async function Ca(e,t){let n=4294967295;for(let r=0;r<e.length;r+=en){let o=Math.min(r+en,e.length);for(let a=r;a<o;a++)n=Jn[(n^e[a])&255]^n>>>8;let i=t();i&&await i}return(n^4294967295)>>>0}function ja(){let e=new Date,t=Math.max(1980,Math.min(2107,e.getFullYear()));return[e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1,t-1980<<9|e.getMonth()+1<<5|e.getDate()]}function se(e,t){e.push(t&255,t>>>8&255)}function xe(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}function Ta(e,t,n,r,o,i,a,s){let l=[];se(l,20),se(l,2048),se(l,t),se(l,a),se(l,s),xe(l,n),xe(l,o),xe(l,r),se(l,e.length),se(l,0);let d=[];xe(d,67324752),d.push(...l);let c=[];return xe(c,33639248),se(c,20),c.push(...l),se(c,0),se(c,0),se(c,0),xe(c,0),xe(c,i),[new Uint8Array(d),new Uint8Array(c)]}function _o(e){if(e>=xa)throw new RangeError("EPUB 超出 ZIP32 容量限制")}async function ka(e,t,n,r){let o=[e,t];for(let i of n)for(let a=0;a<i.length;a+=en){o.push(new Blob([i.subarray(a,a+en)]));let s=r();s&&await s}return new Blob(o)}var tn=class{constructor(){this.entries=[]}add(t,n,{type:r,compression:o="auto"}={}){if(this.entries.length>=Qo-1)throw new RangeError("EPUB 超出 ZIP32 文件数量限制");if(!(n instanceof Uint8Array))throw new TypeError("Expected Uint8Array for EPUB resource");if(!["auto","store","deflate"].includes(o))throw new TypeError("Invalid ZIP compression policy");let i=me.encode(t);if(!i.length||i.length>Qo)throw new RangeError("EPUB 资源路径超出 ZIP32 限制");_o(n.length),this.entries.push({path:t,name:i,data:n,type:r,compression:o})}clear(){this.entries.length=0}async generate({compress:t=!0,signal:n,onProgress:r}={}){let o=this.entries;this.entries=[];let i=We(n),a=Ko(n,i),s=[],l=[],d=[],c=[],u=0,f=0,[p,h]=ja(),g=o.length;try{if(o[0]?.path!=="mimetype")throw new Error("EPUB mimetype 必须是第一个资源");S(n),r?.(0,g),await i(!0);for(let T=0;T<g;T++){let{path:L,name:j,data:E,type:A,compression:C}=o[T];S(n);let y;if(t&&E.length&&Yo(L,A,C))try{y=await a(E)}catch(P){if(S(n),P?.name==="AbortError")throw P}let b=y&&y.size<E.length,v=b?y.size:E.length,I=u+30+j.length+v;f+=46+j.length,_o(I+f+22);let D=await Ca(E,i),[R,B]=Ta(j,b?Ea:Sa,D,E.length,v,u,p,h);c.push(await ka(R,j,b?y.parts:[E],i)),d.push(B,j),(c.length===128||T+1===g)&&(s.push(new Blob(c)),l.push(new Blob(d)),c.length=d.length=0),u=I,o[T]=null,r?.(T+1,g);let w=i();w&&await w}let x=[];return xe(x,101010256),se(x,0),se(x,0),se(x,g),se(x,g),xe(x,f),xe(x,u),se(x,0),new Blob([...s,...l,new Uint8Array(x)],{type:"application/epub+zip"})}finally{o.length=0}}};function ei({html:e,images:t},n){if(!t?.length)return e;let o=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return o.querySelectorAll("img").forEach(i=>{let a=i.getAttribute("src")||"";if(!a.startsWith("images/"))return;let s=n.get(a.slice(7));s?i.setAttribute("src",s.href):i.replaceWith("[图片下载失败]")}),Un(o)}async function ti(e,t,n,r,{contentsLanguage:o,embedContents:i,synopsis:a,descriptionSource:s,tags:l=[],runChapterTask:d,imageConcurrency:c,compress:u=!0,signal:f,onHandoff:p}){let h=Dt(()=>c),g=h(()=>$o(f),f);g.catch(()=>{});try{return await x()}finally{await g.catch(()=>{})}async function x(){let T={n:0},L={},j=Co(a,T,L,n),E=[...j?.images??[]],A=0,C=await vt(e,d,async k=>{let F=n?n(k.title):k.title;try{let _=await Bt(k,f),ne=wo(_,T,L,n);if(ne===null)throw new Error("未找到正文");return ne.images.forEach(oe=>E.push(oe)),{title:F,...ne}}catch(_){return S(f),A++,{title:F,html:'<div class="chapter"><p>[抓取失败: '+Q(_&&_.message)+" "+Q(k.url)+"]</p></div>"}}},r,f),y=[],b=new Set;E.forEach(k=>{b.has(k.url)||(b.add(k.url),y.push(k))});let I=(await vt(y,h,async k=>{try{let{blob:F,extension:_}=await Io(await Lo(k.url,f),k.url,f),ne=`images/${k.id}.${_}`;return{id:k.id,href:ne,type:at[_],data:new Uint8Array(await F.arrayBuffer())}}catch{S(f)}},(k,F)=>{F&&r(k,F,"images")},f)).filter(Boolean),D=new Map(I.map(k=>[k.id,k]));r(0,0,"cover");let R=await g;r(0,0,"packing");let B=We(f);await B(!0);let w=new tn;w.add("mimetype",me.encode("application/epub+zip")),w.add("META-INF/container.xml",me.encode(po()));let P="esj-"+Date.now();R.data&&(w.add("OEBPS/"+Ae.href,R.data,{type:Ae.type}),w.add("OEBPS/"+On.href,me.encode(ho(t.title)))),I.forEach(k=>w.add("OEBPS/"+k.href,k.data,{type:k.type})),I.forEach(k=>{delete k.data});let $=[];for(let[k,F]of C.entries()){let _="chapter"+(k+1)+".xhtml";w.add("OEBPS/"+_,me.encode(Rn(F.title,ei(F,D)))),$.push({id:"chapter"+(k+1),href:_,title:F.title,sections:e[k].sections}),C[k]=null;let ne=B();ne&&await ne}let O=R.data?[On]:[],U=await o==="zh-Hant",W=U?"目錄":"目录";if(j){let k=U?"簡介":"简介";O.push({...Nn,title:k}),w.add("OEBPS/"+Nn.href,me.encode(Rn(k,ei(j,D))))}i&&O.push({...Wt,title:W}),O.push(...$);let G=R.data?[Ae,...I]:I,X=go(O,n);i&&w.add("OEBPS/"+Wt.href,me.encode(qn(X,W,t.language))),w.add("OEBPS/"+Ft.href,me.encode(qn(X,W,t.language,{navigationDocument:!0}))),w.add("OEBPS/toc.ncx",me.encode(vo(P,t.title,X)));let K=new Set(l.map(k=>Me(k).trim())),re=new Set;for(let k of K){if(!k)continue;let F=n?Me(n(k)).trim():k;F&&re.add(F)}let te=To(s,n);w.add("OEBPS/package.opf",me.encode(mo(P,{...t,subjects:[...re],description:te},O,G,!!R.data)));let V=await w.generate({compress:u,signal:f,onProgress:(k,F)=>r(k,F,"packingProgress")});return S(f),Ht(t.title+".epub",V,{signal:f,onHandoff:p}),{images:I.length,coverStatus:R.status,failedChapters:A,failedImages:y.length-I.length}}}var Aa={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},ni={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function ri(e,t,n){let{trigger:r,triggerLabel:o,root:i,dialog:a,dialogTitle:s,form:l,fields:d,close:c,moreSettings:u,titleInput:f,authorInput:p,rangeHint:h,rangePreview:g,status:x,elapsed:T,from:L,to:j,scriptOption:E,engineOptions:A,enginePanel:C,idiomsOption:y,originalOption:b}=Xr(e),v,I,D,R,B=0,w=0,P,$=Z,O,U,W,G,X,K,re,te=l.querySelector(".esj-options"),V=l.querySelector(".esj-progress-area"),k=l.querySelector(".esj-progress-track"),F=Fr(k.firstElementChild),_=k.closest(".esj-track-motion"),ne=l.querySelector(".esj-tip-motion"),oe=l.querySelector("[data-cancel-download]"),ge=l.querySelector("[data-return-download]"),Ve=l.querySelector(".esj-tip"),N=Vr(Ve,()=>ee),ee,Pe=()=>"",Ie=Dt(()=>$.chapterConcurrency),$e=Jr(m=>{T.textContent!==m&&(T.textContent=m,T.hidden=T.parentElement.hidden=!m)},Gr);function er(m){m.preventDefault(),m.returnValue=!0}function J(m,...M){return Qe[m][ee==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,(q,Y)=>M[Y])}function tr(){if(ee=ye(),o.textContent!==J("download")&&(o.textContent=J("download")),r.lang=ee,a.lang!==ee){a.lang=ee;for(let m of a.querySelectorAll("[data-text]"))m.textContent=J(m.dataset.text);for(let m of a.querySelectorAll("[data-aria]"))m.setAttribute("aria-label",J(m.dataset.aria));p.placeholder=J(p.dataset.placeholder),N.render(),a.open&&(xt(),x.textContent=Pe())}}fe(tr);function ie(m=()=>"",M=!1){Pe=m;let q=m();x.textContent!==q&&(x.textContent=q),x.toggleAttribute("data-error",M)}function wt(){let m=L.valueAsNumber,M=j.valueAsNumber;return!Number.isInteger(m)||!Number.isInteger(M)||m<1||m>M||M>v.chapters.length?null:{start:m,end:M}}function xt(){let m=v.chapters.length,M=wt(),Y=M?.start===1&&M.end===m&&v.extras.length?J("extras",v.extras.length):"";if(h.textContent=J("range",m)+Y,g.textContent="",!M)return;let he=v.chapters[M.start-1].title,ve=v.chapters[M.end-1].title;g.textContent=M.start===M.end?`「${he}」`:`「${he}」至「${ve}」`}function ut(m){b.dataset.text=m,b.textContent=J(m)}function rn({start:m,end:M},q){let Y=new Set([m-1,Math.floor((m+M)/2)-1,M-1]);return lo(Array.from(Y,he=>v.chapters[he]),Ie,q)}function nr(){Xe(!1);let m=w,M=wt();if(!M){ut("original");return}ut("originalPending"),P=setTimeout(async()=>{let q=G??(G=new AbortController);try{let Y=await rn(M,q.signal);if(!a.open||m!==w||U)return;ut(Y),or(Y)&&an()}catch(Y){if(!q.signal.aborted)throw Y}},250)}function Xe(m=!0){clearTimeout(P),w++,m&&(G?.abort(),G=void 0)}function hi(m,M=!0){let q=v.chapters.length;L.max=j.max=String(q||1),L.value=q?"1":"",j.value=q?String(q):"",d.disabled=!q,f.value=D=R=m.title,p.value=m.author,I={...m,tags:M?m.tags:[],descriptionSource:M?m.synopsis:void 0},xt()}function rr(){let m=E.value!=="original",M=y.closest(".esj-idioms-motion"),q=m&&A.value==="opencc";(!m&&C.contains(i.activeElement)||!q&&M.contains(i.activeElement))&&E.focus(),pe(C,m),pe(M,q);for(let Y of A)Y.disabled=!m||Y.value==="fanhuaji";y.disabled=!q}function on({script:m,engine:M,idioms:q}){let Y=E.value!==m||A.value!==M||y.checked!==q;return E.value=m,A.value=M,y.checked=q,rr(),Y}function or(m){if($.exportMode!=="auto"||O)return!1;let M=ni[m];return on(M&&M!==ee?$:Z)}function ir(m){let M=A.value;return co(E.value,M,y.checked,J(M==="opencc"?"noOpenCC":"noConverter"),m)}function ar(m){X=!1,l.removeAttribute("data-original-pending");let M=!m||[...v.chapters,...v.extras].some(q=>!m.chapters.has(q.url));if(K=M&&re,m&&!K){let q=I;v=qt(document,m.chapters),D===q.title&&f.value===R&&(f.value=D=R=m.book.title),p.value===q.author&&(p.value=m.book.author),I={...m.book,descriptionSource:m.book.synopsis},xt()}return K?"originalRequired":M?"originalUnavailable":void 0}r.addEventListener("click",async()=>{if(a.open)return;let m=++B;if(await t,B!==m||a.open)return;tr(),$e.reset(),lr(),W?.abort(),Xe(),W=new AbortController;let M=W;v=qt(),l.reset(),O=!1,on(Z);let q=v.chapters.length;if(re=n(),X=!!(q&&(re||Ue()!=="0")),K=!1,l.toggleAttribute("data-original-pending",X),hi(Sn(),!X),d.disabled=!0,ie(q?X?()=>J("loadingOriginal"):void 0:()=>J("noChapters"),!q),a.showModal(),i.activeElement!==s&&s.focus({preventScroll:!0}),!q)return;let Y=X?En(M.signal).catch(()=>null):null,he=await Oe();if(!(!a.open||M.signal.aborted)){if($=he,on($.exportMode==="override"?$:Z),d.disabled=!1,Y){let ve=await Y;if(!a.open||M.signal.aborted||U||!X)return;let le=ar(ve);if(d.disabled=K,ie(le?()=>J(le):void 0,K),K)return}E.value!=="original"&&an(),nr()}}),c.addEventListener("click",()=>a.close()),u.href=He(),u.addEventListener("click",m=>{if(U){m.preventDefault();return}!m.defaultPrevented&&m.button===0&&!m.ctrlKey&&!m.metaKey&&!m.shiftKey&&!m.altKey&&a.close()}),a.addEventListener("cancel",m=>{U&&m.preventDefault()}),a.addEventListener("close",()=>{a.open||(W?.abort(),W=void 0,B++,Xe(),$e.reset())});for(let m of[L,j])m.addEventListener("input",()=>{xt(),nr(),ie()});for(let m of[f,p])m.addEventListener("input",()=>ie());async function an(){rr();let m=++B,M=E.value!=="original"&&A.value==="opencc"&&!br();ie(M?()=>J("loadingOpenCC"):void 0);try{let q=await ir();if(!a.open||U||m!==B)return;f.value!==R&&(D=f.value),f.value=R=q?q(D):D,ie()}catch(q){a.open&&!U&&m===B&&ie(()=>q.message,!0)}}l.addEventListener("change",m=>{["script","engine","idioms"].includes(m.target.name)&&(O=!0,an())});let sn,Re,St;function cn(){if(Re=void 0,!St)return;let{done:m,total:M,name:q}=St;ie(()=>J(q,m,M)),F.update(m,M,q),M?(k.setAttribute("aria-valuemax",M),k.setAttribute("aria-valuenow",m)):(k.removeAttribute("aria-valuemax"),k.removeAttribute("aria-valuenow"))}function sr(){cancelAnimationFrame(Re),Re=St=void 0}function cr(){cancelAnimationFrame(Re),cn(),F.sync()}function lr(){pe(te,!0),pe(V,!1),u.removeAttribute("tabindex"),ie()}ge.addEventListener("click",()=>{U||!V.hasAttribute("data-expanded")||(d.disabled=K,$e.reset(),lr(),(d.disabled?s:l.querySelector('button[value="txt"]')).focus({preventScroll:!0}))});function ln(){!U||U.delivered||U.controller.signal.aborted||(sr(),oe.disabled=!0,F.stop(),N.stop(),pe(ne,!1),ie(()=>J("cancellingDownload")),Xe(),U.controller.abort())}oe.addEventListener("click",ln),l.addEventListener("submit",async m=>{if(m.preventDefault(),U||d.disabled||!v.chapters.length)return;let M=f.value,q=M===R&&D===I.title,Y=(M===R?D:M).trim();if(!Y){ie(()=>J("missingTitle"),!0),f.focus();return}let he=wt();if(!he){ie(()=>J("invalidRange",v.chapters.length),!0);return}let ve={controller:new AbortController,delivered:!1};U=ve;let{signal:le}=ve.controller,ft=m.submitter?.value==="txt",mi=ee,gi=$.exportMode==="auto"&&!O,Ge=(Se,Je,ze="chapterProgress")=>{if(U!==ve||le.aborted||ve.delivered)return;let Et=sn!==ze;sn=ze,St={done:Se,total:Je,name:ze},Et||document.hidden||Je&&Se===Je?(cancelAnimationFrame(Re),cn()):Re===void 0&&(Re=requestAnimationFrame(cn))},dr=()=>{ve.delivered=!0,oe.disabled=!0};$e.start(),B++,Xe(!1),c.disabled=d.disabled=!0,u.setAttribute("tabindex","-1"),oe.disabled=oe.hidden=!1,ge.hidden=!0,pe(te,!1),pe(V,!0),pe(_,!0),pe(ne,!0),oe.focus({preventScroll:!0}),F.start(),sn=void 0,N.start(),Ge(0,0,"preparing"),document.addEventListener("visibilitychange",cr),window.addEventListener("beforeunload",er),window.addEventListener("pagehide",ln);try{if(X){Ge(0,0,"loadingOriginal");let fn=En(le);W?.abort();let bi=await fn;S(le);let wi=ar(bi);if(K){ie(()=>J(wi),!0);return}if(!wt())throw new Error(J("invalidRange",v.chapters.length))}let Se;gi&&(Ge(0,0,"detectingPreferences"),Se=await rn(he,le),ut(Se),or(Se)),Ge(0,0,"preparing");let Je=E.value,ze=await ir(le);S(le);let Et=q?D.trim():Y,dn={title:ze?ze(Et):Et,author:p.value.trim(),language:Aa[Je]},{selection:ur,chapterCount:vi,extraCount:yi}=Qr(v,he,ft?"txt":"epub"),un=!ft&&Je==="original"?Promise.resolve(Se??rn(he,le)).then(fn=>ni[fn]??mi):dn.language;typeof un!="string"&&un.catch(()=>{});let Ze=ft?await fo(ur,dn,vi,yi,ze,Ge,Ie,{signal:le,onHandoff:dr}):await ti(ur,{...dn,source:I.source},ze,Ge,{contentsLanguage:un,embedContents:$.embedContents,compress:$.compressEpub,synopsis:$.embedSynopsis?I.synopsis:null,descriptionSource:I.descriptionSource,tags:$.embedTags?I.tags:[],runChapterTask:Ie,imageConcurrency:$.imageConcurrency,signal:le,onHandoff:dr});S(le),ie(()=>[ft?J("doneTxt"):J("doneEpub",Ze.images),!ft&&J(Ze.coverStatus),Ze.failedChapters&&J("failedChapters",Ze.failedChapters),Ze.failedImages&&J("failedImages",Ze.failedImages)].filter(Boolean).join(" "))}catch(Se){le.aborted?ie(()=>J("cancelledDownload")):ie(()=>J("exportError",Se.message),!0)}finally{Xe(),b.dataset.text==="originalPending"&&ut("original"),ve.controller.abort(),sr(),N.stop(),F.stop(),pe(_,!1),pe(ne,!1),oe.hidden=!0,ge.hidden=c.disabled=!1,window.removeEventListener("beforeunload",er),window.removeEventListener("pagehide",ln),document.removeEventListener("visibilitychange",cr),$e.stop(),U=void 0,ge.focus({preventScroll:!0})}})}var oi=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",Ut].join(","),ii=/\p{Script=Han}/u;function ai(e,t){return ot(e,t?`${oi}, .forum-content`:oi)}async function si(e,t){let[n,r]=await Promise.all([nt(),Fe()]);t||(t=ae(n.querySelector(".forum-content")));let o=e==="1"?[r.simplified]:e==="2"?[r.traditional]:Object.values(r),i=new Map;for(let a of ai(n.body,t)){let s=a.map(c=>c.data);if(!s.some(c=>ii.test(c)))continue;let l=JSON.stringify(s),d=o.map(c=>s.map(u=>Array.from(u,f=>c.get(f)??f).join("")));for(let c of[l,...d.map(u=>JSON.stringify(u))])i.has(c)?JSON.stringify(i.get(c))!==l&&i.set(c,null):i.set(c,s)}return{sources:i,preserveChapter:t}}function ci(e,t,n,r,o){let i=[];for(let a of ai(e,r)){let s=a.map(c=>c.data);if(!s.some(c=>ii.test(c)))continue;let l=o?s:n?.get(JSON.stringify(s));if(!l)continue;let d=zn(l,t);for(let[c,u]of a.entries())u.data!==d[c]&&i.push({node:u,before:u.data,after:d[c]})}return i}var Zn=".offcanvas-wrapper .forum-content",Kn=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Yn(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Qn(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function Ma(){let e=Yn();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${Kn}`)].some(t=>Qn(t,e)))}function La(e,t,n){let r=n?t.cloneNode(!0):t;n&&it(r,n);let o=ot(e),i=ot(r);if(o.length!==i.length)throw new Error("Chapter text structure changed");let a=[];for(let[s,l]of o.entries()){let d=i[s];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[c,u]of l.entries()){let f=d[c];if(u.parentElement.localName!==f.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==f.data&&a.push({node:u,before:u.data,after:f.data})}}return a}function li(e,t,n){let r=Z,o=0,i=!1,a=!1,s,l,d,c=0,u=[],f,p;function h(){for(let{node:C,before:y,after:b}of u)C.data===b&&(C.data=y);u=[]}function g(){return l||(l=Ue()==="0"?Promise.resolve(s.cloneNode(!0)):nt().then(C=>{let y=C.querySelector(Zn);if(!y||y.querySelector("#oops"))throw new Error("Original chapter unavailable");return y}).catch(C=>{throw l=void 0,C})),l}function x(){let{readingScope:C,readingScript:y,readingIdioms:b}=r;if(C!=="site"){f=p=void 0,e.setConverter(void 0);return}let v=`${y}:${b}`;if(f===v)return;f=v;let I=p=Be(y,b);I.then(D=>{I===p&&e.setConverter(D)},()=>{I===p&&(f=p=void 0,e.setConverter(void 0))})}function T(){if(i||!a||r.readingScope!=="chapter"||r.readingMode!=="override")return;let C=document.querySelector(Zn);C&&!C.querySelector("#oops")&&!ae(C)&&De().catch(()=>{})}async function L(){let{readingScope:C,readingMode:y,readingScript:b,readingIdioms:v}=r,I=Ue(),D=C!=="default"&&ae(s),R=`${C}:${y}:${b}:${I}:${v}:${D}`;if(d===R)return;d=R;let B=++c;if(h(),!(C==="default"||C==="chapter"&&(!s?.isConnected||D)))try{if(C==="site"){let w=I==="0",[P,$]=await Promise.all([p??Be(b,v),w?void 0:si(I,D)]);if(B!==c)return;u=ci(document.body,P,$?.sources,D||$?.preserveChapter||ae(s),w),w&&u.length&&location.pathname.startsWith("/detail/")&&Yr()}else{let w=s,P,$;if(y==="auto"){let O;if([P,O]=await Promise.all([g(),Fe().catch(()=>{})]),B!==c||!O||ae(P)||ae(w))return;let U=$n(P.textContent,O);if(U!=="originalSimplified"&&U!=="originalTraditional")return;(U==="originalSimplified"?"simplified":"traditional")!==b&&($=await Be(b,v))}else[P,$]=await Promise.all([g(),Be(b,v)]);if(B!==c||!w.isConnected||ae(P)||ae(w))return;u=La(w,P,$)}for(let{node:w,after:P}of u)w.data=P}catch(w){if(B!==c)return;d=void 0,console.warn("ESJ Helper: online reading conversion unavailable",w)}}function j(C){r=C,t?.(r.readingScope),x(),A()}async function E(C=Oe()){let y=++o,b=await C;y===o&&j(b)}function A(){if(!i){T();return}let y=r.readingScope==="site"||r.readingScope==="chapter"&&(a||Ma())?document.querySelector(Zn):null,b=y?.querySelector("#oops")?null:y;b!==s&&(s=b,l=void 0,d=void 0),L()}return document.addEventListener("click",C=>{!C.target.closest?.(".customizer-text-switch > .trans[data-encode]")||r.readingScope==="default"||(c++,d=void 0,h(),setTimeout(()=>{x(),A()},0))},!0),fe(A),zr(C=>{o++,j(C)}),window.addEventListener("pageshow",C=>{C.persisted&&E()}),document.addEventListener("visibilitychange",()=>{document.hidden||E()}),E(n),{hasSiteConversion:()=>r.readingScope==="site"&&u.length>0,confirmChapter(){a=!0,A()},refreshStructure:A,start(){i=!0,A()}}}function di(){let e=document.title,t=e,n,r,o,i;function a(){if(document.title!==t&&(e=document.title),n===void 0&&r&&o!==e){o=e,i=e;try{i=r(e)}catch{}}t=n??(r?i:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(s){n=s,a()},setConverter(s){if(r===s){document.title!==t&&a();return}r=s,o=void 0,a()}}}var Pa=2e3,_n=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Ia=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],$a=Ia.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),nn=`a:is(${$a.join(",")}, [href^="mqqapi:" i])`,ui="esj-community-wrapper";function fi(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(ui,!!n.firstElementChild?.matches(`${nn}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function pi(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${_n} > :is(.discord, .qq, .${ui}, ${nn}),
    ${_n} > * > ${nn}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${_n} > :has(> ${nn}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:s}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",s)}let n=Ir();t(n);let r=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(Z),Math.min(Pa,n.expiresAt-Date.now())):void 0,o=0;async function i(){let a=++o,s=await Oe();return a===o&&(clearTimeout(r),t(s)),s}return Or(a=>{o++,clearTimeout(r),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&i()}),document.addEventListener("visibilitychange",()=>{document.hidden||i()}),i()}function za(e){if(!jr()){e?.();return}let t=pi();Dr(),Er();let n=vr(),r=di(),o=location.pathname.startsWith("/detail/"),i=Yn(),a=new Promise(xr),s,l,d,c,u="default",f,p=li(r,x=>{u=x,d?.setReadingScope(x)},t);function h(){!s||!l||(d=Tr(n,s,l),d.setReadingScope(u),c&&d.attachReadingHint(c))}function g(x){Ce(x,[[".customizer-body",T=>{s=T,h()}],[".customizer-toggle",T=>{l=T,h()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",T=>{c=T.parentElement,pr(c),d?.attachReadingHint(c)}]])}pt(()=>document.body,x=>{let T=Cr(x),L=[[".customizer",g],[".navbar .toolbar .tools",fi],["body > .offcanvas-wrapper",j=>{if(o||i){let A=o?".book-detail":`${Kn}[href*="${i}"]`;Ce(j,[[A,C=>{(o||Qn(C,i))&&(j.classList.add("esj-novel-comments"),o||p.confirmChapter())}]]),i&&Ce(j,[[".forum-content",p.refreshStructure]])}let E;try{E=Br(n,r,j,T),Ce(j,[[".site-footer .footer-copyright",E]])}catch(A){console.warn("ESJ Helper: settings page unavailable",A)}finally{e?.(!!E)}}]];o&&L.push([".book-detail .sp-buttons",j=>{f=j,ri(j,a,p.hasSiteConversion),t.then(({exportMode:E,engine:A,script:C})=>{E==="override"&&A==="opencc"&&C!=="original"&&De().catch(()=>{})})}]),Ce(x,L),a.then(()=>{hr(),d?.finishLayout();let j=document.getElementById("esj-download-trigger");j?.nextElementSibling&&f.append(j),p.start()})})}if(window.self===window.top){let e=Ur();pt(()=>document.head,()=>{try{za(e)}catch(t){throw e?.(),t}})}})();
})();
