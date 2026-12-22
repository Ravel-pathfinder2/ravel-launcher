import React from 'react';
import {MediaSettings,type LauncherMedia} from './LauncherMedia';
import {MODE_KEY,CUSTOM_KEY,OFFICIAL_CACHE_KEY,OFFICIAL_REFRESH_MS,BUNDLED_WALLPAPER,activeWallpaper,activeHeroCopy,customData,readOfficialTheme,readThemeMode,type ThemeMode} from './themeModel';
const read=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}};
async function verifyImage(source:string,limit=false){
 const image=new Image();
 image.src=source;
 await image.decode();
 if(!image.naturalWidth||!image.naturalHeight||(limit&&(image.naturalWidth>2560||image.naturalHeight>1440)))throw Error('Image invalide');
}
type MediaSettingsModel={media:LauncherMedia;retained:boolean;closing:boolean;onClose:()=>void};
export function useLauncherTheme(fetchOfficial:()=>Promise<string>,enabled:boolean){
 const [custom,setCustom]=React.useState(()=>{const value=read(CUSTOM_KEY);return customData(value)?value:''});
 const [mode,setMode]=React.useState<ThemeMode>(()=>readThemeMode(read(MODE_KEY),read(CUSTOM_KEY)));
 const [officialTheme,setOfficialTheme]=React.useState(()=>readOfficialTheme(read(OFFICIAL_CACHE_KEY)));
 const official=officialTheme?.image||'';
 const [state,setState]=React.useState<'idle'|'loading'|'ready'|'offline'>('idle');
 const [error,setError]=React.useState('');
 const [saving,setSaving]=React.useState(false);
 const lastAttempt=React.useRef(0),generation=React.useRef(0);
 const refreshRef=React.useRef<()=>void>(()=>{});
 const modeRef=React.useRef(mode);
 modeRef.current=mode;
 React.useEffect(()=>{
  let stopped=false,running=false;
  if(!enabled||mode!=='official')return;
  async function refresh(force=false){
   if(stopped||document.hidden||running||(!force&&Date.now()-lastAttempt.current<OFFICIAL_REFRESH_MS))return;
   running=true;lastAttempt.current=Date.now();setState('loading');
   try{
    const payload=await fetchOfficial();
    if(stopped||modeRef.current!=='official')return;
    const next=readOfficialTheme(payload);
    if(!next)throw Error('Thème invalide');
    await verifyImage(next.image,true);
    if(stopped||modeRef.current!=='official')return;
    setOfficialTheme(next);setState('ready');
    try{localStorage.setItem(OFFICIAL_CACHE_KEY,JSON.stringify(next))}catch{/* Keep the verified theme in this session. */}
   }catch{if(!stopped)setState('offline')}
   finally{running=false}
  }
  refreshRef.current=()=>void refresh(true);
  setState(previous=>previous==='loading'?'idle':previous);
  void refresh();
  const timer=window.setInterval(()=>{void refresh()},OFFICIAL_REFRESH_MS);
  const onVisible=()=>{if(!document.hidden)void refresh()};
  document.addEventListener('visibilitychange',onVisible);
  return ()=>{stopped=true;if(running)lastAttempt.current=0;refreshRef.current=()=>{};window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)};
 },[enabled,mode,fetchOfficial]);
 function changeMode(value:ThemeMode){
  if(value!=='official'&&value!=='custom')return;
  modeRef.current=value;setMode(value);
  try{localStorage.setItem(MODE_KEY,value);setError('')}catch{setError('Thème appliqué pour cette session seulement : préférence non enregistrée.')}
 }
 async function chooseCustom(file:File|undefined){
  if(!file)return;
  const attempt=++generation.current;setSaving(true);setError('');
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Image invalide');
   const bitmap=await createImageBitmap(file);
   try{
    const scale=Math.min(1,1920/bitmap.width,1080/bitmap.height);
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponible');
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/webp',.8);
    if(!customData(data))throw Error('Image invalide');
    if(attempt!==generation.current)return;
    localStorage.setItem(CUSTOM_KEY,data);setCustom(data);
   }finally{bitmap.close()}
  }catch{if(attempt===generation.current)setError('Image impossible à enregistrer. Choisissez un PNG, JPEG ou WebP de 12 Mo maximum.')}
  finally{if(attempt===generation.current)setSaving(false)}
 }
 function clearCustom(){
  generation.current++;setSaving(false);
  try{localStorage.removeItem(CUSTOM_KEY);setCustom('');setError('')}catch{setError('Impossible de supprimer le fond personnalisé.')}
 }
 function rejectWallpaper(source:string){
  if(source&&source===custom){setCustom('');setError('Fond personnalisé illisible ; choisissez une autre image.');try{localStorage.removeItem(CUSTOM_KEY)}catch{}}
  if(source&&source===official){setOfficialTheme(null);setState('offline');try{localStorage.removeItem(OFFICIAL_CACHE_KEY)}catch{}}
 }
 const source=React.useMemo(()=>activeWallpaper(mode,custom,official),[mode,custom,official]);
 const copy=activeHeroCopy(mode,officialTheme);
 return {mode,custom,official,source,copy,state,error,saving,mediaSettings:undefined as MediaSettingsModel|undefined,changeMode,chooseCustom,clearCustom,refresh:()=>refreshRef.current(),rejectWallpaper};
}
export function ThemeSettings({theme}:{theme:ReturnType<typeof useLauncherTheme>}){
 return <><div className="wallpaper-settings">
  <h2>Thème du launcher</h2>
  <label>Choisir le thème<select value={theme.mode} onChange={e=>theme.changeMode(e.target.value as ThemeMode)}><option value="official">Ravel officiel</option><option value="custom">Personnalisé</option></select></label>
  {theme.mode==='official'?<>
   <p>Le fond, son animation éventuelle et le texte Ravel sont actualisés par l’administration. Une copie locale ou le thème intégré prend le relais hors connexion.</p>
   <img className="wallpaper-preview" src={theme.official||BUNDLED_WALLPAPER} alt="Aperçu du thème officiel" onError={()=>theme.rejectWallpaper(theme.official)}/>
   <button onClick={()=>{theme.refresh();theme.mediaSettings?.media.refresh()}} disabled={theme.state==='loading'}>{theme.state==='loading'?'Actualisation…':'Actualiser le thème officiel'}</button>
   <p role="status">{theme.state==='ready'?'Thème officiel actualisé.':theme.state==='offline'?'Source indisponible ; thème local conservé.':''}</p>
  </>:<>
   <p>Votre image reste sur cet appareil. Le motto par défaut du launcher s’affiche ; vous pouvez revenir au thème officiel sans supprimer votre image.</p>
   <img className="wallpaper-preview" src={theme.source} alt="Aperçu du fond" onError={()=>theme.rejectWallpaper(theme.source)}/>
   <label>Image PNG, JPEG ou WebP (12 Mo maximum)<input type="file" accept="image/png,image/jpeg,image/webp" disabled={theme.saving} onChange={e=>{void theme.chooseCustom(e.target.files?.[0]);e.target.value=''}}/></label>
   {!theme.custom&&<p>Choisissez une image pour appliquer votre fond personnalisé.</p>}
   <button onClick={theme.clearCustom} disabled={!theme.custom||theme.saving}>Supprimer le fond personnalisé</button>
  </>}
  {theme.error&&<p role="alert" className="server-error">{theme.error}</p>}
 </div>{theme.mediaSettings&&<MediaSettings {...theme.mediaSettings}/>}</>;
}
