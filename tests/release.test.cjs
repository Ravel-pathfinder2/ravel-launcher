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
  assert.match(y,/\.\/scripts\/package-tauri-win\.ps1/);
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
