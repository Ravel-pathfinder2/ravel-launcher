const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const model={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/presenceModel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(model);
test('Discord presence is opt-in and only publishes a fixed local view category',()=>{
 assert.equal(model.readPresenceOptIn(null),false);
 assert.equal(model.readPresenceOptIn('false'),false);
 assert.equal(model.readPresenceOptIn('TRUE'),false);
 assert.equal(model.readPresenceOptIn('true'),true);
 assert.equal(model.presenceActivity(false,true,'table',true),null);
 assert.equal(model.presenceActivity(true,false,'table',true),null);
 assert.equal(model.presenceActivity(true,true,null,true),'launcher');
 assert.equal(model.presenceActivity(true,true,'table',false),'launcher');
 assert.equal(model.presenceActivity(true,true,'codex',true),'codex');
 assert.equal(model.presenceActivity(true,true,'table',true),'table');
});
test('native presence command has no free-text or account fields',()=>{
 const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
 const worker=fs.readFileSync('src-tauri/src/presence.rs','utf8');
 const bridge=fs.readFileSync('src/tauri-entry.ts','utf8');
 assert.match(native,/fn presence_sync\(caller: tauri::webview::Webview, state: State<'_, presence::PresenceState>, activity: Option<presence::PresenceActivity>, retry: bool\)/);
 assert.match(native,/authorized\(&caller\)\?;\s*state.request\(activity, retry\)/);
 assert.match(bridge,/invoke<PresenceStatus>\('presence_sync',\{activity,retry\}\)/);
 assert.match(worker,/client\.set_activity\(activity::Activity::new\(\).details\(kind.label\(\)\)\)/);
 assert.doesNotMatch(worker,/access_token|refresh_token|server_url|character_name/);
});
