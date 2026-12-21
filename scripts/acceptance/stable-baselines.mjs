// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.7.1',
  sha256: 'be4d367b7c43bddb19ee575dd0a03c51610213136edb3a05897a3cb5af6d58e8',
};
export const acceptedBeta = {
  version: '2.7.2-beta.1',
  commit: '7d1b3ef9b6ce1c487ebfa6e7c3e3185a34a1b98a',
  sha256: '792d9968e884f8a323c5b69a826e84c9b3c64c7cc11aefd339c043f608977475',
  run: 50696316707,
};
// Rehearsals can build before the next public Beta is pinned. SP03 must still fail closed.
export const stableVersion = '2.7.2';
