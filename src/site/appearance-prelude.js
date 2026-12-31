// Imported first: register the transition opt-in before the rest of initialization.
import { readInitialAppearance } from '../preferences.js';
import { darkAt, updatePageTransition } from './appearance-compat.js';
if (window.self === window.top) {
  try {
    const prefs = readInitialAppearance();
    if (prefs.appearanceTransition === true) {
      const apply = () => {
        if (!document.documentElement) return false;
        updatePageTransition(prefs, darkAt(prefs, matchMedia('(prefers-color-scheme: dark)').matches, new Date()));
        return true;
      };
      if (!apply()) {
        const observer = new MutationObserver(() => { if (apply()) observer.disconnect(); });
        observer.observe(document, { childList:true, subtree:true });
      }
    }
  } catch { /* Appearance compatibility must not block the main script. */ }
}
