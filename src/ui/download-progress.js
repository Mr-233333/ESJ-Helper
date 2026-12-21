const slideWidth = 0.3;
const slidePeriod = 1600;
const switchDuration = 400;
const trackingTime = 120;
const precision = 0.0002;

function easeInOut(progress) {
  // Solve the x coordinate of CSS ease-in-out (0.42, 0, 0.58, 1).
  let t = progress;
  for (let i = 0; i < 3; i++) {
    t -= (t * (1.26 + t * (-0.78 + 0.52 * t)) - progress) / (1.26 + 1.56 * t * (t - 1));
  }
  return t * t * (3 - 2 * t);
}

export function createDownloadProgress(capsule) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionReduced = () => reducedMotion.matches || !!capsule.closest('dialog[data-reduced]');
  let running = false;
  let frame;
  let lastFrame;
  let stage;
  let target;
  let value;
  let phase;
  let transition;
  let left;
  let width;

  function draw(nextLeft, nextWidth) {
    if (nextLeft !== left) {
      left = nextLeft;
      // Keep the rounded end inside a narrow track even during a stage change.
      capsule.style.left = 'min(' + left * 100 + '%, max(0px, 100% - var(--track-height)))';
    }
    if (nextWidth !== width) capsule.style.width = (width = nextWidth) * 100 + '%';
  }

  function pause() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = lastFrame = undefined;
  }

  function schedule() {
    if (frame === undefined && running && !document.hidden && !motionReduced()) {
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    frame = undefined;
    if (!running || document.hidden || motionReduced()) {
      lastFrame = undefined;
      return;
    }
    const elapsed = now - (lastFrame ?? now);
    lastFrame = now;
    let nextLeft = 0;
    let nextWidth = slideWidth;
    if (target === null) {
      phase = (phase + elapsed) % slidePeriod;
      const half = phase / (slidePeriod / 2);
      nextLeft = (1 - slideWidth) * easeInOut(half <= 1 ? half : 2 - half);
    } else {
      value += (target - value) * -Math.expm1(-elapsed / trackingTime);
      if (target - value < precision) value = target;
      nextWidth = value;
    }

    if (transition) {
      transition.elapsed += elapsed;
      if (transition.elapsed < switchDuration) {
        const blend = easeInOut(transition.elapsed / switchDuration);
        nextLeft = transition.left + (nextLeft - transition.left) * blend;
        nextWidth = transition.width + (nextWidth - transition.width) * blend;
      } else {
        transition = undefined;
      }
    }
    draw(nextLeft, nextWidth);
    if (target === null || transition || value < target) schedule();
    else lastFrame = undefined;
  }

  function sync() {
    if (!running) return;
    if (document.hidden) {
      pause();
    } else if (motionReduced()) {
      pause();
      transition = undefined;
      phase = 0;
      value = target ?? 0;
      draw(0, target ?? slideWidth);
    } else {
      if (target === null || transition || value < target) schedule();
    }
  }

  return {
    start() {
      running = true;
      stage = transition = undefined;
      phase = value = 0;
      target = null;
      draw(0, slideWidth);
      reducedMotion.addEventListener('change', sync);
      sync();
    },
    update(done, total, name) {
      const next = total && done ? Math.min(done / total, 1) : null;
      if (stage === name && target !== null) {
        target = Math.max(target, next ?? 0);
      } else if (next !== null || target !== null) {
        transition = { left, width, elapsed: 0 };
        target = next;
        value = Math.min(width, target ?? 0);
      }
      stage = name;
      sync();
    },
    sync,
    stop() {
      running = false;
      pause();
      reducedMotion.removeEventListener('change', sync);
    },
  };
}
