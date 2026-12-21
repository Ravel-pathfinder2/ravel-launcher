const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('native and frontend package versions agree',()=>{
 const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
 assert.equal(JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json','utf8')).version,version);
 assert.equal(fs.readFileSync('src-tauri/Cargo.toml','utf8').match(/^version = "([^"]+)"/m)[1],version);
});
