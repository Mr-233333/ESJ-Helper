// The same finite vocabulary drives import, permission disclosure and Schema.
export const checks = ['inspect.cache', 'check.conversion', 'inspect.chapter', 'check.font'];
const modes = ['interactive', 'direct'];
const operation = (args = {}, required = [], assertions = [], flags = '', numbers = []) => ({ args, required, assertions, flags, numbers });
export const registry = {
  ...Object.fromEntries(checks.map(op => [op, operation()])),
  'inspect.catalog': operation({}, [], [], 'network', ['chapters','extras']),
  'wait.delay': operation({ ms: 2000 }, ['ms']),
  'panel.wait': operation({ state: ['ready', 'busy', 'result'], ms: 8000 }, ['state']),
  'artifact.structure': operation({}, [], [], 'structure'),
  'panel.open': operation({}, [], [], 'network'),
  'select.chapter': operation({ id: 'id', fallback: 'id', position: 'position', match: ['comicArt'], count: 3 }, [], [], 'network'),
  'sample.language': operation({ scope: ['catalog', 'selected'] }, [], ['reuse', 'mapped'], 'network'),
  'export.configure': operation({ script: ['original', 'simplified', 'traditional'], engine: ['site', 'opencc'],
    idioms: 'boolean', font: ['optimize', 'keep', 'skip'] }, [], [], 'settings'),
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
export const options = { mode: modes, onError: ['stop', 'continue'], onFinish: ['manual', 'prompt'] };
export const type = 'esj-helper-debug-plan';
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
function requireValid(test) { if (!test) throw Error(); }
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

export function compile(plan) {
  const legacy = plan?.schemaVersion === 1;
  object(plan, ['type', 'schemaVersion', 'steps', ...legacy ? [] : Object.keys(options)]);
  requireValid(plan.type === type && (legacy || plan.schemaVersion === 2) &&
    Array.isArray(plan.steps) && plan.steps.length && plan.steps.length <= (legacy ? 4 : 96));
  if (legacy) requireValid(new Set(plan.steps).size === plan.steps.length && plan.steps.every(op => checks.includes(op)));
  const out = { steps: [], flags: [] };
  for (const [name, values] of Object.entries(options)) {
    requireValid(!own(plan, name) || values.includes(plan[name]));
    out[name] = plan[name] ?? values[0];
  }
  if (legacy) out.onError = 'continue';
  const flags = new Set();
  for (const item of plan.steps) {
    const step = legacy ? { op: item } : item;
    object(step, ['op', 'args', 'repeat', 'assert', 'group']);
    const { op, args = {}, repeat = 1 } = step;
    requireValid(typeof op === 'string' && own(registry, op));
    const spec = registry[op];
    object(args, Object.keys(spec.args));
    requireValid(spec.required.every(k => own(args, k)) &&
      Object.entries(args).every(([k, v]) => field(v, spec.args[k])));
    if (op === 'select.chapter') requireValid([args.id, args.position, args.match].filter(Boolean).length === 1 &&
      (!args.fallback || (args.id && args.fallback !== args.id)));
    if (own(step, 'assert') && !spec.assertions.includes(step.assert)) {
      object(step.assert, ['field', 'eq']);
      requireValid(spec.numbers.includes(step.assert.field) && Number.isInteger(step.assert.eq) &&
        step.assert.eq >= 0 && step.assert.eq <= 10000);
    }
    requireValid(!own(step, 'group') || field(step.group, 96));
    requireValid(Number.isInteger(repeat) && repeat >= 1 && repeat <= 3);
    for (let i = 0; i < repeat; i++) out.steps.push({ op, args, assert: step.assert, group: step.group });
    if (spec.flags) for (const flag of spec.flags.split(' ')) flags.add(flag);
    if (args.keep) flags.add('save');
  }
  const count = op => out.steps.filter(s => s.op === op).length;
  requireValid(out.steps.length <= 96 && count('export.start') <= 12 && count('sample.language') <= 6 &&
    count('site.book') + count('site.reload') <= 4 && count('site.language') <= 5);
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
      requireValid(total <= 24);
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
  out.flags = [...flags];
  return out;
}

export async function parsePlan(file) {
  requireValid(file && file.size <= 32768);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  const raw = JSON.parse(text);
  const plan = compile(raw);
  // No legal key or value contains a colon. Reject duplicate members even
  // when their spelling uses JSON escapes and JSON.parse kept the last one.
  requireValid(text.split(':').length === JSON.stringify(raw).split(':').length);
  return { raw, plan };
}
