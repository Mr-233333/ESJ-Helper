export function whenDocumentNode(getNode, mount) {
  const node = getNode();
  if (node) {
    mount(node);
    return;
  }
  const observer = new MutationObserver(() => {
    const node = getNode();
    if (!node) return;
    observer.disconnect();
    mount(node);
  });
  const root = document.documentElement;
  observer.observe(root || document, { childList: true, subtree: !root });
}

export function whenSiteReady(mount) {
  function afterParsing() {
    document.removeEventListener('DOMContentLoaded', afterParsing);
    window.removeEventListener('load', afterParsing);
    // The native language buttons are wired in the site's jQuery ready callback.
    try {
      const site = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
      if (typeof site.jQuery === 'function') {
        site.jQuery(() => queueMicrotask(mount));
        return;
      }
    } catch { /* Some managers do not expose page globals. */ }
    // Give the site's ready callbacks a turn even if our DOM listener ran first.
    setTimeout(() => setTimeout(mount, 0), 0);
  }

  if (document.readyState === 'complete' || performance.getEntriesByType('navigation')[0]?.domContentLoadedEventStart) {
    afterParsing();
  } else {
    document.addEventListener('DOMContentLoaded', afterParsing);
    window.addEventListener('load', afterParsing);
  }
}

const lateMountWindow = 5000;

export function watchMountTargets(root, targets) {
  const pending = new Map(targets);
  let timeout;
  const observer = new MutationObserver(records => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE || !root.contains(node)) continue;
        discover(selector => node.matches(selector) ? node : node.querySelector(selector));
        if (!pending.size) return;
      }
    }
  });

  function stop() {
    observer.disconnect();
    clearTimeout(timeout);
  }

  function discover(find) {
    for (const [selector, mount] of pending) {
      const element = find(selector);
      if (!element) continue;
      pending.delete(selector);
      mount(element);
    }
    if (!pending.size) {
      stop();
      document.removeEventListener('DOMContentLoaded', settle);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('pagehide', stop);
    }
  }

  function scan() {
    discover(selector => root.querySelector(selector));
  }

  function settle() {
    clearTimeout(timeout);
    scan();
    if (pending.size) timeout = setTimeout(stop, lateMountWindow);
  }

  function resume(event) {
    if (!event.persisted) return;
    observer.observe(root, { childList: true, subtree: true });
    settle();
  }

  scan();
  if (!pending.size) return;
  observer.observe(root, { childList: true, subtree: true });
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', resume);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', settle, { once: true });
  else timeout = setTimeout(stop, lateMountWindow);
}
