import { observePreferenceChanges, readInitialAppearance } from '../preferences.js';
import { watchMountTargets, whenDocumentNode } from './startup.js';
import { appearanceStyles } from './appearance-styles.js';

export function darkAt({ appearanceMode: mode, appearanceStart: start, appearanceEnd: end }, system, date) {
  if (mode !== 'clock') return mode === 'dark' || (mode === 'system' && system);
  const minute = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const a = minute(start), b = minute(end), t = date.getHours() * 60 + date.getMinutes();
  return a < b ? a <= t && t < b : t >= a || t < b;
}

export function mountAppearance(root) {
  const style = document.createElement('style');
  style.id = 'esj-appearance';
  style.textContent = appearanceStyles;
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preferences = readInitialAppearance();
  let wrapper, navbar, timer, paused = false;
  const observer = new MutationObserver(render);

  function render() {
    const managed = darkAt(preferences, system.matches, new Date());
    const preset = /^mycolor-[0-6]$/.test(wrapper?.id) ? wrapper.id : navbar?.id;
    const nativeDark = preset === 'mycolor-1' || preset === 'mycolor-6';
    const depth = managed ? preferences.appearanceDepth : nativeDark ? 'standard' : undefined;
    if (root.dataset.esjDark !== depth) {
      if (depth) root.dataset.esjDark = depth;
      else delete root.dataset.esjDark;
    }
    if (root.hasAttribute('data-esj-managed') !== managed) root.toggleAttribute('data-esj-managed', managed);
  }

  function refresh(next) {
    if (next) preferences = next;
    clearTimeout(timer);
    if (paused) return;
    render();
    if (preferences.appearanceMode === 'clock' && !document.hidden) {
      timer = setTimeout(refresh, 60000 - Date.now() % 60000);
    }
  }

  refresh();
  (document.head || root).append(style);
  observePreferenceChanges(refresh);
  if (system.addEventListener) system.addEventListener('change', render);
  else system.addListener(render);
  const watch = node => {
    observer.observe(node, { attributes:true, attributeFilter:['id'] });
    render();
  };
  whenDocumentNode(() => document.body, body => watchMountTargets(body, [
    ['header.navbar', node => watch(navbar = node)],
    ['body > .offcanvas-wrapper', node => watch(wrapper = node)],
  ]));
  document.addEventListener('visibilitychange', () => refresh());
  window.addEventListener('pagehide', () => {
    paused = true;
    clearTimeout(timer);
  });
  window.addEventListener('pageshow', () => {
    paused = false;
    refresh();
  });
  return refresh;
}
