const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

function sourceFiles(directory){
 const files=[];
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  const name=path.join(directory,entry.name);
  if(entry.isDirectory())files.push(...sourceFiles(name));
  else if(entry.isFile()&&/\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/i.test(name)&&!/\.d\.[cm]?ts$/i.test(name))files.push(name);
 }
 return files;
}
function ambiguousModuleStems(files){
 const seen=new Map(),collisions=[];
 for(const file of files){
  // Extensionless TypeScript imports must resolve to one module on case-insensitive
  // filesystems too. Different extensions do not make case-only stems safe.
  const key=file.replace(/\\/g,'/').replace(/\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/i,'').toLowerCase();
  if(seen.has(key))collisions.push([seen.get(key),file]);
  else seen.set(key,file);
 }
 return collisions;
}
test('source module names remain unambiguous on Windows and macOS',()=>{
 const files=sourceFiles('src');
 const collisions=ambiguousModuleStems(files);
 assert.deepEqual(collisions,[], 'Rename modules with ambiguous case-insensitive import paths: '+JSON.stringify(collisions));
});
test('module-path check detects ambiguous case and extension combinations',()=>{
 assert.deepEqual(ambiguousModuleStems(['src/Diagnostics.tsx','src/diagnostics.ts']),[['src/Diagnostics.tsx','src/diagnostics.ts']]);
 assert.deepEqual(ambiguousModuleStems(['src/DiagnosticsPanel.tsx','src/diagnostics.ts']),[]);
 assert.deepEqual(ambiguousModuleStems(['src/foo.ts','src/nested/foo.ts']),[]);
});
