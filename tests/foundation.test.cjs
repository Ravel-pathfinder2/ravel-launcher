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
  if(file!=='ci.yml') {
   assert.match(source,/retention-days: 1/);
   assert.match(source,/100MB/);
  }
  assert.doesNotMatch(source,/rust-cache|actions\/cache/);
  assert.match(source,/persist-credentials: false/);
 }
});

test('PR native builds never create paid-storage artifacts; manual upload is opt-in',()=>{
 const source=fs.readFileSync('.github/workflows/tauri-prototype.yml','utf8');
 assert.match(source,/upload_windows_artifact:[\s\S]*?default: false/);
 assert.match(source,/uses: actions\/upload-artifact@v4\s+if: github\.event_name == 'workflow_dispatch' && inputs\.upload_windows_artifact == true/);
});
