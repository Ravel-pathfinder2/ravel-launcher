import React from 'react';
import {MAINTENANCE_INTERVAL_MS,SERVICE_LABELS,parseMaintenanceFeed,visibleMaintenance,maintenancePhase,type MaintenanceNotice} from './maintenanceModel';

type FeedState={state:'idle'|'loading'|'ready'|'unavailable';notices:MaintenanceNotice[];checkedAt:number|null};
export function useMaintenanceNotices(fetchFeed:()=>Promise<string>,enabled:boolean){
 const [feed,setFeed]=React.useState<FeedState>({state:'idle',notices:[],checkedAt:null});
 const [now,setNow]=React.useState(Date.now);
 const [checking,setChecking]=React.useState(false);
 const refreshRef=React.useRef<()=>void>(()=>{});
 const running=React.useRef(false);
 React.useEffect(()=>{
  let stopped=false;
  let lastAttempt=0;
  if(!enabled)return;
  async function refresh(force=false){
   const current=Date.now();
   setNow(current);
   if(stopped||document.hidden||running.current||(!force&&current-lastAttempt<MAINTENANCE_INTERVAL_MS))return;
   lastAttempt=current;
   running.current=true;
   setChecking(true);
   setFeed(previous=>previous.state==='ready'?previous:{state:'loading',notices:[],checkedAt:null});
   try{
    const notices=parseMaintenanceFeed(await fetchFeed());
    if(!stopped){const checkedAt=Date.now();setFeed({state:'ready',notices,checkedAt});setNow(checkedAt)}
   }catch{
    if(!stopped)setFeed({state:'unavailable',notices:[],checkedAt:null});
   }finally{
    running.current=false;
    if(!stopped)setChecking(false);
   }
  }
  refreshRef.current=()=>void refresh(true);
  setChecking(false);
  void refresh(true);
  // One shared poller, no checks in-game or in a hidden window.
  const timer=window.setInterval(()=>{if(!document.hidden)void refresh()},30_000);
  const onVisible=()=>{if(!document.hidden)void refresh()};
  document.addEventListener('visibilitychange',onVisible);
  return ()=>{stopped=true;refreshRef.current=()=>{};window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)};
 },[enabled,fetchFeed]);
 const fresh=feed.state==='ready'&&feed.checkedAt!==null&&now-feed.checkedAt<=MAINTENANCE_INTERVAL_MS+15_000;
 const notices=fresh?visibleMaintenance(feed.notices,now):[];
 return {state:fresh?'ready':feed.state==='ready'?'unavailable':feed.state,notices,now,checking,refresh:()=>refreshRef.current()};
}
type Model=ReturnType<typeof useMaintenanceNotices>;
const formatDate=(ms:number)=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(ms);
const label=(n:MaintenanceNotice,now:number)=>n.kind==='incident'?(maintenancePhase(n,now)==='active'?'Incident signalé':'Incident annoncé'):(maintenancePhase(n,now)==='active'?'Maintenance en cours':'Maintenance prévue');
export function MaintenanceOverview({model,onOpen}:{model:Model;onOpen:()=>void}){
 if(!model.notices.length)return null;
 const notice=model.notices[0];
 return <button className="maintenance-overview" onClick={onOpen}><span><strong>{label(notice,model.now)} — {notice.title}</strong><small>{notice.services.map(id=>SERVICE_LABELS[id]).join(' · ')} · {formatDate(notice.startsAt)} – {formatDate(notice.endsAt)} (Paris)</small></span><span>{model.notices.length>1?`+${model.notices.length-1} · `:''}Ravel Status →</span></button>;
}
export function MaintenanceNotices({model}:{model:Model}){
 return <section className="maintenance-notices" aria-label="Annonces officielles">
  <div className="maintenance-heading"><h2>Annonces de maintenance</h2><button disabled={model.checking} onClick={model.refresh}>{model.checking?'Actualisation…':'Actualiser'}</button></div>
  {model.notices.map(n=><article key={n.id} className="maintenance-notice">
    <strong className="maintenance-state">{label(n,model.now)}</strong><h3>{n.title}</h3>
    <p>{n.message}</p><small>{n.services.map(id=>SERVICE_LABELS[id]).join(' · ')}</small>
    <small>{formatDate(n.startsAt)} – {formatDate(n.endsAt)} · heure de Paris</small>
  </article>)}
  {!model.notices.length&&<p role="status">{model.state==='ready'?'Aucune annonce en cours ou à venir.':model.checking||model.state==='loading'?'Chargement des annonces…':'Annonces indisponibles pour le moment.'}</p>}
  <p className="maintenance-note">Source : équipe Ravel, via le dépôt public du launcher. Les annonces sont indépendantes des contrôles HTTP ; leur absence ne garantit pas la disponibilité des services.</p>
 </section>;
}
