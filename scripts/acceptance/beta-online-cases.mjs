function sample(id, chapter, title, chapterTitle, access, exports) {
  return { id, chapterId: chapter, title, detail: '/detail/' + id + '.html',
    chapter: '/forum/' + id + '/' + chapter + '.html', chapterTitle, access, exports };
}

export const betaSamples = [
  sample('1788983302', '581193', '雨狐小姐的日常', /第七[話话]/, 'BG01', [
    { id: 'BE01', format: 'txt', script: 'original' },
    { id: 'BE02', format: 'epub', script: 'original' },
  ]),
  sample('1795967436', '627682', '从零开始创造魔法', /[骑騎]士/, 'BG02', [
    { id: 'BE03', format: 'txt', script: 'traditional', engine: 'site' },
    { id: 'BE04', format: 'epub', script: 'traditional', engine: 'opencc', idioms: true },
  ]),
  sample('1589853571', '84462', '〈Infinite Connect〉MMO裡的溫暖屍體', /1\.Nea/, 'BG03', [
    { id: 'BE05', format: 'epub', script: 'simplified', engine: 'opencc', idioms: false },
    { id: 'BE06', format: 'epub', script: 'original' },
  ]),
];

export const betaOnlineIds = betaSamples.flatMap(book => [book.access, ...book.exports.map(job => job.id)]);
