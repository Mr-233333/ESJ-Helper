// Native dark uses the standard Helper palette without recoloring the website.
const tokens = 'page panel control text muted link edge gear hover selected selected-text danger success warning field placeholder veil'.split(' ');
const palettes = {
  gray: ['#36393c','#3d4246','#484d51','#f2f4f5','#ccd6df','#a6ddf7','#636b72','#454d56','#50585e','#35586a','#e4f3fb','#ffb5bc','#a6dfc2','#f6d09a','#5c6870','#a3b2be','54,57,60'],
  standard: ['#181a1b','#242728','#292d2f','#e1e5e8','#b2bcc5','#88cceb','#464e54','#303942','#2d353b','#24485a','#e3f3fb','#ffafb9','#9fdcbd','#f1cc93','#46515a','#a9b7c3','24,26,27'],
  black: ['#070809','#111417','#1a1e21','#e1e5e8','#aab6bf','#88cceb','#343d45','#222a31','#252c33','#203e4e','#e1f3fe','#ffb4bd','#9cdcbf','#f1cb90','#3d4852','#a9b7c3','7,8,9'],
};
const site = ':root[data-esj-managed]';
const helper = ':root[data-esj-dark] #esj-helper-settings-page';
const authored = ':is(.description,.forum-content,.comment-text,#chapterList,.fr-element)';
const chrome = `:not(:where(${authored},${authored} *,.customizer *))`;
// The two native dark presets give these site roles ID-scoped !important colors.
const nativeDark = `${site} :where(header.navbar,.offcanvas-wrapper):is(#mycolor-1,#mycolor-6)`;
const siteText = `:is(${site},${nativeDark})`;
const authorInk = ':where([color],[style*="color" i])';
const authorBackground = ':where([bgcolor],[style*="background" i])';
const tableChrome = `${chrome}:not(:where(.fr-box *,.fr-popup *,.fr-modal *))`;
const tableTint = ':is(.table-primary,.table-secondary,.table-success,.table-danger,.table-warning,.table-info)';
const plainTableRow = `:not(${tableTint},.table-active,.table-light,.table-dark)`;
const readingColumn = 'section.container>.row>.col-xl-9.col-lg-8.p-r-30';
const sidebarCurrent = ':is(.offcanvas-menu li.active>span>a,.offcanvas-menu li.active>a,.offcanvas-menu a[aria-current=page])';
const chapterCurrent = ':is(a,p):is(.active,[aria-current=page])';
const chapterRow = `a>p:not(.non,${chapterCurrent},${authorBackground})`;
const quote = ':is(.comment-body>blockquote,.comment-body>blockquote blockquote)';
const fields = ':is(.form-control,.form-select,textarea,select,input:is([type=text],[type=search],[type=password],[type=email],:not([type])))';
const buttons = ':is(.btn-primary,.btn-forum,.btn-outline-primary,.btn-danger,.btn-outline-danger,.btn-warning,.btn-outline-warning,.btn-success,.btn-outline-success,.btn-info,.btn-outline-info,.btn-secondary,.btn-outline-secondary,.btn-default,.btn-light,.btn-sort)';
// Helper's download trigger is outside settings and also needs the native-dark palette.
const actions = `:is(:is(${siteText},${helper}) ${buttons}${chrome}:not(#esj-download-trigger),:root[data-esj-dark] #esj-download-trigger${buttons})`;
const unavailable = ':is(:disabled,.disabled,[aria-disabled=true],.pagination .disabled>a,.bootpag .disabled>a)';
const interactive = ':is(:hover,:focus-visible,:active)';
const links = ':is(.nav-link:not(.nav-tabs .nav-link),.navi-link,.list-group-item,.page-link,.pagination a,.bootpag a,.dropdown-item)';
const active = ':is(.active>.page-link,.pagination .active>a,.pagination .active>span,.bootpag .active>a,.bootpag .active>span,.nav-link.active,.nav-item.show>.nav-link,.list-group-item.active,.list-group-item[aria-current=page],.dropdown-item.active,.dropdown-item:active,.tag.active)';
const stockCover = '/assets/img/user-cover-img.jpg';
const stockCoverUrls = [stockCover, ...['www.esjzone.one','esjzone.one','www.esjzone.cc','esjzone.cc'].map(host => 'https://' + host + stockCover)];
const stockCovers = stockCoverUrls.flatMap(url => ['"', "'", ''].map(quote =>
  '[style*=' + JSON.stringify('url(' + quote + url + quote + ')') + ']')).join(',');
