// Public releases used by the Stable qualification. Update these pins when the
// release base advances, along with its maintenance approval and CI evidence.
export const previousStable = {
  version: '2.5.4',
  sha256: '1f9431b14b67ea1d8be36e0c395818f191995ee7e885a19bdcb476af34680dd3',
};
export const acceptedBeta = {
  version: '2.6.0-beta.2',
  commit: '06ba1a3f530a35565af8a39690ffecf7f115ddcd',
  sha256: 'e0aab85e8944bfa1dd4c124d82ddee813127918c2a09bab8e597f0904b21e7e5',
  run: 48510429359,
};
export const stableVersion = acceptedBeta.version.split('-')[0];
