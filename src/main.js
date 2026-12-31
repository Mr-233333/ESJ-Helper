import './site/appearance-prelude.js';
import { mountAppearance } from './site/appearance.js';
import { mountSettingsFooter } from './ui/settings.js';
import { mountSettingsPage, mountSettingsPageStyles, prepareSettingsRoute } from './ui/settings-page.js';
import { mountSettingsNavigation, mountSettingsNavigationStyles } from './ui/settings-navigation.js';
import { mountDownloadDialog } from './ui/dialog.js';
import { prepareIdleData } from './platform/data-idle.js';
import { createUpdateChecker } from './updates.js';
import { prepareOriginalDetail } from './site/catalog.js';
import { activeSiteEncoding, connectSiteLanguage, restoreSiteLanguage } from './site/language.js';
import { chapterBookPath, chapterNavigationSelector, isNovelChapterLink, mountOnlineReading } from './site/reading.js';
import { createPageTitle } from './site/page-title.js';
import { mountEarlyStyles, mountLegacyCommunityWrappers } from './site/early-styles.js';
import { watchMountTargets, whenDocumentNode, whenSiteReady } from './site/startup.js';
import { mountUiTypography } from './ui/typography.js';

function start(finishSettingsRoute, refreshAppearance) {
  if (!mountUiTypography()) {
    finishSettingsRoute?.();
    return;
  }
  const initialPreferences = mountEarlyStyles(refreshAppearance);
  mountSettingsPageStyles();
  mountSettingsNavigationStyles();
  const updates = createUpdateChecker();
  const pageTitle = createPageTitle();
  const isDetail = location.pathname.startsWith('/detail/');
  const bookPath = chapterBookPath();
  const siteReady = new Promise(whenSiteReady);
  let gearPanel;
  let gearToggle;
  let gear;
  let languageControls, colorControls;
  let readingScope = 'default';
  let downloadActions;
  const reading = mountOnlineReading(pageTitle, scope => {
    readingScope = scope;
    gear?.setReadingScope(scope);
  }, initialPreferences);

  function mountGear() {
    if (!gearPanel || !gearToggle) return;
    gear = mountSettingsFooter(updates, gearPanel, gearToggle);
    gear.setReadingScope(readingScope);
    if (languageControls) gear.attachLanguage(languageControls);
    if (colorControls) gear.attachColor(colorControls);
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
      ['.customizer-body .customizer-color-switch', group => {
        colorControls = group;
        gear?.attachColor(group);
      }],
      ['.customizer-body .customizer-text-switch > .trans[data-encode]', option => {
        languageControls = option.parentElement;
        connectSiteLanguage(languageControls);
        gear?.attachLanguage(languageControls);
      }]
    ]);
  }

  whenDocumentNode(() => document.body, body => {
    const setNavigationActive = mountSettingsNavigation(body);
    const earlyTargets = [
      ['.customizer', watchGear],
      ['.navbar .toolbar .tools', mountLegacyCommunityWrappers],
      ['body > .offcanvas-wrapper', content => {
        if (isDetail || bookPath) {
          const selector = isDetail ? '.book-detail' : `${chapterNavigationSelector}[href*="${bookPath}"]`;
          watchMountTargets(content, [[selector, element => {
            if (isDetail || isNovelChapterLink(element, bookPath)) {
              content.classList.add('esj-novel-comments');
              if (!isDetail) reading.confirmChapter();
            }
          }]]);
          if (bookPath) watchMountTargets(content, [['.forum-content', reading.refreshStructure]]);
        }
        let addFooterLink;
        try {
          addFooterLink = mountSettingsPage(updates, pageTitle, content, setNavigationActive, siteReady);
          watchMountTargets(content, [['.site-footer .footer-copyright', addFooterLink]]);
        } catch (error) {
          console.warn('ESJ Helper: settings page unavailable', error);
        } finally {
          finishSettingsRoute?.(Boolean(addFooterLink));
        }
      }]
    ];
    if (isDetail) earlyTargets.push(['.book-detail .sp-buttons', actions => {
      downloadActions = actions;
      mountDownloadDialog(actions, siteReady, reading.hasSiteConversion);
    }]);
    watchMountTargets(body, earlyTargets);

    siteReady.then(() => {
      restoreSiteLanguage();
      // The parser can have appended native controls after the early mounts.
      gear?.finishLayout();
      const trigger = document.getElementById('esj-download-trigger');
      if (trigger?.nextElementSibling) downloadActions.append(trigger);

      if (isDetail) prepareOriginalDetail(activeSiteEncoding() === '0');
      reading.start();
      if (document.readyState === 'complete') prepareIdleData();
      else window.addEventListener('load', prepareIdleData, { once: true });
    });
  });
}

// Some userscript managers ignore @noframes.
if (window.self === window.top) {
  whenDocumentNode(() => document.documentElement, root => {
    if (document.getElementById('esj-appearance')) return;
    const refreshAppearance = mountAppearance(root);
    const finishSettingsRoute = prepareSettingsRoute();
    whenDocumentNode(() => document.head, () => {
      try {
        start(finishSettingsRoute, refreshAppearance);
      } catch (error) {
        finishSettingsRoute?.();
        throw error;
      }
    });
  });
}
