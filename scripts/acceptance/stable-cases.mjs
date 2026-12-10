import { guestBook } from './mirrors.mjs';

export const stableOfflineCases = {
  SP01: 'Fresh install initializes defaults, metadata version and update checks',
  SP02: 'Upgrade from the last published stable retains and migrates preferences',
  SP03: 'Official candidate matches the accepted public Beta except for version',
  SP04: 'Official candidate and version badge match two clean builds',
};
export const stableOnlineCases = {
  SL01: 'Fixed consecutive chapters are publicly available and span two named sections',
  SL02: 'Multichapter original TXT matches every source chapter in order',
  SL03: 'Second export in the same dialog crosses sections and restores download state',
  SL04: 'Reader follows catalog, next chapter and backward and forward navigation with active preferences',
  SL05: 'Reading and comment preferences survive reload and returning to the book',
};
export const stablePostReleaseCases = {
  SR01: 'Published stable release, links and source identity match the qualification',
  SR02: 'Downloaded installer, metadata and installed-channel version match the qualification',
};
export const stableChapters = [
  ['581818', /第九[話话]/], ['582465', /第十[話话]/], ['583003', /第十一[話话]/],
  ['583262', /第十二[話话]/], ['583263', /第十三[話话]/], ['583816', /第十四[話话]/],
].map(([id, title]) => ({ path: guestBook.chapter.replace(/\d+\.html$/, id + '.html'), title }));
