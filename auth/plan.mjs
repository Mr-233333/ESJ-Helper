import assert from 'node:assert/strict';

export const origin = 'https://www.esjzone.one';
export const saint = '1796840387', patron = '1747656708', returner = '1711139277', childhood = '1724568952';
export const pathFor = (book, id) => id ? '/forum/' + book + '/' + id + '.html' : '/detail/' + book + '.html';
// Muse 2026-12-15. ID, internal position, observed labels, text, illustrations.
// Preserve only the reviewed metadata, never a live table of contents.
const manifest = [
  // 1796840387
  ['633826', 1, ['第一卷', '1.序章'], 'normal', false],
  ['633997', 2, ['第一卷', '2.贫民窟的天使'], 'normal', false],
  ['634470', 3, ['第一卷', '2.贫民窟的天使'], 'normal', false],
  ['634495', 4, ['第一卷', '2.贫民窟的天使'], 'normal', false],
  ['634862', 5, ['第一卷', '3.黑死病'], 'normal', false],
  // 1747656708
  ['340055', 6, ['1~20話 (已二校)'], 'normal', 'unknown'],
  ['527266', 612, ['581~620話'], 'normal', false],
  ['527636', 613, ['581~620話'], 'inspect', false],
  ['527872', 614, ['581~620話'], 'mapped', 'unknown'],
  ['528300', 615, ['581~620話'], 'normal', false],
  ['629210', 738, [], 'mapped', 'unknown'],
  ['629935', 739, [], 'mapped', 'unknown'],
  // 1711139277
  ['363757', 1, [], 'normal', false],
  ['268402', 2, [], 'unknown', true],
  ['268400', 3, [], 'unknown', true],
  ['268407', 4, [], 'unknown', true],
  ['268406', 5, [], 'unknown', true],
  ['268404', 6, [], 'unknown', true],
  ['268326', 12, [], 'mapped', true],
  ['273316', 100, [], 'mapped', false],
  ['637588', null, null, 'unknown', 'unknown'],
];

const opening = ['633826', '633997'];
export function plan(level) {
  assert(['beta', 'stable-drill', 'stable'].includes(level));
  const stable = level.startsWith('stable');
  const ranges = stable ? [
    [saint, [...opening, '634470', '634495', '634862']],
    [patron, ['527266', '527636', '527872', '528300']],
    [patron, ['629210'], 'original', 'keep'],
    [patron, ['629935'], 'simplified'],
    [patron, ['340055'], 'simplified'],
    [returner, ['363757', '268402', '268400', '268407', '268406', '268404'], 'simplified'],
    [returner, ['268326'], 'simplified'],
    [returner, ['273316'], 'simplified'],
    [childhood, ['637588']],
    [saint, [...opening, '634470'], 'simplified', 'optimize', 'txt'],
  ] : [
    [saint, opening],
    [patron, ['527872']],
    [returner, ['268402']],
  ];
  const allowed = new Set(['/my', '/my/']);
  const exports = ranges.map(([book, ids, script = 'original', font = 'optimize', format = 'epub'], i) => {
    allowed.add(pathFor(book));
    const checks = ids.map(id => {
      const [, pos, groups, text, images] = manifest.find(row => row[0] === id);
      allowed.add(pathFor(book, id));
      return { pos, groups, text, images };
    });
    assert(ids.length === 1 || checks.every(({ pos }, j) => pos === checks[0].pos + j));
    return { book, ids, script, font, checks, format, id: 'AUTH' + (i + 4).toString().padStart(2, '0') };
  });
  assert.equal(allowed.size, stable ? 27 : 9);
  return { exports, allowed };
}
