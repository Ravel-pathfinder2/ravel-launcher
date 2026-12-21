const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
function loadModule(path, resolve=()=>{throw new Error('Unexpected import');}){
 const result={};
 const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('exports','require',js)(result,resolve);
 return result;
}
const defaults=loadModule('src/defaults.ts');
const {STATUS_SERVICES,normalizeServiceState,collectServiceStatus,summarizeStatus,STATUS_INTERVAL_MS,OFFICIAL_WEBSITE,GAME_RESTART_SCHEDULE,STATUS_SHORT_LABELS}=loadModule('src/status.ts',id=>{assert.equal(id,'./defaults');return defaults});
test('status uses exactly six official HTTPS endpoints, never custom URLs',()=>{
 assert.equal(STATUS_SERVICES.length,6);
 assert.equal(STATUS_SERVICES[0].url,OFFICIAL_WEBSITE);
 assert.equal(OFFICIAL_WEBSITE,'https://www.ravel.pathfinder2.fr/');
 assert.equal(STATUS_SERVICES[1].url,defaults.DEFAULT_CODEX);
 assert.deepEqual(STATUS_SERVICES.slice(2).map(s=>s.url),defaults.OFFICIAL_SERVERS.map(s=>s.url));
 const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
 const block=native.split('const OFFICIAL_ENDPOINTS:')[1].split('];')[0];
 assert.deepEqual([...block.matchAll(/"(https:\/\/[^"]+)"/g)].map(m=>m[1]),STATUS_SERVICES.map(s=>s.url));
 const handler=native.split('async fn server_availability')[1].split('fn main()')[0];
 assert.match(handler,/authorized\(&caller\)\?/);
 assert.match(handler,/OFFICIAL_ENDPOINTS\.contains\(&url\.as_str\(\)\)/);
 assert.match(handler,/Policy::none\(\)/);
 assert.equal(STATUS_INTERVAL_MS,60000);
});
test('mixed, unverified and failed probes never claim complete availability',async()=>{
 const outcomes=['responding','http-error','unreachable','unexpected','responding'];
 const pending=[];
 const snapshot=await collectServiceStatus(async url=>{
  pending.push(url);const i=STATUS_SERVICES.findIndex(s=>s.url===url);
  if(i===5)throw new Error('IPC failure');return outcomes[i];
 });
 assert.deepEqual(pending,STATUS_SERVICES.map(s=>s.url));
 assert.deepEqual(Object.values(snapshot),['responding','http-error','unreachable','unknown','responding','unknown']);
 assert.deepEqual(summarizeStatus(snapshot),{responding:2,anomalies:2,unknown:2,total:6,tone:'warning',label:'Anomalies de connexion détectées'});
 assert.equal(summarizeStatus({}).unknown,6);
 assert.equal(summarizeStatus({}).tone,'unknown');
 assert.equal(normalizeServiceState('operational'),'unknown');
 const ok=await collectServiceStatus(async()=> 'responding');
 assert.equal(summarizeStatus(ok).responding,6);
 assert.equal(summarizeStatus(ok).label,'Tous les services répondent en HTTP');
});
test('the game view disables launcher polling and motion elements are launcher-only',()=>{
 const app=fs.readFileSync('src/main.tsx','utf8');
 const motion=fs.readFileSync('src/LauncherMotion.tsx','utf8');
 const poller=fs.readFileSync('src/RavelStatus.tsx','utf8');
 assert.match(app,/useRavelStatus\(window\.ravel\.serverAvailability,!game\)/);
 assert.match(poller,/window\.clearInterval\(timer\)/);
 assert.match(poller,/document\.hidden\s*\|\|\s*running\.current/);
 assert.match(motion,/prefers-reduced-motion: reduce/);
 assert.match(motion,/localStorage\.setItem\(MOTION_KEY/);
 assert.match(motion,/setTimeout\(onDone, INTRO_DURATION_MS \+ 100\)/);
 assert.match(app,/motion\.enabled&&ambience==='crimson'&&<Embers\/>/);
 assert.match(app,/key=\{page\} className=\{motion\.enabled\?'page-enter'/);
});

test('daily restart is informational and scoped to the three game servers',()=>{
 assert.equal(GAME_RESTART_SCHEDULE.time,'10 h 00');
 assert.equal(GAME_RESTART_SCHEDULE.timezone,'Europe/Paris');
 assert.deepEqual(GAME_RESTART_SCHEDULE.serverIds,['ravel-2','ravel-3','ravel-4']);
 assert.equal(STATUS_SHORT_LABELS.responding,'En ligne');
 assert.equal(STATUS_SHORT_LABELS.unreachable,'Injoignable');
 const page=fs.readFileSync('src/RavelStatus.tsx','utf8');
 assert.match(page,/GAME_RESTART_SCHEDULE\.time/);
 assert.match(page,/GAME_RESTART_SCHEDULE\.serverIds/);
 assert.match(page,/horaire informatif/);
});
test('official server status is visible adjacent to the server selection and preferred server',()=>{
 const app=fs.readFileSync('src/main.tsx','utf8');
 assert.match(app,/className="server-row-heading".*<ServiceBadge state=\{status\.results\[s\.id\]\} compact\/>/);
 const dock=fs.readFileSync('src/Portal.tsx','utf8');
 assert.match(dock,/favorite\?\.official&&<ServiceBadge state=\{status\.results\[favorite\.id\]\} compact\/>/);
 assert.match(app,/<LaunchDock[^>]+favorite=\{favorite\}/);
 assert.match(app,/status\.refresh\(\)/);
});
