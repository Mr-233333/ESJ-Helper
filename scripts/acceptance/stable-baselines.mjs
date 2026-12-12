// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.6.0',
  sha256: '43c4d1037550225efc39dc53133dc6208f51a109a533a5e27e8c1195371817d7',
};
export const acceptedBeta = {
  version: '2.6.1-beta.2',
  commit: 'd9508d7b6b8c4bc36bf8d598dc7716b5605be9a8',
  sha256: '05574fd1bf2ed60aa4a7cf7958a79f738b726a0c61786d99dd03d6854828812c',
  run: 48916596362,
};
export const stableVersion = acceptedBeta.version.split('-')[0];
