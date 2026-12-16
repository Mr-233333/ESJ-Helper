import { setExpanded } from './dialog-view.js';
import { checkAbort } from '../platform/abort.js';

export function passwordPanel(dialog, signal, text, number, begin) {
  const panel = dialog.querySelector('.esj-password');
  const slot = panel.querySelector('.esj-input-slot');
  const reuse = panel.querySelector('input[type=checkbox]');
  const [show, skip, confirm] = panel.querySelectorAll('button');
  const link = panel.querySelector('a');
  const message = panel.querySelector('[role=alert]');
  const cancel = dialog.querySelector('[data-cancel-download]');

  function release() {
    if (panel.contains(dialog.getRootNode().activeElement)) cancel.focus({ preventScroll: true });
    if (slot.firstChild) {
      slot.firstChild.value = '';
      slot.replaceChildren();
    }
    link.removeAttribute('href');
    show.disabled = skip.disabled = confirm.disabled = reuse.disabled = true;
  }
  function hide() {
    if (!panel.hasAttribute('data-expanded')) return;
    release();
    const end = signal.aborted ? null : begin();
    setExpanded(panel, false);
    reuse.checked = false;
    end?.();
  }
  signal.addEventListener('abort', hide, { once: true });
  return {
    hide,
    prompt(ch, error, native) {
      return new Promise((resolve, reject) => {
        checkAbort(signal);
        release();
        const end = begin(panel.hasAttribute('data-expanded') ? message : undefined);
        panel.querySelector('small').textContent = text('lockTitle', number(ch), ch.title);
        message.textContent = error ? text(error) : native ? text('manualOnly') : '';
        panel.toggleAttribute('data-manual', native);
        link.toggleAttribute('inert', !native);
        slot.parentElement.toggleAttribute('inert', native);
        let input;
        if (native) link.href = ch.url;
        else {
          input = document.createElement('input');
          input.id = 'esj-secret';
          input.type = 'password';
          input.autocomplete = 'off';
          input.autocapitalize = 'none';
          input.spellcheck = false;
          input.dataset.aria = 'password';
          input.setAttribute('aria-label', text('password'));
          input.setAttribute('aria-describedby', message.id);
          slot.append(input);
          if (error === 'passwordMismatch') {
            // Establish the initial border before transitioning the new, empty input.
            getComputedStyle(input).borderColor;
            input.setAttribute('aria-invalid', 'true');
          }
          input.oninput = () => {
            if (!message.textContent) return;
            const done = begin(message);
            input.removeAttribute('aria-invalid');
            message.textContent = '';
            done();
          };
        }
        function label(node, key) {
          node.dataset.text = key;
          node.textContent = text(key);
        }
        label(panel.querySelector('label'), native ? 'nativeTitle' : 'passwordRequired');
        label(panel.querySelector('label span'), native ? 'skipAll' : 'reuse');
        label(confirm, native ? 'continueUnlocked' : 'confirm');
        label(show, 'showPassword');
        show.disabled = native;
        reuse.checked = confirm.disabled = reuse.disabled = skip.disabled = false;
        setExpanded(panel, true);
        end();
        (input ?? link).focus();
        function finish(value) {
          signal.removeEventListener('abort', abort);
          show.onclick = skip.onclick = confirm.onclick = null;
          if (input) input.onkeydown = input.oninput = null;
          release();
          if (signal.aborted) reject(signal.reason);
          else resolve({ value, reuse: reuse.checked, recheck: native && value === null });
        }
        function abort() { finish(); }
        signal.addEventListener('abort', abort, { once: true });
        show.onclick = () => {
          input.type = input.type === 'password' ? 'text' : 'password';
          label(show, input.type === 'password' ? 'showPassword' : 'hidePassword');
        };
        confirm.onclick = () => {
          if (native) finish(null);
          else if (input.value) finish(input.value);
          else {
            const done = begin(message);
            message.textContent = text('passwordRequired');
            input.setAttribute('aria-invalid', 'true');
            done();
            input.focus();
          }
        };
        if (input) input.onkeydown = event => {
          if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            if (!event.repeat) confirm.click();
          }
        };
        skip.onclick = () => finish();
      });
    }
  };
}

const icons = {
  chapters: 'M8 4Q5 2 1 3v10q4-1 7 1 3-2 7-1V3Q11 2 8 4v10',
  conversion: 'M1 3h8M5 1v2M7 3q0 5-6 8M3 5l4 5M8 15l3.5-9 3.5 9M9 12h5',
  artwork: 'M1 2h14v12H1zM1 11l4-4 4 4 3-3 3 3M11 5h.5',
  locks: 'M3 7h10v8H3zM5 7V4a3 3 0 0 1 6 0M8 10v2',
  fonts: 'M2 6V2h12v4M8 2v12M5 14h6'
};

export function renderDetails(panel, text, info) {
  const { size, total, script, engine, idioms, counts, failedChapters, images, coverStatus, failedImages } = info;
  const list = panel.firstElementChild;
  list.replaceChildren();
  panel.dataset.cover = coverStatus || '';
  panel.closest('dialog').querySelector('.esj-size').textContent = size < 1024 ? size + ' B' :
    size < 1048576 ? (size / 1024).toFixed(1) + ' KiB' : (size / 1048576).toFixed(2) + ' MiB';
  function row(key, values, notices = [], hint = false) {
    const value = values.filter(Boolean).join(' · ');
    const notice = notices.filter(Boolean).join(' · ');
    if (!value && !notice) return;
    const line = document.createElement('div');
    line.dataset.result = key;
    line.innerHTML = `<svg width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[key]}"/></svg><span></span><span></span>`;
    line.children[1].textContent = text(key);
    line.lastChild.textContent = value || notice;
    if (!value && !hint) line.lastChild.className = 'esj-warning';
    if (value && notice) {
      const note = document.createElement('small');
      if (!hint) note.className = 'esj-warning';
      note.textContent = notice;
      line.append(note);
    }
    list.append(line);
  }
  const count = (key, n) => n && text(key, n);
  row('chapters', [count('succeeded', total - failedChapters)], [count('missing', failedChapters)]);
  const opencc = script !== 'original' && engine === 'opencc';
  row('conversion', [text(script), script !== 'original' && (opencc ? 'OpenCC' : text('siteEngine'))],
    [opencc && idioms && text('idiomsOn')], true);
  row('artwork', [coverStatus === 'coverIncluded' && text('oneCover'), count('illustrations', images)],
    [coverStatus === 'coverFailed' && text('badCover'), count('badImages', failedImages)]);
  row('locks', [count('unlocked', counts.unlocked)], [count('skipped', counts.lockSkipped)]);
  row('fonts', [count('optimized', counts.optimized), count('kept', counts.kept)],
    [count('skipped', counts.fontSkipped), count('badFont', counts.invalid)]);
  setExpanded(panel, true);
}
