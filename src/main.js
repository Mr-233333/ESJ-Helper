import { mountSettingsFooter } from './ui/settings.js';
import { mountSettingsPage } from './ui/settings-page.js';
import { enableSidebarTransitions, mountSidebarNavigation } from './ui/sidebar-navigation.js';
import { mountDownloadDialog } from './ui/dialog.js';
import { loadOpenCC } from './conversion/opencc.js';

function main() {
  mountSettingsFooter();
  mountSettingsPage();
  mountSidebarNavigation();
  if (!location.pathname.startsWith('/detail/')) return;

  const actions = document.querySelector('.book-detail .sp-buttons');
  if (!actions) return;
  mountDownloadDialog(actions);
  // 后台预加载失败时，原文和站内转换仍可使用。
  loadOpenCC().catch(() => {});
}

enableSidebarTransitions();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main, { once: true });
else main();
