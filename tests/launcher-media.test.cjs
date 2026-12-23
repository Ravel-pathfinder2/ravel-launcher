const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const model={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/mediaModel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(model);
const read=p=>fs.readFileSync(p,'utf8');

test('only optional bounded revision identifiers can select the fixed media files',()=>{
 assert.deepEqual(model.readMediaManifest({}),{music:null,motion:null});
 assert.deepEqual(model.readMediaManifest({motion:'winter-1',music:'track_1'}),{motion:'winter-1',music:'track_1'});
 for(const motion of ['https://evil.example/x.mp4','../../x','',true,'a'.repeat(49)]){
  assert.equal(model.readMediaManifest({motion,music:null}),null);
 }
 assert.ok(model.readMediaManifest(JSON.parse(read('public/ravel-theme.json'))));
 assert.equal(model.MEDIA_LIMIT.motion,8*1024*1024);
 assert.equal(model.MEDIA_LIMIT.music,5*1024*1024);
});

test('music defaults to a low volume, is adjustable, and never plays while inactive or muted',()=>{
 assert.deepEqual(model.readMusicPreference(null),{enabled:true,volume:25});
 assert.deepEqual(model.readMusicPreference({enabled:false,volume:120}),{enabled:false,volume:100});
 assert.equal(model.readMusicPreference({volume:-2}).volume,0);
 assert.equal(model.mediaAllowed(true,true,true,25),true);
 assert.equal(model.mediaAllowed(false,true,true,25),false);
 assert.equal(model.mediaAllowed(true,false,true,25),false);
 assert.equal(model.mediaAllowed(true,true,false,25),false);
 assert.equal(model.mediaAllowed(true,true,true,0),false);
});
test('native media stays restricted to the launcher, without arbitrary network or filesystem permissions',()=>{
 const native=read('src-tauri/src/main.rs'),worker=read('src-tauri/src/theme_media.rs');
 for(const command of ['fetch_theme_media','fetch_theme_media_manifest']){
  const handler=native.split('async fn '+command+'(')[1].split('#[tauri::command]')[0];
  assert.match(handler,/authorized\(&caller\)\?/);
  assert.match(handler,/current\.0\.lock\(\)[\s\S]*?\.is_some\(\)/);
 }
 assert.match(worker,/https:\/\/raw\.githubusercontent\.com\/", env!\("RAVEL_REPOSITORY"\), "\/dev\/public\/ravel-portal-motion\.mp4/);
 assert.match(worker,/https:\/\/raw\.githubusercontent\.com\/", env!\("RAVEL_REPOSITORY"\), "\/dev\/public\/ravel-portal-music\.mp3/);
 assert.match(worker,/\.https_only\(true\)/);
 assert.match(worker,/redirect\(reqwest::redirect::Policy::none\(\)\)/);
 assert.match(worker,/limit\.saturating_sub\(body\.len\(\)\)/);
 assert.match(worker,/valid_revision\(revision\)/);
 const csp=JSON.parse(read('src-tauri/tauri.conf.json')).app.security.csp;
 assert.match(csp,/media-src 'self' blob:;/);
 assert.doesNotMatch(csp,/raw\.githubusercontent\.com|unsafe-inline|unsafe-eval/);
});
test('audio is paused before opening a native session and stays paused for retained tables',()=>{
 const app=read('src/main.tsx'),media=read('src/LauncherMedia.tsx'),native=read('src-tauri/src/main.rs');
 assert.match(app,/media\.pauseForSession\(\);return s\.codex\?window\.ravel\.openCodex/);
 assert.match(app,/useLauncherMedia\(!game&&!foundryRetained&&!closing&&!sessionBusy/);
 assert.match(app,/setFoundryRetained\(await window\.ravelMedia\.closeSession\(\)\)/);
 assert.match(app,/window\.confirm\('Fermer la table Foundry conservée/);
 assert.match(app,/window\.ravelMedia\.closeSession\(true\)/);
 assert.match(native,/terminate\.unwrap_or\(false\)/);
 assert.match(native,/Ok\(retained\)/);
 assert.match(media,/allowedRef\.current=false;audio\.current\?\.pause\(\)/);
 assert.match(media,/if\(!allowedRef\.current\|\|document\.hidden\|\|audio\.current!==player\)\{player\.pause\(\)/);
 assert.match(media,/audio\.current\.volume/);
 assert.match(media,/player\.loop=true/);
 assert.match(media,/player\.play\(\)/);
 assert.match(media,/window\.addEventListener\('pointerdown',retryMusic\)/);
});
test('animated backgrounds are muted, opt-out and accessible; intro lasts three seconds',()=>{
 const app=read('src/main.tsx'),media=read('src/LauncherMedia.tsx'),motion=read('src/LauncherMotion.tsx');
 assert.match(app,/motion\.enabled&&theme\.mode==='official'/);
 assert.match(app,/<video[^>]*muted autoPlay loop playsInline/);
 assert.match(app,/media\.video&&!showIntro/);
 assert.match(motion,/INTRO_DURATION_MS = 3000/);
 assert.match(motion,/prefers-reduced-motion: reduce/);
 assert.match(motion,/onClick=\{onDone\}/);
 assert.match(read('src/style.css'),/startup-reveal 3000ms/);
 assert.match(media,/indexedDB\.open/);
 assert.match(media,/URL\.revokeObjectURL/);
 assert.match(media,/BUNDLED_SOURCE/);
 assert.match(read('vite.tauri.config.ts'),/__RAVEL_BUNDLED_MEDIA__/);
});


test('official music revision is visible in the wired appearance settings, not a software update',()=>{
 const app=read('src/main.tsx'),theme=read('src/LauncherTheme.tsx'),media=read('src/LauncherMedia.tsx'),updates=read('src/UpdatePanel.tsx');
 assert.match(app,/theme\.mediaSettings=\{media,retained:foundryRetained/);
 assert.match(theme,/theme\.mediaSettings\?\.media\.refresh\(\)/);
 assert.match(theme,/<MediaSettings \{\.\.\.theme\.mediaSettings\}\/>/);
 assert.match(media,/musicRevision:manifest\.music/);
 assert.match(media,/Révision officielle de la musique : \{media\.musicRevision\}/);
 assert.match(updates,/actualisés séparément, sans changer la version du launcher/);
});
