import { mountSettingsFooter } from './ui/settings.js';
import { mountSettingsPage } from './ui/settings-page.js';
import { mountDownloadDialog } from './ui/dialog.js';
import { loadOpenCC } from './conversion/opencc.js';
import { createUpdateChecker } from './updates.js';
import { connectSiteLanguage, restoreSiteLanguage } from './site/language.js';
import { chapterBookPath, chapterNavigationSelector, isNovelChapterLink, mountOnlineReading } from './site/reading.js';
import { createPageTitle } from './site/page-title.js';
import { mountEarlyStyles } from './site/early-styles.js';
import { watchMountTargets, whenDocumentNode, whenSiteReady } from './site/startup.js';
import { mountUiTypography } from './ui/typography.js';

function start() {
  if (!mountUiTypography()) return;
  mountEarlyStyles();
  const updates = createUpdateChecker();
  const pageTitle = createPageTitle();
  const isDetail = location.pathname.startsWith('/detail/');
  const bookPath = chapterBookPath();
  const siteReady = new Promise(whenSiteReady);
  let gearPanel;
  let gearToggle;
  let gear;
  let languageControls;
  let readingScope = 'default';
  let downloadActions;

  function mountGear() {
    if (!gearPanel || !gearToggle) return;
    gear = mountSettingsFooter(updates, gearPanel, gearToggle);
    gear.setReadingScope(readingScope);
    if (languageControls) gear.attachReadingHint(languageControls);
  }

  function watchGear(customizer) {
    watchMountTargets(customizer, [
      ['.customizer-body', panel => {
        gearPanel = panel;
        mountGear();
      }],
      ['.customizer-toggle', toggle => {
        gearToggle = toggle;
        mountGear();
      }],
      ['.customizer-body .customizer-text-switch > .trans[data-encode]', option => {
        languageControls = option.parentElement;
        connectSiteLanguage(languageControls);
        gear?.attachReadingHint(languageControls);
      }]
    ]);
  }

  whenDocumentNode(() => document.body, body => {
    const earlyTargets = [['.customizer', watchGear]];
    if (isDetail) earlyTargets.push(['.book-detail .sp-buttons', actions => {
      downloadActions = actions;
      mountDownloadDialog(actions, siteReady);
      // A failed prefetch still permits original text and native conversion.
      loadOpenCC().catch(() => {});
    }]);
    if (isDetail || bookPath) earlyTargets.push(['body > .offcanvas-wrapper', content => {
      const selector = isDetail ? '.book-detail' : `${chapterNavigationSelector}[href*="${bookPath}"]`;
      watchMountTargets(content, [[selector, element => {
        if (isDetail || isNovelChapterLink(element, bookPath)) content.classList.add('esj-novel-comments');
      }]]);
    }]);
    watchMountTargets(body, earlyTargets);

    siteReady.then(() => {
      restoreSiteLanguage();
      // The parser can have appended native controls after the early mounts.
      gear?.finishLayout();
      const trigger = document.getElementById('esj-download-trigger');
      if (trigger?.nextElementSibling) downloadActions.append(trigger);

      watchMountTargets(body, [
        ['body > .offcanvas-wrapper', content => {
          const settings = mountSettingsPage(updates, pageTitle, content);
          const refreshReading = mountOnlineReading(pageTitle, scope => {
            readingScope = scope;
            gear?.setReadingScope(scope);
          });
          watchMountTargets(body, [
            ['#mobile-menu .offcanvas-menu > ul.menu', menu => settings.addNavigation(menu, true)],
            ['.navbar .site-menu > ul', menu => settings.addNavigation(menu, false)]
          ]);
          const contentTargets = [['.site-footer .footer-copyright', settings.addFooterLink]];
          if (bookPath) {
            contentTargets.push([chapterNavigationSelector, refreshReading], ['.forum-content', refreshReading]);
          }
          watchMountTargets(content, contentTargets);
        }]
      ]);
    });
  });
}

// Some userscript managers ignore @noframes.
if (window.self === window.top) whenDocumentNode(() => document.head, start);
