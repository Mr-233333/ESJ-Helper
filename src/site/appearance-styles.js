// Native dark uses the standard Helper palette without recoloring the website.
const tokens = 'page panel control text muted link edge gear hover selected selected-text solid danger success warning field placeholder veil'.split(' ');
const palettes = {
  gray: ['#36393c','#3d4246','#484d51','#f2f4f5','#ccd6df','#a6ddf7','#636b72','#454d56','#50585e','#35586a','#e4f3fb','#a2d8f3','#ffb5bc','#a6dfc2','#f6d09a','#5c6870','#a3b2be','54,57,60'],
  standard: ['#181a1b','#242728','#292d2f','#e1e5e8','#b2bcc5','#88cceb','#464e54','#303942','#2d353b','#24485a','#e3f3fb','#9bd5f1','#ffafb9','#9fdcbd','#f1cc93','#46515a','#a9b7c3','24,26,27'],
  black: ['#070809','#111417','#1a1e21','#e1e5e8','#aab6bf','#88cceb','#343d45','#222a31','#252c33','#203e4e','#e1f3fe','#98d4f1','#ffb4bd','#9cdcbf','#f1cb90','#3d4852','#a9b7c3','7,8,9'],
};
const site = ':root[data-esj-managed]';
const controls = ':is(.form-control,.form-select,textarea,select,input:is([type=text],[type=search],[type=password],[type=email],:not([type])))';
const button = ':is(.btn-primary,.btn-forum,.btn-outline-primary,.btn-danger,.btn-outline-danger,.btn-warning,.btn-outline-warning,.btn-success,.btn-outline-success,.btn-info,.btn-outline-info,.btn-secondary,.btn-outline-secondary,.btn-default,.btn-light,button[type=submit],input[type=submit]):not(#esj-download-trigger,.customizer *)';
const actions = `:is(${site},:root[data-esj-dark] #esj-helper-settings-page) ${button}`;

