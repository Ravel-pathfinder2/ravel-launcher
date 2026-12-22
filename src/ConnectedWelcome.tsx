import React from 'react';
import {type useDiscordAccount} from './DiscordAccount';
import {PortalIcon} from './Portal';
import {type WelcomeChoice} from './welcomeModel';

type Props={stage:'discord'|'codex';account:ReturnType<typeof useDiscordAccount>;officialCodex:boolean;codexBusy:boolean;codexOpened:boolean;codexNotice:string;onCodex:()=>void;onFinish:(choice:WelcomeChoice)=>void};
export function ConnectedWelcome({stage,account,officialCodex,codexBusy,codexOpened,codexNotice,onCodex,onFinish}:Props){
 const {profile,busy,notice,unknown}=account.state;
 const heading=React.useRef<HTMLHeadingElement>(null);
 React.useEffect(()=>{heading.current?.focus()},[stage]);
 return <main className="connected-welcome">
  <div className="connected-welcome-art" aria-hidden="true"/>
  <section className="connected-welcome-panel" aria-labelledby="connected-welcome-title">
   <div className="connected-brand"><img src="./ravel-shield.ico" alt=""/><div><strong>RAVEL</strong><small>LAUNCHER</small></div></div>
   <div className="connected-progress" aria-label="Étapes de connexion"><span aria-current={stage==='discord'?'step':undefined}><PortalIcon name="user"/> Discord</span><span aria-hidden="true" className="connected-progress-line"/><span aria-current={stage==='codex'?'step':undefined}><PortalIcon name="book"/> Codex</span></div>
   {stage==='discord'?<>
    <h1 id="connected-welcome-title" ref={heading} tabIndex={-1}>Votre aventure commence ici.</h1>
    <p>Identifiez-vous avec Discord pour préparer votre accès au portail Ravel.</p>
    <div className="connected-actions">
     <button className="primary-action connected-primary" disabled={!!busy} onClick={()=>void account.run('login')}>{busy==='login'?'Connexion en cours…':busy==='verify'?'Vérification de la session…':'Se connecter avec Discord'}</button>
     {busy==='login'&&<button onClick={()=>void account.cancel()}>Annuler</button>}
     {unknown&&!busy&&notice&&<div className="server-actions"><button onClick={()=>void account.run('verify')}>Réessayer la vérification</button><button onClick={()=>void account.run('logout')}>Effacer la session Discord</button></div>}
    </div>
    {notice&&<p role="status" className="connected-notice">{notice}</p>}
    <p className="connected-note">Connexion sécurisée dans votre navigateur. Aucun mot de passe n'est demandé par le launcher.</p>
    <button className="connected-secondary" disabled={busy==='login'||busy==='logout'} onClick={()=>onFinish('guest')}>Continuer en mode invité</button>
   </>:<>
    <div className="discord-identity">{profile?.avatar&&<img src={profile.avatar} alt="" width={48} height={48}/>}<div><strong>{profile?.name}</strong><p>@{profile?.username} · Identité Discord vérifiée</p></div></div>
    <h1 id="connected-welcome-title" ref={heading} tabIndex={-1}>Bienvenue dans Ravel.</h1>
    <p>Connectez-vous maintenant au Codex pour retrouver vos personnages, quêtes, calendrier et services avec les droits de votre compte.</p>
    <div className="connected-actions">
     <button className="primary-action connected-primary" disabled={codexBusy} onClick={codexOpened?()=>onFinish('connected'):onCodex}>{codexBusy?'Ouverture du navigateur…':codexOpened?'Accéder au portail':officialCodex?'Se connecter au Codex avec Discord':'Ouvrir mon Codex'}</button>
     {codexOpened&&<button disabled={codexBusy} onClick={onCodex}>Rouvrir le Codex</button>}
    </div>
    {codexNotice&&<p role="status" className="connected-notice">{codexNotice}</p>}
    <p className="connected-note">Le Codex gère sa propre session dans le navigateur. Ses services restent accessibles depuis le launcher ; ils n'héritent pas automatiquement de l'identité Discord ci-dessus.</p>
    {!codexOpened&&<button className="connected-secondary" disabled={codexBusy} onClick={()=>onFinish('connected')}>Configurer le Codex plus tard</button>}
   </>}
  </section>
 </main>;
}
