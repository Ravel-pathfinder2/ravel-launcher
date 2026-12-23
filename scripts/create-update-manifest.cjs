// Generate the Tauri static manifest only from the signed Windows x64 NSIS release.
// Unix packaging remains experimental; expand this allowlist only when those releases are supported.
const fs = require('node:fs');
const path = require('node:path');
const { buildRepository } = require('./repository.cjs');
const PLATFORMS = Object.freeze({
  'windows-x86_64': 'windows-x64-setup.exe',
});
function createManifest(directory, version, repository) {
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('Invalid release version');
  const root = 'https://github.com/' + buildRepository(repository) + '/releases/download/v' + version;
  const platforms = {};
  for (const [platform, suffix] of Object.entries(PLATFORMS)) {
    const name = 'Ravel-Launcher-Tauri-' + version + '-' + suffix;
    const asset = path.join(directory, name);
    if (!fs.statSync(asset).isFile() || fs.statSync(asset).size === 0) throw new Error('Empty updater asset: ' + name);
    const signature = fs.readFileSync(asset + '.sig', 'utf8').trim();
    // Reject unsigned or legacy signatures before drafting. The native updater
    // verifies the cryptography and version again against the embedded key.
    const decoded = Buffer.from(signature, 'base64').toString('utf8');
    const trusted = decoded.split(/\r?\n/).find(line => line.startsWith('trusted comment: '));
    if (!trusted || !trusted.split('\t').includes('version:' + version)) {
      throw new Error('Missing matching version in updater signature: ' + name);
    }
    platforms[platform] = { signature, url: root + '/' + name };
  }
  return { version, platforms };
}
if (require.main === module) {
  const directory = process.argv[2] || 'release';
  const version = require('../package.json').version;
  const manifest = createManifest(directory, version);
  fs.writeFileSync(path.join(directory, 'latest.json'), JSON.stringify(manifest, null, 2) + '\n', {flag: 'wx'});
}
module.exports = { createManifest, PLATFORMS };
