const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');

test('version lookup is a local native command with no URL parameter', () => {
  const app = read('src-tauri/src/main.rs');
  const bridge = read('src/tauri-entry.ts');
  assert.match(app, /async fn check_updates\(caller: tauri::webview::Webview, current: State<'_, CurrentView>\)/);
  assert.match(app, /async fn check_updates[\s\S]*?authorized\(&caller\)\?[\s\S]*?if playing[\s\S]*?release_check::check_for_update\(\)\.await/);
  assert.match(bridge, /checkUpdates:\(\)=>invoke<string\|null>\('check_updates'\)/);
  const native = read('src-tauri/src/release_check.rs');
  assert.match(native, /https:\/\/api\.github\.com\/repos\/Saurusius\/ravel-launcher\/releases\?per_page=30/);
  assert.match(native, /redirect\(reqwest::redirect::Policy::none\(\)\)/);
  assert.match(native, /RESPONSE_LIMIT\.saturating_sub\(body\.len\(\)\)/);
  assert.match(native, /env!\("CARGO_PKG_VERSION"\)/);
});

test('settings expose only manually triggered check and fixed official release page', () => {
  const app = read('src/main.tsx');
  const ui = read('src/UpdatePanel.tsx');
  assert.match(app, /<UpdatePanel checkUpdates=\{window\.ravel\.checkUpdates\} openReleasePage=\{openResource\}\/>/);
  assert.match(ui, /onClick=\{\(\) => void check\(\)\}/);
  assert.match(ui, /onClick=\{\(\) => void openReleases\(\)\}/);
  assert.match(ui, /const RELEASE_PAGE = 'https:\/\/github\.com\/Saurusius\/ravel-launcher\/releases'/);
  assert.match(ui, /await openReleasePage\(RELEASE_PAGE\)/);
  assert.doesNotMatch(ui, /useEffect|setInterval|fetch\(|downloadAndInstall|relaunch\(/);
});
