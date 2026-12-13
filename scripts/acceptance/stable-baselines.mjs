// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.6.1',
  sha256: '2bc65b570f00dddf448f28c4ec2ac1b5318fbf146a2ee0d43ff1eb4178801ae6',
};
export const acceptedBeta = {
  version: '2.7.0-beta.1',
  commit: 'cd55e6b3bb862631841fc3353b060562e692422b',
  sha256: 'd5e7caff37b253fec983e6aafe708e6d8e4afc147a54732014e64f7a9942dca7',
  run: 48992747711,
};
export const stableVersion = acceptedBeta.version.split('-')[0];
