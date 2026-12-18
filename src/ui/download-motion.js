// Measure only at phase boundaries. The live DOM switches immediately so that
// cancel and keyboard focus never depend on the animation finishing.
export function createDownloadMotion(dialog) {
  const body = dialog.querySelector('.esj-body');
  const options = dialog.querySelector('.esj-options');
  const row = dialog.querySelector('.esj-status-row');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motionReduced = () => reduced.matches || !!dialog.closest('dialog[data-reduced]');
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
    if (!dialog.open || document.hidden || motionReduced() || !body.animate) return () => {};
    const from = body.getBoundingClientRect().height;
    stopRegions();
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
  // Settings regions change independently of the task/secret transitions.
  // A single measurement pair covers the whole engine (including idioms).
  const regions = new Map();
  function stopRegions() {
    for (const stop of regions.values()) stop();
  }
  function change(node, update, message) {
    if (!dialog.open || document.hidden || motionReduced() || !node.animate || active() !== options || body.hasAttribute('data-moving')) {
      update();
      return;
    }
    const before = node.getBoundingClientRect().height;
    const visible = message && node.querySelector('[data-status-fade]');
    const source = visible && +getComputedStyle(visible).opacity > +getComputedStyle(message).opacity ? visible : message;
    const alpha = Number(getComputedStyle(source || node).opacity);
    const previous = source?.textContent;
    const color = source && getComputedStyle(source).color;
    regions.get(node)?.();
    update();
    const after = node.getBoundingClientRect().height;
    const effects = [];
    const play = (target, frames, duration) => effects.push(target.animate(frames, { duration, easing: 'ease' }));
    if (before !== after) {
      const frame = value => ({ height: value + 'px', overflow: 'hidden', visibility: 'visible', gridTemplateRows: '1fr' });
      play(node, [frame(before), frame(after)], 290);
    }
    let label;
    if (previous && previous !== message.textContent && alpha) {
      label = document.createElement('p');
      label.className = 'esj-status';
      label.dataset.statusFade = '';
      label.setAttribute('aria-hidden', 'true');
      label.inert = true;
      label.style.cssText = 'position:absolute;inset:0 0 auto;color:' + color;
      label.textContent = previous;
      node.append(label);
      play(label, [{ opacity: alpha }, { opacity: 0 }], 180);
      effects[effects.length - 1].onfinish = () => label.remove();
    }
    if (message ? message.textContent : node.matches('.esj-motion')) {
      play(message || node, [{ opacity: message ? 0 : alpha },
        { opacity: message ? 1 : Number(getComputedStyle(node).opacity) }], 180);
    }
    if (!effects.length) return;
    function stop() {
      for (const effect of effects) effect.cancel();
      label?.remove();
      if (regions.get(node) !== stop) return;
      regions.delete(node);
      if (!regions.size) {
        window.removeEventListener('resize', stopRegions);
        document.removeEventListener('visibilitychange', stopRegions);
        reduced.removeEventListener?.('change', stopRegions);
      }
    }
    regions.set(node, stop);
    effects[0].addEventListener('finish', stop, { once: true });
    window.addEventListener('resize', stopRegions);
    document.addEventListener('visibilitychange', stopRegions);
    reduced.addEventListener?.('change', stopRegions);
  }
  dialog.addEventListener('close', stopRegions);
  begin.change = change;
  return begin;
}
