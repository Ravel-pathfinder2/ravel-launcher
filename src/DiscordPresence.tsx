import React from 'react';
import {PRESENCE_KEY,readPresenceOptIn,type PresenceActivity,type PresenceStatus} from './presenceModel';

export function usePresencePreference(){
 const [enabled,setEnabled]=React.useState(()=>{try{return readPresenceOptIn(localStorage.getItem(PRESENCE_KEY))}catch{return false}});
 const [notice,setNotice]=React.useState('');
 function change(value:boolean){
  if(!value)setEnabled(false);
  try{localStorage.setItem(PRESENCE_KEY,String(value));setEnabled(value);setNotice('')}
  catch{
   if(value){setNotice('Activation impossible : préférence non enregistrée.');return}
   try{localStorage.removeItem(PRESENCE_KEY);setNotice('')}
   catch{setNotice('Partage arrêté pour cette session ; préférence non enregistrée, à vérifier au redémarrage.')}
  }
 }
 return {enabled,change,notice};
}

export function useDiscordPresence(desired:PresenceActivity|null){
 const [status,setStatus]=React.useState<PresenceStatus>('off');
 const [retryCount,setRetryCount]=React.useState(0);
 const lastRetry=React.useRef(0);
 const queue=React.useRef<Promise<void>>(Promise.resolve());
 React.useEffect(()=>{
  let stopped=false;
  let timer:number|undefined;
  const retry=lastRetry.current!==retryCount;
  lastRetry.current=retryCount;
  setStatus(previous=>desired||previous!=='off'?'pending':'off');
  // Serialize local IPC requests: a delayed earlier request must never replace
  // a newer opt-out or activity. Polling reads status without republishing.
  function sync(force:boolean){
   queue.current=queue.current.catch(()=>{}).then(async()=>{
    if(stopped)return;
    try{
     const next=await window.ravel.presenceSync(desired,force);
     if(stopped)return;
     setStatus(next);
     if(desired||next==='pending')timer=window.setTimeout(()=>sync(false),4000);
    }catch{
     if(stopped)return;
     setStatus(desired?'unavailable':'clear_unconfirmed');
     timer=window.setTimeout(()=>sync(false),4000);
    }
   });
  }
  sync(retry);
  return ()=>{stopped=true;if(timer!==undefined)window.clearTimeout(timer)};
 },[desired,retryCount]);
 return {status,retry:()=>setRetryCount(value=>value+1)};
}

export function PresenceSettings({preference,presence}:{preference:ReturnType<typeof usePresencePreference>;presence:ReturnType<typeof useDiscordPresence>}){
 const {enabled,change,notice}=preference;
 const {status,retry}=presence;
 const message:Record<PresenceStatus,string>={
  off:'Désactivée.',
  pending:enabled?'Connexion au client Discord…':'Retrait de l’activité en cours…',
  sent:'Activité envoyée au client Discord. Sa visibilité dépend de vos réglages Discord.',
  unavailable:enabled?'Client Discord indisponible. Nouvel essai automatique.':'Impossible de vérifier le retrait de l’activité.',
  clear_unconfirmed:'Partage désactivé ; retrait de l’activité non confirmé par Discord.',
 };
 return <div className="portal-settings-group">
  <h2>Présence Discord</h2>
  <label className="setting-row"><span>Afficher mon activité Ravel dans Discord</span><input type="checkbox" checked={enabled} onChange={event=>change(event.target.checked)}/></label>
  <p className="portal-inline-note">Partage facultatif vers le compte du client Discord de bureau ouvert : launcher, Codex ou table virtuelle ouverte. Aucun nom de personnage, de serveur, URL ou identifiant n’est transmis. Indépendant de la connexion Discord au launcher.</p>
  <p role="status">{notice||message[status]}</p>
  {enabled&&<button disabled={status==='pending'} onClick={retry}>Reconnecter Discord</button>}
 </div>;
}
