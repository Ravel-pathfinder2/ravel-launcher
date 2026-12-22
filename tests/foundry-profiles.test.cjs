const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src-tauri/src/foundry-login.js','utf8');
const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
const app=fs.readFileSync('src/main.tsx','utf8');
const origin='https://play2.ravel.pathfinder2.fr';

function scenario({url=origin+'/join',options=[{value:'id1',textContent:'Test joueur'}],identifier='Test joueur',key='test-"\\key',action=null,method='post',existing='',formCount=1,delayed=false,disabled=false}={}){
 let clicks=0,stopped=false,interval,prevented=false,listener;
 const location=new URL(url);
 const visible={getClientRects:()=>[{}],matches:()=>false,disabled:false,dispatchEvent(){}};
 const form={method,getAttribute:name=>name==='action'?action:null,addEventListener:(name,fn)=>{listener=fn},removeEventListener:()=>{listener=undefined}};
 const user={...visible,form,options:options.map(o=>({matches:()=>false,disabled:false,...o})),value:''};
 const password={...visible,form,value:existing};
 const button={...visible,form,disabled,getAttribute:()=>null,click(){clicks++;listener?.({preventDefault(){prevented=true}})}};
 form.querySelectorAll=selector=>selector.startsWith('select')?[user]:selector.startsWith('input[name')?[password]:[button];
 const document={forms:delayed?[]:Array(formCount).fill(form),activeElement:null};
 const window={addEventListener(){}};window.top=window;
 const context={window,location,document,URL,Event:class {},Date,setInterval:fn=>{interval=fn;return 1},clearInterval:()=>{stopped=true}};
 vm.runInNewContext('('+source+')',context)({identifier,key},origin);
 return {get clicks(){return clicks},get stopped(){return stopped},get prevented(){return prevented},user,password,load(){document.forms=[form];interval?.()},tick(){interval?.()}};
}
test('exact username or user id fills and submits once, even with special characters',()=>{
 for(const identifier of ['Test joueur','id1']){
  const flow=scenario({identifier});
  assert.equal(flow.user.value,'id1');assert.equal(flow.password.value,'test-"\\key');
  assert.equal(flow.clicks,1);flow.tick();assert.equal(flow.clicks,1);
 }
});
test('allows an asynchronously rendered join form',()=>{const f=scenario({delayed:true});assert.equal(f.clicks,0);f.load();assert.equal(f.clicks,1)});
test('never sends credentials on unexpected pages, origins or actions',()=>{
 for(const values of [{url:'http://play2.ravel.pathfinder2.fr/join'},{url:'https://play3.ravel.pathfinder2.fr/join'},{url:origin+'/game'},{url:origin+'/join?next=1'},{action:'https://example.org/join'},{action:'/setup'}]){
  const f=scenario(values);assert.equal(f.password.value,'');assert.equal(f.clicks,0);
 }
});
test('leaves unavailable, ambiguous and manually entered accounts alone',()=>{
 for(const values of [{identifier:'Other'},{formCount:2},{options:[{value:'id1',textContent:'Test joueur',disabled:true}]},{options:[{value:'id1',textContent:'Test joueur'},{value:'id2',textContent:'Test joueur'}]}]){
  const f=scenario(values);assert.equal(f.password.value,'');assert.equal(f.clicks,0);
 }
 const f=scenario({existing:'manual'});assert.equal(f.password.value,'manual');assert.equal(f.clicks,0);
});
test('prevents native GET of a credential-bearing form and never clicks a disabled button',()=>{
 const f=scenario({method:'get'});assert.equal(f.clicks,1);assert.equal(f.prevented,true);
 assert.equal(scenario({disabled:true}).clicks,0);
});
test('native vault and retained views are scoped by role and server',()=>{
 assert.match(native,/foundry-access-\{role\}-\{server\}/);
 assert.match(native,/official_foundry_server\(&address\)\.is_some\(\)/);
 assert.match(native,/previous_url == canonical && previous_profile == game_profile/);
 assert.match(native,/previous_profile != game_profile/);
 assert.match(native,/pending\.take\(\)/);
 assert.match(native,/\.join\("foundry-profiles"\)\.join\(&game_profile\)\)\.incognito\(true\)/);
 assert.match(app,/foundryRetained&&\!\(await closeRetainedTable\(\)\)/);
 assert.match(app,/window\.ravel\.openServer\(s\.url,foundryProfile\)/);
});
