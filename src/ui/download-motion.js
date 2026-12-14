// Measure only at phase boundaries. The live DOM switches immediately so that
// cancel and keyboard focus never depend on the animation finishing.
export function createDownloadMotion(dialog) {
  const body = dialog.querySelector('.esj-body');
  const options = dialog.querySelector('.esj-options');
  const row = dialog.querySelector('.esj-status-row');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = () => options.hasAttribute('data-expanded') ? options : row;
  let height, fade, detail;
  const layers = new Set();

  function clear() {
    height?.cancel();
    fade?.cancel();
    detail?.cancel();
    height = fade = detail = undefined;
    for (const layer of layers) layer.remove();
    layers.clear();
    body.removeAttribute('data-moving');
    window.removeEventListener('resize', clear);
    document.removeEventListener('visibilitychange', clear);
    reduced.removeEventListener?.('change', clear);
  }
  dialog.addEventListener('close', clear);

  function outgoing(element, opacity, status) {
    if (opacity < 0.01) return;
    // Only a visual copy. Never copy a secret, not even a revealed one.
    const layer = document.createElement('div');
    layer.inert = true;
    layer.setAttribute('aria-hidden', 'true');
    const top = element.getBoundingClientRect().top - body.getBoundingClientRect().top;
    layer.style.cssText = `position:absolute;top:${top}px;inset-inline:0;pointer-events:none;z-index:1`;
    const shadow = layer.attachShadow({ mode: 'closed' });
    const copy = element.cloneNode(true);
    if (status) {
      copy.textContent = status;
      copy.style.cssText = 'color:' + getComputedStyle(element).color + ';font-size:13px';
    }
    copy.style.marginTop = '0';
    copy.querySelectorAll('select').forEach((select, i) => {
      select.selectedIndex = element.querySelectorAll('select')[i].selectedIndex;
    });
    copy.querySelector('[data-animating]')?.removeAttribute('data-animating');
    shadow.append(dialog.getRootNode().querySelector('style').cloneNode(true), copy);
    body.append(layer);
    layers.add(layer);
    const animation = layer.animate([{ opacity }, { opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards' });
    animation.onfinish = () => { layer.remove(); layers.delete(layer); };
  }

  function begin(message) {
    if (!dialog.open || document.hidden || reduced.matches || !body.animate) return () => {};
    const from = body.getBoundingClientRect().height;
    const previous = active();
    const before = message?.getBoundingClientRect().height;
    const previousMessage = message?.textContent;
    if (!message) outgoing(previous, Number(getComputedStyle(previous).opacity));
    detail?.cancel();
    height?.cancel();
    fade?.cancel();
    body.setAttribute('data-moving', '');
    return () => {
      const to = body.getBoundingClientRect().height;
      const duration = Math.min(420, 290 + Math.max(0, Math.abs(to - from) - 140) * .45);
      height = body.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration, easing: 'ease' });
      const current = height;
      height.onfinish = () => { if (current === height) clear(); };
      if (message) {
        const after = message.getBoundingClientRect().height;
        if (!after && previousMessage) {
          // Only the fixed status text can fade out, never copy the password field.
          outgoing(message, 1, previousMessage);
        }
        detail = message.animate([{ height: before + 'px', opacity: 0 }, { height: after + 'px', opacity: 1 }],
          { duration, easing: 'ease' });
      } else fade = active().animate([{ opacity: 0 }, { opacity: 1 }], { delay: 65, duration: 180, easing: 'ease', fill: 'backwards' });
      window.addEventListener('resize', clear);
      document.addEventListener('visibilitychange', clear);
      reduced.addEventListener?.('change', clear);
    };
  }
  return begin;
}
