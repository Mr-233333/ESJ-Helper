import { uiFontFamily } from './typography.js';

// Only this dialog enters the top layer. The normal download form remains
// visible under its gradient and can still be driven by the internal driver.
export function debugOverlay(controller, total, text) {
  const host = document.createElement('div');
  host.id = 'esj-debug-overlay';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    dialog { --green:#4f755d; --veil:255,255,255; --ink:#202a25;
      border:0; padding:0; margin:0; inset:0; width:100%; max-width:none; height:100%; height:100dvh;
      max-height:none; box-sizing:border-box; position:fixed; overflow:hidden; color:var(--ink);
      font:15px/1.4 ${uiFontFamily}; touch-action:none; user-select:none; overscroll-behavior:none;
      background:linear-gradient(rgba(var(--veil),.26),rgba(var(--veil),.5) 49%,rgba(var(--veil),.96) 72%,rgb(var(--veil))); }
    dialog[open] { display:grid; justify-items:center; grid-template-rows:64px 1fr auto; align-items:center; }
    dialog::backdrop { background:transparent; }
    header,footer,section,nav { display:flex; align-items:center; justify-content:center; }
    header { gap:10px; padding:5px 12px; border-radius:16px; background:rgba(var(--veil),.8); }
    header::before { content:""; width:8px; height:8px; border-radius:50%; background:var(--green); animation:pulse 2s ease-in-out infinite; }
    @keyframes pulse { 50% { box-shadow:0 0 0 5px rgba(116,169,133,.21); } }
    dialog[data-idle] header::before { animation:none; }
    main { grid-row:3; width:min(100%,360px); padding-bottom:max(16px,env(safe-area-inset-bottom)); }
    section { gap:16px; font-variant-numeric:tabular-nums; }
    aside { position:relative; width:60px; height:60px; display:grid; place-items:center; font-size:17px; }
    aside svg { position:absolute; inset:0; color:var(--green); transform:rotate(-90deg); }
    small,footer { opacity:.76; display:block; font-size:13px; margin-top:6px; }
    footer { display:flex; gap:7px; margin-top:24px; }
    nav { position:relative; height:46px; margin-top:20px; }
    button { position:absolute; width:min(43%,148px); height:100%; border:1px solid; border-radius:12px;
      background:rgba(var(--veil),.78); color:var(--green); font:inherit; cursor:pointer;
      transition:transform 280ms ease,opacity 180ms ease; }
    #debug-state:focus { outline:none; }
    button:focus-visible { outline:2px solid var(--green); outline-offset:3px; }
    button:disabled { cursor:default; }
    button span { transition:opacity 120ms ease; }
    [data-pause] { z-index:1; }
    [data-stop] { color:var(--esj-danger,#dc3545); opacity:0; pointer-events:none; }
    [data-idle] [data-pause] { transform:translateX(calc(-50% - 6px)); }
    [data-idle] [data-stop] { transform:translateX(calc(50% + 6px)); opacity:1; transition-delay:60ms; pointer-events:auto; }
    @media (prefers-color-scheme:dark) { dialog { --veil:0,0,0; --green:#98c6a9; --ink:#f3f7f4; } }
    @media (max-height:480px) {
      dialog[open] { grid-template-rows:38px 1fr auto; }
      main { padding-bottom:6px; } aside { width:46px; height:46px; font-size:14px; }
      nav { height:38px; margin-top:8px; } footer { margin-top:8px; }
    }
    @media (prefers-reduced-motion:reduce) { button,button span { transition:none; } header::before { animation:none; } }
  </style>
  <dialog aria-labelledby="debug-state"><header id="debug-state" role="status" tabindex="-1" autofocus></header>
  <main><section><aside><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5">
    <circle cx="32" cy="32" r="28" opacity=".16"/><circle cx="32" cy="32" r="28" stroke-linecap="round" visibility="hidden"/>
  </svg><span></span></aside><div><div data-count></div><small></small></div></section>
  <nav><button data-pause><span></span></button><button data-stop disabled></button></nav>
  <footer><svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="1.3">
  <path d="M4.5 8V5a3.5 3.5 0 0 1 7 0v3"/><rect x="2" y="8" width="12" height="8.5" rx="2"/></svg><span></span></footer></main></dialog>`;
  const get = selector => root.querySelector(selector);
  const dialog = get('dialog'), pause = get('[data-pause]'), stop = get('[data-stop]');
  const caption = get('button span'), status = get('header');
  let requested = false, waiting, release, notify, fade, slide, completed = 0, current;
  function translate() {
    status.textContent = text(requested ? 'paused' : 'active');
    caption.textContent = text(release ? 'continue' : 'pause');
    stop.textContent = text('stop');
    get('footer span').textContent = text('locked');
    get('[data-count]').textContent = text('progress') + '  ' + completed + ' / ' + total;
    get('small').textContent = text(current);
  }
  function change(idle) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    pause.disabled = stop.disabled = true;
    dialog.toggleAttribute('data-idle', idle);
    status.textContent = text(idle ? 'paused' : 'active');
    const ready = () => {
      pause.disabled = false;
      stop.disabled = !idle;
      status.focus({ preventScroll: true });
    };
    if (reduce) { translate(); ready(); return; }
    caption.style.opacity = '0';
    fade = setTimeout(() => { translate(); caption.style.opacity = '1'; }, 120);
    slide = setTimeout(ready, idle ? 340 : 280);
  }
  pause.onclick = () => {
    if (release) {
      notify?.(false);
      release();
      release = undefined;
      requested = false;
      change(false);
    } else {
      requested = true;
      waiting = new Promise(resolve => { release = resolve; });
      notify?.(true);
      change(true);
    }
  };
  stop.onclick = () => {
    pause.disabled = stop.disabled = true;
    controller.abort('cancelled');
  };
  dialog.oncancel = event => { event.preventDefault(); if (!requested) pause.click(); };
  const block = event => {
    if (event.type === 'keydown' && ['Tab','Enter',' ','Escape'].includes(event.key)) return;
    event.preventDefault();
  };
  for (const type of ['keydown','touchmove','wheel']) dialog.addEventListener(type, block, { passive:false });
  document.body.append(host);
  try { dialog.showModal(); status.focus({ preventScroll: true }); } catch (error) { host.remove(); throw error; }
  document.documentElement.classList.add('esj-debug-running');
  return {
    translate,
    pausing: () => requested,
    pause: () => waiting,
    onPause(fn) { notify = fn; },
    update(done, op) {
      completed = done;
      current = op;
      translate();
      const ring = get('circle:last-child');
      const length = Math.PI * 56;
      ring.setAttribute('visibility', done ? 'visible' : 'hidden');
      ring.setAttribute('stroke-dasharray', done === total ? 'none' : Math.max(.01, length * done / total - 5) + ' ' + length);
      get('aside span').textContent = Math.floor(100 * done / total) + '%';
    },
    close() {
      clearTimeout(fade);
      clearTimeout(slide);
      document.documentElement.classList.remove('esj-debug-running');
      dialog.close();
      host.remove();
    }
  };
}
