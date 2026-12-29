import { defaultPreferences, observeEarlyStyleChanges, readEarlyStylePreferences, readPreferences } from '../preferences.js';
import { whenDocumentNode } from './startup.js';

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

const adSelectors = [
  'ins.adsbygoogle',
  'ins.scupioadslot',
  'iframe[src^="https://img.scupio.com/" i]',
  'iframe[src^="http://img.scupio.com/" i]',
  'iframe[src^="//img.scupio.com/" i]',
];
const adSelector = adSelectors.join(',');
const adWrapper = 'esj-pure-ad-wrapper';
const adWrapperClasses = new Set(['text-center', 'm-b-15', 'm-b-20', 'top-ad']);

function isPureAdWrapper(element) {
  if (!element || element.tagName !== 'DIV') return false;
  const classes = Array.from(element.classList).filter(name => name !== adWrapper);
  if (!classes.length || classes.some(name => !adWrapperClasses.has(name))) return false;
  let found = false;
  for (const node of element.childNodes) {
    if (node.nodeType === 3 && node.textContent.trim()) return false;
    if (node.nodeType !== 1) continue;
    if (node.matches(adSelector)) { found = true; continue; }
    if (node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE') return false;
  }
  return found;
}

function createAdVisibility() {
  let enabled = false;
  let ownedBody;
  let timers = [];
  const marked = new Set();

  function applyBody() {
    const body = document.body;
    if (ownedBody && (!enabled || ownedBody !== body)) {
      ownedBody.classList.remove('google-anno-skip');
      ownedBody = undefined;
    }
    if (enabled && body && !body.classList.contains('google-anno-skip')) {
      body.classList.add('google-anno-skip');
      ownedBody = body;
    }
  }

  function scan() {
    if (!enabled || !document.body) return;
    applyBody();
    for (const element of marked) {
      if (!element.isConnected || !isPureAdWrapper(element)) {
        element.classList.remove(adWrapper);
        marked.delete(element);
      }
    }
    for (const slot of document.querySelectorAll(adSelector)) {
      const parent = slot.parentElement;
      if (parent && !parent.classList.contains(adWrapper) && !parent.closest(adSelector) && isPureAdWrapper(parent)) {
        marked.add(parent);
        parent.classList.add(adWrapper);
      }
    }
  }

  function stopChecks() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function check() {
    stopChecks();
    if (!enabled || !document.body) return;
    scan();
    timers = [1000, 3000].map(delay => setTimeout(scan, delay));
  }

  // Startup only: CSS covers all later slots even after the last finite scan.
  whenDocumentNode(() => document.body, check);
  document.addEventListener('DOMContentLoaded', check, { once: true });
  window.addEventListener('load', check, { once: true });
  window.addEventListener('pagehide', stopChecks);

  return value => {
    enabled = value === true;
    document.documentElement.classList.toggle('esj-block-ads', enabled);
    if (enabled) check();
    else {
      applyBody();
      stopChecks();
      for (const element of marked) element.classList.remove(adWrapper);
      marked.clear();
    }
  };
}

export function mountEarlyStyles(refreshAppearance) {
  const applyAds = createAdVisibility();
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
    ${adSelectors.map(selector => ':root.esj-block-ads ' + selector).join(',\n    ')} {
      display: none !important;
    }
    :root.esj-block-ads .${adWrapper} {
      margin-top: 0 !important; margin-bottom: 0 !important;
      padding-top: 0 !important; padding-bottom: 0 !important;
      min-height: 0 !important; height: auto !important;
    }
    /* Older WebKit still hides the link with the rule above. */
    ${toolbar} > :has(> ${invite}:only-child) { display: none !important; }
  `;
  document.head.append(css);

  function apply({ hideComments, hideSocialIcons, blockAds }) {
    document.documentElement.classList.toggle('esj-hide-novel-comments', hideComments);
    document.documentElement.classList.toggle('esj-hide-community-shortcuts', hideSocialIcons);
    applyAds(blockAds);
  }

  const cached = readEarlyStylePreferences();
  apply(cached);
  // A stale mirror cache should not keep anything hidden if shared storage stalls.
  const confirmation = cached.expiresAt && (cached.hideComments || cached.hideSocialIcons || cached.blockAds)
    ? setTimeout(() => apply(defaultPreferences), Math.min(confirmCacheWithin, cached.expiresAt - Date.now()))
    : undefined;
  let revision = 0;

  async function refresh() {
    const request = ++revision;
    const preferences = await readPreferences();
    if (request === revision) {
      clearTimeout(confirmation);
      refreshAppearance(preferences);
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
