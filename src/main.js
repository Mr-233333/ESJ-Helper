import { mountSettingsFooter } from './ui/settings.js';
import { mountSettingsPage } from './ui/settings-page.js';
import { mountDownloadDialog } from './ui/dialog.js';
import { loadOpenCC } from './conversion/opencc.js';
import { createUpdateChecker } from './updates.js';
import { restoreSiteLanguage } from './site/language.js';
import { mountOnlineReading } from './site/reading.js';
import { createPageTitle } from './site/page-title.js';
import { mountUiTypography } from './ui/typography.js';

function main() {
  // Some userscript managers ignore @noframes.
  if (window.self !== window.top) return;
  mountUiTypography();
  restoreSiteLanguage();
  const updates = createUpdateChecker();
  const pageTitle = createPageTitle();
  const setReadingScope = mountSettingsFooter(updates);
  mountSettingsPage(updates, pageTitle);
  mountOnlineReading(pageTitle, setReadingScope);
  if (!location.pathname.startsWith('/detail/')) return;

  const actions = document.querySelector('.book-detail .sp-buttons');
  if (!actions) return;
  mountDownloadDialog(actions);
  // 后台预加载失败时，原文和站内转换仍可使用。
  loadOpenCC().catch(() => {});
}

main();
