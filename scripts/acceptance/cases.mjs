export const offlineCaseIds = [
  'O01', 'O02', 'O03', 'O04', 'O05', 'O06', 'O07', 'O08', 'O09', 'O10', 'O11', 'O12',
  'O13', 'O14', 'O15', 'O16', 'O17', 'O18', 'O19', 'O20', 'O21', 'O22', 'O23', 'O24', 'O25', 'O26', 'O27', 'O28', 'O29', 'O30', 'O31', 'O32', 'O33', 'O34', 'O35', 'O36', 'O37', 'O38', 'O39', 'O40', 'O41',
  'O42', 'O43', 'O44', 'O45', 'O46', 'O47', 'O48', 'O49', 'O50', 'O51', 'O52', 'O53', 'O54', 'O55', 'O56', 'O57', 'O58', 'O59',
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
  Q02: 'Online TXT matches complete source bodies, line breaks and image positions',
  Q03: 'Online EPUB metadata, navigation and resource graph match the source',
  Q04: 'Online EPUB chapter layouts and complete converted text match the source',
  Q05: 'Online EPUB passes official conformance validation',
};

export function missingCases(expected, entries) {
  const counts = new Map();
  for (const { id } of entries) counts.set(id, (counts.get(id) ?? 0) + 1);
  return expected.filter(id => counts.get(id) !== 1);
}

export const buildCaseIds = [
  'A01', 'A02', 'A03', 'A11', 'A12', 'A21', 'A22', 'A23', 'A31', 'A32', 'A33', 'A40', 'A41', 'A42',
];
export const networkCaseIds = ['N01', 'N03', 'N04', 'N05', 'N06', 'N07'];
export const advisoryCaseIds = ['N01'];

export const serviceCaseIds = ['N04', 'N05'];
const siteCaseIds = networkCaseIds.filter(id => !serviceCaseIds.includes(id));
const onlineQualityIds = Object.keys(qualityCases).filter(id => id !== 'Q01');
export const acceptanceCases = {
  'build-only': buildCaseIds,
  'network-only': networkCaseIds,
  'services-only': serviceCaseIds,
  'site-online': [...siteCaseIds, ...Object.keys(browserCases), ...Object.keys(downloadCases), ...onlineQualityIds],
  'offline-only': [...offlineCaseIds, 'Q01'],
  'browsing-only': Object.keys(browserCases),
  'download-only': [...Object.keys(downloadCases), ...onlineQualityIds],
  'online-only': [...Object.keys(browserCases), ...Object.keys(downloadCases), ...onlineQualityIds],
};
export const allCaseIds = [
  ...buildCaseIds, ...networkCaseIds, ...acceptanceCases['offline-only'], ...acceptanceCases['online-only'],
];
