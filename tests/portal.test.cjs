const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
function load(path,resolve=()=>{throw Error('Unexpected import')}) {
 const result={};
 const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('exports','require',js)(result,resolve);return result;
}
const defaults=load('src/defaults.ts');
const {PORTAL_PAGES,PORTAL_SECTIONS,portalCodexUrl,gameServers,selectedPlayServer}=load('src/portalModel.ts',id=>{assert.equal(id,'./defaults');return defaults});
test('all portal routes are unique same-origin GET navigation destinations and are never built from arbitrary input',()=>{
 const base=defaults.DEFAULT_CODEX;const seen=new Set();
 for(const sections of Object.values(PORTAL_SECTIONS))for(const section of sections)for(const link of section.links){
  if(link.external){
   const url=new URL(link.external);assert.equal(url.protocol,'https:');assert.ok(!url.username&&!url.password);
  } else if(link.route){
   assert.ok(!seen.has(link.route));seen.add(link.route);
   const url=new URL(portalCodexUrl(base,link.route));assert.equal(url.origin,new URL(base).origin);assert.ok(url.pathname.startsWith('/codex/'));
  }
 }
 assert.equal(portalCodexUrl(base,'quete/calendrier'),base+'quete/calendrier');
 assert.equal(portalCodexUrl(base,'https://evil.example/'),base);
 assert.equal(portalCodexUrl(base,'../admin'),base);
 assert.equal(portalCodexUrl('https://custom.example/my-codex','quete/'),'https://custom.example/my-codex');
 assert.equal(portalCodexUrl('http://custom.example/','quete/'),null);
 assert.equal(portalCodexUrl('https://secret:pass@custom.example/','quete/'),null);
});
test('play selection prioritizes a valid selected server, then favorite, and excludes the storage hub',()=>{
 const items=defaults.allServers([{id:'personal',name:'Personal',url:'https://example.test/'}]);
 assert.deepEqual(gameServers(items).map(s=>s.id),['ravel-2','ravel-3','ravel-4','personal']);
 assert.equal(selectedPlayServer(items,'personal','ravel-2').id,'personal');
 assert.equal(selectedPlayServer(items,'deleted','ravel-3').id,'ravel-3');
 assert.equal(selectedPlayServer(items,'ravel-hub',''),undefined);
});
test('portal exposes the full navigation, a persistent dock, version and bundled background',()=>{
 assert.deepEqual(PORTAL_PAGES,['Accueil','Jouer','Personnages','Aventures','Codex','Communauté','Ressources','Statut','Profil','Paramètres']);
 const main=fs.readFileSync('src/main.tsx','utf8'),view=fs.readFileSync('src/Portal.tsx','utf8'),css=fs.readFileSync('src/portal.css','utf8');
 assert.match(main,/<LaunchDock[^>]+onSelect=\{chooseServer\}[^>]+onLaunch=/);
 assert.match(view,/gameServers\(servers\).map/);
 assert.match(view,/LAUNCHER_VERSION/);
 assert.match(css,/grid-template-rows:minmax\(0,1fr\) auto/);
 assert.match(css,/\.launch-dock\{grid-column:2;grid-row:2/);
 assert.ok(fs.statSync('public/ravel-portal.webp').size<300000);
 assert.match(main,/await leaveGame\(favorite\?undefined:'Jouer'\)/);
});
