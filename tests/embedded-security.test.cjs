const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
const bridge=fs.readFileSync('src/tauri-entry.ts','utf8');

test('Tauri view creation validates the local caller and origin',()=>{
 const handler=native.split('async fn open_view(')[1].split('#[tauri::command]')[0];
 assert.match(handler,/authorized\(&caller\)\?/);
 assert.match(handler,/valid_url\(&url, &kind\)\?/);
 assert.match(handler,/WebviewUrl::External\(address\)/);
 assert.match(handler,/profile_identifier\(profile_id\)/);
 assert.match(handler,/on_navigation\(move \|next\| next.origin\(\) == origin\)/);
 assert.match(handler,/NewWindowResponse::Deny/);
 assert.match(handler,/PermissionResponse::Deny/);
 assert.match(bridge,/invoke<void>\('open_view',\{url,kind:'foundry',foundryProfile\}\)/);
 assert.match(bridge,/invoke<void>\('open_view',\{url,kind:'codex'\}\)/);
});

test('Tauri session reset is scoped, validates the caller, and closes its temporary view',()=>{
 const handler=native.split('async fn clear_session(')[1].split('#[derive(')[0];
 assert.match(handler,/authorized\(&caller\)\?/);
 assert.match(handler,/scope != "codex" && scope != "foundry"/);
 assert.match(handler,/profile_identifier\(if scope == "foundry"/);
 assert.match(handler,/temporary.clear_all_browsing_data\(\)/);
 assert.match(handler,/temporary.close\(\)/);
 assert.ok(handler.indexOf('temporary.close()') < handler.indexOf('cleared?;'));
 assert.match(bridge,/invoke<void>\('clear_session',\{scope\}\)/);
});

test('each native command exposed by the UI has a local-caller guard',()=>{
 const commands=[...bridge.matchAll(/invoke(?:<[^>]+>)?\('([^']+)'/g)].map(m=>m[1]);
 const registered=native.split('tauri::generate_handler![')[1].split(']')[0].split(',').map(name=>name.trim()).filter(Boolean);
 const sources={discord_auth:fs.readFileSync('src-tauri/src/discord_auth.rs','utf8')};
 const names=registered.map(path=>path.split('::').at(-1));
 assert.deepEqual([...new Set(commands)].sort(),names.sort());
 for(const path of registered){
  const parts=path.split('::');
  assert.ok(parts.length===1||parts.length===2,path);
  const name=parts.at(-1),source=parts.length===1?native:sources[parts[0]];
  assert.ok(source,'Module de commande inconnu : '+path);
  const handler=source.split('fn '+name+'(')[1]?.split('#[tauri::command]')[0];
  assert.ok(handler,name);
  assert.match(handler,/authorized\(&caller\)\?/,name);
 }

});
