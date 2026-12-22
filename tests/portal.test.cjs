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
const {PORTAL_PAGES,PORTAL_SECTIONS,CODEX_PERSONAL_LINKS,portalCodexUrl,gameServers,selectedPlayServer,officialCodexAccountUrl,readCodexMode}=load('src/portalModel.ts',id=>{assert.equal(id,'./defaults');return defaults});
test('all portal routes are unique same-origin GET navigation destinations and are never built from arbitrary input',()=>{
 const base=defaults.DEFAULT_CODEX;const seen=new Set();
 for(const sections of Object.values(PORTAL_SECTIONS))for(const section of sections)for(const link of section.links){
  if(link.external){
   const url=new URL(link.external);assert.equal(url.protocol,'https:');assert.ok(!url.username&&!url.password);
  } else if(link.route){
   assert.ok(!seen.has(link.route));seen.add(link.route);
   const url=new URL(portalCodexUrl(base,link.route));assert.equal(url.origin,new URL(base).origin);assert.ok(url.pathname.startsWith('/codex/')||url.pathname==='/mondes');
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

test('Codex account navigation only targets official HTTPS login/logout outside /codex/',()=>{
 const base=defaults.DEFAULT_CODEX;
 assert.equal(officialCodexAccountUrl(base,'login'),'https://www.ravel.pathfinder2.fr/login');
 assert.equal(officialCodexAccountUrl(base.slice(0,-1),'logout'),'https://www.ravel.pathfinder2.fr/logout');
 for(const url of ['https://custom.example/codex/','http://www.ravel.pathfinder2.fr/codex/','https://user:pass@www.ravel.pathfinder2.fr/codex/','https://www.ravel.pathfinder2.fr/codex/?next=evil','https://www.ravel.pathfinder2.fr/codex/#test','https://www.ravel.pathfinder2.fr/codex/other','https://www.ravel.pathfinder2.fr.evil.example/codex/','invalid']){
  assert.equal(officialCodexAccountUrl(url,'login'),null);
 }
 assert.equal(officialCodexAccountUrl(base,'../admin'),null);
 assert.equal(officialCodexAccountUrl(base,'https://evil.example/'),null);
 assert.equal(readCodexMode(null),'integrated');
 assert.equal(readCodexMode('browser'),'browser');
 assert.equal(readCodexMode('bad'),'integrated');
});

test('worlds open the public catalogue; personal shortcuts use fixed official pages only',()=>{
 const base=defaults.DEFAULT_CODEX;
 assert.equal(portalCodexUrl(base,'/mondes'),'https://www.ravel.pathfinder2.fr/mondes');
 assert.equal(portalCodexUrl(base,'monde/'),base);
 assert.equal(portalCodexUrl(base,'/admin'),base);
 assert.equal(portalCodexUrl(base,'//evil.example/'),base);
 assert.equal(portalCodexUrl(base+'?view=custom','/mondes'),base+'?view=custom');
 assert.equal(portalCodexUrl('https://custom.example/my-codex','/mondes'),'https://custom.example/my-codex');
 assert.deepEqual(CODEX_PERSONAL_LINKS.map(link=>portalCodexUrl(base,link.route)),[
  base+'mon-profil',base+'quete/mes-quetes',base+'quete/calendrier',base+'mon-profil/parametres'
 ]);
 const app=fs.readFileSync('src/main.tsx','utf8'),view=fs.readFileSync('src/Portal.tsx','utf8');
 assert.match(view,/CODEX_PERSONAL_LINKS\.map/);
 assert.match(view,/Connexion Codex/);
 assert.match(app,/onConnect:officialAccount\?\(\)=>void openCodexAccount\('login'\):undefined/);
 assert.match(app,/onClick=\{\(\)=>void openGameResource\(game.url\)\}/);
});


test('economy links are consolidated and community help opens the official Discord support channel',()=>{
 const economy=PORTAL_SECTIONS.Codex.find(section=>section.title==='Économie et progression');
 assert.deepEqual(economy.links.map(link=>link.title),['Marché et artisans','Nexus']);
 assert.equal(portalCodexUrl(defaults.DEFAULT_CODEX,economy.links[0].route),defaults.DEFAULT_CODEX+'march%C3%A9/');
 for(const obsolete of ['marchandises/ressources','marchandises/fabrications','marchandises/artisans','faq/']){
  assert.equal(portalCodexUrl(defaults.DEFAULT_CODEX,obsolete),defaults.DEFAULT_CODEX);
 }
 const help=PORTAL_SECTIONS.Communauté.flatMap(section=>section.links).find(link=>link.title==='Questions fréquentes');
 assert.equal(help.external,'https://discord.com/channels/565198931693404160/1221864787416449144');
 assert.equal(help.route,undefined);
 assert.match(help.description,/#aide-et-support/);
 assert.ok(PORTAL_PAGES.includes('Ressources'));
});


test('compact navigation shows only icons and retains accessible page names and hover labels',()=>{
 const main=fs.readFileSync('src/main.tsx','utf8'),css=fs.readFileSync('src/portal.css','utf8');
 assert.match(css,/\.portal-shell\.compact\{--portal-sidebar:64px\}/);
 assert.match(css,/\.portal-shell\.compact \.portal-sidebar nav button>span[^{}]*\{display:none\}/);
 assert.match(css,/\.portal-shell\.compact \.portal-sidebar nav button\{justify-content:center/);
 assert.doesNotMatch(css,/\.portal-shell\.compact\{--portal-sidebar:1[0-9]{2}px\}/);
 assert.match(main,/aria-label=\{p==='Statut'\?'Ravel Status':p\} title=\{p==='Statut'\?'Ravel Status':p\}/);
});
