import { compareVersions } from '../version.js';
import { downloadConcurrencyTiers } from '../preferences.js';

export const limits = {
  totalMs: [600000, 1800000], navigationMs: [30000, 90000], panelMs: [15000, 60000],
  languageMs: [10000, 30000], exportMs: [120000, 300000], checkMs: [10000, 30000], maxRequests: [192, 512]
};
export const metadata = { name: 64, description: 256, version: 32, minHelperVersion: 48 };
export const minimum = /^\d{1,9}\.\d{1,9}\.\d{1,9}(?:-(?:alpha|beta)\.\d{1,9})?$/;
export const comparisons = ['eq','gt','gte','lt','lte'];

// The same finite vocabulary drives import, permission disclosure and Schema.
export const checks = ['inspect.cache', 'check.conversion', 'inspect.chapter', 'check.font'];
const modes = ['interactive', 'direct'];
const operation = (args = {}, required = [], assertions = [], flags = '', numbers = []) => ({
  args, required, assertions, flags, numbers: [...numbers, 'durationMs', 'requests'],
  impact: /book|language|reload/.test(flags) ? 2 : flags.includes('network') ? 1 : 0
});
export const registry = {
  ...Object.fromEntries(checks.map(op => [op, operation()])),
  'inspect.catalog': operation({}, [], [], 'network', ['chapters','extras']),
  'wait.delay': operation({ ms: 2000 }, ['ms']),
  'panel.wait': operation({ state: ['ready', 'busy', 'result'], ms: limits.panelMs[1] }, ['state']),
  'artifact.structure': operation({}, [], [], 'structure'),
  'panel.open': operation({}, [], [], 'network'),
  'select.chapter': operation({ id: 'id', fallback: 'id', position: 'position', match: ['comicArt'], count: 3 }, [], [], 'network'),
  'sample.language': operation({ scope: ['catalog', 'selected'] }, [], ['reuse', 'mapped'], 'network'),
  'export.configure': operation({ script: ['original', 'simplified', 'traditional'], engine: ['site', 'opencc'],
    idioms: 'boolean', font: ['optimize', 'keep', 'skip'], animation: ['system','reduced'], ...downloadConcurrencyTiers }, [], [], 'settings'),
  'export.start': operation({ format: ['txt', 'epub'], mode: modes, keep: 'boolean' }, ['format'], [], 'network'),
  'export.wait': operation({ stage: ['preparing', 'chapterProgress', 'images', 'packing', 'complete'] }),
  'export.cancel': operation(),
  'panel.observe': operation({}, [], ['ready', 'result']),
  'panel.return': operation(),
  'panel.close': operation(),
  'artifact.inspect': operation({}, [], ['title', 'bound', 'normal'], '', ['fonts']),
  'artifact.compare': operation({}, [], ['sameBody', 'sameTitle', 'sameFonts']),
  'site.book': operation({ id: 'id' }, ['id'], [], 'network book'),
  'site.language': operation({ value: ['original', 'simplified', 'traditional', 'restore'] }, ['value'], [], 'network language'),
  'site.reload': operation({}, [], [], 'network reload')
};
for (const op of [...checks, 'inspect.catalog', 'panel.observe', 'artifact.inspect', 'artifact.compare', 'artifact.structure']) {
  registry[op].readOnly = true;
}
for (const [key, names] of Object.entries({
  checkMs: [...checks, 'inspect.catalog', 'select.chapter', 'sample.language'],
  panelMs: ['panel.open','panel.wait'], languageMs: ['site.language'], navigationMs: ['site.book','site.reload'],
  exportMs: ['export.start','export.wait']
})) for (const name of names) {
  registry[name].args.ms = limits[key][1];
  registry[name].clock = key;
}

export const options = { mode: modes, onError: ['stop', 'continue'], onFinish: ['manual', 'prompt'] };
export const type = 'esj-helper-debug-plan';
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
function requireValid(test, code = 'invalid') { if (!test) throw Error(code); }
function object(value, keys) {
  requireValid(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(k => keys.includes(k)));
}
function field(value, spec) {
  if (Array.isArray(spec)) return spec.includes(value);
  if (spec === 'id') return typeof value === 'string' && /^[1-9][0-9]{0,11}$/.test(value);
  if (spec === 'boolean') return typeof value === 'boolean';
  return Number.isInteger(value) && value >= 1 && value <= (spec === 'position' ? 10000 : spec);
}

