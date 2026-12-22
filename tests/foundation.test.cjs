const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const conf=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json','utf8'));

test('Tauri is the sole supported desktop runtime',()=>{
 for(const oldPath of ['electron','index.html','vite.config.ts','tsconfig.electron.json']) assert.equal(fs.existsSync(oldPath),false,oldPath);
 for(const deps of [pkg.dependencies,pkg.devDependencies]) {
  assert.ok(deps);
  assert.ok(Object.keys(deps).every(name=>!name.toLowerCase().includes('electron')));
 }
 const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
 assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies);
 assert.deepEqual(lock.packages[''].devDependencies,pkg.devDependencies);
 assert.ok(Object.keys(lock.packages).every(name=>!name.toLowerCase().includes('electron')));
 assert.ok(pkg.devDependencies['@tauri-apps/api']);
 assert.equal(pkg.main,undefined);
 assert.equal(pkg.build,undefined);
 assert.ok(Object.keys(pkg.scripts).every(name=>!name.includes('legacy')));
 assert.equal(pkg.scripts.start,'npm run tauri:start');
 assert.match(pkg.scripts['tauri:build'],/cargo build --release/);
 assert.equal(conf.app.windows[0].url,'tauri.html');
 assert.match(fs.readFileSync('src/tauri-entry.ts','utf8'),/@tauri-apps\/api\/core/);
 assert.match(fs.readFileSync('src/tauri-entry.ts','utf8'),/import\('\.\/main'\)/);
});

test('local Tauri interface retains its restrictive CSP',()=>{
 const csp=conf.app.security.csp;
 for(const rule of ["default-src 'self'","script-src 'self'","object-src 'none'","base-uri 'none'"]) assert.ok(csp.includes(rule),rule);
 assert.doesNotMatch(csp,/unsafe-inline|unsafe-eval/);
});

test('hosted CI and package jobs fail closed while the repository is private',()=>{
 const guard="if: ${{ toJSON(github.event.repository.private) == 'false'";
 for(const [file,count] of [['ci.yml',1],['tauri-prototype.yml',2],['windows-portable.yml',2]]){
  const source=fs.readFileSync('.github/workflows/'+file,'utf8');
  assert.equal(source.split(guard).length-1,count,file);
  assert.doesNotMatch(source,/rust-cache|actions\/cache/);
  assert.match(source,/persist-credentials: false/);
 }
 const native=fs.readFileSync('.github/workflows/tauri-prototype.yml','utf8');
 const release=fs.readFileSync('.github/workflows/windows-portable.yml','utf8');
 // Both the dev and release packages use the same guarded native workflow.
 assert.match(release,/package:\s+needs: validate\s+uses: \.\/\.github\/workflows\/tauri-prototype\.yml\s+with:\s+upload_windows_artifact: true\s+upload_distribution: false/);
 assert.doesNotMatch(release,/actions\/upload-artifact/);
 assert.equal((native.match(/retention-days: 1\b/g)||[]).length,2);
 assert.match(native,/100MB/);
 assert.match(native,/209715200/);
});

test('PR native builds never create paid-storage artifacts; manual upload is opt-in',()=>{
 const source=fs.readFileSync('.github/workflows/tauri-prototype.yml','utf8');
 for(const name of ['upload_windows_artifact','upload_distribution']){
  const inputs=[...source.matchAll(new RegExp(name+':\\s*\\r?\\n(?:[^\\n]*\\n)*?\\s*default: (true|false)','g'))];
  assert.equal(inputs.length,2,name);
  for(const match of inputs) assert.equal(match[1],'false',name);
 }
 const guards=[...source.matchAll(/uses: actions\/upload-artifact@v4\s+if: ([^\r\n]+)/g)].map(m=>m[1]);
 const dev="(github.event_name == 'push' && github.ref == 'refs/heads/dev')";
 const requestedEvent="(github.event_name == 'workflow_dispatch' || (github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')))";
 const windows="("+requestedEvent+" && (inputs.upload_distribution == true || inputs.upload_windows_artifact == true))";
 const unix="("+requestedEvent+" && inputs.upload_distribution == true)";
 // Both upload inputs default to false, and neither can upload during pull_request events.
 // Windows-only release calls cannot upload Unix packages.
 assert.deepEqual(guards,[dev+' || '+windows,"matrix.mode == 'native' && "+unix]);
});