const editorButtons = ':is(.fr-toolbar,.fr-popup,.fr-modal) :is(.fr-command.fr-btn,.fr-dropdown-list a,.fr-action-buttons button.fr-command):not(.fr-color-set *)';

export const appearanceStyles = `
  :root {
    --esj-scheme:light; --esj-panel:#fff; --esj-control:#fff; --esj-text:#606975; --esj-muted:#677580;
    --esj-link:#087dab; --esj-edge:#e1e7ec; --esj-field:#75838e; --esj-danger:#dc3545;
    --esj-accent:#4f755d; --esj-veil:255,255,255;
  }
  ${Object.entries(palettes).map(([depth, values]) =>
    `:root[data-esj-dark="${depth}"]{${tokens.map((name,i) => '--esj-' + name + ':' + values[i]).join(';')}}`).join('')}
  :root[data-esj-dark] {
    --esj-scheme:dark; --esj-accent:#9dccac; --esj-track:#42534a; --esj-error-bg:#45292d;
    --esj-primary:#3c664d; --esj-primary-active:#335741; --esj-backdrop:rgba(0,0,0,.62);
    --esj-feedback-error:#ffb2b2; --esj-feedback-warning:#ffd09a;
    --esj-ink-action:var(--esj-accent); --esj-action-bg:var(--esj-control);
    --esj-ink:var(--esj-text); --esj-secondary:var(--esj-muted); --esj-line:var(--esj-edge);
  }

  ${site} { color-scheme:dark; }
  ${site}, ${site} body, ${site} :is(.offcanvas-wrapper,header.navbar,.page-title,.offcanvas-container,.site-footer,.site-backdrop)${chrome} {
    background-color:var(--esj-page)!important; color:var(--esj-text)!important;
  }
  ${site} .customizer :is(.customizer-body,.customizer-toggle) { background-color:var(--esj-gear)!important; }
  ${site} #createBook .modal-body #detail .well${chrome},
  ${site} :is(.topbar,.card,.card-header,.card-footer,.sub-menu,.dropdown-menu,.toolbar-dropdown,.modal-content,.comment-body,.comment-header,
    .user-info-wrapper,.user-info-wrapper>.user-cover,.list-group-item,.page-link,.pagination a,.bootpag a,.site-search)${chrome} {
    background-color:var(--esj-panel)!important; color:var(--esj-text)!important; border-color:var(--esj-edge)!important;
  }
  /* The native synopsis frame can also sit inside an archived .description wrapper. */
  ${site} #details.bg-secondary {
    background-color:var(--esj-panel)!important; color:var(--esj-text); border-color:var(--esj-edge)!important;
  }
  ${site} .mloading.mloading-mask { background-color:var(--esj-backdrop)!important; }
  ${site} .mloading .mloading-bar { background-color:var(--esj-panel)!important; color:var(--esj-text)!important; }

  /* Titles, links and metadata in the site's own lists and chrome. */
  ${siteText} :is(.page-title h1,.widget-title h3,.widget-title:is(h2,h3,h4),.product-title a,.card-title,.card-title>a,.card-author>a,
    .user-data h4,.offcanvas-container .user-name,.offcanvas-menu .back-btn>a,.toolbar .search,.toolbar .account,
    .site-menu li span,.site-menu a,.offcanvas-menu a,.offcanvas-toggle,.menu-toggle,.sidebar-close,.search-tools :is(.clear-search,.close-search),
    .navi-link,.nav-link,.dropdown-item,.forum-board a,.forum-board td,.forum-list td,
    :is(.book-detail>h2,.forum-detail>h2,:where(${readingColumn})>h2,h4:where(#reply)):not(${authorInk}),
    .comment .reply-link,.comment-body .show-more,.modal-title,.modal .close,.entry-navigation .view-all)${chrome} { color:var(--esj-text)!important; }
  ${site} table.forum-board-detail>tbody>tr>td>a${tableChrome}:not(.btn,[class*="text-"],${authorInk},${unavailable}),
  ${siteText} :is(#HoverTreeScroll h3>a.linktit,.widget-title .column>a,.card-body .card-ep a,.widget-categories a,.widget-links li>a,
    .comment-title a,.single-post-meta a,${readingColumn} .sp-buttons a.m-l-5,
    .site-menu li.active>a,.site-menu li.active>a span,${sidebarCurrent},${sidebarCurrent} span)${chrome},
  ${siteText} :is(.site-menu,.widget-categories,.widget-links,.entry-navigation) a${chrome}:not(${unavailable})${interactive} {
    color:var(--esj-link)!important;
  }
  ${site} .site-menu>ul>li.active>a { border-top-color:var(--esj-link)!important; }
  ${site} .offcanvas-menu .back-btn>a { background-color:var(--esj-panel)!important; }
  ${site} :is(.comment .reply-link,.comment-body .show-more)${interactive} {
    background-color:var(--esj-hover)!important; color:var(--esj-link)!important;
  }
  ${siteText} :is(.card-other:not(.widget-title),.card-other:not(.widget-title) .column,.book-update,.user-data span,.text-exp,.text-level,.mem-level,
    .shop-sorting label,.store-sorting label,.site-footer .footer-copyright,.breadcrumbs li,.page-title .breadcrumbs a,
    .widget-categories li>span,.widget-links li>span,.comment-meta,.comment-meta a,.comment-floor)${chrome} { color:var(--esj-muted)!important; }
  ${site} :is(.page-title,.site-footer,.offcanvas-container,.modal-content,.table,.form-edit,.widget,.entry-navigation)
    :is(.text-gray-dark,.text-dark,.text-white)${chrome} { color:var(--esj-text)!important; }
  ${site} :is(.page-title,.site-footer,.offcanvas-container,.modal-content,.table,.widget) .text-primary${chrome} { color:var(--esj-link)!important; }
  ${site} :is(.navbar,.site-branding,.offcanvas-toggle,.site-search,.topbar,.tab-content,.nav-tabs,.widget-title,.widget,.page-title,.card>.card-img-tiles,
    .entry-navigation,.modal-header,.modal-footer,.dropdown-divider,hr:not([style]))${chrome} {
    border-color:var(--esj-edge)!important;
  }
  ${site} :is(.toolbar :is(.search,.account),.offcanvas-menu .back-btn>a,.sidebar-close,.entry-navigation .view-all)${chrome} {
    border-color:var(--esj-field)!important;
  }
  ${site} :is(${links},.toolbar :is(.search,.account),.sidebar-close,.tag)${chrome}:not(${unavailable})${interactive} {
    background-color:var(--esj-hover)!important; border-color:var(--esj-field)!important;
  }
  ${siteText} :is(.nav-tabs .nav-link,.pagination span,.bootpag span)${chrome} { color:var(--esj-muted)!important; }
  ${siteText} .nav-tabs .nav-link${chrome}:not(.active,.nav-item.show>.nav-link,${unavailable})${interactive} { color:var(--esj-link)!important; }
  ${siteText} ${active}${chrome}:not(${unavailable}) {
    background-color:var(--esj-selected)!important; color:var(--esj-selected-text)!important; border-color:var(--esj-field)!important;
    border-bottom-color:var(--esj-tab-edge,var(--esj-field))!important;
  }
  ${siteText} ${active}${chrome}:not(${unavailable}) :is(span,i) { color:inherit!important; }
  ${siteText} .nav-tabs :is(.nav-link.active,.nav-item.show>.nav-link) { --esj-tab-edge:var(--esj-selected); }
  ${siteText} :is(${links},.nav-tabs .nav-link,.tag,.pagination span,.bootpag span)${chrome}${unavailable},
  ${siteText} :is(.pagination,.bootpag) .disabled>:is(a,span) {
    color:var(--esj-muted)!important; border-color:var(--esj-field)!important;
  }
  ${siteText} :is(.widget-tags,.show-tag,.widget-categories,.bootstrap-tagsinput) .tag${chrome} { border-color:var(--esj-edge)!important; }
  ${siteText} :is(.widget-tags,.show-tag,.widget-categories) .tag${chrome}:not(.active,${unavailable}) { color:var(--esj-link)!important; }
  ${siteText} .bootstrap-tagsinput .tag${chrome}:not(.active,${unavailable}) { color:var(--esj-text)!important; }
  ${siteText} :is(.widget-tags,.show-tag,.widget-categories,.bootstrap-tagsinput) .tag${chrome}:not(${unavailable})${interactive} {
    background-color:var(--esj-hover)!important; border-color:var(--esj-field)!important;
  }
  ${site} .product-badge${chrome} { background-color:var(--esj-panel)!important; color:var(--esj-text)!important; }

  /* Account surfaces. The asset match is only for the site's stock decoration. */
  ${site} :is(.user-info-wrapper .user-avatar>img,.account-link .user-ava>img,.sub-menu-user .user-ava>img) {
    border-color:var(--esj-edge)!important;
  }
  ${site} .user-info-wrapper :is(.info-label,.edit-avatar) {
    background-color:var(--esj-control)!important; color:var(--esj-text)!important; border-color:var(--esj-field)!important;
  }
  ${site} .user-info-wrapper :is(.info-label,.edit-avatar)${interactive} { background-color:var(--esj-hover)!important; }
  ${site} .user-info-wrapper>.user-cover:where(${stockCovers}) {
    background-image:repeating-linear-gradient(55deg,transparent 0 24px,var(--esj-hover) 25px 26px,transparent 27px 50px),
      repeating-linear-gradient(-55deg,var(--esj-panel) 0 24px,var(--esj-hover) 25px 26px,var(--esj-panel) 27px 50px)!important;
  }

  /* Ordinary fields and the real composite blacklist field. */
  ${site} ${fields}${chrome}:not([type=color],.fr-color-set *), ${helper} .form-control,
  ${site} :is(.bootstrap-tagsinput,.input-group-addon)${chrome} {
    background-color:var(--esj-control)!important; color:var(--esj-text)!important; border-color:var(--esj-field)!important;
  }
  ${site} ${fields}${chrome}::placeholder, ${helper} .form-control::placeholder { color:var(--esj-placeholder); opacity:1; }
  ${site} ${fields}${chrome}:not(${unavailable},[readonly],[type=color]):is(:hover,:focus),
  ${site} .bootstrap-tagsinput:focus-within { border-color:var(--esj-link)!important; }
  ${site} ${fields}${chrome}:is(:disabled,[readonly]), ${helper} .form-control:is(:disabled,[readonly]) {
    color:var(--esj-muted)!important;
  }
  ${site} .bootstrap-tagsinput input${chrome}:not([type=hidden]) { background-color:transparent!important; }
  ${siteText} :is(.fr-box,.fr-popup,.comment-header,.form-group,.book-detail,.user-info-wrapper) label${chrome}:not([style]) {
    color:var(--esj-text)!important;
  }
  ${site} select${chrome} :is(option,optgroup) { background-color:var(--esj-control); color:var(--esj-text); }

  ${site} .bootstrap-table :is(.fixed-table-container,.fixed-table-loading,.fixed-table-pagination)${tableChrome} {
    background-color:var(--esj-panel)!important; color:var(--esj-text)!important; border-color:var(--esj-edge)!important;
  }
  ${site} .bootstrap-table #dataTable>tbody${tableChrome},
  ${site} .alert${chrome},
  ${site} :is(.table,.table-responsive,.table :is(thead,tbody,tfoot,tr,th,td):is(.bg-white,.bg-light,.table-light),
    .table :is(.thead-light,.thead-dark) th)${tableChrome} {
    background-color:var(--esj-panel)!important; border-color:var(--esj-edge)!important;
  }
  ${site} .table${tableChrome} { color:var(--esj-text); }
  ${site} .table-striped tbody tr:nth-of-type(odd)${plainTableRow}${tableChrome} { background-color:var(--esj-control)!important; }
  ${site} .table-hover tbody tr:hover${plainTableRow}${tableChrome} { background-color:var(--esj-hover)!important; }
  /* Bootstrap's tinted statuses retain their native light surface and dark ink. */
  ${site} .table ${tableTint}${tableChrome} { --esj-table-ink:#374250; }
  ${siteText} .table :is(td,th)${tableChrome}:not(:where(.text-primary,.text-secondary,.text-success,.text-danger,
    .text-warning,.text-info,.text-muted,${authorInk})) {
    color:var(--esj-table-ink,var(--esj-text))!important;
  }
  ${site} .table :is(td,th)${tableChrome} { border-color:var(--esj-edge)!important; }
  ${site} :is(.alert-danger,.form-group .text-danger,.modal-content .text-danger)${chrome} { color:var(--esj-danger)!important; }
  ${site} :is(.alert-success,.form-group .text-success,.modal-content .text-success)${chrome} { color:var(--esj-success)!important; }
  ${site} :is(.alert-warning,.form-group .text-warning,.modal-content .text-warning)${chrome} { color:var(--esj-warning)!important; }
  ${site} .alert-info${chrome} { color:var(--esj-link)!important; }

  ${actions} {
    --esj-action:var(--esj-link);
    color:var(--esj-action)!important; border-color:var(--esj-button-edge,currentColor)!important;
    background-color:var(--esj-button-bg,transparent)!important;
  }
  ${actions}:is(.btn-secondary,.btn-default,.btn-light,.btn-sort) { --esj-button-bg:var(--esj-control); }
  ${actions}:is(.btn-secondary,.btn-outline-secondary,.btn-default,.btn-light,.btn-sort) {
    --esj-action:var(--esj-text); --esj-button-edge:var(--esj-field);
  }
  ${actions}:is(.btn-danger,.btn-outline-danger) { --esj-action:var(--esj-danger); }
  ${actions}:is(.btn-success,.btn-outline-success) { --esj-action:var(--esj-success); }
  ${actions}:is(.btn-warning,.btn-outline-warning) { --esj-action:var(--esj-warning); }
  ${actions}:not(${unavailable})${interactive} { background-color:var(--esj-hover)!important; }
  ${actions}${unavailable} {
    color:var(--esj-muted)!important; border-color:var(--esj-field)!important; background-color:transparent!important;
  }
  ${actions}:not(${unavailable}):focus-visible { outline:2px solid var(--esj-action); outline-offset:2px; }

  /* Let author styles win on rich text. Only the native presets need an ink override. */
  ${site} :is(.book-detail,.forum-detail,.description,.forum-content,.comment-text,#chapterList) { color:var(--esj-text); }
  ${site} :is(.description,.forum-content,.comment-text,.comment-body>blockquote) a:not(.btn) { color:var(--esj-link); }
  ${site} :is(.forum-content,.description,.comment-text) :is(h2,h3,h4,h5,h6,blockquote) { color:inherit; }
  ${nativeDark} :is(.comment .comment-text,.forum-content):not(${authorInk}),
  ${nativeDark} .card-body${chrome}:not(${authorInk}) { color:var(--esj-text)!important; }
  ${nativeDark} .comment .comment-body { background-color:var(--esj-panel)!important; }
  ${site} ${quote} { color:inherit; }
  ${site} ${quote}:not(${authorBackground}) { background-color:var(--esj-control); }
  ${site} .comment-body>blockquote p::before, ${site} .comment-body>blockquote p::after { color:var(--esj-muted); }
  ${site} .forum-content-report .mark-fixed { background-color:var(--esj-panel)!important; color:var(--esj-text)!important; }
  ${site} #chapterList :is(details,summary,p,a[href]:not(.btn)) { color:inherit; }
  ${nativeDark} #chapterList p:not(${authorInk}) { color:inherit!important; }
  ${siteText} #chapterList :is(p:not(.non),details,summary):not([style*="border" i]) { border-color:var(--esj-edge)!important; }
  ${site} #chapterList ${chapterRow} { background-color:transparent; }
  ${siteText} #chapterList ${chapterCurrent}:not(${authorInk}) { color:var(--esj-selected-text)!important; }
  ${siteText} #chapterList ${chapterCurrent}:not([style*="border" i]) { border-color:var(--esj-field)!important; }
  ${site} #chapterList ${chapterCurrent}:not(${authorBackground}) { background-color:var(--esj-selected); }

  /* Keep mobile hover from becoming a selected state, including the site's own link hover. */
  ${site} :is(.offcanvas-menu a,#chapterList summary,#chapterList a[href]):focus-visible {
    outline:2px solid var(--esj-link); outline-offset:2px;
  }
  ${site} :is(.offcanvas-menu a,#chapterList summary,#chapterList ${chapterRow}):not(${unavailable},${chapterCurrent},${chapterCurrent}>p,${authorBackground}):active {
    background-color:var(--esj-hover)!important;
  }
  @media (hover:hover) and (pointer:fine) {
    ${siteText} .offcanvas-menu a:not(${unavailable}):hover { color:var(--esj-link)!important; }
    ${site} .offcanvas-menu .back-btn>a:hover { background-color:var(--esj-hover)!important; }
    ${site} #chapterList :is(summary,a[href]):hover { color:var(--esj-link); }
    ${site} #chapterList ${chapterRow}:not(${chapterCurrent}>p):hover { background-color:var(--esj-hover); }
  }

  /* Froala chrome, including popups mounted outside the editor container. */
  ${site} :is(.fr-toolbar,.fr-wrapper,.fr-popup,.fr-modal-wrapper,.fr-modal-head,.fr-modal-body,.fr-dropdown-wrapper,.fr-dropdown-content,
    .fr-command.fr-btn+.fr-dropdown-menu,.fr-more-toolbar,.fr-tabs,.fr-counter,.fr-box .second-toolbar)${chrome} {
    color:var(--esj-text)!important; background-color:var(--esj-panel)!important; border-color:var(--esj-edge)!important;
  }
  ${site} .fr-wrapper .fr-element { color:var(--esj-text); }
  ${site} .fr-wrapper .fr-element:not([style*="background" i]) { background-color:var(--esj-panel)!important; }
  ${site} .fr-box .fr-counter { color:var(--esj-muted)!important; }
  ${site} .fr-wrapper .fr-placeholder { color:var(--esj-placeholder)!important; }
  ${site} :is(.fr-toolbar .fr-newline,:is(.fr-toolbar,.fr-popup) .fr-separator) { background-color:var(--esj-edge)!important; }
  ${site} ${editorButtons} { color:var(--esj-text)!important; }
  ${site} ${editorButtons} svg :is(path,rect,polygon,circle):not([fill],[stroke],[style]) { fill:currentColor!important; }
  ${site} ${editorButtons}.fr-dropdown::after { border-top-color:currentColor!important; }
  ${site} ${editorButtons}:not(${unavailable},.fr-disabled):is(:hover,:focus-visible) { background-color:var(--esj-hover)!important; }
  ${site} ${editorButtons}:is(.fr-active,.fr-active-tab,.fr-open,.fr-btn-active-popup) {
    background-color:var(--esj-selected)!important; color:var(--esj-selected-text)!important;
  }
  ${site} ${editorButtons}:is(${unavailable},.fr-disabled) { color:var(--esj-muted)!important; }
  ${site} .fr-popup .fr-arrow { border-bottom-color:var(--esj-panel)!important; }
`;
