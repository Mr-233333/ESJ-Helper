import assert from 'node:assert/strict';

export const origin = 'https://www.esjzone.one';
export const saint = '1796840387', patron = '1747656708', returner = '1711139277';
export const pathFor = (book, id) => id ? '/forum/' + book + '/' + id + '.html' : '/detail/' + book + '.html';
const opening = ['633826', '633997'];
const fixed = [
  [saint, opening, 'original', 'optimize', 'auto'],
  [patron, ['527872'], 'original', 'optimize', 'mapped'],
  [patron, ['629210'], 'original', 'keep', 'mapped'],
  [patron, ['629935'], 'simplified', 'optimize', 'mapped'],
  [patron, ['340055'], 'simplified', 'optimize', 'ordinary'],
];
// Reviewed catalog IDs only. Never fill gaps by walking a live catalog.
const extension = null;

export function plan(level) {
  assert(['alpha', 'beta', 'stable-drill', 'stable'].includes(level));
  const ranges = level === 'alpha' ? [] : [...fixed];
  if (level.startsWith('stable')) {
    if (!extension) throw Object.assign(new Error(), { status: 'BLOCKED' });
    const { saintIds, patronIds, volumes, ordinary } = extension;
    assert(saintIds.length <= 9 && opening.every(id => saintIds.includes(id)));
    assert(patronIds.length <= 9 && patronIds.includes('527872'));
    assert(volumes.length >= 2 && volumes.flat().length <= 20);
    assert(ordinary.length && ordinary.every(id => volumes.flat().includes(id)));
    ranges.push([saint, saintIds], [patron, patronIds],
      ...volumes.map(ids => [returner, ids, 'simplified']), [returner, ordinary, 'simplified', 'optimize', 'ordinary', 'txt']);
  }
  const exports = ranges.map(([book, ids, script = 'original', font = 'optimize', kind = 'auto', format = 'epub'], i) => {
    assert(ids.length && new Set(ids).size === ids.length && ids.every(id => /^\d{6}$/.test(id) && id !== '282156'));
    return { book, ids, script, font, kind, format, id: 'AUTH' + (i + 4).toString().padStart(2, '0') };
  });
  const allowed = new Set(['/my', '/my/', pathFor(saint), pathFor(saint, opening[0])]);
  for (const { book, ids } of exports) {
    allowed.add(pathFor(book));
    for (const id of ids) allowed.add(pathFor(book, id));
  }
  return { exports, allowed };
}
