const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const model={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/welcomeModel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(model);
test('first run starts with Discord, moves to Codex only after verified identity, and respects explicit guest mode',()=>{
 assert.equal(model.readWelcomeChoice(null),null);
 assert.equal(model.readWelcomeChoice('garbage'),null);
 assert.equal(model.welcomeStage(null,false),'discord');
 assert.equal(model.welcomeStage(null,true),'codex');
 assert.equal(model.welcomeStage('guest',false),'portal');
 assert.equal(model.welcomeStage('connected',false),'portal'); // Preference, not authenticated state.
});
test('onboarding is rendered before the portal and does not infer a Codex session',()=>{
 const main=fs.readFileSync('src/main.tsx','utf8'),welcome=fs.readFileSync('src/ConnectedWelcome.tsx','utf8');
 assert.ok(main.indexOf("if(welcome!=='portal')return")<main.indexOf("className={'shell portal-shell"));
 assert.match(main,/welcomeStage\(welcomeChoice,!!discordAccount\.state\.profile\)/);
 assert.match(main,/if\(await openCodexAccount\('login'\)\)setWelcomeCodexOpened\(true\)/);
 assert.match(welcome,/Continuer en mode invité/);
 assert.match(welcome,/n'héritent pas automatiquement/);
});
