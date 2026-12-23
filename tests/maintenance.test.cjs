const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const model={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/maintenanceModel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(model);
const fixture={id:'planned-test',kind:'maintenance',title:'Exemple',message:'Intervention de test',startsAt:'2026-12-22T09:00:00Z',endsAt:'2026-12-22T10:00:00Z',services:['ravel-2','codex']};
const feed=(...notices)=>JSON.stringify({version:1,notices});
test('repository feed is valid and an empty feed is not an error',()=>{
 assert.ok(Array.isArray(model.parseMaintenanceFeed(fs.readFileSync('announcements/maintenance.json','utf8'))));
 assert.deepEqual(model.parseMaintenanceFeed(feed()),[]);
});
test('strict UTC dates distinguish planned, active and expired maintenance',()=>{
 const [n]=model.parseMaintenanceFeed(feed(fixture));
 assert.equal(model.maintenancePhase(n,n.startsAt-1),'upcoming');
 assert.equal(model.maintenancePhase(n,n.startsAt),'active');
 assert.equal(model.maintenancePhase(n,n.endsAt),'expired');
 assert.deepEqual(model.visibleMaintenance([n],n.endsAt),[]);
 assert.deepEqual(model.visibleMaintenance([n],n.endsAt-1),[n]);
});
test('invalid or ambiguous feeds never become a valid empty feed',()=>{
 for(const bad of [
  'broken','{}','{"version":2,"notices":[]}',feed({...fixture,startsAt:'2026-02-31T09:00:00Z'}),
  feed({...fixture,startsAt:'2026-12-22T09:00:00+01:00'}),feed({...fixture,endsAt:fixture.startsAt}),
  feed({...fixture,services:['personal']}),feed({...fixture,services:['__proto__']}),
  feed({...fixture,services:[]}),feed({...fixture,services:['codex','codex']}),feed(fixture,fixture),
  feed({...fixture,title:'x'.repeat(101)}),feed({...fixture,message:'bad\nline'}),feed({...fixture,kind:'advertisement'}),
  ' '.repeat(33000),feed(...Array.from({length:21},(_,i)=>({...fixture,id:'n-'+i})))
 ])assert.throws(()=>model.parseMaintenanceFeed(bad),bad.slice(0,100));
});
test('notices are ordered chronologically without mutating input',()=>{
 const notices=model.parseMaintenanceFeed(feed(fixture,{...fixture,id:'earlier',startsAt:'2026-12-21T09:00:00Z'}));
 assert.deepEqual(model.visibleMaintenance(notices,0).map(n=>n.id),['earlier','planned-test']);
 assert.equal(notices[0].id,'planned-test');
});
test('maintenance uses bounded HTTPS to one fixed public source and a guarded command',()=>{
 const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
 const worker=fs.readFileSync('src-tauri/src/maintenance.rs','utf8');
 const bridge=fs.readFileSync('src/tauri-entry.ts','utf8');
 assert.match(native,/fn fetch_maintenance\(caller: tauri::webview::Webview, current: State<'_, CurrentView>\)/);
 assert.match(native,/authorized\(&caller\)\?;[\s\S]*?maintenance::fetch_feed\(\).await/);
 assert.match(worker,/https:\/\/raw\.githubusercontent\.com\/", env!\("RAVEL_REPOSITORY"\), "\/dev\/announcements\/maintenance\.json/);
 assert.match(worker,/\.https_only\(true\)/);
 assert.match(worker,/redirect\(reqwest::redirect::Policy::none\(\)\)/);
 assert.match(worker,/RESPONSE_LIMIT\.saturating_sub\(body\.len\(\)\)/);
 assert.match(bridge,/invoke<string>\('fetch_maintenance'\)/);
 assert.doesNotMatch(worker,/bearer_auth|\.cookie_store|\.post\(/);
});
