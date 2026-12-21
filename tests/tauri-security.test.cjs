const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
const cap=JSON.parse(fs.readFileSync('src-tauri/capabilities/main.json','utf8'));
const conf=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json','utf8'));
test('remote webviews cannot receive local app capabilities',()=>{
 assert.deepEqual(cap.webviews,['main']);
 assert.equal(cap.remote,undefined);
 assert.match(native,/on_navigation\(/);
 assert.match(native,/on_new_window\(/);
 assert.match(native,/NewWindowResponse::Deny/);
 assert.match(native,/PermissionResponse::Deny/);
 assert.match(native,/caller.label\(\) != "main"/);
 assert.match(native,/authorized\(&caller\)/);
});
test('Codex and Foundry have different WebView2 profiles',()=>{
 assert.match(native,/profile_identifier\(profile\(&kind\)\)/);
 assert.match(native,/\[11; 16\]/);
 assert.match(native,/\[22; 16\]/);
});
test('Tauri packages React rather than the old static placeholder',()=>{
 assert.equal(conf.build.frontendDist,'../tauri-dist');
 assert.equal(conf.app.windows[0].url,'tauri.html');
 assert.match(fs.readFileSync('tauri.html','utf8'),/src\/tauri-entry\.ts/);
});
