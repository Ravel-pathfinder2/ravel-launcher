const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createManifest, PLATFORMS} = require('../scripts/create-update-manifest.cjs');
const { CANONICAL_REPOSITORY, TRANSITION_REPOSITORY } = require('../scripts/repository.cjs');
const read = p => fs.readFileSync(p, 'utf8');

test('version lookup is native and accepts no URL from the UI', () => {
  const app = read('src-tauri/src/main.rs');
  const bridge = read('src/tauri-entry.ts');
  assert.match(app, /async fn check_updates\(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>\)/);
  assert.match(app, /async fn check_updates[\s\S]*?authorized\(&caller\)\?[\s\S]*?if playing[\s\S]*?release_check::check_for_update\(\)\.await/);
  assert.match(bridge, /checkUpdates:\(\)=>invoke<UpdateOffer\|null>\('check_updates'\)/);
  const native = read('src-tauri/src/release_check.rs');
  assert.match(native, /https:\/\/api\.github\.com\/repos\/", env!\("RAVEL_REPOSITORY"\), "\/releases\?per_page=30/);
  assert.match(native, /redirect\(reqwest::redirect::Policy::none\(\)\)/);
  assert.match(native, /RESPONSE_LIMIT\.saturating_sub\(body\.len\(\)\)/);
  assert.match(native, /env!\("CARGO_PKG_VERSION"\)/);
});

test('portal checks automatically, never installs without a click and confirmation', () => {
  const app = read('src/main.tsx');
  const ui = read('src/UpdatePanel.tsx');
  assert.match(app, /useLauncherUpdate\(welcome==='portal'&&!showIntro&&!game,window\.ravel\.checkUpdates,window\.ravel\.installUpdate\)/);
  assert.match(app, /<UpdatePanel update=\{update\} openReleasePage=\{openResource\}\/>/);
  assert.match(ui, /CHECK_INTERVAL = 6 \* 60 \* 60 \* 1000/);
  assert.match(ui, /document\.visibilityState === 'visible'/);
  assert.match(ui, /window\.clearInterval\(timer\)/);
  assert.match(ui, /onClick=\{\(\) => void install\(\)\}/);
  assert.match(ui, /window\.confirm\([\s\S]*?await installUpdate\(state\.offer\.version\)/);
  assert.match(ui, /onClick=\{\(\) => void openReleases\(\)\}/);
  assert.match(ui, /const RELEASE_PAGE = `https:\/\/github\.com\/\$\{__RAVEL_REPOSITORY__\}\/releases`/);
  assert.match(ui, /await openReleasePage\(RELEASE_PAGE\)/);
  assert.doesNotMatch(ui, /fetch\(|downloadAndInstall|relaunch\(/);
});

test('native updater is version-bound and cannot interrupt any integrated session', () => {
  const app = read('src-tauri/src/main.rs');
  const handler = app.split('async fn install_update(')[1].split('#[tauri::command]')[0];
  assert.match(handler, /authorized\(&caller\)\?/);
  assert.match(handler, /gate\.acquire\(\)\?/);
  assert.match(handler, /current\.0\.lock\(\)[\s\S]*?\.is_some\(\)/);
  for (const command of ['open_view', 'clear_session']) {
    assert.match(app.split('async fn '+command+'(')[1].split('#[tauri::command]')[0], /gate\.acquire\(\)\?/);
  }
  const native = read('src-tauri/src/signed_update.rs');
  assert.match(native, /if !configured\(\)/);
  assert.match(native, /remote\.version == expected/);
  assert.match(native, /update\.download_url != asset/);
  assert.match(native, /download_and_install/);
  assert.match(native, /check_for_update\(\)\.await\?\.as_deref\(\) != Some\(version\.as_str\(\)\)/);
  assert.match(native, /uninstall\.exe/);
  const config = JSON.parse(read('src-tauri/tauri.conf.json'));
  assert.equal(config.plugins.updater.requireSignedVersion, true);
  // A production public key is safe to embed; never accept an empty or private key.
  const key = Buffer.from(config.plugins.updater.pubkey, 'base64').toString('utf8').trim().split(/\r?\n/);
  assert.match(key[0], /^untrusted comment: minisign public key: [0-9A-F]{16}$/);
  assert.equal(key.length, 2);
  const bytes = Buffer.from(key[1], 'base64');
  assert.equal(bytes.length, 42);
  assert.equal(bytes.subarray(0, 2).toString('ascii'), 'Ed');
  assert.equal(Buffer.from(bytes.subarray(2, 10)).reverse().toString('hex').toUpperCase(), key[0].split(': ').at(-1));
  assert.deepEqual(config.plugins.updater.endpoints, []);
  assert.doesNotMatch(read('src-tauri/capabilities/main.json'), /updater:/);
});

test('manifest uses only the Windows x64 NSIS asset and refuses missing or mismatched signatures', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ravel-update-'));
  const version = '0.3.0-alpha.3';
  const fixture = v => Buffer.from('untrusted comment: fixture\nFAKE\ntrusted comment: timestamp:0\tfile:fixture\tversion:' + v + '\nFAKE').toString('base64');
  try {
    assert.throws(() => createManifest(dir, version));
    for (const suffix of Object.values(PLATFORMS)) {
      const file = path.join(dir, 'Ravel-Launcher-Tauri-' + version + '-' + suffix);
      fs.writeFileSync(file, 'fixture');
      fs.writeFileSync(file + '.sig', fixture(version));
    }
    const manifest = createManifest(dir, version, CANONICAL_REPOSITORY);
    assert.equal(manifest.version, version);
    assert.deepEqual(Object.keys(PLATFORMS), ['windows-x86_64']);
    assert.deepEqual(Object.keys(manifest.platforms), ['windows-x86_64']);
    assert.equal(manifest.platforms['windows-x86_64'].url, 'https://github.com/' + CANONICAL_REPOSITORY + '/releases/download/v' + version + '/Ravel-Launcher-Tauri-' + version + '-windows-x64-setup.exe');
    const transition = createManifest(dir, version, TRANSITION_REPOSITORY);
    assert.equal(transition.platforms['windows-x86_64'].url, 'https://github.com/' + TRANSITION_REPOSITORY + '/releases/download/v' + version + '/Ravel-Launcher-Tauri-' + version + '-windows-x64-setup.exe');
    const asset = path.join(dir, 'Ravel-Launcher-Tauri-' + version + '-windows-x64-setup.exe');
    fs.unlinkSync(asset + '.sig');
    assert.throws(() => createManifest(dir, version));
    fs.writeFileSync(asset + '.sig', fixture('0.1.0'));
    assert.throws(() => createManifest(dir, version), /Missing matching version/);
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});
