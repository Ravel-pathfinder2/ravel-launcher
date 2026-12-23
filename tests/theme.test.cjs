const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const model={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/themeModel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(model);
const local='data:image/png;base64,AAAA';
const remote='data:image/webp;base64,BBBB';
test('the official theme is default while existing personal backgrounds migrate intact',()=>{
 assert.equal(model.readThemeMode(null,null),'official');
 assert.equal(model.readThemeMode(null,local),'custom');
 assert.equal(model.readThemeMode('official',local),'official');
 assert.equal(model.readThemeMode('custom',null),'custom');
 assert.equal(model.readThemeMode('invalid','https://invalid.test/image.webp'),'official');
});
test('custom image wins only in custom mode; last official image or bundled art is the fallback',()=>{
 assert.equal(model.activeWallpaper('official',local,remote),remote);
 assert.equal(model.activeWallpaper('custom',local,remote),local);
 assert.equal(model.activeWallpaper('custom','',remote),remote);
 assert.equal(model.activeWallpaper('official',local,''),model.BUNDLED_WALLPAPER);
 assert.equal(model.activeWallpaper('custom','',''),model.BUNDLED_WALLPAPER);
});
test('only bounded raster data URLs enter the theme cache and display',()=>{
 for(const bad of ['https://evil.test/image.webp','data:image/svg+xml;base64,AAAA','data:text/html;base64,AAAA','file:///tmp/image.webp','data:image/webp;base64,AA?A','data:image/webp;base64,'+'A'.repeat(400065)]){
  assert.equal(model.officialData(bad),false);
 }
 assert.equal(model.officialData(remote),true);
 assert.equal(model.officialData(local),false);
 assert.equal(model.customData(local),true);
 assert.equal(model.customData('data:image/svg+xml;base64,AAAA'),false);
});
test('official images use one guarded, bounded HTTPS source without opening webview network permissions',()=>{
 const native=fs.readFileSync('src-tauri/src/main.rs','utf8');
 const worker=fs.readFileSync('src-tauri/src/official_theme.rs','utf8');
 const bridge=fs.readFileSync('src/tauri-entry.ts','utf8');
 const csp=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json')).app.security.csp;
 assert.match(native,/fn fetch_official_theme\(caller: tauri::webview::Webview, current: State<'_, CurrentView>\)/);
 assert.match(native,/authorized\(&caller\)\?;[\s\S]*?official_theme::fetch_theme\(\).await/);
 assert.match(worker,/https:\/\/raw\.githubusercontent\.com\/", env!\("RAVEL_REPOSITORY"\), "\/dev\/public\/ravel-portal\.webp/);
 assert.match(worker,/https:\/\/raw\.githubusercontent\.com\/", env!\("RAVEL_REPOSITORY"\), "\/dev\/public\/ravel-theme\.json/);
 assert.match(worker,/COPY_LIMIT\.saturating_sub\(body\.len\(\)\)/);
 assert.match(worker,/\.https_only\(true\)/);
 assert.match(worker,/redirect\(reqwest::redirect::Policy::none\(\)\)/);
 assert.match(worker,/RESPONSE_LIMIT\.saturating_sub\(body\.len\(\)\)/);
 assert.match(worker,/static_webp_dimensions\(&body\)/);
 assert.match(bridge,/invoke<string>\('fetch_official_theme'\)/);
 assert.doesNotMatch(worker,/bearer_auth|\.post\(/);
 assert.match(csp,/img-src 'self' data:;/);
 assert.doesNotMatch(csp,/raw\.githubusercontent\.com/);
});
test('theme fetch is restricted to the visible official launcher and custom mode uses local data',()=>{
 const ui=fs.readFileSync('src/LauncherTheme.tsx','utf8');
 const app=fs.readFileSync('src/main.tsx','utf8');
 assert.match(app,/useLauncherTheme\(window\.ravel\.fetchOfficialTheme,welcome==='portal'&&!showIntro&&!game\)/);
 assert.match(ui,/if\(!enabled\|\|mode!=='official'\)return/);
 assert.match(ui,/document.hidden\|\|running/);
 assert.match(ui,/localStorage.setItem\(CUSTOM_KEY,data\)/);
 assert.match(ui,/localStorage.setItem\(MODE_KEY,value\)/);
 assert.match(ui,/window.clearInterval\(timer\)/);
 assert.doesNotMatch(ui,/fetch\(/);
});

test('official captions are editable and custom mode always uses the default motto',()=>{
 const copy={title:'Les fêtes de Ravel',subtitle:'Découvrez les aventures de la saison.'};
 const pair={image:remote,copy};
 const bundled=JSON.parse(fs.readFileSync('public/ravel-theme.json','utf8'));
 assert.ok(model.readHeroCopy(bundled));
 assert.deepEqual(model.DEFAULT_HERO_COPY,{title:'Votre aventure\ncontinue.',subtitle:'Le Codex raconte le monde.\nLe launcher vous y emmène.'});
 assert.deepEqual(model.readOfficialTheme(JSON.stringify(pair)),pair);
 assert.deepEqual(model.activeHeroCopy('official',pair),copy);
 assert.deepEqual(model.activeHeroCopy('custom',pair),model.DEFAULT_HERO_COPY);
 assert.deepEqual(model.activeHeroCopy('official',null),model.DEFAULT_HERO_COPY);
 assert.deepEqual(model.readOfficialTheme(remote),{image:remote,copy:model.DEFAULT_HERO_COPY});
});
test('caption validation rejects malformed text and never separates the cached image and copy',()=>{
 const subtitle='Texte de Ravel';
 for(const title of ['', ' ', 'a'.repeat(61), 'a\nb\nc', 'a\u0000b', 42, null]){
  assert.equal(model.readHeroCopy({title,subtitle}),null);
  assert.equal(model.readOfficialTheme(JSON.stringify({image:remote,copy:{title,subtitle}})),null);
 }
 assert.equal(model.readHeroCopy({title:'OK',subtitle:'a'.repeat(161)}),null);
 assert.equal(model.readOfficialTheme(JSON.stringify({image:local,copy:{title:'OK',subtitle}})),null);
 const app=fs.readFileSync('src/main.tsx','utf8');
 const ui=fs.readFileSync('src/LauncherTheme.tsx','utf8');
 assert.match(app,/<h1>\{theme\.copy\.title\}<\/h1><p>\{theme\.copy\.subtitle\}<\/p>/);
 assert.doesNotMatch(app,/dangerouslySetInnerHTML/);
 assert.match(ui,/await verifyImage\(next\.image,true\)[\s\S]*?setOfficialTheme\(next\)/);
 assert.match(ui,/localStorage\.setItem\(OFFICIAL_CACHE_KEY,JSON\.stringify\(next\)\)/);
 assert.match(ui,/setOfficialTheme\(null\)/);
});
