const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
function load(path,resolve=()=>{throw new Error('Unexpected import');}){
 const result={};
 const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 new Function('exports','require',js)(result,resolve);return result;
}
const defaults=load('src/defaults.ts');
const status=load('src/status.ts',id=>{assert.equal(id,'./defaults');return defaults});
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const {buildDiagnosticReport,LAUNCHER_VERSION,ENGINE_LABEL}=load('src/diagnostics.ts',id=>{if(id==='./status')return status;if(id==='../package.json')return pkg;throw new Error(id)});
test('report uses packaged version, fixed public labels and normalized statuses',()=>{
 const results={'website':'responding','codex':'http-error','ravel-hub':'unreachable','ravel-2':'secret-raw-error','server-personnel':'responding'};
 const report=buildDiagnosticReport({online:true,checkedAt:Date.UTC(2026,11,21,10),results,supported:true,token:'private-token',user:'secret-user',url:'https://private.example/path'});
 assert.equal(LAUNCHER_VERSION,pkg.version);
 assert.match(report,/Tauri \/ WebView système/);
 assert.match(report,/2026-12-21T10:00:00.000Z/);
 assert.match(report,/Site web Ravel : En ligne \(HTTP\)/);
 assert.match(report,/Ravel Codex : Erreur HTTP/);
 assert.match(report,/Serveur 2 : Non vérifié/);
 assert.doesNotMatch(report,/secret-raw-error|server-personnel|private-token|secret-user|private\.example/);
 assert.equal(status.STATUS_SERVICES.filter(s=>report.includes(s.name+' : ')).length,6);
});
test('unsupported or missing probes never report stale status as current',()=>{
 const common={online:false,results:{website:'responding'},checkedAt:Date.now()};
 const unsupported=buildDiagnosticReport({...common,supported:false});
 assert.match(unsupported,/Tauri \/ WebView système/);
 assert.match(unsupported,/hors ligne/);
 assert.match(unsupported,/Site web Ravel : Non vérifié/);
 assert.match(unsupported,/Dernier contrôle \(UTC\) : aucun/);
 for(const checkedAt of [null,NaN,Infinity,9e15])assert.match(buildDiagnosticReport({...common,supported:true,checkedAt}),/Site web Ravel : Non vérifié/);
 assert.equal(ENGINE_LABEL,'Tauri / WebView système');
});
test('recovery waits for pending creation, and offers explicit retry or status access',()=>{
 const app=fs.readFileSync('src/main.tsx','utf8');
 const game=fs.readFileSync('src/GameOpening.tsx','utf8');
 // Preserve serialization through ViewOperations and use the native retained-table result.
 assert.match(app,/operations\.current\.close\(async\(\)=>\{setFoundryRetained\(await window\.ravelMedia\.closeSession\(\)\)\}\)/);
 const bridge=fs.readFileSync('src/tauri-entry.ts','utf8');
 assert.match(bridge,/closeSession:\(terminate=false\)=>invoke<boolean>\('close_view',\{terminate\}\)/);
 assert.match(app,/onStatus=\{\(\)=>void leaveGame\('Statut'\)\}/);
 assert.match(app,/animated=\{motion\.enabled\}/);
 assert.match(game,/onClick=\{onRetry\}/);
 assert.match(game,/onClick=\{onStatus\}/);
});

const {ViewOperations}=load('src/viewOperations.ts');
function deferred(){
 let resolve,reject;const promise=new Promise((res,rej)=>{resolve=res;reject=rej;});return {promise,resolve,reject};
}
test('cancel during opening queues a single close and rejects competing operations',async()=>{
 const ops=new ViewOperations();const calls=[];const wait=deferred();const waitClose=deferred();
 const open=ops.open(()=>{calls.push('open');return wait.promise});
 const close=ops.close(()=>{calls.push('close');return waitClose.promise});
 assert.equal(ops.open(async()=>{calls.push('duplicate open')}),null);
 assert.equal(ops.close(async()=>{calls.push('duplicate close')}),null);
 await Promise.resolve();assert.deepEqual(calls,['open']);
 wait.resolve();await open;
 for(let i=0;i<8;i++)await Promise.resolve();
 assert.deepEqual(calls,['open','close']);
 assert.equal(ops.open(async()=>{}),null);
 waitClose.resolve();await close;
 await ops.open(async()=>{calls.push('retry')});
 assert.deepEqual(calls,['open','close','retry']);
});
test('failed opening can be closed and failed closing permits a new retry',async()=>{
 const ops=new ViewOperations();const wait=deferred();let count=0;
 const opening=ops.open(()=>wait.promise);
 const closing=ops.close(async()=>{count++;throw Error('close failed')});
 wait.reject(Error('open failed'));
 await assert.rejects(opening,/open failed/);
 await assert.rejects(closing,/close failed/);
 await ops.close(async()=>{count++});
 assert.equal(count,2);
 await ops.open(async()=>{});
});