export const appearanceStyles = `
  :root {
    --esj-scheme:light; --esj-panel:#fff; --esj-control:#fff; --esj-text:#606975; --esj-muted:#677580;
    --esj-link:#087dab; --esj-edge:#e1e7ec; --esj-field:#75838e; --esj-solid:#087dab; --esj-danger:#dc3545;
    --esj-accent:#4f755d; --esj-veil:255,255,255; --esj-backdrop:rgb(0 0 0 / 30%);
  }
  ${Object.entries(palettes).map(([depth, values]) =>
    `:root[data-esj-dark="${depth}"]{${tokens.map((name,i) => '--esj-' + name + ':' + values[i]).join(';')}}`).join('')}
  :root[data-esj-dark] {
    --esj-scheme:dark; --esj-accent:#9dccac; --esj-track:#42534a; --esj-error-bg:#45292d;
    --esj-primary:#3c664d; --esj-primary-active:#335741; --esj-backdrop:rgba(0,0,0,.62);
    --esj-cancel:var(--esj-danger); --esj-ink-action:var(--esj-accent); --esj-action-bg:var(--esj-control);
    --esj-ink:var(--esj-text); --esj-secondary:var(--esj-muted); --esj-line:var(--esj-edge);
  }

  ${site} { color-scheme:dark; }
  ${site}, ${site} body, ${site} :is(.offcanvas-wrapper,header.navbar,.page-title,.offcanvas-container,.site-footer,.topbar) {
    background-color:var(--esj-page)!important; color:var(--esj-text)!important;
  }
  ${site} .customizer :is(.customizer-body,.customizer-toggle) { background-color:var(--esj-gear)!important; }
  ${site} :is(.card,.card-header,.card-footer,.sub-menu,.dropdown-menu,.toolbar-dropdown,.modal-content,.comment-body,.comment-header,
    .user-info-wrapper,.user-info-wrapper .info-label,.list-group-item,.page-link,.pagination a,.site-search) {
    background-color:var(--esj-panel)!important; color:var(--esj-text)!important; border-color:var(--esj-edge)!important;
  }
  ${site} :is(.page-title h1,.product-title a,.card-title,.card-title>a,.card-author>a,.toolbar .search,.toolbar .account,
    .site-menu li span,.navi-link,.nav-link,.dropdown-item,.widget-links li>a,.widget-categories li>a,.forum-board a,.forum-list td,
    .book-detail>h2,.forum-detail>h2,.forum-content-report .mark-fixed,.single-post-meta a,.offcanvas-menu a) { color:var(--esj-text)!important; }
  ${site} :is(.navbar,.site-branding,.site-search,.offcanvas-toggle,.tab-content,.nav-tabs,.table td,.table th) {
    border-color:var(--esj-edge)!important;
  }
  ${site} :is(.nav-link,.navi-link,.list-group-item,.page-link,.pagination a,.dropdown-item):hover {
    background-color:var(--esj-hover)!important;
  }
  ${site} :is(.active>.page-link,.pagination .active>a,.nav-link.active,.list-group-item.active,.dropdown-item.active) {
    background-color:var(--esj-selected)!important; color:var(--esj-selected-text)!important;
  }
  ${site} ${controls}:not([type=color],.fr-color-set *), :root[data-esj-dark] #esj-helper-settings-page .form-control {
    background-color:var(--esj-control)!important; color:var(--esj-text)!important; border-color:var(--esj-field)!important;
  }
  ${site} ${controls}::placeholder { color:var(--esj-placeholder); }
  ${site} ${controls}:not([type=color]):is(:hover,:focus) { border-color:var(--esj-link)!important; }
  ${site} ${controls}:disabled { color:var(--esj-muted)!important; }
  ${site} :is(.fr-box,.comment-header,.book-detail,.user-info-wrapper) label:not([style]) { color:var(--esj-text); }
  ${site} .fr-dropdown-menu :is(a,button):not(.fr-color-set *) { color:var(--esj-text); }
  ${site} :is(.alert-danger,.alert-warning,.alert-success,.alert-info) { background-color:var(--esj-panel); border-color:currentColor; }
  ${site} .alert-danger { color:var(--esj-danger); }
  ${site} .alert-success { color:var(--esj-success); }
  ${site} .alert-warning { color:var(--esj-warning); }
  ${site} .alert-info { color:var(--esj-link); }

  ${actions} {
    --esj-action:var(--esj-link);
    color:var(--esj-action)!important; border-color:currentColor!important; background-color:transparent!important;
  }
  ${actions}:is(.btn-secondary,.btn-outline-secondary,.btn-default,.btn-light) { --esj-action:var(--esj-text); }
  ${actions}:is(.btn-danger,.btn-outline-danger) { --esj-action:var(--esj-danger); }
  ${actions}:is(.btn-success,.btn-outline-success) { --esj-action:var(--esj-success); }
  ${actions}:is(.btn-warning,.btn-outline-warning) { --esj-action:var(--esj-warning); }
  ${actions}:is(:hover,:focus-visible,:active) { background-color:var(--esj-hover)!important; }
  ${actions}:is(:disabled,.disabled,[aria-disabled=true]) {
    color:var(--esj-muted)!important; border-color:var(--esj-field)!important; background-color:transparent!important;
  }

  /* Author subtrees inherit defaults. No forced color on their links, titles or inline spans. */
  ${site} :is(.book-detail,.forum-detail,.description,.forum-content,.comment-text,.fr-element,#chapterList) { color:var(--esj-text); }
  ${site} :is(.description,.forum-content,.comment-text,#chapterList) a:not(.btn) { color:var(--esj-link); }
  ${site} :is(.forum-content,.description,#chapterList,.comment-text) :is(h2,h3,h4,h5,h6,blockquote) { color:inherit; }
  ${site} #integration #chapterList p { color:inherit; }
  ${site} #integration #chapterList :is(p:not(.non),details) { border-color:var(--esj-edge); }
  ${site} #integration #chapterList p:hover:not(.non) { background-color:var(--esj-hover); }
  ${site} #integration #chapterList p.active { background-color:var(--esj-selected); }
  /* The site's two dark presets force these specific roles with !important. */
  ${site} :is(#mycolor-1,#mycolor-6) :is(.comment .comment-text,.forum-content,.card-body):not([style]) { color:var(--esj-text)!important; }
  ${site} :is(#mycolor-1,#mycolor-6) .comment .comment-body { background-color:var(--esj-panel)!important; }
  ${site} :is(#mycolor-1,#mycolor-6) #integration #chapterList p:not([style]) { color:inherit!important; }
  ${site} :is(#mycolor-1,#mycolor-6) #integration #chapterList :is(p:not(.non),details):not([style]) { border-color:var(--esj-edge)!important; }
  ${site} :is(.fr-toolbar,.fr-wrapper,.fr-dropdown-menu,.fr-popup,.fr-counter,.fr-second-toolbar) {
    color:var(--esj-text)!important; background-color:var(--esj-panel)!important; border-color:var(--esj-edge)!important;
  }
  ${site} .fr-box .fr-element { background-color:var(--esj-control); color:var(--esj-text); }
  ${site} .fr-command.fr-btn:not(.fr-color-set *) { color:var(--esj-text)!important; }
  ${site} .fr-command.fr-btn svg path:not([fill=none],[stroke],.fr-color-set *) { fill:currentColor!important; }
  ${site} .fr-command.fr-btn:is(:hover,:focus):not(.fr-color-set *) { background-color:var(--esj-hover)!important; }
`;
