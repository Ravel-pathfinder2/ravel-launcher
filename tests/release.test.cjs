const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');

test('both Windows pipelines use the same verified Tauri package script',()=>{
 const script=read('scripts/package-tauri-win.ps1');
 assert.match(script,/Ravel-Launcher-Tauri-\$version-windows-x64\.zip/);
 assert.match(script,/Ravel-Launcher\.exe/);
 assert.match(script,/Expand-Archive/);
 assert.match(script,/Get-FileHash/);
 assert.match(script,/\$zip\.sha256/);
 for(const f of ['tauri-prototype.yml','windows-portable.yml']){
  const y=read('.github/workflows/'+f);
  assert.match(y,/\.\/scripts\/build-installer-win\.ps1/);
  assert.match(y,/release\/Ravel-Launcher-Tauri-\*-windows-x64\.zip\.sha256/);
 }
});

test('release drafts use verified matching tags and checksums, never upload over existing releases',()=>{
 const y=read('.github/workflows/windows-portable.yml');
 assert.match(y,/Tag must match package version/);
 assert.match(y,/git merge-base --is-ancestor HEAD origin\/main/);
 assert.match(y,/Tag must point to a commit on main/);
 assert.match(y,/cargo test --release/);
 assert.match(y,/sha256sum -c/);
 assert.match(y,/--verify-tag --draft/);
 assert.match(y,/--prerelease --latest=false/);
 assert.match(y,/gh release create/);
 assert.doesNotMatch(y,/gh release (?:upload|delete|edit)|--clobber/);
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

test('release packages both formats from the same x64 build and verifies both checksums',()=>{
 const script=read('scripts/build-installer-win.ps1');
 const portable=read('scripts/package-tauri-win.ps1');
 const workflow=read('.github/workflows/windows-portable.yml');
 assert.match(script,/\$cliVersion = '2\.13\.1'/);
 assert.match(script,/x86_64-pc-windows-msvc/);
 assert.match(script,/--bundles nsis --target \$target/);
 assert.match(script,/package-tauri-win\.ps1'\) -ExecutablePath/);
 assert.match(portable,/param\(\[string\]\$ExecutablePath\)/);
 assert.match(script,/Get-FileHash/);
 assert.match(workflow,/release\/Ravel-Launcher-Tauri-\*-windows-x64-setup\.exe\.sha256/);
 assert.match(workflow,/sha256sum -c "\$zip\.sha256" && sha256sum -c "\$setup\.sha256"/);
 assert.match(workflow,/"release\/\$setup" "release\/\$setup\.sha256"/);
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
