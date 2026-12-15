// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.7.0',
  sha256: '040aded738cc62b16b19f9394820f87894241f22aa46710aebba63aa88d003fe',
};
export const acceptedBeta = {
  version: '2.7.0-beta.1',
  commit: 'cd55e6b3bb862631841fc3353b060562e692422b',
  sha256: 'd5e7caff37b253fec983e6aafe708e6d8e4afc147a54732014e64f7a9942dca7',
  run: 48992747711,
};
// Rehearsals can build before the next public Beta is pinned. SP03 must still fail closed.
export const stableVersion = '2.7.1';
