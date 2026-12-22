import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import './portal.css';
import Resources, {ResourceFavorites, GameResourceShortcuts} from './ResourceHub';
import {type ResourcePrefs, officialResources, normalizeResourceUrl, readResourcePrefs, sanitizeResourcePrefs, RESOURCE_STORAGE_KEY} from './resources';
import RavelStatus, {StatusOverview, ServiceBadge, useRavelStatus} from './RavelStatus';
import {MaintenanceNotices,MaintenanceOverview,useMaintenanceNotices} from './MaintenanceNotices';
import {Embers, StartupReveal, useLauncherMotion} from './LauncherMotion';
import DiagnosticsPanel from './DiagnosticsPanel';
import UpdatePanel, {useLauncherUpdate, type UpdateOffer} from './UpdatePanel';
import {GameOpening, GameOpeningError} from './GameOpening';
import {ViewOperations} from './viewOperations';
import {toolbarResizeTarget, TOOLBAR_REVEAL_MS, TOOLBAR_HIDE_MS} from './gameToolbar';
import {PORTAL_PAGES as pages, type PortalPage as Page, type PortalLink, type CodexMode, CODEX_PERSONAL_LINKS, readCodexMode, officialCodexAccountUrl, portalCodexUrl, selectedPlayServer} from './portalModel';
import {PortalIcon, PAGE_ICONS, LaunchDock, PortalDirectory, PortalHomeSections, PortalVersion} from './Portal';
import {DiscordAccountPanel, useDiscordAccount, type DiscordProfile} from './DiscordAccount';
import {PresenceSettings, useDiscordPresence, usePresencePreference} from './DiscordPresence';
import {presenceActivity, type PresenceActivity, type PresenceStatus} from './presenceModel';
import {ConnectedWelcome} from './ConnectedWelcome';
import {WELCOME_KEY, readWelcomeChoice, welcomeStage, type WelcomeChoice} from './welcomeModel';
import {ThemeSettings,useLauncherTheme} from './LauncherTheme';
import {useLauncherMedia} from './LauncherMedia';
import {BUNDLED_WALLPAPER} from './themeModel';
import {type Server, DEFAULT_CODEX, readPersonal, allServers, normalizeServerUrl} from './defaults';
declare global { interface Window { ravel:{fetchOfficialTheme:()=>Promise<string>;fetchMaintenance:()=>Promise<string>;presenceSync:(activity:PresenceActivity|null,retry:boolean)=>Promise<PresenceStatus>;discordLogin:()=>Promise<DiscordProfile>;discordStatus:()=>Promise<DiscordProfile|null>;discordLogout:()=>Promise<{revoked:boolean}>;discordCancel:()=>Promise<void>;checkUpdates:()=>Promise<UpdateOffer|null>;installUpdate:(version:string)=>Promise<void>;serverAvailability?:(url:string)=>Promise<'responding'|'http-error'|'unreachable'>;openServer:(url:string)=>Promise<void>;toggleFullscreen:()=>Promise<void>;setImmersive:(enabled:boolean)=>Promise<void>;closeServer:()=>Promise<void>;reloadServer:()=>Promise<void>;navigateView:(direction:'back'|'forward')=>Promise<void>;saveAccess:(data:{identifier:string;key:string})=>Promise<void>;accessStatus:()=>Promise<{available:boolean;saved:boolean}>;clearAccess:()=>Promise<void>;clearSession:(scope:'codex'|'foundry')=>Promise<void>;openCodex:(url:string)=>Promise<void>;openResource:(url:string)=>Promise<void>} } }
function Servers({onPlay,status,servers,onSave,preferred,onPreferred}:{onPlay:(s:Server)=>Promise<void>;status:ReturnType<typeof useRavelStatus>;servers:Server[];onSave:(servers:Server[])=>void;preferred:string;onPreferred:(id:string)=>void}){
 const [name,setName]=useState(''),[url,setUrl]=useState(''),[editing,setEditing]=useState<string|null>(null),[error,setError]=useState(''),[formOpen,setFormOpen]=useState(false);
 function save(next:Server[]){onSave(next)}
 function reset(){setName('');setUrl('');setEditing(null);setFormOpen(false)}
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
    <article className={'server server-select-card'+(s.hub?' hub-card':'')} key={s.id}>
     <div className="server-row-info">
      <div className="server-row-heading"><h2>{s.name}{s.id===preferred?' ★':''}</h2>{s.official&&<ServiceBadge state={status.results[s.id]} compact/>}</div>
      <p className="server-row-description">{s.hub?'Stockage de personnages uniquement — aucune partie.':s.official?'Serveur de jeu officiel Ravel':'Serveur personnel · non sondé'}</p>
      <p className="server-row-url">{s.url}</p>
     </div>
     <div className="server-actions">
      <button className="primary-action" onClick={()=>void play(s)}>{s.hub?'OUVRIR LE HUB':'JOUER'}</button>
      {!s.hub&&<button aria-pressed={preferred===s.id} onClick={()=>{onPreferred(preferred===s.id?'':s.id)}}>Favori</button>}
      {!s.official&&<><button onClick={()=>{setEditing(s.id);setName(s.name);setUrl(s.url);setFormOpen(true)}}>Modifier</button><button onClick={()=>{if(window.confirm('Supprimer ce serveur ?')){save(servers.filter(x=>x.id!==s.id));if(preferred===s.id){onPreferred('')}if(editing===s.id)reset()}}}>Supprimer</button></>}
     </div>
    </article>
   )}
  </div>
  <div className="portal-server-add"><button type="button" aria-expanded={formOpen} onClick={()=>{if(formOpen)reset();else setFormOpen(true)}}><PortalIcon name="plus"/> {formOpen?'Fermer le formulaire':'Ajouter un serveur personnel'}</button></div>{formOpen&&<form className="server-form" onSubmit={submit}><h2>{editing?'Modifier le serveur':'Ajouter un serveur'}</h2><label>Nom<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label>Adresse Foundry<input required type="url" maxLength={2048} placeholder="https://foundry.example.org" value={url} onChange={e=>setUrl(e.target.value)}/></label><div className="server-actions"><button type="submit">{editing?'Enregistrer':'Ajouter'}</button><button type="button" onClick={reset}>Annuler</button></div></form>}{error&&<p role="alert" className="server-error">{error}</p>}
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
 const [foundryRetained,setFoundryRetained]=useState(false);
 const motion=useLauncherMotion();
 const [introPending,setIntroPending]=useState(true);
 const finishIntro=React.useCallback(()=>setIntroPending(false),[]);
 React.useEffect(()=>{if(!motion.enabled)finishIntro()},[motion.enabled,finishIntro]);
 const showIntro=introPending&&motion.enabled&&!game;
 const status=useRavelStatus(window.ravel.serverAvailability,!game);

 const [immersive,setImmersive]=useState(false),[immersiveBusy,setImmersiveBusy]=useState(false);
 const [autoHide,setAutoHide]=useState(false),[hovered,setHovered]=useState(false),[keyboardFocus,setKeyboardFocus]=useState(false);
 const [resizeFailed,setResizeFailed]=useState(false);
 const toolbarRef=React.useRef<HTMLDivElement>(null);
 React.useEffect(()=>{
  const clearToolbarFocus=()=>{setHovered(false);setKeyboardFocus(false)};
  window.addEventListener('blur',clearToolbarFocus);
  return ()=>window.removeEventListener('blur',clearToolbarFocus);
 },[]);
 const [gameError,setGameError]=useState('');
 const [gameResourceError,setGameResourceError]=useState('');
 const [busy,setBusy]=useState(false),[closing,setClosing]=useState(false);
 const request=React.useRef(0);
 const operations=React.useRef(new ViewOperations());
 function resetToolbar(){
  setAutoHide(false);setHovered(false);setKeyboardFocus(false);setImmersive(false);setResizeFailed(false);
 }
 React.useEffect(()=>{
  if(!game||game.codex||busy||closing||gameError||immersiveBusy||resizeFailed)return;
  const target=toolbarResizeTarget(autoHide,hovered,keyboardFocus,immersive);
  if(target===null)return;
  const current=request.current;
  const timeout=window.setTimeout(()=>{
   if(current!==request.current)return;
   const pending=operations.current.resize(()=>window.ravel.setImmersive(target));
   if(!pending)return;
   setImmersiveBusy(true);
   void pending.then(()=>{
    setImmersive(target);
   },()=>{
    if(current===request.current){setResizeFailed(true);setGameResourceError('Mode immersif indisponible.');}
   }).finally(()=>{
    setImmersiveBusy(false);
   });
  },target?TOOLBAR_HIDE_MS:TOOLBAR_REVEAL_MS);
  return ()=>window.clearTimeout(timeout);
 },[game,busy,closing,gameError,immersiveBusy,resizeFailed,autoHide,hovered,keyboardFocus,immersive]);
 function toggleAutoHide(){
  if(resizeFailed){setResizeFailed(false);setGameResourceError('');setAutoHide(!immersive);return}
  setAutoHide(!autoHide);
 }
 function toolbarFocus(e:React.FocusEvent<HTMLDivElement>){
  setKeyboardFocus((e.target as HTMLElement).matches(':focus-visible'));
 }
 function toolbarBlur(e:React.FocusEvent<HTMLDivElement>){
  if(!e.currentTarget.contains(e.relatedTarget))setKeyboardFocus(false);
 }

 async function startGame(s:Server&{codex?:boolean}){
  const pending=operations.current.open(()=>{media.pauseForSession();return s.codex?window.ravel.openCodex(s.url):window.ravel.openServer(s.url)});
  if(!pending)return;
  media.pauseForSession();
  const current=++request.current;
  resetToolbar();setGame(s);setGameError('');setGameResourceError('');setBusy(true);
  try{await pending;if(current===request.current)setFoundryRetained(!s.codex)}
  catch{if(current===request.current)setGameError('Impossible d’ouvrir la vue intégrée. Vérifiez votre connexion, puis réessayez.')}
  finally{if(current===request.current)setBusy(false)}
 }
 async function leaveGame(target?:Page){
  const pending=operations.current.close(async()=>{setFoundryRetained(await window.ravelMedia.closeSession())});
  if(!pending)return false;
  request.current++;setClosing(true);setBusy(true);setGameResourceError('');
  try{
   await pending;
   resetToolbar();setGame(null);setGameError('');
   if(target)setPage(target);
   return true;
  }catch{setGameResourceError('Impossible de fermer la session. Réessayez.');return false}
  finally{setClosing(false);setBusy(false)}
 }
 async function closeRetainedTable(){
  if(!foundryRetained||game||!window.confirm('Fermer la table Foundry conservée ? Vous serez déconnecté de cette vue, sans effacer vos accès.'))return;
  const pending=operations.current.close(async()=>{setFoundryRetained(await window.ravelMedia.closeSession(true))});
  if(!pending)return;
  setClosing(true);setError('');
  try{await pending}catch{setError('Impossible de fermer la table conservée. Réessayez.')}
  finally{setClosing(false)}
 }
 React.useEffect(()=>{
  if(!game)return;
  function shortcut(e:KeyboardEvent){
   if(e.key==='F11'&&!busy&&!gameError){e.preventDefault();if(!e.repeat)void window.ravel.toggleFullscreen().catch(()=>setGameResourceError('Plein écran indisponible.'))}
  }
  window.addEventListener('keydown',shortcut);
  return ()=>window.removeEventListener('keydown',shortcut);
 },[game,busy,gameError]);
 const [sessionBusy,setSessionBusy]=useState(false),[sessionNotice,setSessionNotice]=useState('');
 async function clearSession(scope:'codex'|'foundry'){if(!window.confirm('Effacer les données web locales de '+(scope==='codex'?'Codex':'tous les serveurs Foundry')+' ? Vous devrez vous reconnecter.'))return;setSessionBusy(true);setSessionNotice('');try{await window.ravel.clearSession(scope);setFoundryRetained(false);setSessionNotice('Demande d’effacement des données locales terminée.')}catch{setSessionNotice('Impossible d’effacer complètement la session.')}finally{setSessionBusy(false)}}
 const [page,setPage]=useState<Page>('Accueil');
 const [welcomeChoice,setWelcomeChoice]=useState<WelcomeChoice|null>(()=>{try{return readWelcomeChoice(localStorage.getItem(WELCOME_KEY))}catch{return null}});
 const discordAccount=useDiscordAccount(!game);
 const welcome=welcomeStage(welcomeChoice,!!discordAccount.state.profile);
 const theme=useLauncherTheme(window.ravel.fetchOfficialTheme,welcome==='portal'&&!showIntro&&!game);
 const update=useLauncherUpdate(welcome==='portal'&&!showIntro&&!game,window.ravel.checkUpdates,window.ravel.installUpdate);
 const maintenance=useMaintenanceNotices(window.ravel.fetchMaintenance,welcome==='portal'&&!showIntro&&!game);
 const presencePreference=usePresencePreference();
 const media=useLauncherMedia(!game&&!foundryRetained&&!closing&&!sessionBusy,motion.enabled&&theme.mode==='official',window.ravelMedia.fetchManifest,window.ravelMedia.fetchAsset);
 // The hook returns a fresh presentation model each render.
 theme.mediaSettings={media,retained:foundryRetained,closing,onClose:()=>void closeRetainedTable()};
 const presence=useDiscordPresence(presenceActivity(presencePreference.enabled,welcome==='portal'&&!showIntro,game?(game.codex?'codex':'table'):null,!busy&&!closing&&!gameError));
 const [welcomeCodexOpened,setWelcomeCodexOpened]=useState(false);
 const mainRef=React.useRef<HTMLElement>(null);
 React.useEffect(()=>{if(mainRef.current)mainRef.current.scrollTop=0},[page]);
 const [error,setError]=useState('');
 const [codex,setCodex]=useState(()=>localStorage.getItem('ravel.codex')||DEFAULT_CODEX);
 const [codexDraft,setCodexDraft]=useState(codex);
 const [codexMode,setCodexMode]=useState<CodexMode>(()=>{try{return readCodexMode(localStorage.getItem('ravel.codexMode'))}catch{return 'integrated'}});
 const [accountBusy,setAccountBusy]=useState(false);
 const [accountNotice,setAccountNotice]=useState('');
 const officialAccount=officialCodexAccountUrl(codex,'login')!==null;
 function saveCodexMode(mode:CodexMode){
  setCodexMode(mode);
  try{localStorage.setItem('ravel.codexMode',mode);return true}catch{return false}
 }
 async function openCodexAccount(action:'login'|'logout'){
  const url=officialCodexAccountUrl(codex,action);
  if(!url||accountBusy)return false;
  setAccountBusy(true);setAccountNotice('');
  try{
   await openResource(url);
   if(action==='login'){
    const saved=saveCodexMode('browser');
    setAccountNotice('Page de connexion ouverte. Terminez la connexion Discord dans le navigateur ; le launcher ne peut pas vérifier son résultat.'+(saved?'':' Préférence non enregistrée sur cet appareil.'));
   }else setAccountNotice('Page de déconnexion ouverte. Vérifiez le résultat dans le navigateur.');
   return true;
  }catch{setAccountNotice('Impossible d’ouvrir le navigateur. Réessayez.');return false}
  finally{setAccountBusy(false)}
 }
 async function openWelcomeCodex(){
  if(officialAccount){if(await openCodexAccount('login'))setWelcomeCodexOpened(true);return}
  if(accountBusy)return;
  const url=portalCodexUrl(codex);
  if(!url){setAccountNotice('Configurez une adresse HTTPS valide pour le Codex dans Paramètres.');return}
  setAccountBusy(true);setAccountNotice('');
  try{
   await openResource(url);
   const saved=saveCodexMode('browser');
   setWelcomeCodexOpened(true);
   setAccountNotice('Codex ouvert dans le navigateur. Utilisez son parcours de connexion.'+(saved?'':' Préférence non enregistrée sur cet appareil.'));
  }catch{setAccountNotice('Impossible d’ouvrir le navigateur. Réessayez.')}
  finally{setAccountBusy(false)}
 }
 function finishWelcome(choice:WelcomeChoice){
  if(accountBusy||(choice==='connected'&&(!discordAccount.state.profile||discordAccount.state.busy))||(choice==='guest'&&(discordAccount.state.busy==='login'||discordAccount.state.busy==='logout')))return;
  setWelcomeChoice(choice);
  try{localStorage.setItem(WELCOME_KEY,choice)}catch{setError('Préférence de premier lancement non enregistrée sur cet appareil.')}
  setPage('Accueil');
 }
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


 function saveCodex(e:React.FormEvent){e.preventDefault();try{const u=new URL(codexDraft.trim());if(u.protocol!=='https:'||u.username||u.password)throw new Error();localStorage.setItem('ravel.codex',u.href);setCodex(u.href);setCodexDraft(u.href);setError('')}catch{setError('Saisissez une adresse HTTPS valide, sans identifiants.')}}
 const [compact,setCompact]=useState(()=>localStorage.getItem('ravel.compact')==='true');
 const [personal,setPersonal]=useState<Server[]>(readPersonal);
 const [preferred,setPreferred]=useState(()=>localStorage.getItem('ravel.preferred')||'');
 const [selected,setSelected]=useState(()=>localStorage.getItem('ravel.selectedServer')||'');
 const availableServers=allServers(personal);
 const favorite=selectedPlayServer(availableServers,selected,preferred);
 function savePersonal(next:Server[]){localStorage.setItem('ravel.servers',JSON.stringify(next));setPersonal(next);if(selected&&!allServers(next).some(s=>s.id===selected)){localStorage.removeItem('ravel.selectedServer');setSelected('')}}
 function chooseServer(id:string){localStorage.setItem('ravel.selectedServer',id);setSelected(id)}
 function choosePreferred(id:string){if(id){localStorage.setItem('ravel.preferred',id);chooseServer(id)}else localStorage.removeItem('ravel.preferred');setPreferred(id)}
 function showPage(target:Page){setPage(target);setError('');setAccountNotice('')}
 const codexAccess={codexMode,onConnect:officialAccount?()=>void openCodexAccount('login'):undefined,accountBusy,accountNotice};
 async function openPortalLink(link:PortalLink){
  setError('');
  if(link.external){
   try{await openResource(link.external)}catch{setError('Impossible d’ouvrir cette ressource dans le navigateur. Réessayez.')}
   return;
  }
  const url=portalCodexUrl(codex,link.route);
  if(!url){setError('Configurez une adresse HTTPS valide pour le Codex.');return}
  if(codexMode==='browser'){
   try{await openResource(url)}catch{setError('Impossible d’ouvrir le Codex dans le navigateur. Réessayez.')}
   return;
  }
  await startGame({id:'codex',name:link.title,url,codex:true});
 }
 async function openCodex(){await openPortalLink({title:'Codex Ravel',description:'',icon:'book'})}
 async function playServer(server:Server){if(!server.hub)chooseServer(server.id);await startGame(server)}
 async function launch(){if(!favorite){showPage('Jouer');return}setError('');await playServer(favorite)}
 async function launchFromCodex(){if(await leaveGame(favorite?undefined:'Jouer')){if(favorite)await playServer(favorite)}}
 if(welcome!=='portal')return <>{showIntro&&<StartupReveal onDone={finishIntro}/>}<div inert={showIntro}><ConnectedWelcome stage={welcome} account={discordAccount} officialCodex={officialAccount} codexBusy={accountBusy} codexOpened={welcomeCodexOpened} codexNotice={accountNotice} onCodex={()=>void openWelcomeCodex()} onFinish={finishWelcome}/></div></>;
 if(game)return <div className="game-shell">
  <div ref={toolbarRef} className={'game-toolbar'+(immersive?' immersive-toolbar':'')} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={toolbarFocus} onBlurCapture={toolbarBlur} onKeyDownCapture={()=>{if(toolbarRef.current?.contains(document.activeElement))setKeyboardFocus(true)}}>
   <button disabled={closing} onClick={()=>void leaveGame()}>{closing?'Fermeture…':busy?'← Annuler le chargement':'← Retour au launcher'}</button>
   {!game.codex&&<button className="game-immersive-toggle" disabled={busy||!!gameError} aria-pressed={autoHide} title={autoHide?'Garder la barre toujours visible':'Réduire la barre automatiquement hors survol'} onClick={toggleAutoHide}>{autoHide?'Épingler la barre':'Immersif'}</button>}
   <span className={'game-title'+(gameResourceError?' game-resource-error':'')} title={gameResourceError||game.name}>{gameResourceError?<span role="alert">{gameResourceError}</span>:game.name}</span>
   {!immersive&&!game.codex&&<GameResourceShortcuts official={officialLinks} prefs={cleanPrefs} onOpen={openGameResource}/>}
   {!immersive&&!game.codex&&<button disabled={busy||closing} className="game-status-button" title="Ravel Status — la session Foundry reste ouverte" aria-label="Ravel Status" onClick={()=>void leaveGame('Statut')}><PortalIcon name="activity"/></button>}
   {game.codex&&<><button disabled={busy||!!gameError} title="Précédent" onClick={()=>void window.ravel.navigateView('back').catch(()=>setGameResourceError('Navigation indisponible.'))}>←</button><button disabled={busy||!!gameError} title="Suivant" onClick={()=>void window.ravel.navigateView('forward').catch(()=>setGameResourceError('Navigation indisponible.'))}>→</button></>}
   <button disabled={busy||!!gameError} title="Plein écran (F11 sous Windows)" aria-label="Plein écran" onClick={()=>void window.ravel.toggleFullscreen().catch(()=>setGameResourceError('Plein écran indisponible.'))}>{immersive?'⛶':'⛶ Plein écran'}</button>
   {!immersive&&<button disabled={busy} onClick={()=>void (gameError?startGame(game):window.ravel.reloadServer().then(()=>setGameResourceError('')).catch(()=>setGameResourceError('Rechargement impossible. Revenez au launcher puis réessayez.')))}>{gameError?'↻ Réessayer':'↻ Recharger'}</button>}
   {game.codex&&<button className="game-codex-external" disabled={closing} title="Ouvrir la page d’entrée du Codex dans le navigateur" aria-label="Ouvrir la page d’entrée du Codex dans le navigateur" onClick={()=>void openGameResource(game.url)}><PortalIcon name="external"/></button>}
   {game.codex&&<button className="primary-action game-play" disabled={busy||closing} onClick={()=>void launchFromCodex()}><PortalIcon name="play"/> Jouer</button>}
  </div>
  {busy?<GameOpening name={game.name} animated={motion.enabled} closing={closing}/>:gameError?<GameOpeningError name={game.name} message={gameError} onRetry={()=>void startGame(game)} onStatus={()=>void leaveGame('Statut')}/>:null}
 </div>;
 return <>{showIntro&&<StartupReveal onDone={finishIntro}/>}<div inert={showIntro} className={'shell portal-shell'+(compact?' compact':'')}>
 <aside className="portal-sidebar">
  <button className="portal-brand" onClick={()=>showPage('Accueil')} aria-label="Ravel Launcher — accueil" title="Ravel Launcher — accueil"><img src="./ravel-shield.ico" alt=""/><span><strong>RAVEL</strong><small>LAUNCHER</small></span></button>
  <nav aria-label="Navigation principale">{pages.map(p=><button key={p} aria-label={p==='Statut'?'Ravel Status':p} title={p==='Statut'?'Ravel Status':p} aria-current={page===p?'page':undefined} onClick={()=>showPage(p)}><PortalIcon name={PAGE_ICONS[p]}/><span>{p==='Statut'?'Ravel Status':p}</span></button>)}</nav>
  <div className="portal-sidebar-bottom"><PortalVersion/><button onClick={()=>showPage('Profil')} className="portal-local" aria-label={discordAccount.state.profile?.name||'Profil local'} title={discordAccount.state.profile?.name||'Profil local'}>{discordAccount.state.profile?.avatar?<img className="portal-account-avatar" src={discordAccount.state.profile.avatar} alt=""/>:<PortalIcon name="user"/>}<span>{discordAccount.state.profile?.name||'Profil local'}</span></button></div>
 </aside>
 <main ref={mainRef} className="portal-main">
  <header className="portal-topbar"><span className="portal-breadcrumb"><span>Ravel</span><span aria-hidden="true">/</span><strong>{page==='Statut'?'Ravel Status':page}</strong></span><button className="portal-top-settings" aria-label="Paramètres du launcher" onClick={()=>showPage('Paramètres')}><PortalIcon name="settings"/></button></header>
  {update.state.kind==='available'&&page!=='Paramètres'&&<div className="server-actions update-result" role="status"><span>{update.installing?'Installation en cours…':'Ravel Launcher v'+update.state.offer.version+' disponible'}</span><button type="button" onClick={()=>showPage('Paramètres')}>Mises à jour</button></div>}
  {error&&<p role="alert" className="server-error portal-error">{error}</p>}<div key={page} className={motion.enabled?'page-enter':undefined}>
  {page==='Accueil'?<>
   <section className="hero portal-hero"><div className="hero-art" aria-hidden="true">{theme.source!==BUNDLED_WALLPAPER&&<img className="hero-wallpaper" src={theme.source} alt="" onError={()=>theme.rejectWallpaper(theme.source)}/>}{media.video&&!showIntro&&<video className="hero-wallpaper hero-motion" src={media.video} poster={theme.source} muted autoPlay loop playsInline preload="metadata" onError={media.rejectVideo}/>}</div>{motion.enabled&&<Embers/>}
    <div className="hero-content"><div className="portal-hero-emblem"><img src="./ravel-shield.ico" alt=""/></div><h1>{theme.copy.title}</h1><p>{theme.copy.subtitle}</p><div className="hero-actions"><button className="portal-hero-link" onClick={()=>showPage('Aventures')}>Explorer les aventures <PortalIcon name="arrow"/></button></div></div>
   </section>
   <PortalHomeSections onPage={showPage} onOpen={link=>void openPortalLink(link)} {...codexAccess}/>
   <MaintenanceOverview model={maintenance} onOpen={()=>showPage('Statut')}/>
   <StatusOverview status={status} onOpen={()=>showPage('Statut')}/>
   <ResourceFavorites official={officialLinks} prefs={cleanPrefs} onChange={saveResources} onOpen={openResource} onBrowse={()=>showPage('Ressources')}/>
   {resourceStorageError&&<p role="alert" className="server-error">{resourceStorageError}</p>}
  </>:page==='Jouer'?<Servers status={status} onPlay={playServer} servers={personal} onSave={savePersonal} preferred={preferred} onPreferred={choosePreferred}/>:page==='Statut'?<><RavelStatus status={status} announcements={<MaintenanceNotices model={maintenance}/>}/><DiagnosticsPanel status={status} onSessions={()=>setPage('Profil')}/></>:page==='Ressources'?<><Resources official={officialLinks} prefs={cleanPrefs} onChange={saveResources} onOpen={openResource}/>{resourceStorageError&&<p role="alert" className="server-error">{resourceStorageError}</p>}</>:page==='Personnages'||page==='Aventures'||page==='Codex'||page==='Communauté'?<PortalDirectory page={page} onOpen={link=>void openPortalLink(link)} customCodex={!officialAccount} {...codexAccess}/>:<section className="panel portal-settings-panel"><h1>{page}</h1>{page==='Profil'?<><h2>Ravel Connected</h2><DiscordAccountPanel account={discordAccount}/><h3>Connexion au Codex</h3><p>Connectez-vous avec Discord sur le Codex, dans votre navigateur habituel. Le Codex conserve votre session et vos droits ; le launcher ne les lit pas.</p>{officialAccount?<div className="server-actions"><button className="primary-action" disabled={accountBusy} onClick={()=>void openCodexAccount('login')}>Se connecter au Codex avec Discord</button><button disabled={accountBusy} onClick={()=>void openCodexAccount('logout')}>Déconnexion Codex (navigateur)</button></div>:<p className="portal-inline-note">Codex personnalisé : utilisez le parcours de connexion proposé par ce site. Les actions de connexion officielles Ravel sont réservées à l’adresse officielle.</p>}<p role="status">{accountNotice}</p><label className="setting-row"><span>Ouvrir les pages du Codex</span><select value={codexMode} onChange={e=>{const saved=saveCodexMode(readCodexMode(e.target.value));setAccountNotice(saved?'':'Impossible d’enregistrer la préférence sur cet appareil.')}}><option value="integrated">Vue intégrée</option><option value="browser">Navigateur par défaut</option></select></label><p className="portal-inline-note">{codexMode==='browser'?'Les raccourcis utilisent votre navigateur et sa session Codex si elle est encore valide.':'La vue intégrée possède sa propre session ; elle ne partage pas les cookies du navigateur.'}</p><div className="server-actions"><button onClick={()=>void openCodex()}>Accéder au Codex</button><button onClick={()=>void openPortalLink(CODEX_PERSONAL_LINKS[0])}>Mon profil Codex</button><button onClick={()=>void openPortalLink(CODEX_PERSONAL_LINKS[3])}>Paramètres du compte Codex</button><button onClick={()=>setPage('Paramètres')}>Configurer mes accès Foundry</button></div><div className="server-form"><h2>Confidentialité et sessions</h2><p>Effacez les cookies, le stockage web et le cache de la vue intégrée choisie. Ceci ne déconnecte pas le navigateur externe. Les préférences du launcher restent conservées. Les données enregistrées sur les serveurs ne sont pas supprimées.</p><div className="server-actions"><button disabled={sessionBusy} onClick={()=>void clearSession('codex')}>Effacer la session Codex</button><button disabled={sessionBusy} onClick={()=>void clearSession('foundry')}>Effacer les sessions Foundry</button></div><p role="status">{sessionNotice}</p></div></>:<><p>Préférences enregistrées sur cet appareil.</p><h2 className="portal-settings-title">Compte et sécurité</h2><AccessSettings/><PresenceSettings preference={presencePreference} presence={presence}/><div className="portal-settings-group"><h2>Adresse du Codex</h2><form className="server-form" onSubmit={saveCodex}><label>Adresse du Codex<input type="url" required value={codexDraft} onChange={e=>setCodexDraft(e.target.value)} placeholder="https://…" /></label><div className="server-actions"><button type="submit">Enregistrer</button><button type="button" onClick={()=>{localStorage.removeItem('ravel.codex');setCodex(DEFAULT_CODEX);setCodexDraft(DEFAULT_CODEX);setError('')}}>Restaurer l’adresse officielle</button></div></form></div><UpdatePanel update={update} openReleasePage={openResource}/><h2 className="portal-settings-title">Apparence</h2><label className="setting-row"><span>Navigation compacte</span><input type="checkbox" checked={compact} onChange={e=>{setCompact(e.target.checked);localStorage.setItem('ravel.compact',String(e.target.checked))}}/></label><label className="setting-row"><span>Animations du launcher{motion.reduced&&<small className="motion-note">Le système demande de réduire les animations.</small>}</span><input type="checkbox" checked={motion.preferred} onChange={e=>motion.setMotion(e.target.checked)}/></label><ThemeSettings theme={theme}/></>}</section>}</div></main><LaunchDock servers={availableServers} favorite={favorite} status={status} onSelect={chooseServer} onLaunch={()=>void launch()} onManage={()=>showPage('Jouer')}/></div></>;
}
createRoot(document.getElementById('root')!).render(<App/>);


