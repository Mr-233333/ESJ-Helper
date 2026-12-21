// The runner owns at most one panel and one transport budget per document.
// Charge only the helper's own reads. Never patch page fetch, GM or downloads.
export let panel;
export function connectPanel(driver) { panel = driver; }
let meter;
export function budget(value) { meter = value; }
export function charge() {
  if (!meter) return;
  if (meter.signal.aborted || meter.report.requests >= meter.maxRequests) {
    meter.abort('budget');
    throw Error();
  }
  meter.report.requests++;
  return meter.beforeRead?.();
}
