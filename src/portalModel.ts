import {DEFAULT_CODEX, type Server} from './defaults';

export const PORTAL_PAGES = ['Accueil','Jouer','Personnages','Aventures','Codex','Communauté','Ressources','Statut','Profil','Paramètres'] as const;
export type PortalPage = typeof PORTAL_PAGES[number];

export type PortalLink = {
  title: string; description: string; icon: string;
  route?: string; external?: string;
};
export type PortalSection = {title:string; links:PortalLink[]};

// Read-only navigation destinations from the existing Codex. The site itself
// applies authentication and roles; the launcher never calls a privileged API.
export const PORTAL_SECTIONS: Partial<Record<PortalPage, PortalSection[]>> = {
  Personnages: [
    {title:'Vos personnages',links:[
      {title:'Mon profil Codex',description:'Retrouvez vos personnages, leurs fiches et leur progression.',icon:'user',route:'mon-profil'},
      {title:'Créer un personnage',description:'Commencez une nouvelle histoire dans Ravel.',icon:'plus',route:'personnage/nouveau'},
      {title:'Les héros de Ravel',description:'Découvrez les personnages du monde partagé.',icon:'users',route:'heros'},
    ]},
  ],
  Aventures: [
    {title:'Partir à l’aventure',links:[
      {title:'Quêtes',description:'Consultez les aventures proposées à la communauté.',icon:'swords',route:'quete/'},
      {title:'Calendrier',description:'Retrouvez les séances et les dates des quêtes.',icon:'calendar',route:'quete/calendrier'},
      {title:'Mes quêtes',description:'Accédez à vos prochaines aventures.',icon:'bookmark',route:'quete/mes-quetes'},
      {title:'Rapports de quête',description:'Retrouvez les rapports disponibles dans le Codex.',icon:'book',route:'quete/rapports'},
    ]},
  ],
  Codex: [
    {title:'Univers et communauté',links:[
      {title:'Le Codex',description:'Accéder à l’ensemble de la plateforme Ravel.',icon:'book'},
      {title:'Mondes',description:'Explorez les mondes du jeu persistant.',icon:'globe',route:'/mondes'},
      {title:'Factions',description:'Retrouvez les organisations du monde partagé si le service est disponible.',icon:'flag',route:'factions'},
      {title:'PNJ',description:'Découvrez les personnages non joueurs.',icon:'users',route:'pnj'},
      {title:'Cimetière',description:'Retrouvez les personnages disparus.',icon:'shield',route:'cimetiere'},
    ]},
    {title:'Économie et progression',links:[
      {title:'Marché',description:'Consultez le marché des objets.',icon:'store',route:'marché/'},
      {title:'Ressources',description:'Découvrez les marchandises et matériaux.',icon:'box',route:'marchandises/ressources'},
      {title:'Fabrications',description:'Explorez les offres de fabrication.',icon:'hammer',route:'marchandises/fabrications'},
      {title:'Artisans',description:'Retrouvez les artisans du Codex.',icon:'hammer',route:'marchandises/artisans'},
      {title:'Nexus',description:'Accédez aux convergences du Codex.',icon:'sparkles',route:'nexus'},
    ]},
  ],
  Communauté: [
    {title:'Ravel en ligne',links:[
      {title:'Site officiel',description:'Retrouvez la communauté et ses actualités.',icon:'globe',external:'https://www.ravel.pathfinder2.fr/'},
      {title:'Ravel Fandom',description:'Explorez l’univers et les histoires de la communauté.',icon:'book',external:'https://ravel.fandom.com/fr/wiki/Wiki_Ravel'},
      {title:'Questions fréquentes',description:'Obtenez de l’aide dans le Codex.',icon:'help',route:'faq/'},
    ]},
  ],
};

/** Personal shortcuts use pages already exposed by the Codex, not private API calls. */
export const CODEX_PERSONAL_LINKS: readonly PortalLink[] = [
  {title:'Mes personnages',description:'Ouvrir mon profil Codex.',icon:'users',route:'mon-profil'},
  {title:'Mes quêtes',description:'Retrouver mes prochaines aventures.',icon:'bookmark',route:'quete/mes-quetes'},
  {title:'Calendrier',description:'Consulter les séances de Ravel.',icon:'calendar',route:'quete/calendrier'},
  {title:'Mon compte',description:'Ouvrir les paramètres de mon compte Codex.',icon:'settings',route:'mon-profil/parametres'},
];

const knownRoutes = new Set([...Object.values(PORTAL_SECTIONS).flatMap(sections=>sections.flatMap(section=>section.links)),...CODEX_PERSONAL_LINKS].flatMap(link=>link.route?[link.route]:[]));

function isOfficialCodexEntry(url:URL):boolean {
  const official=new URL(DEFAULT_CODEX);
  return url.origin===official.origin && !url.username && !url.password && !url.search && !url.hash
    && url.pathname.replace(/\/$/,'')===official.pathname.replace(/\/$/,'');
}

/** Use only bundled paths on the official Codex. An alternate installation
 * may not have the same routes, so direct its user to the configured entry. */
export function portalCodexUrl(configured:string, route?:string):string | null {
  try {
    const url = new URL(configured);
    if(url.protocol!=='https:' || url.username || url.password) return null;
    const official = new URL(DEFAULT_CODEX);
    if(!route || !knownRoutes.has(route) || !isOfficialCodexEntry(url)) return url.href;
    return new URL(route,official).href;
  } catch { return null; }
}

export function gameServers(servers:Server[]):Server[] {
  return servers.filter(server=>!server.hub);
}
export function selectedPlayServer(servers:Server[],selected:string,preferred:string):Server|undefined {
  const games=gameServers(servers);
  return games.find(server=>server.id===selected)||games.find(server=>server.id===preferred);
}

export type CodexMode = 'integrated' | 'browser';
export function readCodexMode(value:string|null):CodexMode {
  return value==='browser'?'browser':'integrated';
}

/** The account routes are on the official site's root, not under /codex/.
 * Do not assume a custom instance has the same authentication contract. */
export function officialCodexAccountUrl(configured:string,action:'login'|'logout'):string|null {
  try {
    const url=new URL(configured), official=new URL(DEFAULT_CODEX);
    if(!isOfficialCodexEntry(url) || (action!=='login' && action!=='logout')) return null;
    return new URL('/'+action,official.origin).href;
  } catch { return null; }
}
