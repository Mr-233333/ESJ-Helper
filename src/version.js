export function compareVersions(a, b) {
  const parse = value => {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta)\.(\d+))?$/.exec(value);
    if (!match) throw new Error('Invalid script version');
    const stage = match[4] === 'alpha' ? 0 : match[4] === 'beta' ? 1 : 2;
    return [Number(match[1]), Number(match[2]), Number(match[3]), stage, Number(match[5] ?? 0)];
  };
  const current = parse(a);
  const latest = parse(b);
  const index = current.findIndex((component, i) => component !== latest[i]);
  return index === -1 ? 0 : Math.sign(current[index] - latest[index]);
}
