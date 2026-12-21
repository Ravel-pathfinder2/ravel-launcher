const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const moduleExports={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/defaults.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(moduleExports);
const {sanitizePersonal,normalizeServerUrl,OFFICIAL_SERVERS}=moduleExports;
test('rejects credentials and unsupported protocols',()=>{
 assert.equal(normalizeServerUrl('https://user:pass@example.org'),null);
 assert.equal(normalizeServerUrl('file:///test'),null);
});
test('deduplicates official and personal servers',()=>{
 const rows=sanitizePersonal([{id:'a',name:'Official copy',url:OFFICIAL_SERVERS[0].url},{id:'b',name:'Personal',url:'https://example.org'},{id:'c',name:'Duplicate',url:'https://example.org/#test'},{id:'b',name:'Duplicate id',url:'https://other.example.org'},{id:'d',name:'Invalid',url:'javascript:alert(1)'}]);
 assert.deepEqual(rows,[{id:'b',name:'Personal',url:'https://example.org/'}]);
});