export function compile(plan, version = typeof __ESJ_VERSION__ === 'string' ? __ESJ_VERSION__ : undefined) {
  const legacy = plan?.schemaVersion === 1;
  object(plan, ['type', 'schemaVersion', 'steps', ...legacy ? [] : [...Object.keys(options), ...Object.keys(metadata), 'budget']]);
  requireValid(plan.type === type && (legacy || plan.schemaVersion === 2) && Array.isArray(plan.steps) && plan.steps.length);
  requireValid(plan.steps.length <= (legacy ? 4 : 96), 'limit');
  if (legacy) {
    requireValid(new Set(plan.steps).size === plan.steps.length);
    requireValid(plan.steps.every(op => checks.includes(op)), 'unknownOp');
  }
  for (const [name, max] of Object.entries(metadata)) {
    if (!own(plan, name)) continue;
    const value = plan[name];
    requireValid(typeof value === 'string' && value.trim() && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value));
    requireValid([...value].length <= max, 'bounds');
  }
  if (plan.minHelperVersion) {
    requireValid(minimum.test(plan.minHelperVersion));
    requireValid(!version || compareVersions(version, plan.minHelperVersion) >= 0, 'oldVersion');
  }
  const out = { steps: [], flags: [], budget: {} };
  const impacts = new Map();
  if (own(plan,'budget')) object(plan.budget, Object.keys(limits));
  for (const [key,[fallback,max]] of Object.entries(limits)) {
    const value = plan.budget && own(plan.budget,key) ? plan.budget[key] : fallback;
    requireValid(Number.isInteger(value) && value > 0, 'bounds');
    requireValid(value <= max, 'limit');
    out.budget[key] = value;
  }
  for (const [name, values] of Object.entries(options)) {
    requireValid(!own(plan, name) || values.includes(plan[name]));
    out[name] = plan[name] ?? values[0];
  }
  if (legacy) out.onError = 'continue';
  const flags = new Set();
  for (const item of plan.steps) {
    const step = legacy ? { op: item } : item;
    object(step, ['op', 'args', 'repeat', 'assert', 'group', 'retry']);
    const { op, args = {}, repeat = 1 } = step;
    requireValid(typeof op === 'string' && own(registry, op), 'unknownOp');
    const spec = registry[op];
    object(args, Object.keys(spec.args));
    requireValid(spec.required.every(k => own(args, k)) &&
      Object.entries(args).every(([k, v]) => field(v, spec.args[k])), 'bounds');
    const retry = own(step,'retry') ? step.retry : 0;
    requireValid((!own(step,'retry') || spec.readOnly) && Number.isInteger(retry) && retry >= 0 && retry <= 2, 'bounds');
    const impact = args.keep ? 2 : spec.impact;
    impacts.set(op, Math.max(impacts.get(op) ?? 0, impact));
    if (op === 'select.chapter') requireValid([args.id, args.position, args.match].filter(Boolean).length === 1 &&
      (!args.fallback || (args.id && args.fallback !== args.id)));
    if (own(step, 'assert') && !spec.assertions.includes(step.assert)) {
      object(step.assert, ['field', ...comparisons]);
      const keys = comparisons.filter(k => own(step.assert, k));
      const amount = step.assert[keys[0]];
      requireValid(keys.length === 1 && spec.numbers.includes(step.assert.field) &&
        Number.isInteger(amount) && amount >= 0 && amount <= limits.totalMs[1], 'bounds');
    }
    requireValid(!own(step, 'group') || field(step.group, 96), 'bounds');
    requireValid(Number.isInteger(repeat) && repeat >= 1 && repeat <= 3, 'bounds');
    const series = repeat > 1 ? out.steps.length + 1 : undefined;
    for (let i = 0; i < repeat; i++) out.steps.push({ op, args, retry, series, readOnly: spec.readOnly,
      ms: spec.clock ? args.ms ?? out.budget[spec.clock] : undefined, assert: step.assert, group: step.group });
    if (spec.flags) for (const flag of spec.flags.split(' ')) flags.add(flag);
    if (args.keep) flags.add('save');
  }
  const count = op => out.steps.filter(s => s.op === op).length;
  requireValid(out.steps.length <= 96 && count('export.start') <= 12 && count('sample.language') <= 6 &&
    count('site.book') + count('site.reload') <= 4 && count('site.language') <= 5, 'limit');
  // Reject incomplete or overlapping tasks before showing the confirmation.
  let panel = false, selected = false, task = false, result = false, artifacts = 0;
  let last, total = 0;
  for (const step of out.steps) {
    const { op, args } = step;
    if (task) requireValid(['export.wait', 'export.cancel', 'panel.observe', 'panel.wait', 'wait.delay'].includes(op));
    if (op.startsWith('site.')) {
      requireValid(!panel);
      selected = false;
      artifacts = 0;
    }
    if (op === 'panel.open') { requireValid(!panel); panel = true; result = selected = false; }
    if (op === 'select.chapter') { requireValid(!result); selected = args.count ?? 1; }
    if (op === 'sample.language' && args.scope === 'selected') requireValid(selected);
    if (op === 'export.configure') requireValid(!result);
    if (op === 'export.start') {
      requireValid(selected && !result && panel === ((args.mode ?? out.mode) === 'interactive'));
      total += selected;
      requireValid(total <= 24, 'limit');
      last = step;
      task = true;
    }
    if (op === 'export.wait' || op === 'export.cancel') {
      requireValid(task);
      if (op === 'export.cancel' || !args.stage || args.stage === 'complete') {
        if (op !== 'export.cancel') artifacts++;
        else last = undefined;
        task = false;
        result = panel;
      }
    }
    if (op === 'panel.observe' || op === 'panel.wait') requireValid(panel);
    if (op === 'artifact.structure') {
      requireValid(last?.args.format === 'epub' && artifacts);
      last.structure = true;
    }
    if (op === 'panel.return') { requireValid(result); result = false; }
    if (op === 'panel.close') { requireValid(panel); result = panel = false; }
    if (op.startsWith('artifact.')) requireValid(artifacts >= (op === 'artifact.compare' ? 2 : 1));
  }
  requireValid(!task);
  out.impacts = [...impacts].sort((a, b) => b[1] - a[1]);
  out.flags = [...flags];
  return out;
}

export async function parsePlan(file) {
  requireValid(file && file.size <= 32768, 'limit');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  const raw = JSON.parse(text);
  const plan = compile(raw);
  // Count only delimiters outside strings. Metadata may contain colons,
  // escapes or quotes. Duplicate members disappear during JSON.parse.
  const members = value => value.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
  requireValid(members(text) === members(JSON.stringify(raw)));
  return { raw, plan };
}
