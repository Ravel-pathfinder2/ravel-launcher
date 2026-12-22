import React,{useEffect,useRef,useState} from 'react';
import {OFFICIAL_SERVERS} from './defaults';

export type FoundryProfile='manual'|'player'|'gm';
export function readFoundryProfile(value:unknown):FoundryProfile{
 return value==='player'||value==='gm'?value:'manual';
}
const windowsProfiles=typeof navigator!=='undefined'&&/Windows/i.test(navigator.userAgent);
export const PROFILE_OPTIONS=[{value:'manual',label:'Connexion manuelle'},{value:'player',label:'Joueur'},{value:'gm',label:'MJ'}] as const;
export function FoundryProfilePicker({value,onChange,id,disabled=false}:{value:FoundryProfile;onChange:(profile:FoundryProfile)=>void;id:string;disabled?:boolean}){
 return <div className="dock-server-info"><label htmlFor={id}>Profil de jeu</label><select id={id} value={value} disabled={disabled} onChange={event=>onChange(readFoundryProfile(event.target.value))}>{PROFILE_OPTIONS.filter(option=>windowsProfiles||option.value==='manual').map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></div>;
}
export function FoundryAccessSettings(){
 const [profile,setProfile]=useState<'player'|'gm'>('player');
 const [serverUrl,setServerUrl]=useState(OFFICIAL_SERVERS[0].url);
 const [status,setStatus]=useState<{available:boolean;saved:boolean}|null>(null);
 const [legacy,setLegacy]=useState(false);
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const form=useRef<HTMLFormElement>(null);
 useEffect(()=>{
  let active=true;setStatus(null);setNotice('');form.current?.reset();
  window.ravel.accessStatus(profile,serverUrl).then(value=>{if(active)setStatus(value)}).catch(()=>{if(active)setStatus({available:false,saved:false})});
  return ()=>{active=false};
 },[profile,serverUrl]);
 useEffect(()=>{window.ravel.accessStatus().then(value=>setLegacy(value.saved)).catch(()=>{})},[]);
 async function refresh(){try{setStatus(await window.ravel.accessStatus(profile,serverUrl))}catch{setStatus({available:false,saved:false})}}
 async function save(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const data=new FormData(e.currentTarget);setBusy(true);setNotice('');try{await window.ravel.saveAccess({identifier:String(data.get('identifier')||''),key:String(data.get('key')||'')},profile,serverUrl);setNotice('Accès enregistrés pour ce profil et ce serveur.');await refresh()}catch{setNotice('Enregistrement sécurisé impossible.')}finally{form.current?.reset();setBusy(false)}}
 async function clear(){if(!window.confirm('Supprimer les accès de ce profil sur ce serveur ?'))return;setBusy(true);try{await window.ravel.clearAccess(profile,serverUrl);setNotice('Accès locaux supprimés.');await refresh()}catch{setNotice('Suppression impossible.')}finally{setBusy(false)}}
 async function clearLegacy(){if(!window.confirm('Supprimer les anciens accès non associés à un profil ?'))return;setBusy(true);try{await window.ravel.clearAccess();setLegacy(false)}catch{setNotice('Suppression impossible.')}finally{setBusy(false)}}
 return <div className="server-form"><h2>Profils de jeu Foundry</h2><p>Enregistrez vos propres accès pour chaque serveur officiel et chaque profil. Le launcher essaiera de vous connecter au lancement sur Windows. Sans accès enregistré, sur un serveur personnel ou si le formulaire ne correspond pas, connectez-vous manuellement.</p>
 <label>Profil<select value={profile} disabled={busy} onChange={e=>setProfile(e.target.value==='gm'?'gm':'player')}><option value="player">Joueur</option><option value="gm">MJ</option></select></label>
 <label>Serveur<select value={serverUrl} disabled={busy} onChange={e=>setServerUrl(e.target.value)}>{OFFICIAL_SERVERS.map(server=><option value={server.url} key={server.id}>{server.name}</option>)}</select></label>
 <p role="status">{status===null?'Vérification du coffre…':!status.available?'Coffre sécurisé indisponible':status.saved?'Accès enregistrés pour cette combinaison':'Aucun accès enregistré pour cette combinaison'}</p>
 <form ref={form} onSubmit={save}><label>Nom du compte Foundry ou identifiant<input name="identifier" required maxLength={256} autoComplete="off" disabled={busy||!status?.available}/></label><label>Clé Foundry<input name="key" type="password" required maxLength={2048} autoComplete="off" disabled={busy||!status?.available}/></label><div className="server-actions"><button type="submit" disabled={busy||!status?.available}>Enregistrer dans le coffre</button><button type="button" disabled={busy||!status?.available||!status.saved} onClick={()=>void clear()}>Supprimer ces accès</button></div></form>
 {legacy&&<p>Les anciens accès ne sont associés à aucun serveur ni profil. Saisissez-les à nouveau ci-dessus. <button disabled={busy} onClick={()=>void clearLegacy()}>Supprimer les anciens accès</button></p>}
 <p role="status">{notice}</p></div>
}
