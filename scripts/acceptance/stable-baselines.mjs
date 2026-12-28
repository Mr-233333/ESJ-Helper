// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.7.2',
  sha256: 'b566aacdaa74278d270ad4a7ca1148cf11e641a062a3ca441318a8423fa51a28',
};
export const acceptedBeta = {
  version: '2.7.3-beta.4',
  commit: '010b8e3ff44a9865456300a8ff1e5ebe263da079',
  sha256: '3072a0e020f375e07c52d60d8e0e6535b97689eb08078a3682fb4e4a15e69166',
  run: 52310572265,
};
// Rehearsals can build before the next public Beta is pinned. SP03 must still fail closed.
export const stableVersion = '2.7.3';
