function formatElapsed(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = seconds % 60;
  if (!hours && !minutes) return `${remainder}s`;
  const paddedSeconds = String(remainder).padStart(2, '0');
  if (!hours) return `${minutes}m${paddedSeconds}s`;
  return `${hours}h${String(minutes).padStart(2, '0')}m${paddedSeconds}s`;
}

export function formatClock(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = value => String(value).padStart(2, '0');
  return (hours ? pad(hours) + ':' : '') + pad(minutes) + ':' + pad(seconds % 60);
}

export function createElapsedTimer(render, format = formatElapsed) {
  let startedAt;
  let interval;

  function refresh() {
    render(format(Math.floor((performance.now() - startedAt) / 1000)));
  }

  function refreshOnReturn() {
    if (!document.hidden) refresh();
  }

  function clear() {
    clearInterval(interval);
    interval = startedAt = undefined;
    document.removeEventListener('visibilitychange', refreshOnReturn);
  }

  return {
    start() {
      clear();
      startedAt = performance.now();
      render(format(0));
      interval = setInterval(refresh, 1000);
      document.addEventListener('visibilitychange', refreshOnReturn);
    },
    stop() {
      if (startedAt === undefined) return;
      refresh();
      clear();
    },
    reset() {
      clear();
      render('');
    },
  };
}
