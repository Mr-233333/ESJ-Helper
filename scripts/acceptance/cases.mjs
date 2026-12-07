export const offlineCaseIds = [
  'O01', 'O02', 'O03', 'O04', 'O05', 'O06', 'O07', 'O08', 'O09', 'O10', 'O11', 'O12',
  'O13', 'O14', 'O15', 'O16', 'O17', 'O18', 'O19', 'O20', 'O21', 'O22', 'O23', 'O24',
];

export const browserCases = {
  B01: 'Real guest book detail loads',
  B02: 'Candidate starts at document-start',
  B03: 'Exactly one working download entry',
  B04: 'Download dialog opens and closes',
  B05: 'Book title, author and chapter names match the site',
  B06: 'Default chapter range and changed range match the catalog',
  B07: 'Gear panel shows the candidate version',
  B08: 'Settings open, save and restore the site page on exit',
  B09: 'The public chapter has visible text and a working candidate mount',
  B10: 'No uncaught error attributed to ESJ Helper',
};

export const downloadCases = {
  D01: 'Actual Alpha candidate mounts on the public book',
  D02: 'Fixed public chapters are selected by identity',
  D03: 'Original TXT downloads from the live interface',
  D04: 'Simplified EPUB with OpenCC and idioms downloads from the live interface',
  D05: 'Both exports show progress, completion and elapsed time',
  D06: 'No failed chapter or uncaught ESJ Helper error',
  D07: 'Actual files have the expected names and basic formats',
  D08: 'Exported chapters match the chosen count and order',
};

export const qualityCases = {
  Q01: 'Offline EPUB passes official conformance validation',
  Q02: 'Online TXT matches the original source and paragraph layout',
  Q03: 'Online EPUB metadata, navigation and resource graph match the source',
  Q04: 'Online EPUB chapter layouts and complete converted text match the source',
  Q05: 'Online EPUB passes official conformance validation',
};

export function missingCases(expected, entries) {
  const counts = new Map();
  for (const { id } of entries) counts.set(id, (counts.get(id) ?? 0) + 1);
  return expected.filter(id => counts.get(id) !== 1);
}
