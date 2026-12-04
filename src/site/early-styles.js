import { defaultPreferences, observeEarlyStyleChanges, readEarlyStylePreferences, readPreferences } from '../preferences.js';

const confirmCacheWithin = 2000;
const toolbar = ':root.esj-hide-community-shortcuts .navbar .toolbar .tools';
const invitePaths = ['discord.gg/', 'discord.com/invite/', 'qm.qq.com/', 'qun.qq.com/', 'jq.qq.com/'];
const inviteLinks = invitePaths.flatMap(path => ['https://', 'http://', '//'].map(prefix => `[href^="${prefix}${path}" i]`));
const invite = `a:is(${inviteLinks.join(',')}, [href^="mqqapi:" i])`;
const legacyInviteWrapper = 'esj-community-wrapper';

export function mountLegacyCommunityWrappers(tools) {
  if (CSS.supports('selector(:has(> a))')) return;

  function update() {
    for (const item of tools.children) {
      item.classList.toggle(legacyInviteWrapper, Boolean(item.firstElementChild?.matches(`${invite}:only-child`)));
    }
  }

  new MutationObserver(update).observe(tools, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
  update();
}

export function mountEarlyStyles() {
  const css = document.createElement('style');
  css.id = 'esj-helper-early-styles';
  css.textContent = `
    :root.esj-hide-novel-comments body > .offcanvas-wrapper.esj-novel-comments :is(
      #reply, .commentEditor, .comments-section, #page-selection-top, #page-selection-bottom, a[href="#reply"], a[href="#comments"]
    ):not(.forum-content *, #chapterList *),
    ${toolbar} > :is(.discord, .qq, .${legacyInviteWrapper}, ${invite}),
    ${toolbar} > * > ${invite}:only-child {
      display: none !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${toolbar} > :has(> ${invite}:only-child) { display: none !important; }
  `;
  document.head.append(css);

  function apply({ hideComments, hideSocialIcons }) {
    document.documentElement.classList.toggle('esj-hide-novel-comments', hideComments);
    document.documentElement.classList.toggle('esj-hide-community-shortcuts', hideSocialIcons);
  }

  const cached = readEarlyStylePreferences();
  apply(cached);
  // A stale mirror cache should not keep anything hidden if shared storage stalls.
  const confirmation = cached.expiresAt && (cached.hideComments || cached.hideSocialIcons)
    ? setTimeout(() => apply(defaultPreferences), Math.min(confirmCacheWithin, cached.expiresAt - Date.now()))
    : undefined;
  let revision = 0;

  async function refresh() {
    const request = ++revision;
    const preferences = await readPreferences();
    if (request === revision) {
      clearTimeout(confirmation);
      apply(preferences);
    }
    return preferences;
  }

  observeEarlyStyleChanges(preferences => {
    revision++;
    clearTimeout(confirmation);
    apply(preferences);
  });
  window.addEventListener('pageshow', event => { if (event.persisted) void refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
  return refresh();
}
