// ==UserScript==
// @name         ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-CN   ESJ Helper：一键导出小说全文，支持多种设置
// @name:zh-TW   ESJ Helper：一鍵匯出小說全文，支援多種設定
// @namespace    https://github.com/Mr-233333/ESJ-Helper
// @version      2.6.0-alpha.5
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
(()=>{var Ke,Ge=!1,en=new Set;function zo(){if(!Ge||!Ke)return;let t=`${(typeof unsafeWindow>"u"?window:unsafeWindow).targetEncodingCookie||"targetEncodingwwwesjzonecc2"}=`,n=document.cookie.split(/;\s*/),o=n.findIndex(l=>l.startsWith(t)),i=n[o]?.slice(t.length),r=i==="2"?"1":i==="1"?"2":void 0;if(!r||o>0&&ve()===r){Ge=!1;return}let a=Ke.querySelector(`.trans[data-encode="${r}"]`);if(!a)return;Ge=!1;let c=new MouseEvent("click",{bubbles:!0,cancelable:!0});c.preventDefault(),a.dispatchEvent(c)}function Ye(){zo();for(let e of en)e()}function tn(e){Ke=e,new MutationObserver(Ye).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","data-encode"]}),Ye()}function nn(){Ge=!0,window.addEventListener("pageshow",Ye),Ye()}function ve(){return Ke?.querySelector(".trans.active[data-encode]")?.dataset.encode}function ne(){let e=ve();if(e!==void 0)return e==="1"?"zh-Hans":"zh-Hant";let n=Number((typeof unsafeWindow>"u"?window:unsafeWindow).targetEncoding);return n===1||n===2?n===2?"zh-Hans":"zh-Hant":/^zh-(?:Hans|CN|SG)(?:-|$)/i.test(document.documentElement?.lang)?"zh-Hans":"zh-Hant"}function ee(e){en.add(e),e()}function Qe(e){return new Promise(t=>setTimeout(t,e))}async function K(e,t,n,o){let i=new AbortController,r=setTimeout(()=>i.abort(),n);try{let a=await fetch(e,{...t,signal:i.signal});if(!a.ok)throw new Error("HTTP "+a.status);return await o(a)}catch(a){throw i.signal.aborted?new Error("请求超时"):a}finally{clearTimeout(r)}}function xt(e,t){let n=typeof GM_xmlhttpRequest=="function"?GM_xmlhttpRequest:typeof GM<"u"&&typeof GM.xmlHttpRequest=="function"?GM.xmlHttpRequest.bind(GM):null;return n?new Promise((o,i)=>{let r,a=setTimeout(()=>{i(new Error("图片请求超时")),r?.abort?.()},t);function c(d){clearTimeout(a),i(d)}function l(d){if(d.status<200||d.status>=300){c(new Error("图片请求失败：HTTP "+d.status));return}let s=d.response,u=s?.type?.split(";")[0].trim();if(!s?.size||u&&!u.startsWith("image/")&&u!=="application/octet-stream"){c(new Error("图床未返回图片数据"));return}clearTimeout(a),o(s)}try{r=n({method:"GET",url:e,anonymous:!0,timeout:t,responseType:"blob",onload:l,onerror:()=>c(new Error("图片请求失败")),ontimeout:()=>c(new Error("图片请求超时")),onabort:()=>c(new Error("图片请求已取消"))}),typeof r?.then=="function"&&r.then(l,c)}catch(d){c(d)}}):Promise.reject(new Error("脚本管理器不支持跨域图片请求"))}var ae="2.6.0-alpha.5",Ho="https://update.sleazyfork.org/scripts/606727/ESJ-Helper.meta.js",rn="esj-helper-release-check",Do=360*60*1e3,Bo=900*1e3;function vt(e,t){let n=a=>{let c=/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(a);if(!c)throw new Error("Invalid script version");let l=c[4]==="alpha"?0:c[4]==="beta"?1:2;return[Number(c[1]),Number(c[2]),Number(c[3]),l,Number(c[5]??0)]},o=n(e),i=n(t),r=o.findIndex((a,c)=>a!==i[c]);return r===-1?0:Math.sign(o[r]-i[r])}function on(){try{let e=JSON.parse(localStorage.getItem(rn));if(e&&Number.isFinite(e.nextCheck))return e.version!==null&&vt(ae,e.version),e}catch{}return{version:null,nextCheck:0}}function an(){let e=on(),t,n=new Set;function o(){for(let d of n)d()}function i(d,s){e={version:d,nextCheck:Date.now()+s},o();try{localStorage.setItem(rn,JSON.stringify(e))}catch{}}async function r(){let d=await K(Ho,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"},6e3,f=>f.text()),s=/^\/\/ @version\s+([^\s]+)\s*$/m.exec(d)?.[1],u=vt(ae,s);return{version:s,comparison:u}}function a(){return t||(t=r().then(d=>(i(d.version,Do),d),d=>{throw i(e.version,Bo),d}).finally(()=>{t=void 0})),t}function c(){let d=on();d.nextCheck>e.nextCheck&&(e=d),o(),!document.hidden&&Date.now()>=e.nextCheck&&a().catch(()=>{})}function l(){return!!e.version&&vt(ae,e.version)<0}return{checkPublishedVersion:a,autoCheckUpdate:c,hasUpdate:l,subscribe:d=>n.add(d)}}var _o="https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js",Fo="sha384-cKTJQkVHLwFA1XQATuNYZWw3nqczFzkXaVXvA0RLP8DmLDj33hR0ec2v4BNkJeFN";var wt=new Map,sn,St;function Vo(){let e=window.OpenCC;if(typeof e?.Converter!="function")return;let t=document.currentScript,n=new Map;t.addEventListener("esj-opencc-convert",()=>{let{from:o,to:i,input:r}=t.dataset,a=o+":"+i;n.has(a)||n.set(a,e.Converter({from:o,to:i})),t.dataset.output=n.get(a)(r)}),t.dataset.ready=""}function Wo(){let e=document.createElement("script");if(e.textContent=`(${Vo.toString()})();`,document.head.appendChild(e),e.remove(),!e.hasAttribute("data-ready"))throw new Error("OpenCC unavailable");return{Converter:({from:t,to:n})=>o=>{Object.assign(e.dataset,{from:t,to:n,input:o});try{if(e.dispatchEvent(new Event("esj-opencc-convert")),!e.hasAttribute("data-output"))throw new Error("OpenCC conversion failed");return e.dataset.output}finally{delete e.dataset.input,delete e.dataset.output}}}}function we(){return St||(St=new Promise((e,t)=>{let n=document.createElement("script"),o=(r,a)=>{clearTimeout(i),n.onload=n.onerror=null,n.remove(),r?t(r):e(a)},i=setTimeout(()=>o(new Error("OpenCC load timed out")),12e3);n.onload=()=>{try{let a=(typeof unsafeWindow>"u"?window:unsafeWindow).OpenCC;o(null,typeof a?.Converter=="function"?a:Wo())}catch(r){o(r)}},n.onerror=()=>o(new Error("OpenCC load failed")),n.async=!0,n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.integrity=Fo;try{n.src=_o,document.head.appendChild(n)}catch(r){o(r)}}).then(e=>(sn=e,e)).catch(e=>{throw St=void 0,e})),St}async function Se(e,t){let n=await we(),o=e+":"+t;if(!wt.has(o)){let i=t?"twp":"tw",r=e==="simplified"?{from:i,to:"cn"}:{from:"cn",to:i};wt.set(o,n.Converter(r))}return wt.get(o)}function cn(){return!!sn}var $e={download:["下載","下载"],close:["關閉","关闭"],moreSettings:["更多設定","更多设置"],title:["書名","书名"],author:["作者","作者"],unknownAuthor:["未標示","未标注"],missingTitle:["請輸入書名。","请输入书名。"],chapters:["章節","章节"],start:["起始章節","起始章节"],end:["結束章節","结束章节"],script:["簡繁轉換","简繁转换"],original:["不轉換","不转换"],originalPending:["不轉換（偵測中…）","不转换（检测中…）"],originalSimplified:["不轉換（簡體）","不转换（简体）"],originalTraditional:["不轉換（繁體）","不转换（繁体）"],originalMixed:["不轉換（簡繁混排）","不转换（简繁混排）"],originalUnknown:["不轉換（未能判斷）","不转换（未能判断）"],simplified:["簡體中文","简体中文"],traditional:["繁體中文","繁体中文"],engines:["轉換引擎","转换引擎"],siteEngine:["預設轉換引擎","默认转换引擎"],fanhuajiEngine:["繁化姬（實驗性選項，未實作）","繁化姬（实验性选项，未实现）"],convertIdioms:["轉換慣用語","转换惯用语"],txt:["匯出 TXT","导出 TXT"],epub:["匯出 EPUB","导出 EPUB"],range:["共 {0} 章，按目前目錄順序編號。","共 {0} 章，按当前目录顺序编号。"],extras:["另含 {0} 項附錄。","另含 {0} 项附录。"],invalidRange:["請輸入 1 至 {0} 的整數，起始章節不能大於結束章節。","请输入 1 至 {0} 的整数，起始章节不能大于结束章节。"],noChapters:["找不到章節，請先登入後重試。","找不到章节，请先登录后重试。"],loadingOriginal:["正在讀取原始書名與目錄…","正在读取原始书名和目录…"],originalUnavailable:["部分原始標題無法取得，將使用目前網頁標題。","部分原始标题无法获取，将使用当前网页标题。"],originalRequired:["無法取得完整的原始書名與目錄，請關閉全站覆蓋或重新開啟下載視窗後再試。","无法取得完整的原始书名与目录，请关闭全站覆盖或重新打开下载窗口后重试。"],noConverter:["暫時無法使用站內簡繁轉換，請重新整理頁面後再試。","暂时无法使用站内简繁转换，请刷新页面后再试。"],loadingOpenCC:["正在載入 OpenCC…","正在加载 OpenCC…"],detectingPreferences:["正在偵測原文簡繁…","正在检测原文简繁…"],noOpenCC:["無法載入 OpenCC，請重試匯出或改用預設轉換引擎。","无法加载 OpenCC，请重试导出或改用默认转换引擎。"],preparing:["準備下載…","准备下载…"],elapsedTime:["匯出耗時","导出耗时"],chapterProgress:["正在下載章節（已處理 {0} / {1}）","正在下载章节（已处理 {0} / {1}）"],images:["正在下載插圖（已處理 {0} / {1}）","正在下载插图（已处理 {0} / {1}）"],cover:["正在處理封面…","正在处理封面…"],packing:["正在打包 EPUB…","正在打包 EPUB…"],doneTxt:["TXT 已匯出。","TXT 已导出。"],doneEpub:["EPUB 已匯出，含 {0} 張正文圖片。","EPUB 已导出，含 {0} 张正文图片。"],failedChapters:["有 {0} 章下載失敗，已在檔案內標註。","有 {0} 章下载失败，已在文件内标注。"],failedImages:["有 {0} 張插圖未能下載，已在正文標註。","有 {0} 张插图未能下载，已在正文标注。"],coverIncluded:["已嵌入封面。","已嵌入封面。"],coverFailed:["封面下載失敗。","封面下载失败。"],coverMissing:["詳情頁未找到封面。","详情页未找到封面。"],exportError:["匯出失敗：{0}","导出失败：{0}"]};function Be(e,t){let n=e();if(n){t(n);return}let o=new MutationObserver(()=>{let r=e();r&&(o.disconnect(),t(r))}),i=document.documentElement;o.observe(i||document,{childList:!0,subtree:!i})}function dn(e){function t(){document.removeEventListener("DOMContentLoaded",t),window.removeEventListener("load",t);try{let n=typeof unsafeWindow>"u"?window:unsafeWindow;if(typeof n.jQuery=="function"){n.jQuery(()=>queueMicrotask(e));return}}catch{}setTimeout(()=>setTimeout(e,0),0)}document.readyState==="complete"||performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart?t():(document.addEventListener("DOMContentLoaded",t),window.addEventListener("load",t))}var ln=5e3;function se(e,t){let n=new Map(t),o,i=new MutationObserver(s=>{for(let{addedNodes:u}of s)for(let f of u)if(!(f.nodeType!==Node.ELEMENT_NODE||!e.contains(f))&&(a(p=>f.matches(p)?f:f.querySelector(p)),!n.size))return});function r(){i.disconnect(),clearTimeout(o)}function a(s){for(let[u,f]of n){let p=s(u);p&&(n.delete(u),f(p))}n.size||(r(),document.removeEventListener("DOMContentLoaded",l),window.removeEventListener("pageshow",d),window.removeEventListener("pagehide",r))}function c(){a(s=>e.querySelector(s))}function l(){clearTimeout(o),c(),n.size&&(o=setTimeout(r,ln))}function d(s){s.persisted&&(i.observe(e,{childList:!0,subtree:!0}),l())}c(),n.size&&(i.observe(e,{childList:!0,subtree:!0}),window.addEventListener("pagehide",r),window.addEventListener("pageshow",d),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):o=setTimeout(r,ln))}var _e="esj-helper-compact-nav",Me="#esj-helper-settings-view";function Ce(){return new URL(Me,location.href).href}function Ct(e){return e==="zh-Hans"?"ESJ Helper 设置":"ESJ Helper 設定"}function Ze(){document.querySelector("body.offcanvas-open > .site-backdrop")?.click()}function pn(){let e=document.createElement("style");e.textContent=`
    :is(.navbar .site-menu, #mobile-menu .offcanvas-menu) > ul > li a[href$="/forum/1584622376/1585970655/"] > span {
      font-size: inherit !important;
    }
    .navbar.${_e} .site-menu { visibility: hidden; pointer-events: none; }
    .navbar.${_e} .offcanvas-toggle.menu-toggle { display: table-cell; }
    .site-menu a.esj-helper-settings-link,
    .offcanvas-menu a.esj-helper-settings-link { text-transform: none; white-space: nowrap; }
  `,document.head.append(e)}function un(e){let t=e.getBoundingClientRect();return t.width&&t.height&&getComputedStyle(e).visibility==="visible"?t:void 0}function Xo(e,t,n){let o=e.closest(".navbar"),i=t.closest(".site-branding"),r;function a(){let{width:d,left:s,right:u}=e.getBoundingClientRect();if(!d){o.classList.remove(_e);return}let f=o.classList.contains(_e)?t.getBoundingClientRect().width:0,p=-1/0;for(let E of i.querySelectorAll(".site-logo, .offcanvas-toggle")){if(E===t)continue;let C=un(E);if(!C)continue;let M=E.parentElement===t.parentElement&&t.compareDocumentPosition(E)&Node.DOCUMENT_POSITION_FOLLOWING;p=Math.max(p,C.right-(M?f:0))}let g=1/0;for(let E of n.children){let C=un(E);C&&(g=Math.min(g,C.left))}o.classList.toggle(_e,s<p+8||u>g-8)}function c(){r===void 0&&(r=requestAnimationFrame(()=>{r=void 0,a()}))}if(typeof ResizeObserver=="function"){let d=new ResizeObserver(c);for(let s of[o,i,e,n])d.observe(s)}let l=new MutationObserver(c);l.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),l.observe(n,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style","hidden"]}),l.observe(e,{childList:!0,subtree:!0}),window.addEventListener("resize",c),window.addEventListener("orientationchange",c),window.addEventListener("pageshow",c),a()}function fn(e){let t=[],n,o=!1,i,r;function a({link:s,label:u}){s.lang=n;let f=Ct(n);u.textContent!==f&&(u.textContent=f)}function c({menu:s,item:u,link:f,activeItems:p}){if(u.classList.toggle("active",o),o){for(let g of s.querySelectorAll(":scope > li.active"))g!==u&&(p.add(g),g.classList.remove("active"));f.setAttribute("aria-current","page")}else{for(let g of p)g.classList.add("active");p.clear(),f.removeAttribute("aria-current")}}function l(s,u){function f(){[...s.querySelectorAll(":scope > li > a, :scope > li > span > a")].find(T=>T.textContent.trim()==="站方公告")?.querySelector(":scope > span[style]")?.style.removeProperty("font-size")}f();let p=document.createElement("li"),g=document.createElement("a"),E=document.createElement("span");g.href=Ce(),g.className="esj-helper-settings-link",u?(E.append(g),p.append(E),g.addEventListener("click",Ze)):(g.append(E),p.append(g));let C={menu:s,item:p,link:g,label:u?g:E,activeItems:new Set};t.push(C),a(C),s.append(p),c(C),new MutationObserver(()=>{p.parentElement===s&&(s.lastElementChild!==p&&(s.append(p),f()),o&&c(C))}).observe(s,{childList:!0})}function d(){if(!r||!i)return;let s,u;function f(){s&&u&&Xo(i,s,u)}se(i.closest(".navbar"),[['.site-branding .menu-toggle[href="#mobile-menu"]',p=>{s=p,f()}],[".toolbar .tools",p=>{u=p,f()}]])}return ee(()=>{n=ne();for(let s of t)a(s)}),se(e,[["#mobile-menu .offcanvas-menu > ul.menu",s=>{r=s,l(s,!0),d()}],[".navbar .site-menu > ul",s=>{i=s,l(s,!1),d()}]]),s=>{o=s;for(let u of t)c(u)}}var et=["正在檢查更新…","正在检查更新…"];function tt(e){return`https://sleazyfork.org/${e?"zh-CN":"zh-TW"}/scripts/606727`}async function nt(e){try{let{version:t,comparison:n}=await e.checkPublishedVersion();return n<0?{message:[`發現新版本 V${t}。`,`发现新版本 V${t}。`],available:!0}:n>0?{message:[`最新發佈版為 V${t}，目前版本較新。`,`最新发布版为 V${t}，当前版本较新。`]}:{message:["目前已是最新版本。","当前已是最新版本。"]}}catch{return{message:["無法檢查更新，請稍後重試。","无法检查更新，请稍后重试。"]}}}var Pe='"Maven Pro", Helvetica, Arial, sans-serif';function mn(){let e="esj-helper-ui-typography";if(document.getElementById(e))return!1;let t=document.createElement("style");return t.id=e,t.textContent=`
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
      font-family: ${Pe} !important;
    }

    /* The chapter's external stylesheet sets these properties on every p. */
    #esj-helper-settings-page p,
    .customizer .customizer-body .esj-customizer-reading-hint {
      font-weight: inherit !important;
      white-space: inherit;
      text-shadow: inherit;
    }
  `,document.head.append(t),!0}function gn(e,t,n){let o=document.createElement("span");o.className="esj-helper-update-dot",o.hidden=!0,o.setAttribute("role","img"),o.setAttribute("aria-label","有新版本"),n.appendChild(o);let i=document.createElement("style");i.textContent=`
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
    `,document.head.appendChild(i),t.classList.add("esj-helper-customizer");let r=document.createElement("p");r.className="esj-customizer-reading-hint",r.hidden=!0;let a=document.createElement("span");a.style.fontFamily=Pe,r.attachShadow({mode:"open"}).append(a);let c=document.createElement("div");c.id="esj-helper-settings";let l=c.attachShadow({mode:"open"});l.innerHTML=`
      <style>
        :host { display: block; color: #e0e6ec; font: inherit; }
        .version, .actions, .result { font-family: ${Pe}; }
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
      </p>`,t.appendChild(c);let d=l.getElementById("diagnostics"),s=l.getElementById("check-update"),u=l.getElementById("more-settings");u.href=Ce();let f=s.querySelector(".update-label"),p=s.querySelector(".update-action-dot"),g=l.querySelector(".result"),E=g.querySelector("span"),C=g.querySelector("a"),M=[d,s],I,T=!1;e.subscribe(L);function L(){let b=e.hasUpdate(),x=c.lang==="zh-Hans",y=x?"检查更新":"檢查更新",H=x?"[发现新版本]":"[發現新版本]";f.textContent=b?y+H:y,o.hidden=p.hidden=!b}function P(){let b=ne(),x=b==="zh-Hans";c.lang=r.lang=b,d.textContent=x?"诊断":"診斷",u.textContent=$e.moreSettings[Number(x)],a.textContent=x?"简繁转换已由插件接管":"簡繁轉換已由外掛接管",L(),I&&(E.textContent=I(x)),C.href=tt(x),C.hidden=!T}async function h(b,x){T=!1,I=b,M.forEach(y=>{y.disabled=!0}),g.hidden=!1,P();try{I=await x()}finally{P(),M.forEach(y=>{y.disabled=!1})}}return d.addEventListener("click",()=>h(b=>b?"正在诊断…":"正在診斷…",async()=>{let b=await we().then(()=>!0,()=>!1);return x=>x?`网页注入已加载
OpenCC依赖库${b?"已加载":"加载失败"}`:`網頁注入已載入
OpenCC依賴庫${b?"已載入":"載入失敗"}`})),s.addEventListener("click",()=>h(b=>et[Number(b)],async()=>{let{message:b,available:x}=await nt(e);return T=x===!0,y=>b[Number(y)]})),ee(P),window.addEventListener("pageshow",e.autoCheckUpdate),document.addEventListener("visibilitychange",e.autoCheckUpdate),e.autoCheckUpdate(),{attachReadingHint(b){b.after(r)},setReadingScope(b){r.hidden=b==="default"},finishLayout(){c.nextElementSibling&&t.append(c)}}}var Ae="esj-helper-preferences",jt="esj-helper-early-styles";var Ve={chapterConcurrency:[2,4,6],imageConcurrency:[1,3,4]},U=Object.freeze({embedSynopsis:!0,embedContents:!0,embedTags:!0,exportMode:"default",script:"original",engine:"site",idioms:!1,hideComments:!1,hideSocialIcons:!1,readingScope:"default",readingMode:"auto",readingScript:"simplified",readingIdioms:!1,chapterConcurrency:Ve.chapterConcurrency[1],imageConcurrency:Ve.imageConcurrency[1]});function Jo(){if(typeof GM<"u"&&typeof GM?.getValue=="function"&&typeof GM?.setValue=="function")return{read:()=>GM.getValue(Ae,null),write:e=>GM.setValue(Ae,e)};if(typeof GM_getValue=="function"&&typeof GM_setValue=="function")return{read:()=>GM_getValue(Ae,null),write:e=>GM_setValue(Ae,e)}}var ce=Jo(),ot=new EventTarget,yn=!!ce,rt,hn=Promise.resolve();function xn(e){let t=hn.then(e);return hn=t.catch(()=>{}),t}function bn(e,t){let n=U[t];return!Number.isInteger(e)||e<1||e>6?n:Ve[t].reduce((o,i)=>Math.abs(i-e)<Math.abs(o-e)?i:o,n)}function vn(e){try{let t=JSON.parse(e??"null");if(!t||typeof t!="object"||Array.isArray(t))return null;let n=t.readingScope===void 0&&["auto","override"].includes(t.readingMode);return{embedSynopsis:t.embedSynopsis!==!1,embedContents:t.embedContents!==!1,embedTags:t.embedTags!==!1,exportMode:["override","auto"].includes(t.exportMode)?t.exportMode:U.exportMode,script:["simplified","traditional"].includes(t.script)?t.script:U.script,engine:t.engine==="opencc"?"opencc":U.engine,idioms:t.idioms===!0,hideComments:t.hideComments===!0,hideSocialIcons:t.hideSocialIcons===!0,readingScope:n?"chapter":["chapter","site"].includes(t.readingScope)?t.readingScope:U.readingScope,readingMode:t.readingMode==="override"?"override":"auto",readingScript:["simplified","traditional"].includes(t.readingScript)?t.readingScript:U.readingScript,readingIdioms:t.readingIdioms===!0,chapterConcurrency:bn(t.chapterConcurrency,"chapterConcurrency"),imageConcurrency:bn(t.imageConcurrency,"imageConcurrency")}}catch{return null}}function Et(){try{return vn(localStorage.getItem(Ae))}catch{return null}}function Fe(e){return{hideComments:e.hideComments,hideSocialIcons:e.hideSocialIcons}}function wn(){if(!ce)return Fe(Et()??U);try{let e=JSON.parse(localStorage.getItem(jt)),t=Date.now();if(typeof e?.hideComments=="boolean"&&typeof e.hideSocialIcons=="boolean"&&Number.isFinite(e.expiresAt)&&e.expiresAt>t&&e.expiresAt<=t+18e5)return{...Fe(e),expiresAt:e.expiresAt}}catch{}return Fe(U)}function it(e){if(ce)try{e?.hideComments||e?.hideSocialIcons?localStorage.setItem(jt,JSON.stringify({...Fe(e),expiresAt:Date.now()+18e5})):localStorage.removeItem(jt)}catch{}}function me(){return xn(async()=>{if(rt)return rt;if(ce)try{let e=vn(await ce.read()),t=e?null:Et();t&&await ce.write(JSON.stringify(t));let n=e??t??U;return it(n),n}catch{it()}return Et()??U})}function Sn(e){return ot.dispatchEvent(new CustomEvent("early-styles",{detail:Fe(e)})),ot.dispatchEvent(new CustomEvent("change",{detail:e})),xn(async()=>{try{let t=JSON.stringify(e);return ce?await ce.write(t):localStorage.setItem(Ae,t),rt=void 0,it(e),ce?"shared":"local"}catch{return rt=e,it(),"temporary"}})}function Cn(e){ot.addEventListener("change",t=>e(t.detail))}function jn(e){ot.addEventListener("early-styles",t=>e(t.detail))}var ge={...$e,exportSection:["下載匯出","下载导出"],embedSynopsis:["嵌入簡介頁","嵌入简介页"],synopsisHint:["在 EPUB 中加入保留原排版的簡介頁","在 EPUB 中加入保留原排版的简介页"],embedContents:["嵌入目錄頁","嵌入目录页"],contentsHint:["在 EPUB 中加入可跳轉的目錄頁","在 EPUB 中加入可跳转的目录页"],embedTags:["嵌入作品標籤","嵌入作品标签"],tagsHint:["將網站的作品標籤寫入 EPUB 中繼資料","将网站的作品标签写入 EPUB 元数据"],exportPreferences:["匯出偏好","导出偏好"],defaultMode:["預設","默认"],overrideMode:["覆寫","覆盖"],autoMode:["自動偵測","自动检测"],defaultHint:["使用下載視窗的預設選項","使用下载窗口的默认选项"],overrideHint:["每次開啟下載視窗時套用下方選項","每次打开下载窗口时应用下方选项"],autoHint:["原文的簡繁與網站目前的語言不同時，套用下方選項","原文的简繁与网站当前的语言不同时，应用下方选项"],exportLanguage:["匯出語言","导出语言"],readingSection:["線上閱讀","在线阅读"],readingMode:["簡繁轉換","简繁转换"],chapterMode:["僅正文","仅正文"],siteMode:["全站覆寫","全站覆盖"],defaultScopeHint:["沿用網站原有的簡繁設定","沿用网站原有的简繁设置"],chapterScopeHint:["只轉換小說章節正文","只转换小说章节正文"],siteScopeHint:["轉換網頁文字與瀏覽器分頁標題","转换网页文字和浏览器标签页标题"],hideComments:["隱藏留言區","屏蔽评论区"],hideCommentsHint:["隱藏小說詳情頁與章節頁的留言和回應","隐藏小说详情页和章节页的评论及回复"],hideSocialIcons:["隱藏社群圖示","屏蔽社群图标"],hideSocialIconsHint:["隱藏網站頂欄的 Discord 與 QQ 入口","隐藏网站顶栏的 Discord 和 QQ 入口"],readingLanguage:["閱讀語言","阅读语言"],readingAutoHint:["辨識章節原文的簡繁，與閱讀語言不同時用 OpenCC 轉換","识别章节原文的简繁，与阅读语言不同时用 OpenCC 转换"],readingOverrideHint:["用 OpenCC 將每章正文轉為下方設定的語言","用 OpenCC 将每章正文转为下方设置的语言"],networkSection:["網路效能","网络性能"],chapterConcurrency:["章節並發數","章节并发数"],chapterConcurrencyHint:["匯出 TXT 或 EPUB 時同時下載的章節數","导出 TXT 或 EPUB 时同时下载的章节数"],imageConcurrency:["圖片並發數","图片并发数"],imageConcurrencyHint:["匯出 EPUB 時同時下載的封面及插圖數","导出 EPUB 时同时下载的封面和插图数"],updateSection:["檢查更新","检查更新"],resetPreferences:["恢復預設設定","恢复默认设置"],resetWarning:["這將清除所有站點的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除所有站点的 ESJ Helper 自定义偏好，并恢复默认设置"],resetLocalWarning:["這將清除本站的 ESJ Helper 自訂偏好，並恢復預設設定","这将清除本站的 ESJ Helper 自定义偏好，并恢复默认设置"],resetCancel:["取消","取消"],resetConfirm:["確認","确认"],resetDone:["已恢復預設設定","已恢复默认设置"],resetLocal:["已恢復本站的預設設定","已恢复本站的默认设置"],installed:["目前版本","当前版本"],viewUpdate:["查看新版","查看新版"],saveLocal:["此腳本管理器的偏好目前僅保存在本站","此脚本管理器的偏好目前仅保存在本站"],saveFailed:["無法儲存偏好，目前只在這個頁面生效","无法保存偏好，目前只在这个页面生效"]};function Tt(e,t=["default","auto","override"]){return t.map((n,o)=>`<label>
    <input name="${e}" type="radio" value="${n}" ${o===0?"checked":""}>
    <span data-label="${n}Mode"></span>
  </label>`).join("")}function En(e){return Ve[e].map(t=>`<option value="${t}">${t}</option>`).join("")}function Tn(e,t){e.innerHTML=`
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
              <div class="esj-setting-modes">${Tt("exportMode")}</div>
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
              <div class="esj-setting-modes">${Tt("readingScope",["default","chapter","site"])}</div>
              <p class="esj-setting-hint mb-0" id="esj-reading-scope-hint"></p>
              <div class="esj-reading-details" data-reading-modes hidden>
                <div class="esj-setting-modes">${Tt("readingMode",["auto","override"])}</div>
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
              <select class="form-control" name="chapterConcurrency">${En("chapterConcurrency")}</select>
            </label>
            <label class="esj-setting-row">
              <span><strong data-label="imageConcurrency"></strong><small data-label="imageConcurrencyHint"></small></span>
              <select class="form-control" name="imageConcurrency">${En("imageConcurrency")}</select>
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
        <p class="mb-0" id="esj-reset-warning" data-label="${yn?"resetWarning":"resetLocalWarning"}"></p>
        <form method="dialog">
          <button class="btn btn-outline-secondary btn-sm" type="submit" value="cancel" data-label="resetCancel" autofocus></button>
          <button class="btn btn-danger btn-sm" type="submit" value="reset" data-label="resetConfirm"></button>
        </form>
      </div>
    </dialog>`;let n=e.querySelector("#esj-export-preferences"),{embedSynopsis:o,embedContents:i,embedTags:r,exportMode:a,script:c,engine:l,idioms:d}=n.elements,s=e.querySelector("#esj-reading-preferences"),{hideComments:u,hideSocialIcons:f,readingScope:p,readingMode:g,readingScript:E,readingIdioms:C}=s.elements,M=e.querySelector("#esj-network-preferences"),{chapterConcurrency:I,imageConcurrency:T}=M.elements,L=e.querySelectorAll("[data-preference-fields]"),P=n.querySelector("#esj-export-mode-hint"),h=n.querySelector("[data-option-group]"),b=s.querySelector("#esj-reading-mode-hint"),x=s.querySelector("#esj-reading-scope-hint"),y=s.querySelector("[data-reading-modes]"),H=s.querySelector("[data-reading-options]"),_=n.querySelector("[data-save-status]"),G=e.querySelector("[data-reset-status]"),F=e.querySelector("[data-reset-preferences]"),A=e.querySelector(".esj-reset-dialog"),D=e.querySelector("[data-check-updates]"),O=e.querySelector("[data-update-result]"),Q=e.querySelector("[data-update-status]"),W=e.querySelector("[data-update-link]"),R=0,ue,w,N=0,X=0,j;function pe(){let k=c.value==="original";h.disabled=a.value==="default",l.disabled=k,d.closest("[data-idioms-row]").hidden=l.value!=="opencc"||k,P.textContent=ge[a.value+"Hint"][R],y.hidden=p.value!=="chapter",H.hidden=p.value==="default",x.textContent=ge[p.value+"ScopeHint"][R],b.textContent=ge[g.value==="override"?"readingOverrideHint":"readingAutoHint"][R]}function B(){_.textContent=ge[ue]?.[R]??"",G.textContent=ge[w]?.[R]??""}async function Ee(k,re=!1){let ie=++X;ue=w=void 0,B();let ye=await Sn(k);if(ie!==X)return;let ze=ye==="temporary"?"saveFailed":ye==="local"?"saveLocal":void 0;re?w=ye==="shared"?"resetDone":ye==="local"?"resetLocal":ze:ue=ze,B()}function be(k){_.textContent="",_=k.currentTarget.querySelector("[data-save-status]"),Ee({embedSynopsis:o.checked,embedContents:i.checked,embedTags:r.checked,exportMode:a.value,script:c.value,engine:l.value,idioms:d.checked,hideComments:u.checked,hideSocialIcons:f.checked,readingScope:p.value,readingMode:g.value,readingScript:E.value,readingIdioms:C.checked,chapterConcurrency:Number(I.value),imageConcurrency:Number(T.value)}),pe()}n.addEventListener("change",be),s.addEventListener("change",be),M.addEventListener("change",be);function fe(){Q.textContent=j?.message[R]?.replace(/。/g,"")??"",W.href=tt(R===1),W.hidden=j?.available!==!0,O.hidden=!j}D.addEventListener("click",async()=>{D.disabled=!0,j={message:et},fe(),j=await nt(t),D.disabled=!1,fe()});function Te(k){o.checked=k.embedSynopsis,i.checked=k.embedContents,r.checked=k.embedTags,a.value=k.exportMode,c.value=k.script,l.value=k.engine,d.checked=k.idioms,u.checked=k.hideComments,f.checked=k.hideSocialIcons,p.value=k.readingScope,g.value=k.readingMode,E.value=k.readingScript,C.checked=k.readingIdioms,I.value=k.chapterConcurrency,T.value=k.imageConcurrency,pe()}F.addEventListener("click",()=>{A.showModal()}),A.addEventListener("submit",k=>{k.preventDefault(),A.open&&(A.close(),k.submitter?.value==="reset"&&(Te(U),Ee(U,!0)))});async function Xe(){let k=++N;F.disabled=!0;for(let ie of L)ie.disabled=!0;let re=await me();if(k===N){Te(re),F.disabled=!1;for(let ie of L)ie.disabled=!1}}return ee(()=>{R=ne()==="zh-Hans"?1:0;for(let k of e.querySelectorAll("[data-label]"))k.textContent=ge[k.dataset.label][R];for(let k of[I,T]){let re=k.options[1];re.textContent=`${re.value}（${ge.defaultMode[R]}）`}h.setAttribute("aria-label",ge.exportPreferences[R]),pe(),B(),fe()}),{loadPreferences:Xe,closeResetDialog:()=>A.close()}}var v="esj-helper-settings-page",le="esj-helper-settings-open",at="esj-helper-settings-route-style",kn=`
    :root.${le} body > .offcanvas-wrapper > :not(#${v}),
    :root.${le} body > .navbar > .customizer,
    :root.${le} body > .navbar > .customizer-backdrop,
    :root.${le} body > .scroll-to-top-btn,
    :root.${le} body > .scroll-to-end-btn { display: none !important; }
`;function Ln(){if(location.hash!==Me)return;let e,t,n=!0;function o(a=!1){n&&(n=!1,clearTimeout(t),a||e?.classList.remove(le),window.removeEventListener("hashchange",r),window.removeEventListener("pagehide",i))}function i(){o()}function r(){location.hash!==Me&&i()}return Be(()=>document.documentElement,a=>{if(!n||location.hash!==Me||document.getElementById(at))return;let c=document.createElement("style");c.id=at,c.textContent=kn,(document.head||a).append(c),e=a,e.classList.add(le),t=setTimeout(i,4e3),window.addEventListener("hashchange",r),window.addEventListener("pagehide",i)}),o}function $n(){let e=document.createElement("style"),t=!document.getElementById(at);t&&(e.id=at),e.textContent=`${t?kn:""}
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
  `,document.head.append(e)}function Mn(e,t,n,o){let i=document.createElement("main");i.id=v,i.hidden=!0,i.innerHTML=`
    <div class="page-title">
      <div class="container"><div class="column">
        <h1 id="esj-helper-settings-title" tabindex="-1"></h1>
      </div></div>
    </div>
    <div class="container padding-bottom-3x esj-settings-panels"></div>`,i.setAttribute("aria-labelledby","esj-helper-settings-title");let r=i.querySelector("h1"),{loadPreferences:a,closeResetDialog:c}=Tn(i.querySelector(".esj-settings-panels"),e);function l(){let s=ne();i.lang=s,r.textContent=Ct(s),i.hidden||t.setViewTitle(r.textContent+" - ESJ Zone")}function d(){let s=location.hash===Me;document.documentElement.classList.toggle(le,s),s!==!i.hidden&&(s||c(),i.hidden=!s,o(s),s?(a(),t.setViewTitle(r.textContent+" - ESJ Zone"),Ze(),document.querySelector(".customizer.open > .customizer-toggle")?.click(),window.scrollTo(0,0),r.focus({preventScroll:!0})):t.setViewTitle(void 0))}l(),n.append(i);try{d()}catch(s){throw document.documentElement.classList.remove(le),i.remove(),o(!1),t.setViewTitle(void 0),s}return ee(l),document.addEventListener("click",s=>{if(i.hidden||s.defaultPrevented||s.button!==0||s.ctrlKey||s.metaKey||s.shiftKey||s.altKey)return;let u=s.target.closest?.(`
      #mobile-menu .offcanvas-menu a[href],
      .navbar .site-menu a[href],
      .navbar a.site-logo[href]
    `);if(!u||u.hasAttribute("download")||u.target&&u.target!=="_self")return;let f=new URL(location.href);f.hash="",u.href===f.href&&(s.preventDefault(),history.pushState(history.state,"",u.href),d(),Ze())}),window.addEventListener("hashchange",d),window.addEventListener("pageshow",s=>{s.persisted&&!i.hidden&&a(),d()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&!i.hidden&&a()}),s=>{let u=document.createElement("a");u.className="esj-footer-settings-link",u.href=Ce(),u.textContent=`ESJ Helper V${ae}`,s.prepend(u,document.createElement("br"))}}function Pn(e){let t=document.createElement("style");t.textContent=`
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
        background: #fff; color: #242424; font: inherit; font-family: ${Pe};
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
    </dialog>`,document.body.appendChild(i);let a=r.querySelector("dialog"),c=r.querySelector("#esj-dialog-title"),l=a.querySelector("form"),d=a.querySelector("fieldset"),s=a.querySelector(".esj-close"),u=a.querySelector(".esj-more-settings"),f=l.elements.namedItem("title"),p=l.elements.namedItem("author"),g=a.querySelector("#esj-range-hint"),E=a.querySelector("#esj-range-preview"),C=a.querySelector(".esj-status"),M=a.querySelector(".esj-elapsed"),I=l.elements.namedItem("start"),T=l.elements.namedItem("end"),L=l.elements.namedItem("script"),P=l.elements.namedItem("engine"),h=l.querySelector(".esj-engine"),b=l.elements.namedItem("idioms"),x=L.querySelector('[value="original"]');return{trigger:n,triggerLabel:o,root:r,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:f,authorInput:p,rangeHint:g,rangePreview:E,status:C,elapsed:M,from:I,to:T,scriptOption:L,engineOptions:P,enginePanel:h,idiomsOption:b,originalOption:x}}function Go(e){let t=Math.floor(e/3600),n=Math.floor(e/60)%60,o=e%60;if(!t&&!n)return`${o}s`;let i=String(o).padStart(2,"0");return t?`${t}h${String(n).padStart(2,"0")}m${i}s`:`${n}m${i}s`}function An(e){let t,n;function o(){e(Go(Math.floor((performance.now()-t)/1e3)))}function i(){document.hidden||o()}function r(){clearInterval(n),n=t=void 0,document.removeEventListener("visibilitychange",i)}return{start(){r(),t=performance.now(),e("0s"),n=setInterval(o,1e3),document.addEventListener("visibilitychange",i)},stop(){t!==void 0&&(o(),r())},reset(){r(),e("")}}}var kt;function Oe(){let e=new URL(location.pathname+location.search,location.origin);return kt||(kt=K(e,{credentials:"same-origin"},6e3,async t=>{if(t.url&&new URL(t.url).pathname!==e.pathname)throw new Error("Unexpected page URL");return new DOMParser().parseFromString(await t.text(),"text/html")}).catch(t=>{throw kt=void 0,t})),kt}var On=new Set(["www.esjzone.one","esjzone.one","www.esjzone.cc","esjzone.cc"]);function Ko(e){let t=new Set;for(let n of e.querySelectorAll(".offcanvas-wrapper section.widget-tags")){let o=n.querySelector(":scope > .widget-title")?.textContent.trim();if(/^[内內]容[标標][签籤簽]$/.test(o))for(let i of n.querySelectorAll(':scope > a.tag[href^="/tags/"]')){let r=i.textContent.trim();r&&t.add(r)}}return[...t]}function Yo(){let e=new URL(location.href);if(["https:","http:"].includes(e.protocol)&&On.has(e.hostname)&&!e.username&&!e.password&&/^\/detail\/\d+\.html$/.test(e.pathname))return e.origin+e.pathname}function Lt(e=document){let n=e.querySelector(".book-detail h2")?.textContent.trim()||(e.title||"").replace(/\s*-\s*(?:[輕轻]小[說说]\s*-\s*)?ESJ\s*Zone\s*$/i,"").replace(/\s+-\s+.*\|\|\s*https?:\/\/[^/\s]+\/forum\/\S+\s*$/i,"").trim()||"esjzone_novel",o=/^作者\s*[:：]\s*/,r=Array.from(e.querySelectorAll("ul.book-detail > li")).map(c=>c.textContent.replace(/\s+/g," ").trim()).find(c=>o.test(c))?.replace(o,"")||"",a=e.querySelector("#details .description")?.cloneNode(!0);return{title:n,author:r,synopsis:a,tags:Ko(e),source:Yo()}}function st(e=document,t=new Map){let n=[],o=[],i=e.getElementById("chapterList");if(!i)return{chapters:n,extras:o};let r=new Map;function a(l){if(!l||!i.contains(l))return[];if(!r.has(l)){let d=a(l.parentElement.closest("details")),s=l.querySelector(":scope > summary")?.textContent.trim();r.set(l,s?[...d,{title:s}]:d)}return r.get(l)}let c=/^[【\[]?(?:人物插[图圖]|插[图圖]|封面|人物[设設]定|角色[设設]定|角色映像|公告)(?:[】\]\s：:（(]|$)/;return i.querySelectorAll('a[href*="/forum/"]').forEach((l,d)=>{let s;try{s=new URL(l.getAttribute("href"),location.href)}catch{return}s.hash="";let u=On.has(s.hostname)&&["https:","http:"].includes(s.protocol)?location.origin+s.pathname+s.search:s.href,f=t.get(u),p=f?.title||(l.textContent.trim()||l.getAttribute("data-title")||"").trim();if(!p)return;let g=f?.sections??a(l.closest("details")),E={title:p,url:u,sections:g,position:d};(c.test(p)?o:n).push(E)}),n.length?{chapters:n,extras:o}:{chapters:o,extras:[]}}var Ie;function In(e){let{chapters:t,extras:n}=st(e);return!(t.length||n.length)||!e.querySelector(".book-detail h2")?null:{book:Lt(e),chapters:new Map([...t,...n].map(o=>[o.url,o]))}}function Nn(){if(Ie)return;let e=In(document);e&&(Ie=Promise.resolve(e))}function qn(){return Ie||(Ie=Oe().then(In).then(e=>(e||(Ie=void 0),e)).catch(()=>(Ie=void 0,null))),Ie}function Rn(e,t,n){let o=e.chapters.slice(t.start-1,t.end),r=t.start===1&&t.end===e.chapters.length?e.extras:[],a=[...r,...o];return n==="epub"&&r.length&&a.some(c=>c.sections.length)&&a.sort((c,l)=>c.position-l.position),{selection:a,chapterCount:o.length,extraCount:r.length}}var qt="/assets/js/chinese_convert.js",Rt="esj-helper-conversion-tables",Ut=1,Pt=`${Rt}-retry-${Ut}`,Bn=1440*60*1e3,Un=7*Bn,_n=30*Bn,At=60*1e3,oe,Ne,Ot=0;function zn(e,t){let n=new Map;for(let o=0;o<e.length;o++)e.charCodeAt(o)>1e4&&!n.has(e[o])&&n.set(e[o],t[o]);return n}function Hn(e){return Array.isArray(e)&&e.length>0&&e.length<=65536&&e.every(t=>Array.isArray(t)&&t.length===2&&t.every(n=>typeof n=="string"&&n.length===1))}function Qo(e){try{let t=JSON.parse(localStorage.getItem(Rt));return t?.version!==Ut||t.source!==qt||!Number.isFinite(t.savedAt)||t.savedAt>e||e-t.savedAt>=_n||!Hn(t.simplified)||!Hn(t.traditional)?void 0:{savedAt:t.savedAt,tables:{simplified:new Map(t.simplified),traditional:new Map(t.traditional)}}}catch{}}function Zo(e,t){try{localStorage.setItem(Rt,JSON.stringify({version:Ut,source:qt,savedAt:t,simplified:[...e.simplified],traditional:[...e.traditional]}))}catch{}}function It(e,t){if(typeof e!="string"||typeof t!="string"||!e.length||e.length!==t.length)throw new Error("無法讀取站內簡繁字表");return{simplified:zn(t,e),traditional:zn(e,t)}}async function er(e){let t=await K(new URL(qt,location.origin),{credentials:"same-origin",cache:e?"no-cache":"default"},2e4,i=>i.text()),n=/\bfunction\s+JTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2],o=/\bfunction\s+FTPYStr\s*\(\s*\)\s*\{\s*return\s+(['"])([^'"\\]+)\1/.exec(t)?.[2];return It(n,o)}function Fn(e){let t=Date.now();return oe={tables:e,savedAt:t},Zo(e,t),e}function Vn(){return typeof unsafeWindow>"u"?window:unsafeWindow}function tr(){let e=Vn();try{if(typeof e.JTPYStr=="function"&&typeof e.FTPYStr=="function")return It(e.JTPYStr(),e.FTPYStr())}catch{}if(typeof document>"u"||!document.head||!document.querySelector('script[src*="/assets/js/chinese_convert.js"]'))return;let t=document.createElement("script");t.textContent=`(${function(){try{let o=document.currentScript;o.dataset.simplified=window.JTPYStr(),o.dataset.traditional=window.FTPYStr()}catch{}}.toString()})();`;try{return document.head.appendChild(t),It(t.dataset.simplified,t.dataset.traditional)}catch{}finally{t.remove()}}function $t(e){try{let t=Number(localStorage.getItem(Pt));if(t>e&&t<=e+At)return Math.max(Ot,t)}catch{}return Ot}function Mt(e){Ot=e;try{e?localStorage.setItem(Pt,String(e)):localStorage.removeItem(Pt)}catch{}}function Dn(e){return Ne||(Mt(Date.now()+At),Ne=er(e).then(t=>(Mt(0),Fn(t)),t=>{throw Mt(Date.now()+At),t}).finally(()=>{Ne=void 0})),Ne}async function je(){let e=Date.now();if(!oe||e>=oe.savedAt+Un&&e>=$t(e)){let n=Qo(e);n&&(!oe||n.savedAt>oe.savedAt)&&(oe=n)}if(oe&&e<oe.savedAt+_n)return e>=oe.savedAt+Un&&e>=$t(e)&&Dn(!0).catch(()=>{}),oe.tables;if(Ne)return Ne;let t=tr();if(t)return Fn(t);if(e<$t(e))throw new Error("站內簡繁字表暫時無法取得");return Dn(!1)}async function Wn(e){try{let t=(await je())[e];return n=>{let o="";for(let i=0;i<n.length;i++)o+=t.get(n[i])??n[i];return o}}catch(t){let n=Vn(),o=e==="simplified"?n.Simplified??n.Simplized:n.Traditionalized;if(typeof o=="function")return i=>o.call(n,i);throw t}}async function Xn(e,t,n,o){if(e==="original")return null;try{return t==="opencc"?await Se(e,n):await Wn(e)}catch{throw new Error(o)}}var nr="EncryptedFont",ct=`.my-encrypted-content, [style*="${nr}" i]`;function J(e){if(!e)return!1;if(e.closest(ct)||e.querySelector(ct))return!0;let t=e.ownerDocument;return t===document&&Array.from(document.fonts??[]).some(n=>n.family.replace(/['"]/g,"").toLowerCase()==="encryptedfont")?!0:Array.from(t.querySelectorAll("style")).some(n=>/font-family\s*:\s*['"]?EncryptedFont\b/i.test(n.textContent))}function or(e,t){let n=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return!n||J(n)?"originalUnknown":(n.querySelectorAll("script, style, noscript").forEach(o=>o.remove()),zt(n.textContent,t))}function zt(e,t){let n=e.slice(0,6e3),o=n.match(/[\u3041-\u3096\u30a1-\u30fa]/g)?.length||0;if(o>=5&&o*4>=(n.match(/\p{Script=Han}/gu)?.length||0))return"originalUnknown";let i=0,r=0;for(let l of new Set(n)){let d=t.simplified.get(l)||l,s=t.traditional.get(l)||l;d===l&&s!==l&&i++,s===l&&d!==l&&r++}let a=Math.max(i,r),c=Math.min(i,r);return c>=3&&c*4>=a?"originalMixed":a<3||a<c*3?"originalUnknown":i>r?"originalSimplified":"originalTraditional"}var lt=new Map;async function Jn(e,t){try{let n=await je(),o=await Promise.all(e.map(({url:r})=>{if(new URL(r).origin!==location.origin)return"originalUnknown";if(!lt.has(r)){let a=t(()=>K(r,{credentials:"same-origin"},6e3,c=>c.text())).then(c=>or(c,n)).catch(()=>(lt.delete(r),"originalUnknown"));lt.set(r,a)}return lt.get(r)})),i=new Set(o.filter(r=>r!=="originalUnknown"));return i.size>1?"originalMixed":i.values().next().value||"originalUnknown"}catch{return"originalUnknown"}}function dt(e){let t=[],n=0;function o(){for(;t.length&&n<e();)n++,t.shift()()}return i=>new Promise((r,a)=>{t.push(async()=>{try{r(await i())}catch(c){a(c)}finally{n--,o()}}),o()})}function We(e,t,n,o){let i=0;return o(i,e.length),Promise.all(e.map(r=>t(async()=>{let a=await n(r);return o(++i,e.length),a})))}var Gn=3;async function ut(e){for(let t=0;t<Gn;t++)try{return await K(e.url,{credentials:"include"},2e4,n=>n.text())}catch(n){if(t===Gn-1)throw n;await Qe(1500*(t+1))}}function pt(e,t){let n=document.createElement("a");n.href=URL.createObjectURL(t),n.download=e.replace(/[\x00-\x1f\\/:*?"<>|]/g,"_"),document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},1e3)}function rr(e,t){let o=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");if(!o)return null;let i=[];o.querySelectorAll("p").forEach(a=>{let c=a.cloneNode(!0);c.querySelectorAll("br").forEach(d=>d.replaceWith(`
`)),c.querySelectorAll("img").forEach(d=>d.replaceWith("[图]"));let l=c.textContent.replace(/\u00a0/g," ").replace(/[ \t]+\n/g,`
`).trim();i.push(l)});let r=i.join(`

`).replace(/\n{3,}/g,`

`).trim();return t&&!J(o)?t(r):r}async function Kn(e,t,n,o,i,r,a){let c=[t.title,...t.author?["作者："+t.author]:[],"共 "+n+" 章"+(o?"，附录 "+o+" 个（图片/公告）":""),"来源："+location.href,"".padEnd(40,"=")].join(`
`),l=0,s=(await We(e,a,async u=>{let f=i?i(u.title):u.title;try{let p=await ut(u),g=rr(p,i);if(g===null)throw new Error("未找到正文");return f+`

`+g}catch(p){return l++,f+`

[抓取失败: `+(p&&p.message)+" "+u.url+"]"}},r)).filter(Boolean).join(`


`);return pt(t.title+".txt",new Blob(["\uFEFF"+c+`

`+s],{type:"text/plain;charset=utf-8"})),{failedChapters:l}}function ir(e,t){let n=[[0,0]],o=0,i=e.length,r=t.length;for(;o<i&&o<r&&e[o]===t[o];)o++;for(o&&n.push([o,o]);i>o&&r>o&&e[i-1]===t[r-1];)i--,r--;let a=r-o+1,c=i-o+1;if(a>1&&c>1&&a*c<=32768){let l=new Uint16Array(a*c);for(let d=c-2;d>=0;d--)for(let s=a-2;s>=0;s--){let u=d*a+s;l[u]=e[o+d]===t[o+s]?l[u+a+1]+1:Math.max(l[u+1],l[u+a])}for(let d=0,s=0;d<c-1&&s<a-1;){let u=d*a+s;e[o+d]===t[o+s]?n.push([o+ ++d,o+ ++s]):l[u+1]>l[u+a]?s++:d++}}return n.push([i,r],[e.length,t.length]),n}function Ht(e,t){if(e.length===1)return[t(e[0])];let n=e.map(d=>Array.from(t(d))),o=n.flat(),i=Array.from(t(e.join(""))),r=o.length===i.length?[[0,0],[o.length,i.length]]:ir(o,i),a=0,c=0,l=0;return n.map((d,s)=>{for(a+=d.length;l+1<r.length-1&&a>=r[l+1][0];)l++;let[u,f]=r[l],[p,g]=r[l+1],E=s===e.length-1||p===u?g:f+Math.round((a-u)*(g-f)/(p-u)),C=i.slice(c,E).join("");return c=E,C})}var ar=/[\p{Script=Hiragana}\p{Script=Katakana}]/u;function qe(e,t){let n="a,b,bdi,bdo,cite,del,em,font,i,ins,mark,q,s,samp,small,span,strike,strong,sub,sup,time,tt,u,var,wbr",o='code,pre,rp,script,style,svg,math,[lang|="ja" i],[lang|="ko" i]',i=t?`${o},${t}`:o,r=[],a=[];function c(s){return s.matches(i)||s.localName==="rt"&&ar.test(s.textContent)}function l(){a.length&&r.push(a),a=[]}function d(s){for(let u of s.childNodes)u.nodeType===Node.TEXT_NODE?a.push(u):u.nodeType===Node.ELEMENT_NODE&&(c(u)?l():u.matches(n)?d(u):(l(),d(u),l()))}return c(e)||d(e),l(),r}function Re(e,t){for(let n of qe(e)){let o=Ht(n.map(i=>i.data),t);n.forEach((i,r)=>{i.data=o[r]})}}var he={id:"cover-image",href:"images/cover.jpg",type:"image/jpeg"},Dt={id:"cover-page",href:"cover.xhtml",title:"封面"},mt={id:"contents",href:"contents.xhtml"},Bt={id:"synopsis",href:"synopsis.xhtml"},ft={id:"navigation",href:"navigation.xhtml"};function _t(e,t,n,{navigationDocument:o=!1}={}){function i(d){return"<ol>"+d.map(s=>`<li><a href="${z(s.href)}">${z(s.title)}</a>`+(s.children?i(s.children):"")+"</li>").join("")+"</ol>"}let r=o?e:e.filter(d=>d.id!==mt.id),a=`<h1>${z(t)}</h1>${i(r)}`,c=o?`<nav epub:type="toc">${a}</nav>`:a,l=o?"":`
<style type="text/css">
  ol { list-style-position: inside; padding-left: 0; }
  ol ol { padding-left: 1.5em; }
</style>`;return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${z(n)}">
<head><title>${z(t)}</title>${l}</head>
<body>${c}</body>
</html>`}function Yn(){return`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`}function Ft(e,t){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${z(e)}</title>
<style type="text/css">.chapter img { max-width: 100%; max-height: 90vh; width: auto; height: auto; }</style>
</head>
<body>
<h1>${z(e)}</h1>
${t}
</body>
</html>`}function Qn(e){return`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>封面</title></head>
<body style="margin:0; padding:0; text-align:center">
<div><img src="${he.href}" alt="${z(e)} 封面" style="max-width:100%; max-height:100%" /></div>
</body>
</html>`}function Zn(e,t,n,o,i){let r=['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',`<item id="${ft.id}" href="${ft.href}" media-type="application/xhtml+xml" properties="nav"/>`,...n.map(p=>`<item id="${p.id}" href="${p.href}" media-type="application/xhtml+xml"/>`),...o.map(p=>`<item id="${p.id}" href="${p.href}" media-type="${p.type}"${p.id===he.id?' properties="cover-image"':""}/>`)].join(`
    `),a=n.map(p=>`<itemref idref="${p.id}"/>`).join(`
    `),c=t.author?`
    <dc:creator id="creator">${z(t.author)}</dc:creator>
    <meta refines="#creator" property="role" scheme="marc:relators">aut</meta>`:"",l=(t.subjects??[]).map(p=>`
    <dc:subject>${z(p)}</dc:subject>`).join(""),d=t.source?`
    <dc:source>${z(t.source)}</dc:source>`:"",s=t.description?`
    <dc:description>${z(t.description)}</dc:description>`:"",u=i?`
    <meta name="cover" content="${he.id}"/>`:"";return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/,"Z")}</meta>
    <dc:title>${z(t.title)}</dc:title>${c}
    <dc:language>${t.language}</dc:language>${l}${d}${s}
    <dc:identifier id="uid">${z(e)}</dc:identifier>${u}
  </metadata>
  <manifest>
    ${r}
  </manifest>
  <spine toc="ncx">
    ${a}
  </spine>
</package>`}function eo(e,t){let n=[];for(let o of e){let i=n;for(let r of o.sections||[]){let a=i[i.length-1];if(a?.section!==r){let c=t?t(r.title):r.title;a={section:r,title:c,href:o.href,children:[]},i.push(a)}i=a.children}i.push(o)}return n}function to(e,t,n){let o=new Map,i=0,r=1;function a(l,d){r=Math.max(r,d),o.has(l.href)||o.set(l.href,o.size+1);let s="nc"+ ++i,u="  ".repeat(d+1),f=l.children?.map(p=>a(p,d+1)).join("")||"";return`${u}<navPoint id="${s}" playOrder="${o.get(l.href)}">
${u}  <navLabel><text>${z(l.title)}</text></navLabel>
${u}  <content src="${z(l.href)}"/>
${f}${u}</navPoint>
`}let c=n.map(l=>a(l,1)).join("");return`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${z(e)}"/>
    <meta name="dtb:depth" content="${r}"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${z(t)}</text></docTitle>
  <navMap>
${c}  </navMap>
</ncx>`}function z(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[t])}function de(e){return e.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")}var no=/^[\p{L}_][\p{L}\p{N}\p{M}_.\u00b7\u203f\u2040-]*$/u,sr="http://www.w3.org/2000/xmlns/",cr="p,div,center,blockquote,section,article",lr="span,b,strong,i,em,u,s,sub,sup,font";function Vt(e,t=!1){for(let r of e.querySelectorAll("*")){if(!no.test(r.localName)){r.replaceWith(...r.childNodes);continue}for(let a of Array.from(r.attributes))(!no.test(a.localName)||a.name==="xmlns"||a.namespaceURI===sr)&&r.removeAttributeNode(a)}let n=e.ownerDocument,o=n.createTreeWalker(e,NodeFilter.SHOW_COMMENT);for(let r=o.nextNode();r;){let a=o.nextNode();r.remove(),r=a}dr(e);for(let r of e.querySelectorAll("hr"))if(r.parentElement.matches("em,strong,b,i,s,span,a,p")){let a=n.createElement("span");a.setAttribute("role","separator"),a.style.cssText="display:block;border-top:1px solid",r.replaceWith(a)}t&&ur(e),oo(e);let i=n.createElement("div");for(i.className="chapter";e.firstChild;)i.appendChild(e.firstChild);return de(new XMLSerializer().serializeToString(i))}function dr(e){function t(n){if(!n.hasAttributes()){n.replaceWith(...n.childNodes);return}let o=n.ownerDocument.createElement("span");for(let i of Array.from(n.attributes))o.setAttributeNode(n.removeAttributeNode(i));o.append(...n.childNodes),n.replaceWith(o)}for(let n of Array.from(e.querySelectorAll("ruby")).reverse()){let o=[...n.querySelectorAll(":scope > rt")];o.some(i=>/[^\s\u200b]/u.test(de(i.textContent)))||(o.forEach(i=>i.remove()),n.querySelectorAll(":scope > rp").forEach(t),t(n))}}function ur(e){let t=[];function n(){for(let i of t)i.remove();t.length=0}function o(i){for(let r=i.firstChild,a;r;r=a){if(a=r.nextSibling,r.nodeType===Node.TEXT_NODE){if(!/^[\s\u200b]*$/.test(r.data))return r.data=r.data.replace(/^[ \t\r\n\f\u200b]*[\r\n]/,""),!1;t.push(r);continue}if(r.nodeType!==Node.ELEMENT_NODE||r.attributes.length)return!1;let c=r.matches(cr);if((c||r.matches("hr,pre,table,ul,ol,dl,figure,h1,h2,h3,h4,h5,h6"))&&n(),r.localName==="br"){n(),r.remove();continue}if(!c&&!r.matches(lr)||!o(r))return!1;c&&n(),c||!r.hasChildNodes()?r.remove():t.push(r)}return!0}o(e)&&n()}function oo(e){for(;e.lastChild;){let t=e.lastChild;if(t.nodeType===Node.TEXT_NODE){let n=t.data.replace(/[\s\u200b]+$/,"");if(n){t.data=n;return}}else if(t.nodeType===Node.ELEMENT_NODE){if(!t.matches("br,p,div,span,b,strong,i,em,u,s,sub,sup,font,center,blockquote,section,article")||(oo(t),t.hasChildNodes()))return}else if(t.nodeType!==Node.COMMENT_NODE)return;t.remove()}}function ro(e,t,n,o){let r=new DOMParser().parseFromString(e,"text/html").querySelector(".forum-content");return r?Wt(r,t,n,o&&!J(r)?o:null,{trimStart:!0}):null}function Wt(e,t,n,o,{preserveImageStyle:i=!1,trimStart:r=!1}={}){let a=e.ownerDocument;e.querySelectorAll("script,style").forEach(l=>l.remove()),o&&Re(e,o);let c=[];return e.querySelectorAll("img").forEach(l=>{let d=l.closest("picture")||l,s=l.getAttribute("src")||l.getAttribute("data-src")||l.getAttribute("data-original");if(!s){d.remove();return}let u;try{u=new URL(s,location.href).href}catch{d.remove();return}let f=n[u]||(n[u]="img"+ ++t.n);c.push({url:u,id:f});let p=a.createElement("img");if(p.setAttribute("src","images/"+f),p.setAttribute("alt",l.getAttribute("alt")??""),i)for(let g of["style","width","height"])l.hasAttribute(g)&&p.setAttribute(g,l.getAttribute(g));d.replaceWith(p)}),{html:Vt(e,r),images:c}}var pr=new Set(`a b bdi bdo blockquote br cite code dd del div dl dt em figcaption figure
  h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q rp rt ruby s samp small span strong sub sup
  table tbody td th thead tfoot tr u ul var wbr`.split(/\s+/)),fr=new Map([["center","div"],["font","span"],["strike","s"],["tt","span"]]),mr=`background-color color font-family font-size font-style font-variant font-weight
  line-height letter-spacing word-spacing text-align text-indent text-transform text-decoration-line
  text-decoration-style text-decoration-color white-space vertical-align margin-left margin-right
  margin-top margin-bottom padding-left float width height max-width max-height list-style-type`.split(/\s+/),gr={img:["width","height"],ol:["start"],li:["value"],th:["rowspan","colspan"],td:["rowspan","colspan"]},ao="script,style,noscript,template,iframe,object,svg,math,[hidden]",hr=`${ao},applet,audio,canvas,embed,img,picture,source,track,video`,br=new Set("blockquote div dl figure figcaption h1 h2 h3 h4 h5 h6 ol p pre table ul".split(" "));function io(e,t){if(e?.trim())try{let n=new URL(e,document.baseURI);if(t.includes(n.protocol)&&!n.username&&!n.password)return n.href}catch{}}function yr(e,t){let n=t.style,o=e.getAttribute("align");if(e.localName==="center"&&(n.textAlign="center"),o&&(n.textAlign=o),e.localName==="tt"&&(n.fontFamily="monospace"),e.localName==="font"){let i=Number(e.getAttribute("size"));i>=1&&i<=7&&Number.isInteger(i)&&(n.fontSize=`${[10,13,16,18,24,32,48][i-1]}px`),n.fontFamily=e.getAttribute("face")||"",n.color=e.getAttribute("color")||""}for(let i of mr){let r=e.style.getPropertyValue(i);r&&!/\b(?:url|var)\s*\(/i.test(r)&&n.setProperty(i,r)}}function Xt(e,t,n){let o=t.ownerDocument;if(e.nodeType===Node.TEXT_NODE){t.append(o.createTextNode(e.data));return}if(e.nodeType!==Node.ELEMENT_NODE||e.matches(n))return;let i=fr.get(e.localName)??e.localName;if(!pr.has(i)){for(let a of e.childNodes)Xt(a,t,n);return}let r=o.createElement(i);yr(e,r);for(let a of["lang","dir"])e.hasAttribute(a)&&r.setAttribute(a,e.getAttribute(a));if(i==="a"){let a=io(e.getAttribute("href"),["http:","https:","mailto:"]);a&&r.setAttribute("href",a)}if(i==="img"){let a=["data-original","data-src","src"].map(c=>io(e.getAttribute(c),["http:","https:"])).find(Boolean);if(!a)return;r.setAttribute("src",a),r.setAttribute("alt",e.getAttribute("alt")??"")}for(let a of gr[i]??[]){let c=e.getAttribute(a);/^\d+$/.test(c)&&r.setAttribute(a,c)}for(let a of e.childNodes)Xt(a,r,n);t.append(r)}function so(e,t){let n=document.implementation.createHTMLDocument();return Xt(e,n.body,t),n.body}function co(e,t,n,o){if(!e)return null;let i=so(e,ao);return!i.textContent.replace(/[\s\u200b]/g,"")&&!i.querySelector("img")?null:Wt(i,t,n,o,{preserveImageStyle:!0})}function lo(e){if(e.nodeType===Node.TEXT_NODE)return e.data;let t=e.localName;if(t==="br")return`
`;if(t==="hr")return`
───
`;let n=Array.from(e.childNodes,lo).join("");return br.has(t)?`

${n}

`:t==="li"||t==="dt"||t==="dd"||t==="tr"?`
${n}
`:t==="td"||t==="th"?`${n}	`:n}function uo(e,t){if(e)try{let n=so(e,hr);if(t){let i=n.ownerDocument.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let r=i.nextNode();r;r=i.nextNode())r.data=de(r.data);Re(n,t)}let o=de(lo(n)).replace(/\r\n?/g,`
`).replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim();if(o.replace(/\u200b/g,"").trim())return o}catch{}}var po=15e3,xr=56e5,fo=8e3,Ue={jpg:"image/jpeg",png:"image/png",gif:"image/gif",svg:"image/svg+xml"},mo={jpg:[255,216,255],png:[137,80,78,71,13,10,26,10],gif:[71,73,70,56]};async function go(e){try{return await K(e,{credentials:"omit"},po,t=>t.blob())}catch(t){if(t.name!=="TypeError")throw t;let n=new URL(e);if(!["http:","https:"].includes(n.protocol)||n.origin===location.origin||n.username||n.password)throw t;return xt(n.href,po)}}function vr(){let e=new Set;function t(o){if(!o?.trim())return;let i;try{i=new URL(o.trim(),document.baseURI)}catch{return}if(!["http:","https:"].includes(i.protocol)||i.username||i.password)return;let r=i.pathname.split("/").pop();/^(?:empty|nophoto|no[-_]?(?:cover|image)|placeholder|(?:fb|site)[-_]?logo|logo)(?:\.[^.]+)?$/i.test(r)||(i.hash="",e.add(i.href))}function n(o){t(o.getAttribute("data-original")),t(o.getAttribute("data-src")),t(o.currentSrc),t(o.getAttribute("src"))}document.querySelectorAll('.product-gallery img, .book-cover img, img.book-cover, img[itemprop="image"]').forEach(n);for(let o of['meta[property="og:image:secure_url"]','meta[property="og:image"]','meta[name="twitter:image"], meta[property="twitter:image"]','meta[itemprop="image"]'])document.querySelectorAll(o).forEach(i=>t(i.getAttribute("content")));return document.querySelectorAll("#details .description img").forEach(o=>{let i=[o.getAttribute("alt"),o.getAttribute("title")].filter(Boolean).join(" ");/封面|表紙|\bcover\b/i.test(i)&&n(o)}),e}async function wr(e){let t=new URL(e).origin===location.origin;try{return await K(e,{credentials:t?"same-origin":"omit",referrerPolicy:"no-referrer"},fo,n=>n.blob())}catch(n){if(t)throw n;return xt(e,fo)}}async function ho(e,t,n,o){let i=document.createElement("canvas");i.width=Math.max(1,n),i.height=Math.max(1,o);try{let r=t===Ue.jpg,a=i.getContext("2d",{alpha:!r});r&&(a.fillStyle="#fff",a.fillRect(0,0,i.width,i.height)),a.drawImage(e,0,0,i.width,i.height);let c=await new Promise(l=>i.toBlob(l,t,.92));if(!c||c.type!==t)throw new Error("无法生成 EPUB 图片");return c}finally{i.width=i.height=1}}async function bo(e,t){let n=new Uint8Array(await e.slice(0,8).arrayBuffer()),o=Object.keys(mo).find(a=>mo[a].every((c,l)=>n[l]===c));if(!o&&(e.type===Ue.svg||/\.svg$/i.test(new URL(t).pathname))){let a=new DOMParser().parseFromString(await e.text(),"image/svg+xml").documentElement;if(a.localName==="svg"&&a.namespaceURI==="http://www.w3.org/2000/svg"&&!a.querySelector("parsererror"))return{blob:e,extension:"svg"}}let i=o?e.slice(0,e.size,Ue[o]):e,r=await createImageBitmap(i);try{let a=Math.min(1,Math.sqrt(xr/(r.width*r.height)));if(o&&a===1)return{blob:e,extension:o};let c=o==="jpg"?"jpg":"png",l=Math.floor(r.width*a),d=Math.floor(r.height*a);return{blob:await ho(r,Ue[c],l,d),extension:c}}finally{r.close()}}async function Sr(e){let t=await createImageBitmap(e);try{let n=Math.min(1,1600/Math.max(t.width,t.height)),o=await ho(t,he.type,Math.round(t.width*n),Math.round(t.height*n));return new Uint8Array(await o.arrayBuffer())}finally{t.close()}}async function yo(){let e=vr();for(let t of e)try{return{data:await Sr(await wr(t)),status:"coverIncluded"}}catch(n){console.warn("[ESJ Zone EPUB] 封面下载或转换失败",t,n)}return{data:null,status:e.size?"coverFailed":"coverMissing"}}var Cr=(function(){let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let o=0;o<8;o++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function jr(e){let t=4294967295;for(let n=0;n<e.length;n++)t=Cr[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function Er(){let e=new Date,t=(e.getHours()<<11|e.getMinutes()<<5|e.getSeconds()>>1)&65535,n=(e.getFullYear()-1980<<9|e.getMonth()+1<<5|e.getDate())&65535;return[t,n]}var te=new TextEncoder;function q(e,t){e.push(t&255,t>>>8&255)}function Y(e,t){e.push(t&255,t>>>8&255,t>>>16&255,t>>>24&255)}var gt=class{constructor(){this.entries=[]}add(t,n){this.entries.push({name:t,data:n})}generate(){let t=[],n=[],o=0,[i,r]=Er();for(let d of this.entries){let s=te.encode(d.name),u=jr(d.data),f=d.data.length,p=[];Y(p,67324752),q(p,20),q(p,2048),q(p,0),q(p,i),q(p,r),Y(p,u),Y(p,f),Y(p,f),q(p,s.length),q(p,0),t.push(new Uint8Array(p),s,d.data),Y(n,33639248),q(n,20),q(n,20),q(n,2048),q(n,0),q(n,i),q(n,r),Y(n,u),Y(n,f),Y(n,f),q(n,s.length),q(n,0),q(n,0),q(n,0),q(n,0),Y(n,0),Y(n,o);for(let g=0;g<s.length;g++)n.push(s[g]);o+=30+s.length+f}let a=n.length,c=o;t.push(new Uint8Array(n));let l=[];return Y(l,101010256),q(l,0),q(l,0),q(l,this.entries.length),q(l,this.entries.length),Y(l,a),Y(l,c),q(l,0),t.push(new Uint8Array(l)),new Blob(t,{type:"application/epub+zip"})}};function xo({html:e,images:t},n){if(!t?.length)return e;let i=new DOMParser().parseFromString(e,"text/html").body.firstElementChild;return i.querySelectorAll("img").forEach(r=>{let a=r.getAttribute("src")||"";if(!a.startsWith("images/"))return;let c=n.get(a.slice(7));c?r.setAttribute("src",c.href):r.replaceWith("[图片下载失败]")}),Vt(i)}async function vo(e,t,n,o,{contentsLanguage:i,embedContents:r,synopsis:a,descriptionSource:c,tags:l=[],runChapterTask:d,imageConcurrency:s}){let u=dt(()=>s),f=u(yo),p={n:0},g={},E=co(a,p,g,n),C=[...E?.images??[]],M=0,I=await We(e,d,async w=>{let N=n?n(w.title):w.title;try{let X=await ut(w),j=ro(X,p,g,n);if(j===null)throw new Error("未找到正文");return j.images.forEach(pe=>C.push(pe)),{title:N,...j}}catch(X){return M++,{title:N,html:'<div class="chapter"><p>[抓取失败: '+z(X&&X.message)+" "+z(w.url)+"]</p></div>"}}},o),T=[],L=new Set;C.forEach(w=>{L.has(w.url)||(L.add(w.url),T.push(w))});let h=(await We(T,u,async w=>{try{let{blob:N,extension:X}=await bo(await go(w.url),w.url),j=`images/${w.id}.${X}`;return{id:w.id,href:j,type:Ue[X],data:new Uint8Array(await N.arrayBuffer())}}catch{}},(w,N)=>{N&&o(w,N,"images")})).filter(Boolean),b=new Map(h.map(w=>[w.id,w]));o(0,0,"cover");let x=await f;o(0,0,"packing"),await Qe(0);let y=new gt;y.add("mimetype",te.encode("application/epub+zip")),y.add("META-INF/container.xml",te.encode(Yn()));let H="esj-"+Date.now();x.data&&(y.add("OEBPS/"+he.href,x.data),y.add("OEBPS/"+Dt.href,te.encode(Qn(t.title)))),h.forEach(w=>y.add("OEBPS/"+w.href,w.data));let _=[];I.forEach((w,N)=>{let X="chapter"+(N+1)+".xhtml";y.add("OEBPS/"+X,te.encode(Ft(w.title,xo(w,b)))),_.push({id:"chapter"+(N+1),href:X,title:w.title,sections:e[N].sections})});let G=x.data?[Dt]:[],F=await i==="zh-Hant",A=F?"目錄":"目录";if(E){let w=F?"簡介":"简介";G.push({...Bt,title:w}),y.add("OEBPS/"+Bt.href,te.encode(Ft(w,xo(E,b))))}r&&G.push({...mt,title:A}),G.push(..._);let D=x.data?[he,...h]:h,O=eo(G,n);r&&y.add("OEBPS/"+mt.href,te.encode(_t(O,A,t.language))),y.add("OEBPS/"+ft.href,te.encode(_t(O,A,t.language,{navigationDocument:!0}))),y.add("OEBPS/toc.ncx",te.encode(to(H,t.title,O)));let Q=new Set(l.map(w=>de(w).trim())),W=new Set;for(let w of Q){if(!w)continue;let N=n?de(n(w)).trim():w;N&&W.add(N)}let R=uo(c,n);y.add("OEBPS/package.opf",te.encode(Zn(H,{...t,subjects:[...W],description:R},G,D,!!x.data)));let ue=y.generate();return pt(t.title+".epub",ue),{images:h.length,coverStatus:x.status,failedChapters:M,failedImages:T.length-h.length}}var Tr={original:"zh",simplified:"zh-Hans",traditional:"zh-Hant"},wo={originalSimplified:"zh-Hans",originalTraditional:"zh-Hant"};function So(e,t,n){let{trigger:o,triggerLabel:i,root:r,dialog:a,dialogTitle:c,form:l,fields:d,close:s,moreSettings:u,titleInput:f,authorInput:p,rangeHint:g,rangePreview:E,status:C,elapsed:M,from:I,to:T,scriptOption:L,engineOptions:P,enginePanel:h,idiomsOption:b,originalOption:x}=Pn(e),y,H,_,G,F=0,A=0,D,O=U,Q,W=!1,R,ue=()=>"",w=dt(()=>O.chapterConcurrency),N=An(m=>{M.textContent!==m&&(M.textContent=m,M.hidden=!m)});function X(m){m.preventDefault(),m.returnValue=!0}function j(m,...S){return $e[m][R==="zh-Hans"?1:0].replace(/\{(\d+)\}/g,($,V)=>S[V])}function pe(){if(R=ne(),i.textContent!==j("download")&&(i.textContent=j("download")),o.lang=R,a.lang!==R){a.lang=R;for(let m of a.querySelectorAll("[data-text]"))m.textContent=j(m.dataset.text);for(let m of a.querySelectorAll("[data-aria]"))m.setAttribute("aria-label",j(m.dataset.aria));p.placeholder=j(p.dataset.placeholder),a.open&&(be(),C.textContent=ue())}}ee(pe);function B(m=()=>"",S=!1){ue=m,C.textContent=m(),C.toggleAttribute("data-error",S)}function Ee(){let m=I.valueAsNumber,S=T.valueAsNumber;return!Number.isInteger(m)||!Number.isInteger(S)||m<1||m>S||S>y.chapters.length?null:{start:m,end:S}}function be(){let m=y.chapters.length,S=Ee(),V=S?.start===1&&S.end===m&&y.extras.length?j("extras",y.extras.length):"";if(g.textContent=j("range",m)+V,E.textContent="",!S)return;let xe=y.chapters[S.start-1].title,Z=y.chapters[S.end-1].title;E.textContent=S.start===S.end?`「${xe}」`:`「${xe}」至「${Z}」`}function fe(m){x.dataset.text=m,x.textContent=j(m)}function Te({start:m,end:S}){let $=new Set([m-1,Math.floor((m+S)/2)-1,S-1]);return Jn(Array.from($,V=>y.chapters[V]),w)}function Xe(){clearTimeout(D);let m=++A,S=Ee();if(!S){fe("original");return}fe("originalPending"),D=setTimeout(async()=>{let $=await Te(S);!a.open||m!==A||(fe($),!W&&ye($)&&bt())},250)}function k(m,S=!0){let $=y.chapters.length;I.max=T.max=String($||1),I.value=$?"1":"",T.value=$?String($):"",d.disabled=!$,f.value=_=G=m.title,p.value=m.author,H={...m,tags:S?m.tags:[],descriptionSource:S?m.synopsis:void 0},be()}function re(){h.hidden=L.value==="original",b.closest("label").hidden=P.value!=="opencc"}function ie({script:m,engine:S,idioms:$}){let V=L.value!==m||P.value!==S||b.checked!==$;return L.value=m,P.value=S,b.checked=$,re(),V}function ye(m){if(O.exportMode!=="auto"||Q)return!1;let S=wo[m];return ie(S&&S!==R?O:U)}function ze(){let m=P.value;return Xn(L.value,m,b.checked,j(m==="opencc"?"noOpenCC":"noConverter"))}o.addEventListener("click",async()=>{let m=++F;if(await t,F!==m)return;pe(),a.open||N.reset(),y=st(),l.reset(),Q=!1,ie(U);let S=y.chapters.length,$=n(),V=S&&($||ve()!=="0");if(k(Lt(),!V),d.disabled=!0,B(S?V?()=>j("loadingOriginal"):void 0:()=>j("noChapters"),!S),a.showModal(),r.activeElement!==c&&c.focus({preventScroll:!0}),!S)return;let[xe,Z]=await Promise.all([me(),V?qn():null]);if(!(!a.open||F!==m)){if(O=xe,ie(O.exportMode==="override"?O:U),V){let ke=!Z||[...y.chapters,...y.extras].some(Je=>!Z.chapters.has(Je.url));if(ke&&$){B(()=>j("originalRequired"),!0);return}Z&&(y=st(document,Z.chapters),k(Z.book)),B(ke?()=>j("originalUnavailable"):void 0)}d.disabled=!y.chapters.length,O.exportMode==="override"&&L.value!=="original"&&bt(),Xe()}}),s.addEventListener("click",()=>a.close()),u.href=Ce(),u.addEventListener("click",m=>{if(W){m.preventDefault();return}!m.defaultPrevented&&m.button===0&&!m.ctrlKey&&!m.metaKey&&!m.shiftKey&&!m.altKey&&a.close()}),a.addEventListener("cancel",m=>{W&&m.preventDefault()}),a.addEventListener("close",()=>{a.open||(N.reset(),clearTimeout(D),A++)});for(let m of[I,T])m.addEventListener("input",()=>{be(),Xe(),B()});for(let m of[f,p])m.addEventListener("input",()=>B());async function bt(){re();let m=++F,S=L.value!=="original"&&P.value==="opencc"&&!cn();B(S?()=>j("loadingOpenCC"):void 0);try{let $=await ze();if(!a.open||W||m!==F)return;f.value!==G&&(_=f.value),f.value=G=$?$(_):_,B()}catch($){a.open&&!W&&m===F&&B(()=>$.message,!0)}}l.addEventListener("change",m=>{["script","engine","idioms"].includes(m.target.name)&&(Q=!0,bt())}),l.addEventListener("submit",async m=>{if(m.preventDefault(),W||d.disabled||!y.chapters.length)return;let S=(f.value===G?_:f.value).trim();if(!S){B(()=>j("missingTitle"),!0),f.focus();return}let $=Ee();if(!$){B(()=>j("invalidRange",y.chapters.length),!0);return}W=!0,N.start(),F++,d.disabled=!0,s.disabled=!0,u.setAttribute("aria-disabled","true"),B(()=>j("preparing")),window.addEventListener("beforeunload",X);try{let V;O.exportMode==="auto"&&!Q&&(B(()=>j("detectingPreferences")),V=await Te($),fe(V),ye(V),B(()=>j("preparing")));let xe=L.value,Z=await ze(),ke={title:Z?Z(S):S,author:p.value.trim(),language:Tr[xe]},Je=(yt,Ro,Uo="chapterProgress")=>B(()=>j(Uo,yt,Ro)),He=m.submitter?.value==="txt",{selection:Zt,chapterCount:Oo,extraCount:Io}=Rn(y,$,He?"txt":"epub"),No=R,qo=!He&&xe==="original"?Promise.resolve(V??Te($)).then(yt=>wo[yt]??No):ke.language,Le=He?await Kn(Zt,ke,Oo,Io,Z,Je,w):await vo(Zt,{...ke,source:H.source},Z,Je,{contentsLanguage:qo,embedContents:O.embedContents,synopsis:O.embedSynopsis?H.synopsis:null,descriptionSource:H.descriptionSource,tags:O.embedTags?H.tags:[],runChapterTask:w,imageConcurrency:O.imageConcurrency});B(()=>[He?j("doneTxt"):j("doneEpub",Le.images),!He&&j(Le.coverStatus),Le.failedChapters&&j("failedChapters",Le.failedChapters),Le.failedImages&&j("failedImages",Le.failedImages)].filter(Boolean).join(" "))}catch(V){B(()=>j("exportError",V.message),!0)}finally{N.stop(),window.removeEventListener("beforeunload",X),d.disabled=!1,s.disabled=!1,u.removeAttribute("aria-disabled"),W=!1}})}var Co=["input","textarea",'[contenteditable]:not([contenteditable="false"])',"noscript","#esj-helper-settings","#esj-helper-settings-page","#esj-download-panel","#esj-download-trigger",".esj-helper-settings-link",".esj-footer-settings-link",ct].join(","),jo=/\p{Script=Han}/u;function Eo(e,t){return qe(e,t?`${Co}, .forum-content`:Co)}async function To(e,t){let[n,o]=await Promise.all([Oe(),je()]);t||(t=J(n.querySelector(".forum-content")));let i=e==="1"?[o.simplified]:e==="2"?[o.traditional]:Object.values(o),r=new Map;for(let a of Eo(n.body,t)){let c=a.map(s=>s.data);if(!c.some(s=>jo.test(s)))continue;let l=JSON.stringify(c),d=i.map(s=>c.map(u=>Array.from(u,f=>s.get(f)??f).join("")));for(let s of[l,...d.map(u=>JSON.stringify(u))])r.has(s)?JSON.stringify(r.get(s))!==l&&r.set(s,null):r.set(s,c)}return{sources:r,preserveChapter:t}}function ko(e,t,n,o,i){let r=[];for(let a of Eo(e,o)){let c=a.map(s=>s.data);if(!c.some(s=>jo.test(s)))continue;let l=i?c:n?.get(JSON.stringify(c));if(!l)continue;let d=Ht(l,t);for(let[s,u]of a.entries())u.data!==d[s]&&r.push({node:u,before:u.data,after:d[s]})}return r}var Jt=".offcanvas-wrapper .forum-content",Gt=".entry-navigation a.view-all[href]:not(.forum-content *, .comments-section *)";function Kt(){let e=/^\/forum\/(\d+)\/\d+\.html$/.exec(location.pathname)?.[1];return e?`/detail/${e}.html`:void 0}function Yt(e,t){return!!(t&&e?.pathname===t&&(e.origin===location.origin||/^https?:$/.test(e.protocol)&&/^(?:www\.)?esjzone\.(?:cc|one)$/.test(e.hostname)))}function kr(){let e=Kt();return!!(e&&[...document.querySelectorAll(`.offcanvas-wrapper ${Gt}`)].some(t=>Yt(t,e)))}function Lr(e,t,n){let o=n?t.cloneNode(!0):t;n&&Re(o,n);let i=qe(e),r=qe(o);if(i.length!==r.length)throw new Error("Chapter text structure changed");let a=[];for(let[c,l]of i.entries()){let d=r[c];if(l.length!==d.length)throw new Error("Chapter text structure changed");for(let[s,u]of l.entries()){let f=d[s];if(u.parentElement.localName!==f.parentElement.localName)throw new Error("Chapter text structure changed");u.data!==f.data&&a.push({node:u,before:u.data,after:f.data})}}return a}function Lo(e,t,n){let o=U,i=0,r=!1,a=!1,c,l,d,s=0,u=[],f,p;function g(){for(let{node:h,before:b,after:x}of u)h.data===x&&(h.data=b);u=[]}function E(){return l||(l=ve()==="0"?Promise.resolve(c.cloneNode(!0)):Oe().then(h=>{let b=h.querySelector(Jt);if(!b||b.querySelector("#oops"))throw new Error("Original chapter unavailable");return b}).catch(h=>{throw l=void 0,h})),l}function C(){let{readingScope:h,readingScript:b,readingIdioms:x}=o;if(h!=="site"){f=p=void 0,e.setConverter(void 0);return}let y=`${b}:${x}`;if(f===y)return;f=y;let H=p=Se(b,x);H.then(_=>{H===p&&e.setConverter(_)},()=>{H===p&&(f=p=void 0,e.setConverter(void 0))})}function M(){if(r||!a||o.readingScope!=="chapter"||o.readingMode!=="override")return;let h=document.querySelector(Jt);h&&!h.querySelector("#oops")&&!J(h)&&we().catch(()=>{})}async function I(){let{readingScope:h,readingMode:b,readingScript:x,readingIdioms:y}=o,H=ve(),_=h!=="default"&&J(c),G=`${h}:${b}:${x}:${H}:${y}:${_}`;if(d===G)return;d=G;let F=++s;if(g(),!(h==="default"||h==="chapter"&&(!c?.isConnected||_)))try{if(h==="site"){let A=H==="0",[D,O]=await Promise.all([p??Se(x,y),A?void 0:To(H,_)]);if(F!==s)return;u=ko(document.body,D,O?.sources,_||O?.preserveChapter||J(c),A),A&&u.length&&location.pathname.startsWith("/detail/")&&Nn()}else{let A=c,D,O;if(b==="auto"){let Q;if([D,Q]=await Promise.all([E(),je().catch(()=>{})]),F!==s||!Q||J(D)||J(A))return;let W=zt(D.textContent,Q);if(W!=="originalSimplified"&&W!=="originalTraditional")return;(W==="originalSimplified"?"simplified":"traditional")!==x&&(O=await Se(x,y))}else[D,O]=await Promise.all([E(),Se(x,y)]);if(F!==s||!A.isConnected||J(D)||J(A))return;u=Lr(A,D,O)}for(let{node:A,after:D}of u)A.data=D}catch(A){if(F!==s)return;d=void 0,console.warn("ESJ Helper: online reading conversion unavailable",A)}}function T(h){o=h,t?.(o.readingScope),C(),P()}async function L(h=me()){let b=++i,x=await h;b===i&&T(x)}function P(){if(!r){M();return}let b=o.readingScope==="site"||o.readingScope==="chapter"&&(a||kr())?document.querySelector(Jt):null,x=b?.querySelector("#oops")?null:b;x!==c&&(c=x,l=void 0,d=void 0),I()}return document.addEventListener("click",h=>{!h.target.closest?.(".customizer-text-switch > .trans[data-encode]")||o.readingScope==="default"||(s++,d=void 0,g(),setTimeout(()=>{C(),P()},0))},!0),ee(P),Cn(h=>{i++,T(h)}),window.addEventListener("pageshow",h=>{h.persisted&&L()}),document.addEventListener("visibilitychange",()=>{document.hidden||L()}),L(n),{hasSiteConversion:()=>o.readingScope==="site"&&u.length>0,confirmChapter(){a=!0,P()},refreshStructure:P,start(){r=!0,P()}}}function $o(){let e=document.title,t=e,n,o,i,r;function a(){if(document.title!==t&&(e=document.title),n===void 0&&o&&i!==e){i=e,r=e;try{r=o(e)}catch{}}t=n??(o?r:e),document.title!==t&&(document.title=t)}return new MutationObserver(()=>{document.title!==t&&a()}).observe(document.head,{childList:!0,characterData:!0,subtree:!0}),{setViewTitle(c){n=c,a()},setConverter(c){if(o===c){document.title!==t&&a();return}o=c,i=void 0,a()}}}var $r=2e3,Qt=":root.esj-hide-community-shortcuts .navbar .toolbar .tools",Mr=["discord.gg/","discord.com/invite/","qm.qq.com/","qun.qq.com/","jq.qq.com/"],Pr=Mr.flatMap(e=>["https://","http://","//"].map(t=>`[href^="${t}${e}" i]`)),ht=`a:is(${Pr.join(",")}, [href^="mqqapi:" i])`,Mo="esj-community-wrapper";function Po(e){if(CSS.supports("selector(:has(> a))"))return;function t(){for(let n of e.children)n.classList.toggle(Mo,!!n.firstElementChild?.matches(`${ht}:only-child`))}new MutationObserver(t).observe(e,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),t()}function Ao(){let e=document.createElement("style");e.id="esj-helper-early-styles",e.textContent=`
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${Qt} > :is(.discord, .qq, .${Mo}, ${ht}),
    ${Qt} > * > ${ht}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${Qt} > :has(> ${ht}:only-child) { display: none !important; }
  `,document.head.append(e);function t({hideComments:a,hideSocialIcons:c}){document.documentElement.classList.toggle("esj-hide-novel-comments",a),document.documentElement.classList.toggle("esj-hide-community-shortcuts",c)}let n=wn();t(n);let o=n.expiresAt&&(n.hideComments||n.hideSocialIcons)?setTimeout(()=>t(U),Math.min($r,n.expiresAt-Date.now())):void 0,i=0;async function r(){let a=++i,c=await me();return a===i&&(clearTimeout(o),t(c)),c}return jn(a=>{i++,clearTimeout(o),t(a)}),window.addEventListener("pageshow",a=>{a.persisted&&r()}),document.addEventListener("visibilitychange",()=>{document.hidden||r()}),r()}function Ar(e){if(!mn()){e?.();return}let t=Ao();$n(),pn();let n=an(),o=$o(),i=location.pathname.startsWith("/detail/"),r=Kt(),a=new Promise(dn),c,l,d,s,u="default",f,p=Lo(o,C=>{u=C,d?.setReadingScope(C)},t);function g(){!c||!l||(d=gn(n,c,l),d.setReadingScope(u),s&&d.attachReadingHint(s))}function E(C){se(C,[[".customizer-body",M=>{c=M,g()}],[".customizer-toggle",M=>{l=M,g()}],[".customizer-body .customizer-text-switch > .trans[data-encode]",M=>{s=M.parentElement,tn(s),d?.attachReadingHint(s)}]])}Be(()=>document.body,C=>{let M=fn(C),I=[[".customizer",E],[".navbar .toolbar .tools",Po],["body > .offcanvas-wrapper",T=>{if(i||r){let P=i?".book-detail":`${Gt}[href*="${r}"]`;se(T,[[P,h=>{(i||Yt(h,r))&&(T.classList.add("esj-novel-comments"),i||p.confirmChapter())}]]),r&&se(T,[[".forum-content",p.refreshStructure]])}let L;try{L=Mn(n,o,T,M),se(T,[[".site-footer .footer-copyright",L]])}catch(P){console.warn("ESJ Helper: settings page unavailable",P)}finally{e?.(!!L)}}]];i&&I.push([".book-detail .sp-buttons",T=>{f=T,So(T,a,p.hasSiteConversion),t.then(({exportMode:L,engine:P,script:h})=>{L==="override"&&P==="opencc"&&h!=="original"&&we().catch(()=>{})})}]),se(C,I),a.then(()=>{nn(),d?.finishLayout();let T=document.getElementById("esj-download-trigger");T?.nextElementSibling&&f.append(T),p.start()})})}if(window.self===window.top){let e=Ln();Be(()=>document.head,()=>{try{Ar(e)}catch(t){throw e?.(),t}})}})();
})();
