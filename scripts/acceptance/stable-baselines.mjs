// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.7.2',
  sha256: 'b566aacdaa74278d270ad4a7ca1148cf11e641a062a3ca441318a8423fa51a28',
};
export const acceptedBeta = {
  version: '2.7.3-beta.2',
  commit: '837a781872ed5a4054757fecd4589188540d20c8',
  sha256: '01650d03fda5b4e2307a242a1f871281d161336b079a42f20be3dde0fe51e752',
  run: 51916785164,
};
// Rehearsals can build before the next public Beta is pinned. SP03 must still fail closed.
export const stableVersion = '2.7.3';
