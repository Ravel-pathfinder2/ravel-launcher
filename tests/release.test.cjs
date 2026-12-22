const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');

test('all Windows formats share one verified Tauri binary',()=>{
 const script=read('scripts/package-tauri-win.ps1');
 assert.match(script,/Ravel-Launcher-Tauri-\$version-windows-x64\.zip/);
 assert.match(script,/Ravel-Launcher-Tauri-\$version-windows-x64\.exe/);
 assert.match(script,/Ravel-Launcher\.exe/);
 assert.match(script,/Expand-Archive/);
 assert.match(script,/Get-FileHash/);
 assert.match(script,/\$zip\.sha256/);
 assert.match(script,/\$direct\.sha256/);
 const y=read('.github/workflows/tauri-prototype.yml');
 assert.match(y,/\.\/scripts\/build-installer-win\.ps1/);
 for(const ext of ['exe','zip','setup.exe']){
  const name=ext==='setup.exe'?'windows-x64-setup.exe':'windows-x64.'+ext;
  assert.ok(y.includes('Ravel-Launcher-Tauri-*-'+name+'.sha256'));
 }
});

test('release drafts use verified matching tags and checksums, never upload over existing releases',()=>{
 const y=read('.github/workflows/windows-portable.yml');
 assert.match(y,/Tag must match package version/);
 assert.match(y,/git merge-base --is-ancestor HEAD origin\/main/);
 assert.match(y,/Tag must point to a commit on main/);
 assert.match(y,/uses: \.\/\.github\/workflows\/tauri-prototype\.yml/);
 assert.match(y,/upload_windows_artifact: true/);
 assert.match(y,/upload_distribution: false/);
 assert.match(y,/name: Ravel-Launcher-Tauri-Windows-x64/);
 assert.doesNotMatch(y,/pattern: Ravel-Launcher-Tauri-/);
 assert.match(y,/sha256sum -c --strict/);
 assert.match(y,/--verify-tag --draft/);
 assert.match(y,/--prerelease --latest=false/);
 assert.match(y,/gh release create/);
 assert.doesNotMatch(y,/gh release (?:upload|delete|edit)|--clobber/);
 for(const suffix of ['windows-x64.exe','windows-x64-setup.exe','windows-x64.zip']){
  assert.ok(y.includes('"$prefix-'+suffix+'"'));
 }
 assert.doesNotMatch(y,/macos-|linux-|\.app\.tar\.gz/);
 assert.match(y,/find release -maxdepth 1 -type f \| wc -l/);
});

test('NSIS config is opt-in and keeps unsigned updates disabled',()=>{
 const base=JSON.parse(read('src-tauri/tauri.conf.json'));
 const setup=JSON.parse(read('src-tauri/tauri.installer.conf.json'));
 assert.equal(base.bundle.active,false);
 assert.deepEqual(Object.keys(setup),['bundle']);
 assert.equal(setup.bundle.active,true);
 assert.deepEqual(setup.bundle.targets,['nsis']);
 assert.equal(setup.bundle.createUpdaterArtifacts,false);
 assert.equal(setup.bundle.windows.allowDowngrades,false);
 assert.equal(setup.bundle.windows.nsis.installMode,'currentUser');
 assert.deepEqual(setup.bundle.windows.nsis.languages,['French','English']);
 assert.equal(setup.bundle.windows.webviewInstallMode.type,'downloadBootstrapper');
});

