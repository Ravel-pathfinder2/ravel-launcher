export type MediaKind='motion'|'music';
export type MediaManifest={motion:string|null;music:string|null};
export type MusicPreference={enabled:boolean;volume:number};
export const MEDIA_MANIFEST_KEY='ravel.mediaManifest.v1';
export const MUSIC_KEY='ravel.music.v1';
export const MEDIA_INTERVAL=60*60*1000;
export const EMPTY_MEDIA:MediaManifest={motion:null,music:null};
export const MEDIA_LIMIT={motion:8*1024*1024,music:5*1024*1024} as const;
export const MEDIA_TYPE={motion:'video/mp4',music:'audio/mpeg'} as const;

export function validRevision(value:unknown):value is string{
 return typeof value==='string'&&/^[A-Za-z0-9_-]{1,48}$/.test(value);
}
export function readMediaManifest(value:unknown):MediaManifest|null{
 if(!value||typeof value!=='object')return null;
 const {motion=null,music=null}=value as Record<string,unknown>;
 if((motion!==null&&!validRevision(motion))||(music!==null&&!validRevision(music)))return null;
 return {motion:validRevision(motion)?motion:null,music:validRevision(music)?music:null};
}
export function readMusicPreference(value:unknown):MusicPreference{
 const obj:Record<string,unknown>=value&&typeof value==='object'?value as Record<string,unknown>:{};
 const {enabled,volume}=obj;
 return {enabled:enabled!==false,volume:typeof volume==='number'&&Number.isFinite(volume)?Math.round(Math.max(0,Math.min(100,volume))):25};
}
export function mediaAllowed(active:boolean,visible:boolean,enabled:boolean,volume=100){
 return active&&visible&&enabled&&volume>0;
}

declare global {
 interface Window {
  ravelMedia:{
   fetchManifest:()=>Promise<MediaManifest>;
   fetchAsset:(kind:MediaKind,revision:string)=>Promise<ArrayBuffer|number[]>;
   closeSession:(terminate?:boolean)=>Promise<boolean>;
  }
 }
}
