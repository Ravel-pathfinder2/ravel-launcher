import React from 'react';

export type DiscordProfile={id:string;name:string;username:string;avatar:string|null};
type Action='verify'|'login'|'logout';
type State={profile:DiscordProfile|null;busy:Action|null;notice:string;unknown:boolean};

export function useDiscordAccount(active:boolean){
 const [state,setState]=React.useState<State>({profile:null,busy:null,notice:'',unknown:true});
 const running=React.useRef(false);
 const run=React.useCallback(async(action:Action)=>{
  if(running.current)return;
  running.current=true;
  setState(previous=>({...previous,profile:null,busy:action,notice:'',unknown:true}));
  try{
   if(action==='logout'){
    const result=await window.ravel.discordLogout();
    setState({profile:null,busy:null,unknown:false,notice:result.revoked?'Session Discord locale effacée.':'Session locale effacée ; révocation distante non confirmée. Révoquez Ravel Launcher dans Applications autorisées sur Discord.'});
   }else{
    const profile=await (action==='login'?window.ravel.discordLogin():window.ravel.discordStatus());
    setState({profile,busy:null,unknown:false,notice:action==='login'?'Identité Discord vérifiée.':''});
   }
  }catch(error){
   setState({profile:null,busy:null,unknown:true,notice:typeof error==='string'?error:'Impossible de vérifier la session Discord. Réessayez.'});
  }finally{running.current=false}
 },[]);
 React.useEffect(()=>{
  if(!active)return;
  void run('verify');
  const onFocus=()=>void run('verify');
  // Do not assume a cached identity remains authenticated indefinitely.
  const interval=window.setInterval(onFocus,120_000);
  window.addEventListener('focus',onFocus);
  return ()=>{window.clearInterval(interval);window.removeEventListener('focus',onFocus)};
 },[active,run]);
 async function cancel(){try{await window.ravel.discordCancel()}catch{setState(previous=>({...previous,notice:'Annulation indisponible. Réessayez.'}))}}
 return {state,run,cancel};
}
export function DiscordAccountPanel({account}:{account:ReturnType<typeof useDiscordAccount>}){
 const {state,run,cancel}=account;
 const {profile,busy,notice,unknown}=state;
 return <div className="server-form">
  <h3>Identité Discord</h3>
  {profile?<div className="discord-identity">{profile.avatar&&<img src={profile.avatar} alt="" width={48} height={48}/>}<div><strong>{profile.name}</strong><p>@{profile.username} · Identité vérifiée</p></div></div>:<p>{busy==='verify'?'Vérification de la session…':busy==='login'?'Terminez la connexion dans votre navigateur.':busy==='logout'?'Déconnexion en cours…':unknown?'Identité non vérifiée.':'Aucun compte Discord connecté.'}</p>}
  <p>Cette identité ne confirme ni votre connexion au Codex, ni vos droits Ravel ou Foundry.</p>
  <div className="server-actions">
    {!profile&&<button className="primary-action" disabled={!!busy} onClick={()=>void run('login')}>Se connecter avec Discord</button>}
    {busy==='login'?<button onClick={()=>void cancel()}>Annuler</button>:<button disabled={!!busy} onClick={()=>void run('verify')}>Vérifier la session</button>}
    {(profile||unknown)&&<button disabled={!!busy} onClick={()=>void run('logout')}>Déconnecter Discord</button>}
  </div>
  {notice&&<p role="status">{notice}</p>}
 </div>;
}