test('Windows setup and portable packages use the same explicitly targeted x64 build',()=>{
 const script=read('scripts/build-installer-win.ps1');
 const portable=read('scripts/package-tauri-win.ps1');
 assert.match(script,/\$cliVersion = '2\.13\.1'/);
 assert.match(script,/x86_64-pc-windows-msvc/);
 assert.match(script,/--bundles nsis --target \$target/);
 assert.match(script,/package-tauri-win\.ps1'\) -ExecutablePath/);
 assert.match(portable,/param\(\[string\]\$ExecutablePath\)/);
 assert.match(script,/Get-FileHash/);
});

test('native packages are opt-in, architecture-specific and verified',()=>{
 const base=JSON.parse(read('src-tauri/tauri.conf.json'));
 const unix=JSON.parse(read('src-tauri/tauri.unix-bundle.conf.json'));
 const script=read('scripts/package-tauri-unix.sh');
 assert.equal(base.bundle.active,false);
 assert.deepEqual(Object.keys(unix),['bundle']);
 assert.equal(unix.bundle.active,true);
 assert.equal(unix.bundle.createUpdaterArtifacts,false);
 assert.match(script,/--bundles "\$bundle" --target "\$target"/);
 assert.match(script,/hdiutil verify/);
 assert.match(script,/sha256sum -c/);
 assert.match(script,/file "\$binary"/);
 for(const target of ['aarch64-apple-darwin','x86_64-apple-darwin','x86_64-unknown-linux-gnu']){
  assert.ok(script.includes(target));
 }
 const y=read('.github/workflows/tauri-prototype.yml');
 assert.match(y,/cargo test --release/);
 assert.match(y,/ubuntu-22\.04/);
 assert.match(y,/macos-15-intel/);
 assert.match(y,/workflow_call:/);
 assert.match(y,/branches: \[dev\]/);
 assert.match(y,/github\.event_name == 'push' && github\.ref == 'refs\/heads\/dev'/);
 assert.match(y,/retention-days: 1/);
 assert.match(y,/100MB/);
 assert.match(y,/209715200/);
});

test('release metadata matches the package, npm lock, Rust and Tauri versions',()=>{
 const pkg=JSON.parse(read('package.json'));
 const lock=JSON.parse(read('package-lock.json'));
 const native=JSON.parse(read('src-tauri/tauri.conf.json'));
 const manifest=read('src-tauri/Cargo.toml');
 const rust=manifest.split(/^\[package\]\r?\n/m)[1]?.split(/^\[/m)[0];
 // Read the root Rust package version; dependency versions are unrelated.
 assert.ok(rust,'Cargo package section missing');
 assert.equal(lock.version,pkg.version);
 assert.equal(lock.packages[''].version,pkg.version);
 assert.equal(native.version,pkg.version);
 assert.equal(rust.match(/^version\s*=\s*"([^"]+)"/m)?.[1],pkg.version);
 const notes=read('docs/releases/v'+pkg.version+'.md');
 assert.ok(notes.includes(pkg.version));
});


test('optional Unix validation cross-compiles ARM64 without weakening the native distribution gate',()=>{
 const y=read('.github/workflows/tauri-prototype.yml');
 const release=read('.github/workflows/windows-portable.yml');
 assert.ok(y.includes("inputs.upload_distribution != true && 'macos-15-intel' || 'macos-26'"));
 assert.ok(y.includes("inputs.upload_distribution != true && 'cross' || 'native'"));
 assert.match(y,/Cross-compile ARM64 executable and tests \(no execution\)\s+if: matrix.mode == 'cross'/);
 assert.match(y,/cargo test --release --no-run --manifest-path src-tauri\/Cargo.toml --target aarch64-apple-darwin/);
 assert.match(y,/cargo build --release --manifest-path src-tauri\/Cargo.toml --target aarch64-apple-darwin/);
 assert.match(y,/Verify native Apple Silicon host\s+if: matrix.mode == 'native' && matrix.target == 'aarch64-apple-darwin'/);
 assert.match(y,/Run native Rust tests\s+if: matrix.mode == 'native'\s+run: cargo test --release --manifest-path/);
 assert.match(y,/Build native DMG or AppImage\s+if: matrix.mode == 'native'/);
 assert.match(y,/uses: actions\/upload-artifact@v4\s+if: matrix.mode == 'native'/);
 assert.doesNotMatch(y,/continue-on-error|\|\| true/);
 assert.match(release,/upload_windows_artifact: true/);
 assert.match(release,/upload_distribution: false/);
 assert.match(release,/needs: \[validate, package\]/);
 assert.doesNotMatch(release,/macos-arm64\.dmg/);
});

test('Windows is always validated in development; Unix runners require explicit opt-in',()=>{
 const y=read('.github/workflows/tauri-prototype.yml');
 const windows=y.split(/\r?\n  windows:\r?\n/)[1].split(/\r?\n  unix:\r?\n/)[0];
 const unix=y.split(/\r?\n  unix:\r?\n/)[1];
 assert.match(windows,/if: \$\{\{ toJSON\(github\.event\.repository\.private\) == 'false' \}\}/);
 assert.match(windows,/runs-on: windows-latest/);
 assert.match(windows,/run: npm test/);
 assert.match(windows,/run: npm run tauri:ui/);
 assert.match(windows,/run: cargo test --release --manifest-path src-tauri\/Cargo.toml --target x86_64-pc-windows-msvc/);
 assert.match(windows,/run: \.\/scripts\/build-installer-win\.ps1/);
 assert.match(y,/workflow_call:\s+inputs:\s+upload_windows_artifact:\s+type: boolean\s+default: false/);
 assert.match(windows,/if: \(github\.event_name == 'push' && github\.ref == 'refs\/heads\/dev'\) \|\| \(\(github\.event_name == 'workflow_dispatch' \|\| \(github\.event_name == 'push' && startsWith\(github\.ref, 'refs\/tags\/v'\)\)\) && \(inputs\.upload_distribution == true \|\| inputs\.upload_windows_artifact == true\)\)/);
 assert.match(y,/validate_unix:\s+description: [^\n]+\s+type: boolean\s+default: false/);
 assert.match(unix,/if: \$\{\{ toJSON\(github\.event\.repository\.private\) == 'false' && \(inputs\.upload_distribution == true \|\| \(github\.event_name == 'workflow_dispatch' && inputs\.validate_unix == true\)\) \}\}[\s\S]*?strategy:/);
 assert.doesNotMatch(y,/continue-on-error/);
});

test('signed updater artifacts are generated only by the validated tag packaging path',()=>{
 const release=read('.github/workflows/windows-portable.yml');
 const native=read('.github/workflows/tauri-prototype.yml');
 assert.match(release,/sign_updates: \$\{\{ needs\.validate\.outputs\.sign_updates == 'true' \}\}/);
 assert.match(release,/node scripts\/create-update-manifest\.cjs release/);
 assert.match(release,/release\/latest\.json/);
 assert.match(release,/elif \[\[ "\$version" != \*-\* \]\]; then\s+echo 'Stable Windows release requires a configured updater public key'\s+exit 1/);
 assert.match(release,/release\/\$prefix-windows-x64-setup\.exe\.sig/);
 assert.match(native,/inputs\.sign_updates == true && startsWith\(github\.ref, 'refs\/tags\/v'\)/);
 assert.equal(JSON.parse(read('src-tauri/tauri.updater.conf.json')).bundle.createUpdaterArtifacts,true);
});

test('Unix packaging always supplies a non-empty configuration array (macOS Bash 3.2 nounset)',()=>{
 const script=read('scripts/package-tauri-unix.sh');
 assert.match(script,/config_args=\(--config src-tauri\/tauri\.unix-bundle\.conf\.json\)/);
 assert.match(script,/config_args\+=\(--config src-tauri\/tauri\.updater\.conf\.json\)/);
 assert.match(script,/"\$\{config_args\[@\]\}" --bundles "\$bundle" --target "\$target"/);
 assert.doesNotMatch(script,/extra_config=\(\)/);
});
