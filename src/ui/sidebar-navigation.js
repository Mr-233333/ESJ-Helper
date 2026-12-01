const pendingClass = 'esj-helper-sidebar-navigating';

export function closeMobileMenu() {
  document.querySelector('body.offcanvas-open > .site-backdrop')?.click();
}

export function enableSidebarTransitions() {
  if (window.top !== window || !('onpageswap' in window)) return;

  function addTransitionStyle() {
    const style = document.createElement('style');
    style.textContent = `
      @media (prefers-reduced-motion: no-preference) {
        @view-transition { navigation: auto; }
        ::view-transition-group(root) { animation-duration: 160ms; }
      }
    `;
    document.documentElement.append(style);
  }
  // Cross-document transitions need the opt-in before the incoming page's first render.
  if (document.documentElement) addTransitionStyle();
  else {
    const observer = new MutationObserver(() => {
      addTransitionStyle();
      observer.disconnect();
    });
    observer.observe(document, { childList: true });
  }

  window.addEventListener('pageswap', event => {
    const fromSidebar = document.documentElement.classList.contains(pendingClass);
    if (!fromSidebar) event.viewTransition?.skipTransition();
  });
}

export function mountSidebarNavigation() {
  const menu = document.querySelector('#mobile-menu .offcanvas-menu');
  if (!menu) return;

  const root = document.documentElement;
  const style = document.createElement('style');
  style.textContent = `
    html.${pendingClass}::after {
      content: "";
      position: fixed;
      z-index: 1100;
      inset: 0 0 auto;
      height: 2px;
      background: #0da9ef;
      opacity: 0;
      pointer-events: none;
      animation: esj-helper-navigation-indicator 1ms 180ms forwards;
    }
    @keyframes esj-helper-navigation-indicator { to { opacity: 1; } }
  `;
  document.head.append(style);

  let timeout;
  function clearPending() {
    window.clearTimeout(timeout);
    root.classList.remove(pendingClass);
  }

  menu.addEventListener('click', event => {
    if (!document.body.classList.contains('offcanvas-open')) return;
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || !/^https?:$/.test(destination.protocol)) return;
    if (destination.pathname === location.pathname && destination.search === location.search) return;

    closeMobileMenu();
    window.clearTimeout(timeout);
    root.classList.add(pendingClass);
    timeout = window.setTimeout(clearPending, 10000);
  });

  window.addEventListener('pageswap', clearPending);
  window.addEventListener('pageshow', event => {
    if (event.persisted) clearPending();
  });
}
