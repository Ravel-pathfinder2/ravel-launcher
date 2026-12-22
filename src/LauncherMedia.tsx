import React from 'react';
import {EMPTY_MEDIA,MEDIA_MANIFEST_KEY,MUSIC_KEY,MEDIA_INTERVAL,MEDIA_LIMIT,MEDIA_TYPE,readMediaManifest,readMusicPreference,mediaAllowed,type MediaKind,type MediaManifest,type MusicPreference} from './mediaModel';

// Two bounded public assets in the local webview's IndexedDB, never in localStorage.
const DB_NAME='ravel-launcher-media-v1',STORE='assets';
declare const __RAVEL_BUNDLED_MEDIA__:unknown;
const BUNDLED_MEDIA=readMediaManifest(typeof __RAVEL_BUNDLED_MEDIA__==='undefined'?null:__RAVEL_BUNDLED_MEDIA__)||EMPTY_MEDIA;
const BUNDLED_SOURCE={motion:'./ravel-portal-motion.mp4',music:'./ravel-portal-music.mp3'} as const;
function readJSON(key:string):unknown{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
function saveJSON(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function openCache():Promise<IDBDatabase|null>{
 return new Promise(resolve=>{
  try{
   const request=indexedDB.open(DB_NAME,1);
   request.onupgradeneeded=()=>request.result.createObjectStore(STORE);
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>resolve(null);
   request.onblocked=()=>resolve(null);
  }catch{resolve(null)}
 });
}
async function cachedAsset(kind:MediaKind,revision:string):Promise<Blob|null>{
 const db=await openCache();if(!db)return null;
 try{
  return await new Promise<Blob|null>(resolve=>{
   const request=db.transaction(STORE).objectStore(STORE).get(kind);
   request.onsuccess=()=>{
    const entry=request.result;
    resolve(entry?.revision===revision&&entry.blob instanceof Blob&&entry.blob.type===MEDIA_TYPE[kind]&&entry.blob.size>0&&entry.blob.size<=MEDIA_LIMIT[kind]?entry.blob:null);
   };
   request.onerror=()=>resolve(null);
  });
 }catch{return null}finally{db.close()}
}
async function cacheAsset(kind:MediaKind,revision:string,blob:Blob){
 const db=await openCache();if(!db)return;
 try{
  await new Promise<void>(resolve=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.oncomplete=()=>resolve();tx.onabort=()=>resolve();tx.onerror=()=>resolve();
   tx.objectStore(STORE).put({revision,blob},kind);
  });
 }catch{}finally{db.close()}
}
async function deleteAsset(kind:MediaKind){
 const db=await openCache();if(!db)return;
 try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(kind)}catch{}finally{db.close()}
}
type FetchMedia=(kind:MediaKind,revision:string)=>Promise<ArrayBuffer|number[]>;
function useMediaAsset(kind:MediaKind,revision:string|null,enabled:boolean,fetchMedia:FetchMedia){
 const [asset,setAsset]=React.useState<{revision:string;url:string}|null>(null);
 const [failed,setFailed]=React.useState(false);
 const [attempt,setAttempt]=React.useState(0);
 const bundled=!!revision&&BUNDLED_MEDIA[kind]===revision;
 React.useEffect(()=>{
  setAsset(null);setFailed(false);
  if(!enabled||!revision||bundled)return;
  let cancelled=false,url='';
  void (async()=>{
   try{
    let blob=await cachedAsset(kind,revision);
    if(cancelled)return;
    if(!blob){
     const bytes=await fetchMedia(kind,revision);
     if(cancelled)return;
     // Tauri IPC returns an ArrayBuffer on desktop; tolerate its byte-array fallback.
     const buffer=bytes instanceof ArrayBuffer?bytes:
      Array.isArray(bytes)&&bytes.length<=MEDIA_LIMIT[kind]?Uint8Array.from(bytes).buffer:null;
     if(!buffer||!buffer.byteLength||buffer.byteLength>MEDIA_LIMIT[kind])throw Error('Média invalide');
     blob=new Blob([buffer],{type:MEDIA_TYPE[kind]});
     void cacheAsset(kind,revision,blob);
    }
    if(cancelled)return;
    url=URL.createObjectURL(blob);
    setAsset({revision,url});
   }catch{if(!cancelled)setFailed(true)}
  })();
  return ()=>{cancelled=true;if(url)URL.revokeObjectURL(url)};
 },[kind,revision,enabled,bundled,attempt,fetchMedia]);
 return {source:enabled?(bundled?BUNDLED_SOURCE[kind]:asset?.revision===revision?asset.url:''):'',failed,retry:()=>{if(failed)setAttempt(n=>n+1)}};
}

