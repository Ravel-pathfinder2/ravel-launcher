import React from 'react';
import {FoundryProfilePicker,type FoundryProfile} from './FoundryProfiles';
import {type Server} from './defaults';
import {type PortalPage, type PortalLink, type CodexMode, PORTAL_SECTIONS, CODEX_PERSONAL_LINKS, gameServers} from './portalModel';
import {ServiceBadge, type useRavelStatus} from './RavelStatus';
import {LAUNCHER_VERSION} from './diagnostics';

// Consistent, local stroke icons. No third-party artwork or network dependency.
const glyphs:Record<string,React.ReactNode>={
  home:<><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/></>,
  play:<path d="m8 5 12 7-12 7z"/>,
  users:<><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 4v2"/></>,
  swords:<><path d="m4 3 6 2 10 10-5 5L5 10 4 3Zm16 0-6 2-3 3M5 19l3-3m-5 2 3 3m12-5 3 3m-2-1 2-2"/></>,
  book:<><path d="M12 5c-3-3-7-3-10-1v15c3-2 7-2 10 1 3-3 7-3 10-1V4c-3-2-7-2-10 1zM12 5v15"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
  library:<><rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="m15 5 4-1 4 15-4 1z"/></>,
  activity:<path d="M2 12h5l3-7 4 14 3-7h5"/>,
  user:<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m10 3-.8 2.4-2.2 1.3-2.5-.5-2 3.5 1.7 1.9v2.6l-1.7 1.9 2 3.5 2.5-.5 2.2 1.3.8 2.4h4l.8-2.4 2.2-1.3 2.5.5 2-3.5-1.7-1.9v-2.6l1.7-1.9-2-3.5-2.5.5-2.2-1.3L14 3z"/></>,
  server:<><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h3"/></>,
  arrow:<path d="M5 12h14m-6-6 6 6-6 6"/>,
  external:<><path d="M14 3h7v7m0-7L10 14"/><path d="M20 13v7H4V4h7"/></>,
  plus:<path d="M12 5v14M5 12h14"/>,
  bookmark:<path d="M6 3h12v18l-6-4-6 4z"/>,
  shield:<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/>,
  flag:<><path d="M5 21V4m0 1c5-4 9 4 14 0v11c-5 4-9-4-14 0"/></>,
  store:<><path d="M3 9 5 3h14l2 6v3a3 3 0 0 1-3 3 3 3 0 0 1-3-3 3 3 0 0 1-6 0 3 3 0 0 1-3 3 3 3 0 0 1-3-3zM5 15v6h14v-6m-9 6v-5h4v5"/></>,
  hammer:<path d="m3 7 6-4 5 5-3 4L4 21l-3-3 7-9-5-2zm11 1 5 5 3-3-5-5z"/>,
  box:<><path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 5 9-5m-9 5v9M7 5l10 5"/></>,
  sparkles:<><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22 9.5 14.5 2 12l7.5-2.5z"/></>,
  help:<><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/></>,
};
export function PortalIcon({name,className=''}:{name:string;className?:string}){
  return <svg className={'portal-icon '+className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{glyphs[name]||glyphs.arrow}</svg>;
}
export const PAGE_ICONS:Record<PortalPage,string>={Accueil:'home',Jouer:'play',Personnages:'users',Aventures:'swords',Codex:'book',Communauté:'globe',Ressources:'library',Statut:'activity',Profil:'user',Paramètres:'settings'};

export function LaunchDock({servers,favorite,status,onSelect,onLaunch,onManage,profile,onProfile,profileDisabled}:{profile:FoundryProfile;onProfile:(p:FoundryProfile)=>void;profileDisabled:boolean;servers:Server[];favorite?:Server;status:ReturnType<typeof useRavelStatus>;onSelect:(id:string)=>void;onLaunch:()=>void;onManage:()=>void}){
  return <div className="launch-dock" aria-label="Lancement du jeu">
    <div className="dock-server dock-profile"><PortalIcon name="user"/><FoundryProfilePicker id="dock-profile-select" value={profile} onChange={onProfile} disabled={profileDisabled}/></div>
    <div className="dock-server"><PortalIcon name="server"/><div className="dock-server-info"><label htmlFor="dock-server-select">Serveur de jeu</label><select id="dock-server-select" value={favorite?.id||''} onChange={e=>onSelect(e.target.value)}><option value="" disabled>Choisir un serveur</option>{gameServers(servers).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
      {favorite?.official&&<ServiceBadge state={status.results[favorite.id]} compact/>}
      {favorite&&!favorite.official&&<span className="dock-personal">Personnel · non sondé</span>}
    </div>
    <div className="dock-actions"><button className="dock-manage" onClick={onManage}>Serveurs</button><button className="primary-action dock-play" onClick={onLaunch}><PortalIcon name="play"/> JOUER</button></div>
  </div>;
}

const descriptions:Partial<Record<PortalPage,string>>={
  Personnages:'Gérez vos héros et suivez leur progression dans le monde persistant.',
  Aventures:'Préparez vos prochaines séances et découvrez les aventures de Ravel.',
  Codex:'Explorez l’univers, les services et l’économie du monde partagé.',
  Communauté:'Retrouvez les espaces de la communauté Ravel.',
};

type CodexAccessProps={codexMode:CodexMode;onConnect?:()=>void;accountBusy:boolean;accountNotice:string};
function CodexAccess({codexMode,onConnect,accountBusy,accountNotice}:CodexAccessProps){
  return <div className="portal-codex-access">
    <div><strong>{codexMode==='browser'?'Codex · Navigateur':'Codex · Vue intégrée'}</strong><p>{codexMode==='browser'?'Le navigateur réutilise la session Codex si elle est encore valide.':'La vue intégrée dispose d’une session indépendante du navigateur.'}</p></div>
    {onConnect&&<button disabled={accountBusy} onClick={onConnect}><PortalIcon name="external"/> Connexion Codex</button>}
    {accountNotice&&<p role="status" className="portal-codex-notice">{accountNotice}</p>}
  </div>;
}
export function PortalDirectory({page,onOpen,customCodex,...access}:{page:PortalPage;onOpen:(link:PortalLink)=>void;customCodex:boolean}&CodexAccessProps){
  const {codexMode}=access;
  return <section className="portal-directory">
    <div className="portal-page-heading"><h1>{page}</h1><p>{descriptions[page]}</p></div>
    {page!=='Communauté'&&<CodexAccess {...access}/>}
    {customCodex&&<p className="portal-inline-note">Adresse Codex personnalisée : les raccourcis ouvrent son point d’entrée configuré.</p>}
    {PORTAL_SECTIONS[page]?.map(section=><section className="portal-directory-section" key={section.title}><h2>{section.title}</h2><div className="portal-directory-list">
      {section.links.map(link=><button key={link.title} className="portal-link-row" onClick={()=>onOpen(link)}><span className="portal-link-icon"><PortalIcon name={link.icon}/></span><span className="portal-link-text"><strong>{link.title}</strong><span>{link.description}</span></span><span className="portal-link-end"><PortalIcon name={link.external||codexMode==='browser'?'external':'arrow'}/><span className="sr-only">{link.external||codexMode==='browser'?'Navigateur externe':'Vue Codex'}</span></span></button>)}
    </div></section>)}
    {page!=='Communauté'&&<p className="portal-inline-note">Le Codex conserve la gestion des comptes, des personnages et des droits d’accès.</p>}
  </section>;
}

export function PortalHomeSections({onPage,onOpen,...access}:{onPage:(page:PortalPage)=>void;onOpen:(link:PortalLink)=>void}&CodexAccessProps){
  const {codexMode}=access;
  return <>
    <div className="portal-home-grid">
      <section className="portal-feature"><div className="portal-feature-header"><PortalIcon name="calendar"/><span>Aventures</span></div><h2>Préparez votre prochaine quête.</h2><p>Consultez le calendrier, les quêtes de la communauté et vos propres aventures.</p><button className="portal-text-link" onClick={()=>onOpen({title:'Calendrier',description:'',icon:'calendar',route:'quete/calendrier'})}>Voir le calendrier <PortalIcon name="arrow"/></button><button className="portal-text-link secondary" onClick={()=>onPage('Aventures')}>Toutes les aventures <PortalIcon name="arrow"/></button></section>
      <section className="portal-feature portal-news"><div className="portal-feature-header"><PortalIcon name="globe"/><span>Communauté Ravel</span></div><h2>Le monde continue de vivre.</h2><p>Actualités, univers et annonces communautaires sur le site officiel.</p><button className="portal-text-link" onClick={()=>onOpen({title:'Site officiel',description:'',icon:'globe',external:'https://www.ravel.pathfinder2.fr/'})}>Actualités Ravel <PortalIcon name="external"/></button><button className="portal-text-link secondary" onClick={()=>onPage('Communauté')}>La communauté <PortalIcon name="arrow"/></button></section>
    </div>
    <section className="portal-quick"><div className="portal-section-title"><h2>Mon espace Codex</h2></div><CodexAccess {...access}/><div className="portal-quick-list">
      {CODEX_PERSONAL_LINKS.map(link=><button key={link.title} className="portal-quick-link" title={link.description} onClick={()=>onOpen(link)}><PortalIcon name={link.icon}/><span>{link.title}</span><PortalIcon name={codexMode==='browser'?'external':'arrow'}/></button>)}
    </div></section>
  </>;
}

export function PortalVersion(){return <span className="portal-version">v{LAUNCHER_VERSION}</span>}
