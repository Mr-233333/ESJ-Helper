// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.7.0',
  sha256: '040aded738cc62b16b19f9394820f87894241f22aa46710aebba63aa88d003fe',
};
export const acceptedBeta = {
  version: '2.7.1-beta.1',
  commit: '1366bc003b258817e009046ae4ad6a2853d601a8',
  sha256: '8f2b1e6180a9907c9d322a7689c7c42b0db12d1cba701b775e07d1088e480144',
  run: 49542477453,
};
// Rehearsals can build before the next public Beta is pinned. SP03 must still fail closed.
export const stableVersion = '2.7.1';
