const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const exportsForTest={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/resources.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(exportsForTest);
const {normalizeResourceUrl,officialResources,sanitizeResourcePrefs,orderedResources,moveResource}=exportsForTest;
const official=officialResources('https://www.ravel.pathfinder2.fr/codex/');
test('six official resources with configured Codex link',()=>{
 assert.deepEqual(official.map(r=>r.id),['codex','ravel-fandom','pathfinderwiki','aon','pathbuilder','demiplane']);
 assert.equal(official[1].url,'https://ravel.fandom.com/fr/wiki/Wiki_Ravel');
 assert.equal(officialResources('https://example.org/codex')[0].url,'https://example.org/codex');
 assert.ok(official.every(r=>normalizeResourceUrl(r.url)));
});
test('only HTTPS URLs without credentials, whitespace or control characters are accepted',()=>{
 for(const bad of ['file:///tmp/x','javascript:alert(1)','mailto:test@example.org','http://example.org','https://user:pass@example.org/','https://exam\nple.org','https://example.org/a b','https://example.org/'+ 'a'.repeat(2048)]) assert.equal(normalizeResourceUrl(bad),null,bad);
 assert.equal(normalizeResourceUrl(' https://example.org/#section '),'https://example.org/#section');
});
test('sanitizes personal resources, pins and order without replacing catalog entries',()=>{
 const prefs=sanitizeResourcePrefs({custom:[
  {id:'custom-1',name:' My tool ',url:'https://example.org/',group:'ravel',mark:'fake'},
  {id:'custom-2',name:'Duplicate',url:'https://example.org'},
  {id:'custom-3',name:'Official',url:official[0].url},
  {id:'codex',name:'Override',url:'https://other.example.org/'},
  {id:'custom-4',name:'Unsafe',url:'javascript:alert(1)'},
 ],order:['custom-1','aon','custom-1','missing'],pinned:['custom-1','aon','aon','missing']},official);
 assert.equal(prefs.custom.length,1);
 assert.equal(prefs.custom[0].name,'My tool');
 assert.equal(prefs.custom[0].group,'personal');
 assert.deepEqual(prefs.pinned,['custom-1','aon']);
 assert.equal(orderedResources(prefs,official).length,7);
 assert.deepEqual(prefs.order.slice(0,2),['custom-1','aon']);
 assert.equal(orderedResources({custom:[],order:[],pinned:[]},official).length,6);
});
test('reordering is immutable and invalid IDs cannot create entries',()=>{
 const order=['a','b','c'];
 assert.deepEqual(moveResource(order,'a','c'),['b','c','a']);
 assert.deepEqual(moveResource(order,'c','a'),['c','a','b']);
 assert.deepEqual(moveResource(order,'missing','a'),order);
 assert.deepEqual(order,['a','b','c']);
});
test('the external opener is gated to the local UI and HTTPS',()=>{
 const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
 const validate=native.split('fn valid_resource_url')[1].split('#[tauri::command]')[0];
 const handler=native.split('async fn open_resource')[1].split('fn close_current')[0];
 assert.match(validate,/parsed\.scheme\(\) != "https"/);
 assert.match(validate,/parsed\.username\(\)/);
 assert.match(handler,/authorized\(&caller\)\?/);
 assert.match(handler,/valid_resource_url\(&url\)\?/);
 assert.match(handler,/open::that\(address\.as_str\(\)\)/);
 assert.match(fs.readFileSync('src/tauri-entry.ts','utf8'),/invoke<void>\('open_resource'/);
});
test('game toolbar contains all six official resources in configured order, not personal links',()=>{
 const {gameResources,resourceIconPath}=exportsForTest;
 const prefs={custom:[{id:'custom-1',name:'Personal',url:'https://example.org/'}],order:['custom-1','aon','codex'],pinned:['custom-1']};
 const links=gameResources(prefs,official);
 assert.equal(links.length,6);
 assert.deepEqual(links.slice(0,2).map(r=>r.id),['aon','codex']);
 const icons={"codex":"codex.png","ravel-fandom":"ravel-fandom.png","pathfinderwiki":"pathfinderwiki.png","aon":"aon.png","pathbuilder":"pathbuilder.png","demiplane":"demiplane-icon.png"};
 for(const link of links){
  const icon=resourceIconPath(link);
  assert.equal(icon,'./'+icons[link.id]);
  const data=fs.readFileSync('public/'+icon.slice(2));
  assert.deepEqual([...data.subarray(0,8)],[137,80,78,71,13,10,26,10],icon+' must be PNG');
  assert.equal(data.readUInt32BE(16),128,icon+' width');
  assert.equal(data.readUInt32BE(20),128,icon+' height');
  assert.ok(data.length<100*1024,icon+' must be lightweight');
  assert.ok(link.mark.trim(),icon+' must have a fallback');
 }
 assert.equal(resourceIconPath({id:'aon',group:'personal'}),undefined);
});
test('in-game resource shortcut invokes external opener separately from game navigation',()=>{
 const app=fs.readFileSync('src/main.tsx','utf8');
 const component=fs.readFileSync('src/ResourceHub.tsx','utf8');
 assert.match(app,/!game\.codex&&<GameResourceShortcuts[^>]+onOpen=\{openGameResource\}/);
 const handler=app.split('async function openGameResource')[1].split('\n function saveCodex')[0];
 assert.match(handler,/await openResource\(url\)/);
 assert.doesNotMatch(handler,/closeServer|startGame|reloadServer|setGameError/);
 assert.match(component,/onClick=\{\(\) => void onOpen\(resource\.url\)\}/);
});

test('all resource surfaces use the same local icon with a monogram fallback',()=>{
 const component=fs.readFileSync('src/ResourceHub.tsx','utf8');
 const style=fs.readFileSync('src/style.css','utf8');
 assert.match(component,/const icon = resourceIconPath\(resource\)/);
 assert.match(component,/onError=\{e => \{ e.currentTarget.hidden = true; \}\}/);
 assert.match(component,/<span>\{resource.mark\}<\/span>/);
 assert.equal((component.match(/<ResourceMark resource=/g)||[]).length,3);
 assert.match(component,/resource.id === 'codex' \? ' light-icon'/);
 assert.match(style,/\.resource-mark\.light-icon:has\(img:not\(\[hidden\]\)\)\{background:#e8dfcb\}/);
});
