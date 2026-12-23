import {defineConfig} from 'vite';
import {readFileSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
const {buildRepository}=createRequire(import.meta.url)('./scripts/repository.cjs') as {buildRepository:()=>string};

// A release can carry its official soundtrack locally, ready during the logo intro.
// Public remote revisions that are not in the installed bundle use the bounded native fetch.
const folder=new URL('./public/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('ravel-theme.json',folder),'utf8'));
const media={motion:manifest.motion??null,music:manifest.music??null};
for(const [kind,file,limit] of [['motion','ravel-portal-motion.mp4',8*1024*1024],['music','ravel-portal-music.mp3',5*1024*1024]] as const){
 const revision=media[kind];
 if(revision===null)continue;
 if(typeof revision!=='string'||!/^[A-Za-z0-9_-]{1,48}$/.test(revision))throw Error('Révision de média invalide : '+kind);
 const asset=statSync(new URL(file,folder));
 if(!asset.isFile()||asset.size<=0||asset.size>limit)throw Error('Média absent ou hors limite : '+file);
}
export default defineConfig({define:{__RAVEL_REPOSITORY__:JSON.stringify(buildRepository()),__RAVEL_BUNDLED_MEDIA__:JSON.stringify(media)},base:'./',build:{outDir:'tauri-dist',rollupOptions:{input:'tauri.html'},emptyOutDir:true}});
