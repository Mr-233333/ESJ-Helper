// Native cross-document transitions are optional and limited to ordinary pages.
export function darkAt({ appearanceMode: mode, appearanceStart: start, appearanceEnd: end }, system, date) {
  if (mode !== 'clock') return mode === 'dark' || (mode === 'system' && system);
  const minute = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const a = minute(start), b = minute(end), t = date.getHours() * 60 + date.getMinutes();
  return a < b ? a <= t && t < b : t >= a || t < b;
}

export function supportsPageTransition() {
  return typeof window.PageRevealEvent === 'function' &&
    typeof window.PageSwapEvent === 'function' &&
    typeof document.startViewTransition === 'function';
}

export function ordinaryAppearanceRoute(path = location.pathname) {
  return path === '/' ||
    /^\/(?:detail\/\d+\.html|forum\/\d+\/\d+\.html)$/.test(path) ||
    /^\/(?:list-\d+|search|tags?|category)(?:\/[\w%.-]*)*\/?$/.test(path) ||
    /^\/my\/(?:view|favorite|follow|record)\/?$/.test(path);
}

const STYLE_ID = 'esj-appearance-transition';
export function updatePageTransition(preferences, managed) {
  const enabled = preferences?.appearanceTransition === true && managed &&
    supportsPageTransition() && ordinaryAppearanceRoute();
  const existing = document.getElementById(STYLE_ID);
  if (!enabled) { existing?.remove(); return; }
  if (existing) return;
  const parent = document.head || document.documentElement;
  if (!parent) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @view-transition { navigation:auto; }
    ::view-transition-group(root) { animation-duration:180ms; }
    ::view-transition-old(root) { animation:esj-vt-hold 180ms linear both; mix-blend-mode:normal; opacity:1; z-index:1; }
    ::view-transition-new(root) { animation:none; mix-blend-mode:normal; opacity:0; }
    @keyframes esj-vt-hold { from,to { opacity:1; } }
    @media (prefers-reduced-motion:reduce) {
      ::view-transition-group(root) { animation-duration:1ms; }
      ::view-transition-old(root) { animation-duration:1ms; }
    }
  `;
  parent.append(style);
}

export function isTampermonkey() {
  try {
    const info = typeof GM_info !== 'undefined' ? GM_info : undefined;
    const asyncInfo = typeof GM !== 'undefined' ? GM?.info : undefined;
    return [info?.scriptHandler, asyncInfo?.scriptHandler].some(
      value => typeof value === 'string' && value.trim().toLowerCase() === 'tampermonkey'
    );
  } catch { return false; }
}
