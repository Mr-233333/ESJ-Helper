import { type, options, registry, checks } from '../../src/debug/protocol.js';
const object = (properties, required = []) => ({ type: 'object', additionalProperties: false, properties, required });
function fields(specs) {
  return Object.fromEntries(Object.entries(specs).map(([name, spec]) => [name, Array.isArray(spec) ? { enum: spec } :
    spec === 'id' ? { type: 'string', pattern: '^[1-9][0-9]{0,11}$' } :
    spec === 'boolean' ? { type: 'boolean' } : { type: 'integer', minimum: 1, maximum: spec === 'position' ? 10000 : spec }]));
}
const oneOf = Object.entries(registry).map(([op, spec]) => {
  const args = object(fields(spec.args), spec.required);
  if (op === 'select.chapter') {
    args.oneOf = ['position', 'id', 'match'].map(key => ({ required: [key] }));
    args.dependencies = { fallback: ['id'] };
  }
  const assertions = spec.assertions.length ? [{ enum: spec.assertions }] : [];
  if (spec.numbers.length) assertions.push(object({ field: { enum: spec.numbers },
    eq: { type: 'integer', minimum: 0, maximum: 10000 } }, ['field','eq']));
  return object({ op: { const: op }, args, group: { type: 'integer', minimum: 1, maximum: 96 }, repeat: { type: 'integer', minimum: 1, maximum: 3 },
    ...assertions.length && { assert: { oneOf: assertions } } },
  spec.required.length || op === 'select.chapter' ? ['op', 'args'] : ['op']);
});
const required = ['type', 'schemaVersion', 'steps'];
export const schema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  description: 'ESJ Helper. Import also verifies byte size, duplicate keys, step order, distinct fallback and expanded budgets.',
  oneOf: [
    object({ type: { const: type }, schemaVersion: { const: 1 },
      steps: { type: 'array', minItems: 1, maxItems: 4, uniqueItems: true, items: { enum: checks } } }, required),
    object({ type: { const: type }, schemaVersion: { const: 2 }, ...fields(options),
      steps: { type: 'array', minItems: 1, maxItems: 96, items: { oneOf } } }, required)
  ]
};