export function useLauncherMedia(active:boolean,animated:boolean,fetchManifest:()=>Promise<MediaManifest>,fetchMedia:FetchMedia){
 const [manifest,setManifest]=React.useState(()=>readMediaManifest(readJSON(MEDIA_MANIFEST_KEY))||BUNDLED_MEDIA);
 const [preference,setPreference]=React.useState(()=>readMusicPreference(readJSON(MUSIC_KEY)));
 const [visible,setVisible]=React.useState(()=>!document.hidden);
 const [blocked,setBlocked]=React.useState(false);
 const [decodeError,setDecodeError]=React.useState(false);
 const [badVideo,setBadVideo]=React.useState('');
 const audio=React.useRef<HTMLAudioElement|null>(null);
 const allowed=mediaAllowed(active,visible,preference.enabled,preference.volume);
 const allowedRef=React.useRef(allowed);
 allowedRef.current=allowed;
 const refreshRef=React.useRef<()=>void>(()=>{});
 const lastAttempt=React.useRef<number|null>(null);
 const sound=useMediaAsset('music',manifest.music,allowed,fetchMedia);
 const motion=useMediaAsset('motion',manifest.motion,active&&visible&&animated,fetchMedia);

 React.useEffect(()=>{
  const update=()=>{setVisible(!document.hidden);if(document.hidden)audio.current?.pause()};
  document.addEventListener('visibilitychange',update);
  return ()=>document.removeEventListener('visibilitychange',update);
 },[]);

 React.useEffect(()=>{
  if(!active||!visible||(!preference.enabled&&!animated))return;
  let stopped=false,running=false;
  async function refresh(force=false){
   if(stopped||running||document.hidden||(!force&&lastAttempt.current!==null&&Date.now()-lastAttempt.current<MEDIA_INTERVAL))return;
   running=true;lastAttempt.current=Date.now();
   try{
    const next=readMediaManifest(await fetchManifest());
    if(stopped||!next)return;
    setManifest(next);saveJSON(MEDIA_MANIFEST_KEY,next);
    if(!next.music)void deleteAsset('music');
    if(!next.motion)void deleteAsset('motion');
   }catch{/* Offline: keep the last validated manifest and cached files. */}
   finally{running=false}
  }
  refreshRef.current=()=>void refresh(true);
  void refresh();
  const timer=window.setInterval(()=>void refresh(),MEDIA_INTERVAL);
  return ()=>{stopped=true;if(running)lastAttempt.current=null;refreshRef.current=()=>{};window.clearInterval(timer)};
 },[active,visible,preference.enabled,animated,fetchManifest]);

 const retryMusic=React.useCallback(()=>{
  const player=audio.current;
  if(!player||!allowedRef.current||document.hidden)return;
  void player.play().then(()=>{
   // A delayed play() must not restart sound after a game opens.
   if(!allowedRef.current||document.hidden||audio.current!==player){player.pause();return}
   setBlocked(false);
  },()=>{
   if(allowedRef.current&&audio.current===player)setBlocked(true);
  });
 },[]);
 React.useEffect(()=>{
  setBlocked(false);setDecodeError(false);
  if(!sound.source)return;
  const player=new Audio(sound.source);
  player.loop=true;player.preload='auto';
  const failed=()=>{if(audio.current===player){player.pause();setDecodeError(true)}};
  player.addEventListener('error',failed);
  audio.current=player;
  return ()=>{
   player.pause();player.removeEventListener('error',failed);player.removeAttribute('src');player.load();
   if(audio.current===player)audio.current=null;
  };
 },[sound.source]);
 React.useEffect(()=>{
  if(!audio.current)return;
  audio.current.volume=preference.volume/100;
  if(allowed&&!decodeError)retryMusic();else audio.current.pause();
 },[allowed,sound.source,preference.volume,decodeError,retryMusic]);
 // Some webviews require a gesture for audible autoplay. Never bypass that policy.
 React.useEffect(()=>{
  if(!blocked||!allowed)return;
  window.addEventListener('pointerdown',retryMusic);
  window.addEventListener('keydown',retryMusic);
  return ()=>{window.removeEventListener('pointerdown',retryMusic);window.removeEventListener('keydown',retryMusic)};
 },[blocked,allowed,retryMusic]);

 function changePreference(next:MusicPreference){
  const clean=readMusicPreference(next);
  if(!clean.enabled||clean.volume===0)allowedRef.current=false;
  if(audio.current){audio.current.volume=clean.volume/100;if(!clean.enabled||clean.volume===0)audio.current.pause()}
  setPreference(clean);saveJSON(MUSIC_KEY,clean);
 }
 function pauseForSession(){
  // Synchronous barrier, before starting the native Foundry/Codex webview.
  allowedRef.current=false;audio.current?.pause();
 }
 const video=motion.source&&motion.source!==badVideo?motion.source:'';
 return {preference,changePreference,pauseForSession,retryMusic,refresh:()=>{sound.retry();motion.retry();refreshRef.current()},video,rejectVideo:()=>setBadVideo(motion.source),
  musicConfigured:!!manifest.music,musicRevision:manifest.music,blocked:blocked&&allowed,unavailable:sound.failed||decodeError,active};
}
export type LauncherMedia=ReturnType<typeof useLauncherMedia>;

export function MediaSettings({media,retained,onClose,closing}:{media:LauncherMedia;retained:boolean;onClose:()=>void;closing:boolean}){
 return <section className="portal-settings-group">
  <h2>Ambiance sonore</h2>
  {media.musicRevision&&<p className="portal-inline-note">Révision officielle de la musique : {media.musicRevision}</p>}
  <label className="setting-row"><span>Musique du launcher</span><input type="checkbox" checked={media.preference.enabled} onChange={e=>media.changePreference({...media.preference,enabled:e.target.checked})}/></label>
  <label className="music-volume"><span>Volume de la musique <strong>{media.preference.volume} %</strong></span><input type="range" min="0" max="100" step="1" value={media.preference.volume} onChange={e=>media.changePreference({...media.preference,volume:Number(e.target.value)})}/></label>
  {retained?<><p role="status">Musique suspendue : une table Foundry est encore ouverte en arrière-plan.</p><button disabled={closing} onClick={onClose}>Fermer la table conservée</button></>:media.blocked?<><p role="status">Le moteur web demande une interaction pour démarrer la musique.</p><button onClick={media.retryMusic}>Démarrer la musique</button></>:media.unavailable?<p role="status">Musique indisponible ; le launcher reste utilisable sans son.</p>:!media.musicConfigured?<p>Aucune musique officielle n'est actuellement configurée.</p>:null}
  <p className="portal-inline-note">La musique se coupe avant toute ouverture d’une session intégrée. Ce réglage n’affecte jamais le son de Foundry.</p>
 </section>;
}
