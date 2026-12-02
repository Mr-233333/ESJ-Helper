import { mountSettingsFooter } from './ui/settings.js';
import { mountSettingsPage } from './ui/settings-page.js';
import { mountDownloadDialog } from './ui/dialog.js';
import { loadOpenCC } from './conversion/opencc.js';
import { createUpdateChecker } from './updates.js';
import { restoreSiteLanguage } from './site/language.js';
import { mountOnlineReading } from './site/reading.js';

function main() {
  restoreSiteLanguage();
  const updates = createUpdateChecker();
  mountSettingsFooter(updates);
  mountSettingsPage(updates);
  mountOnlineReading();
  if (!location.pathname.startsWith('/detail/')) return;

  const actions = document.querySelector('.book-detail .sp-buttons');
  if (!actions) return;
  mountDownloadDialog(actions);
  // 后台预加载失败时，原文和站内转换仍可使用。
  loadOpenCC().catch(() => {});
}

main();
