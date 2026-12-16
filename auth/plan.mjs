import assert from 'node:assert/strict';

export const origin = 'https://www.esjzone.one';
export const saint = '1796840387', patron = '1747656708', returner = '1711139277';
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
  ['635225', 6, ['第一卷', '3.黑死病'], 'normal', false],
  ['635230', 7, ['第一卷', '3.黑死病'], 'normal', false],
  ['635339', 8, ['第一卷', '3.黑死病'], 'normal', false],
  ['635344', 9, ['第一卷', '3.黑死病'], 'normal', false],
  // 1747656708
  ['340055', 6, ['1~20話 (已二校)'], 'normal', 'unknown'],
  ['525615', 610, ['581~620話'], 'normal', false],
  ['526882', 611, ['581~620話'], 'normal', false],
  ['527266', 612, ['581~620話'], 'normal', false],
  ['527636', 613, ['581~620話'], 'inspect', false],
  ['527872', 614, ['581~620話'], 'mapped', 'unknown'],
  ['528300', 615, ['581~620話'], 'normal', false],
  ['529800', 616, ['581~620話'], 'mapped', false],
  ['530175', 617, ['581~620話'], 'mapped', false],
  ['530579', 618, ['581~620話'], 'mapped', false],
  ['629210', 738, [], 'mapped', 'unknown'],
  ['629935', 739, [], 'mapped', 'unknown'],
  // 1711139277
  ['363757', 1, [], 'normal', false],
  ['268402', 2, [], 'unknown', true],
  ['268400', 3, [], 'unknown', true],
  ['268407', 4, [], 'unknown', true],
  ['268406', 5, [], 'unknown', true],
  ['268404', 6, [], 'unknown', true],
  ['268306', 8, [], 'mapped', false],
  ['268313', 9, [], 'mapped', 'unknown'],
  ['268321', 10, [], 'mapped', 'unknown'],
  ['268324', 11, [], 'mapped', 'unknown'],
  ['268326', 12, [], 'mapped', true],
  ['268522', 13, [], 'mapped', 'unknown'],
  ['268524', 14, [], 'mapped', false],
  ['268528', 15, [], 'mapped', false],
  ['269074', 16, [], 'mapped', false],
  ['269077', 17, [], 'mapped', false],
  ['269080', 18, [], 'mapped', 'unknown'],
  ['269768', 30, [], 'mapped', false],
  ['271708', 60, [], 'mapped', false],
  ['273316', 100, [], 'mapped', false],
];
const opening = ['633826', '633997'];
const fixed = [
  [saint, opening],
  [patron, ['527872']],
  [patron, ['629210'], 'original', 'keep'],
  [patron, ['629935'], 'simplified'],
  [patron, ['340055'], 'simplified'],
];

export function plan(level) {
  assert(['alpha', 'beta', 'stable-drill', 'stable'].includes(level));
  const ranges = level === 'alpha' ? [] : [...fixed];
  const idsAt = (offset, count) => manifest.slice(offset, offset + count).map(row => row[0]);
  const stable = level.startsWith('stable');
  if (stable) {
    ranges.push([saint, idsAt(0, 9)], [saint, idsAt(0, 3), 'simplified', 'optimize', 'txt'],
      [patron, idsAt(10, 9)], ...[[21, 6], [27, 6], [33, 5], [38, 1], [39, 1], [40, 1]]
        .map(([offset, count]) => [returner, idsAt(offset, count), 'simplified']));
  }
  const exports = ranges.map(([book, ids, script = 'original', font = 'optimize', format = 'epub'], i) => {
    const checks = ids.map(id => {
      const index = manifest.findIndex(row => row[0] === id);
      assert(index >= 0 && id !== '282156' && book === (index < 9 ? saint : index < 21 ? patron : returner));
      const [, pos, groups, text, images] = manifest[index];
      return { pos, groups, text, images };
    });
    assert(checks.every(({ pos }, j) => pos === checks[0].pos + j));
    return { book, ids, script, font, checks, format, id: 'AUTH' + (i + 4).toString().padStart(2, '0') };
  });
  const allowed = new Set(['/my', '/my/', pathFor(saint), pathFor(saint, opening[0])]);
  for (const { book, ids } of exports) {
    allowed.add(pathFor(book));
    for (const id of ids) allowed.add(pathFor(book, id));
  }
  assert.equal(allowed.size, stable ? 46 : level === 'beta' ? 10 : 4);
  return { exports, allowed };
}
