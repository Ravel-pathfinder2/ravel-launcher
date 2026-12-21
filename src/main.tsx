import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import Resources, {ResourceFavorites, GameResourceShortcuts} from './ResourceHub';
import {type ResourcePrefs, officialResources, normalizeResourceUrl, readResourcePrefs, sanitizeResourcePrefs, RESOURCE_STORAGE_KEY} from './resources';
import RavelStatus, {StatusOverview, ServiceBadge, useRavelStatus} from './RavelStatus';
import {Embers, StartupReveal, useLauncherMotion} from './LauncherMotion';
import DiagnosticsPanel from './DiagnosticsPanel';
import {GameOpening, GameOpeningError} from './GameOpening';
import {ViewOperations} from './viewOperations';
const pages=['Accueil','Jouer','Codex','Ressources','Statut','Profil','Paramètres'] as const;
type Page=typeof pages[number];
import {type Server, DEFAULT_CODEX, readPersonal, allServers, normalizeServerUrl} from './defaults';
declare global { interface Window { ravel:{serverAvailability?:(url:string)=>Promise<'responding'|'http-error'|'unreachable'>;openServer:(url:string)=>Promise<void>;toggleFullscreen:()=>Promise<void>;closeServer:()=>Promise<void>;reloadServer:()=>Promise<void>;navigateView:(direction:'back'|'forward')=>Promise<void>;saveAccess:(data:{identifier:string;key:string})=>Promise<void>;accessStatus:()=>Promise<{available:boolean;saved:boolean}>;clearAccess:()=>Promise<void>;clearSession:(scope:'codex'|'foundry')=>Promise<void>;openCodex:(url:string)=>Promise<void>;openResource:(url:string)=>Promise<void>} } }
function Servers({onPlay,status}:{onPlay:(s:Server)=>Promise<void>;status:ReturnType<typeof useRavelStatus>}){
 const [servers,setServers]=useState<Server[]>(readPersonal);
 const [name,setName]=useState(''),[url,setUrl]=useState(''),[editing,setEditing]=useState<string|null>(null),[error,setError]=useState('');
 const [preferred,setPreferred]=useState(()=>localStorage.getItem('ravel.preferred')||'');
 function save(next:Server[]){localStorage.setItem('ravel.servers',JSON.stringify(next));setServers(next)}
 function reset(){setName('');setUrl('');setEditing(null)}
 function submit(e:React.FormEvent){e.preventDefault();try{const u=new URL(url.trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!name.trim())throw new Error();const normalized=normalizeServerUrl(u.href);if(!normalized)throw new Error();if(allServers(servers).some(s=>s.id!==editing&&s.url===normalized)){setError('Ce serveur est déjà enregistré.');return}const entry={id:editing||crypto.randomUUID(),name:name.trim(),url:normalized};save(editing?servers.map(s=>s.id===editing?entry:s):[...servers,entry]);reset();setError('')}catch{setError('Vérifiez le nom et l’adresse HTTP ou HTTPS du serveur.')}}
 async function play(s:Server){try{setError('');await onPlay(s)}catch{setError('Impossible d’ouvrir ce serveur.')}}
 return <section className="panel server-select-panel">
  <h1>Jouer</h1>
  <div className="server-list-top">
   <div><p>Choisissez votre serveur de jeu ou votre hub de personnages.</p><p className="server-status-note" role="status">{!status.supported?'Vérification HTTP non disponible sur ce moteur.':status.checking?'Vérification des services…':'État HTTP indicatif, actualisé chaque minute.'}</p></div>
   <button type="button" className="server-refresh" disabled={!status.supported||status.checking} onClick={()=>void status.refresh()}>↻ Actualiser</button>
  </div>
  <div className="server-selection">
   {allServers(servers).sort((a,b)=>Number(b.id===preferred)-Number(a.id===preferred)).map(s=>
    <article className="server server-select-card" key={s.id}>
     <div className="server-row-info">
      <div className="server-row-heading"><h2>{s.name}{s.id===preferred?' ★':''}</h2>{s.official&&<ServiceBadge state={status.results[s.id]} compact/>}</div>
      <p className="server-row-description">{s.hub?'Stockage de personnages uniquement — aucune partie.':s.official?'Serveur de jeu officiel Ravel':'Serveur personnel · non sondé'}</p>
      <p className="server-row-url">{s.url}</p>
     </div>
     <div className="server-actions">
      <button className="primary-action" onClick={()=>void play(s)}>{s.hub?'OUVRIR LE HUB':'JOUER'}</button>
      {!s.hub&&<button aria-pressed={preferred===s.id} onClick={()=>{localStorage.setItem('ravel.preferred',s.id);setPreferred(s.id)}}>Favori</button>}
      {!s.official&&<><button onClick={()=>{setEditing(s.id);setName(s.name);setUrl(s.url)}}>Modifier</button><button onClick={()=>{if(window.confirm('Supprimer ce serveur ?')){save(servers.filter(x=>x.id!==s.id));if(preferred===s.id){localStorage.removeItem('ravel.preferred');setPreferred('')}if(editing===s.id)reset()}}}>Supprimer</button></>}
     </div>
    </article>
   )}
  </div>
  <form className="server-form" onSubmit={submit}><h2>{editing?'Modifier le serveur':'Ajouter un serveur'}</h2><label>Nom<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label>Adresse Foundry<input required type="url" maxLength={2048} placeholder="https://foundry.example.org" value={url} onChange={e=>setUrl(e.target.value)}/></label><div className="server-actions"><button type="submit">{editing?'Enregistrer':'Ajouter'}</button>{editing&&<button type="button" onClick={reset}>Annuler</button>}</div></form>{error&&<p role="alert" className="server-error">{error}</p>}
 </section>
}
function AccessSettings(){
 const [status,setStatus]=useState<{available:boolean;saved:boolean}|null>(null);
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const form=React.useRef<HTMLFormElement>(null);
 async function refresh(){try{setStatus(await window.ravel.accessStatus())}catch{setStatus({available:false,saved:false})}}
 React.useEffect(()=>{void refresh()},[]);
 async function save(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const data=new FormData(e.currentTarget);setBusy(true);setNotice('');try{await window.ravel.saveAccess({identifier:String(data.get('identifier')||''),key:String(data.get('key')||'')});setNotice('Accès chiffrés enregistrés.');await refresh()}catch{setNotice('Enregistrement sécurisé impossible.')}finally{form.current?.reset();setBusy(false)}}
 async function clear(){if(!window.confirm('Supprimer les accès Foundry enregistrés sur cet appareil ?'))return;setBusy(true);try{await window.ravel.clearAccess();setNotice('Accès locaux supprimés.');await refresh()}catch{setNotice('Suppression impossible.')}finally{setBusy(false)}}
 return <div className="server-form"><h2>Accès Foundry (facultatif)</h2><p>Préparation de la connexion automatique. Les accès saisis ne sont pas encore utilisés pour se connecter. Saisissez vos propres accès depuis votre profil Codex. Stockage dans le coffre natif du système, sans export ni récupération automatique.</p><p>{status===null?'Vérification du coffre…':!status.available?'Coffre sécurisé indisponible':status.saved?'Accès enregistrés':'Aucun accès enregistré'}</p><form ref={form} onSubmit={save}><label>Identifiant Foundry<input name="identifier" required maxLength={256} autoComplete="off" disabled={busy||!status?.available}/></label><label>Clé Foundry<input name="key" type="password" required maxLength={2048} autoComplete="off" disabled={busy||!status?.available}/></label><div className="server-actions"><button type="submit" disabled={busy||!status?.available}>Enregistrer dans le coffre</button><button type="button" disabled={busy||!status?.available||!status.saved} onClick={()=>void clear()}>Supprimer les accès locaux</button></div></form><p role="status">{notice}</p></div>
}
function App(){
 const [game,setGame]=useState<(Server&{codex?:boolean})|null>(null);
 const motion=useLauncherMotion();
 const [introPending,setIntroPending]=useState(true);
 const finishIntro=React.useCallback(()=>setIntroPending(false),[]);
 React.useEffect(()=>{if(!motion.enabled)finishIntro()},[motion.enabled,finishIntro]);
 const showIntro=introPending&&motion.enabled&&!game;
 const status=useRavelStatus(window.ravel.serverAvailability,!game);

 const [gameError,setGameError]=useState('');
 const [gameResourceError,setGameResourceError]=useState('');
 const [busy,setBusy]=useState(false),[closing,setClosing]=useState(false);
 const request=React.useRef(0);
 const operations=React.useRef(new ViewOperations());
 async function startGame(s:Server&{codex?:boolean}){
  const pending=operations.current.open(()=>s.codex?window.ravel.openCodex(s.url):window.ravel.openServer(s.url));
  if(!pending)return;
  const current=++request.current;
  setGame(s);setGameError('');setGameResourceError('');setBusy(true);
  try{await pending}
  catch{if(current===request.current)setGameError('Impossible d’ouvrir la vue intégrée. Vérifiez votre connexion, puis réessayez.')}
  finally{if(current===request.current)setBusy(false)}
 }
 async function leaveGame(target?:Page){
  const pending=operations.current.close(()=>window.ravel.closeServer());
  if(!pending)return;
  request.current++;setClosing(true);setBusy(true);setGameResourceError('');
  try{
   await pending;
   setGame(null);setGameError('');
   if(target)setPage(target);
  }catch{setGameResourceError('Impossible de fermer la session. Réessayez.')}
  finally{setClosing(false);setBusy(false)}
 }
 React.useEffect(()=>{
  if(!game)return;
  function shortcut(e:KeyboardEvent){
   if(e.key==='F11'&&!busy&&!gameError){e.preventDefault();void window.ravel.toggleFullscreen().catch(()=>setGameResourceError('Plein écran indisponible.'))}
  }
  window.addEventListener('keydown',shortcut);
  return ()=>window.removeEventListener('keydown',shortcut);
 },[game,busy,gameError]);
 const [sessionBusy,setSessionBusy]=useState(false),[sessionNotice,setSessionNotice]=useState('');
 async function clearSession(scope:'codex'|'foundry'){if(!window.confirm('Effacer les données web locales de '+(scope==='codex'?'Codex':'tous les serveurs Foundry')+' ? Vous devrez vous reconnecter.'))return;setSessionBusy(true);setSessionNotice('');try{await window.ravel.clearSession(scope);setSessionNotice('Demande d’effacement des données locales terminée.')}catch{setSessionNotice('Impossible d’effacer complètement la session.')}finally{setSessionBusy(false)}}
 const [page,setPage]=useState<Page>('Accueil');
 const [error,setError]=useState('');
 const [codex,setCodex]=useState(()=>localStorage.getItem('ravel.codex')||DEFAULT_CODEX);
 const [codexDraft,setCodexDraft]=useState(codex);
 const officialLinks=React.useMemo(()=>officialResources(normalizeResourceUrl(codex)||DEFAULT_CODEX),[codex]);
 const [resourcePrefs,setResourcePrefs]=useState(()=>readResourcePrefs(officialLinks));
 const cleanPrefs=React.useMemo(()=>sanitizeResourcePrefs(resourcePrefs,officialLinks),[resourcePrefs,officialLinks]);
 const [resourceStorageError,setResourceStorageError]=useState('');
 function saveResources(next:ResourcePrefs){
  const clean=sanitizeResourcePrefs(next,officialLinks);
  try{localStorage.setItem(RESOURCE_STORAGE_KEY,JSON.stringify(clean));setResourcePrefs(clean);setResourceStorageError('')}
  catch{setResourceStorageError('Impossible d’enregistrer vos raccourcis sur cet appareil.')}
 }
 async function openResource(url:string){const normalized=normalizeResourceUrl(url);if(!normalized)throw new Error('Adresse invalide');await window.ravel.openResource(normalized)}
 async function openGameResource(url:string){
  const current=request.current;
  setGameResourceError('');
  try{await openResource(url)}
  catch{if(current===request.current)setGameResourceError('Impossible d’ouvrir le navigateur. Réessayez.')}
 }


 const [wallpaper,setWallpaper]=useState(()=>{try{return localStorage.getItem('ravel.wallpaper')||''}catch{return ''}});
 async function chooseWallpaper(file:File|undefined){if(!file)return;try{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw new Error();const bitmap=await createImageBitmap(file);try{const scale=Math.min(1,1920/bitmap.width,1080/bitmap.height);const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');if(!ctx)throw new Error();ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/webp',.8);localStorage.setItem('ravel.wallpaper',data);setWallpaper(data);setError('')}finally{bitmap.close()}}catch{setError('Image impossible à enregistrer. Choisissez un PNG, JPEG ou WebP de 12 Mo maximum.')}} 
 function resetWallpaper(){try{localStorage.removeItem('ravel.wallpaper');setWallpaper('');setError('')}catch{setError('Impossible de réinitialiser le fond.')}}
 const [ambience,setAmbience]=useState(()=>localStorage.getItem('ravel.ambience')==='minimal'?'minimal':'crimson');
 function saveCodex(e:React.FormEvent){e.preventDefault();try{const u=new URL(codexDraft.trim());if(u.protocol!=='https:'||u.username||u.password)throw new Error();localStorage.setItem('ravel.codex',u.href);setCodex(u.href);setCodexDraft(u.href);setError('')}catch{setError('Saisissez une adresse HTTPS valide, sans identifiants.')}}
 async function openCodex(){try{setError('');await startGame({id:'codex',name:'Codex Ravel',url:codex,codex:true})}catch{setError('Impossible d’ouvrir le Codex.')}}
 const [compact,setCompact]=useState(()=>localStorage.getItem('ravel.compact')==='true');
 let favorite:Server|undefined;
 try{const personal=readPersonal();const items=allServers(personal).filter(s=>!s.hub);const preferred=localStorage.getItem('ravel.preferred');favorite=items.find(s=>s.id===preferred)||items.find(s=>s.url===personal.find(p=>p.id===preferred)?.url)}catch{}
 const icons:Record<Page,string>={'Accueil':'⌂','Jouer':'▷','Codex':'▤','Ressources':'▦','Statut':'●','Profil':'♙','Paramètres':'⚙'};
 async function launch(){if(!favorite){setPage('Jouer');return}try{setError('');await startGame(favorite)}catch{setError('Impossible de lancer le serveur. Vérifiez son adresse.')}}
 if(game)return <div className="game-shell">
  <div className="game-toolbar">
   <button disabled={closing} onClick={()=>void leaveGame()}>{closing?'Fermeture…':busy?'← Annuler le chargement':'← Retour au launcher'}</button>
   <span className={'game-title'+(gameResourceError?' game-resource-error':'')} title={gameResourceError||game.name}>{gameResourceError?<span role="alert">{gameResourceError}</span>:game.name}</span>
   {!game.codex&&<GameResourceShortcuts official={officialLinks} prefs={cleanPrefs} onOpen={openGameResource}/>}
   {game.codex&&<><button disabled={busy||!!gameError} title="Précédent" onClick={()=>void window.ravel.navigateView('back').catch(()=>setGameResourceError('Navigation indisponible.'))}>←</button><button disabled={busy||!!gameError} title="Suivant" onClick={()=>void window.ravel.navigateView('forward').catch(()=>setGameResourceError('Navigation indisponible.'))}>→</button></>}
   <button disabled={busy||!!gameError} title="Plein écran (F11 lorsque la barre du launcher a le focus)" onClick={()=>void window.ravel.toggleFullscreen().catch(()=>setGameResourceError('Plein écran indisponible.'))}>⛶ Plein écran</button>
   <button disabled={busy} onClick={()=>void (gameError?startGame(game):window.ravel.reloadServer().then(()=>setGameResourceError('')).catch(()=>setGameResourceError('Rechargement impossible. Revenez au launcher puis réessayez.')))}>{gameError?'↻ Réessayer':'↻ Recharger'}</button>
  </div>
  {busy?<GameOpening name={game.name} animated={motion.enabled} closing={closing}/>:gameError?<GameOpeningError name={game.name} message={gameError} onRetry={()=>void startGame(game)} onStatus={()=>void leaveGame('Statut')}/>:null}
 </div>;
 return <>{showIntro&&<StartupReveal onDone={finishIntro}/>}<div inert={showIntro} className={'shell'+(compact?' compact':'')+(ambience==='minimal'?' minimal':'')}><aside><div className="brand"><span className="brand-logo"><img src="./ravel-shield.ico" alt="Ravel" onError={e=>{e.currentTarget.hidden=true}}/><span className="brand-fallback" aria-hidden="true">RAVEL</span></span><small>LAUNCHER</small></div><div className="nav-label">EXPLORER</div><nav>{pages.map(p=><button key={p} aria-current={page===p?'page':undefined} onClick={()=>{setPage(p);setError('')}}><span aria-hidden="true" className="nav-icon">{icons[p]}</span>{p}</button>)}</nav><div className="sidebar-bottom"><button className="local-label" onClick={()=>setPage('Profil')}><span className="local-dot"/> Profil local</button><footer>V0.2.0 · RUST ALPHA 2</footer></div></aside><main><header><span>RAVEL <span className="header-separator">/</span> {page.toUpperCase()}</span><span className="tag">ALPHA · RUST</span></header><div key={page} className={motion.enabled?'page-enter':undefined}>{page==='Accueil'?<><section className="hero"><div className="hero-art" aria-hidden="true">{wallpaper&&<img className="hero-wallpaper" src={wallpaper} alt=""/>}</div>{motion.enabled&&ambience==='crimson'&&<Embers/>}<div className="hero-content"><p className="eyebrow">PATHFINDER • RAVEL</p><h1>Votre aventure<br/>continue.</h1><p>Le Codex raconte le monde.<br/>Le launcher vous y emmène.</p><div className="hero-actions"><button className={'primary-action play-large'+(motion.enabled?' play-motion':'')} onClick={()=>void launch()}>▷ &nbsp; JOUER</button><button onClick={()=>setPage('Jouer')}>Gérer les serveurs</button></div><p className="favorite-label">{favorite?'Serveur sélectionné : '+favorite.name:'Choisissez votre serveur de jeu'}{favorite?.official&&<ServiceBadge state={status.results[favorite.id]} compact/>}</p>{error&&<p role="alert" className="server-error">{error}</p>}</div><div className="hero-index">01 / RAVEL</div></section><StatusOverview status={status} onOpen={()=>setPage('Statut')}/><div className="section-heading"><h2>Votre espace</h2><span>ACCÈS RAPIDES</span></div><section className="cards"><button className="feature-card" onClick={()=>setPage('Jouer')}><span className="card-icon">◇</span><h2>Vos aventures</h2><p>Retrouvez et gérez vos serveurs Foundry.</p><span className="card-link">Ouvrir les serveurs →</span></button><button className="feature-card" onClick={()=>setPage('Codex')}><span className="card-icon">▤</span><h2>Le Codex</h2><p>Les ressources de Ravel, à portée de main.</p><span className="card-link">Explorer →</span></button><button className="feature-card" onClick={()=>setPage('Ressources')}><span className="card-icon">▦</span><h2>Ressources</h2><p>Vos liens Ravel et outils Pathfinder.</p><span className="card-link">Voir les raccourcis →</span></button><button className="feature-card" onClick={()=>setPage('Paramètres')}><span className="card-icon">⚙</span><h2>Votre launcher</h2><p>Personnalisez votre expérience locale.</p><span className="card-link">Paramètres →</span></button></section><ResourceFavorites official={officialLinks} prefs={cleanPrefs} onChange={saveResources} onOpen={openResource} onBrowse={()=>setPage('Ressources')}/>{resourceStorageError&&<p role="alert" className="server-error">{resourceStorageError}</p>}</>:page==='Jouer'?<Servers status={status} onPlay={startGame}/>:page==='Statut'?<><RavelStatus status={status}/><DiagnosticsPanel status={status} onSessions={()=>setPage('Profil')}/></>:page==='Ressources'?<><Resources official={officialLinks} prefs={cleanPrefs} onChange={saveResources} onOpen={openResource}/>{resourceStorageError&&<p role="alert" className="server-error">{resourceStorageError}</p>}</>:<section className="panel"><h1>{page}</h1>{page==='Profil'?<><h2>Compte Ravel</h2><p>Vous utilisez actuellement un profil local. Aucun compte Discord associé.</p><button disabled>Se connecter avec Discord — à venir</button><p>L’association nécessite une interface d’authentification autorisée. Aucun identifiant Foundry ni droit MJ n’est encore récupéré.</p><button onClick={()=>void openCodex()}>Accéder au Codex intégré</button><button onClick={()=>setPage('Paramètres')}>Configurer mes accès Foundry</button><div className="server-form"><h2>Confidentialité et sessions</h2><p>Effacez les cookies, le stockage web et le cache de la session choisie. Les préférences du launcher restent conservées. Les données enregistrées sur les serveurs ne sont pas supprimées.</p><div className="server-actions"><button disabled={sessionBusy} onClick={()=>void clearSession('codex')}>Effacer la session Codex</button><button disabled={sessionBusy} onClick={()=>void clearSession('foundry')}>Effacer les sessions Foundry</button></div><p role="status">{sessionNotice}</p></div></>:page==='Codex'?<><p>Accédez au Codex directement dans le launcher. La connexion reste gérée par le site.</p>{codex?<><p>{codex}</p><button className="primary-action" onClick={()=>void openCodex()}>Ouvrir le Codex</button></>:<p>Configurez d’abord l’adresse officielle de votre Codex.</p>}<form className="server-form" onSubmit={saveCodex}><label>Adresse du Codex<input type="url" required value={codexDraft} onChange={e=>setCodexDraft(e.target.value)} placeholder="https://…" /></label><div className="server-actions"><button type="submit">Enregistrer</button><button type="button" onClick={()=>{localStorage.removeItem('ravel.codex');setCodex(DEFAULT_CODEX);setCodexDraft(DEFAULT_CODEX);setError('')}}>Restaurer l’adresse officielle</button></div></form></>:<><p>Préférences enregistrées sur cet appareil.</p><AccessSettings/><label className="setting-row"><span>Navigation compacte</span><input type="checkbox" checked={compact} onChange={e=>{setCompact(e.target.checked);localStorage.setItem('ravel.compact',String(e.target.checked))}}/></label><label className="setting-row"><span>Ambiance de l’accueil</span><select value={ambience} onChange={e=>{setAmbience(e.target.value==='minimal'?'minimal':'crimson');localStorage.setItem('ravel.ambience',e.target.value)}}><option value="crimson">Pourpre Codex</option><option value="minimal">Anthracite sobre</option></select></label><label className="setting-row"><span>Animations du launcher{motion.reduced&&<small className="motion-note">Le système demande de réduire les animations.</small>}</span><input type="checkbox" checked={motion.preferred} onChange={e=>motion.setMotion(e.target.checked)}/></label><div className="wallpaper-settings"><h2>Illustration de l’accueil</h2><p>Choisissez une image locale. Elle reste sur cet appareil.</p>{wallpaper&&<img className="wallpaper-preview" src={wallpaper} alt="Aperçu du fond personnalisé"/>}<label>Image PNG, JPEG ou WebP (12 Mo maximum)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void chooseWallpaper(e.target.files?.[0]);e.target.value=''}}/></label><button onClick={resetWallpaper} disabled={!wallpaper}>Restaurer le fond par défaut</button></div></>}{error&&<p role="alert" className="server-error">{error}</p>}<button onClick={()=>setPage('Accueil')}>Retour à l’accueil</button></section>}</div></main></div></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
