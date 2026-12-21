export type Server={id:string;name:string;url:string;official?:boolean;hub?:boolean};
export const DEFAULT_CODEX='https://www.ravel.pathfinder2.fr/codex/';
export const OFFICIAL_SERVERS:Server[]=[
 {id:'ravel-hub',name:'Serveur 1 — Hub personnages',url:'https://play.ravel.pathfinder2.fr/',official:true,hub:true},
 ...[2,3,4].map(n=>({id:'ravel-'+n,name:'Serveur '+n,url:'https://play'+n+'.ravel.pathfinder2.fr/',official:true}))
];
export function normalizeServerUrl(raw:string):string|null{
 try{const u=new URL(raw.trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password||raw.length>2048)return null;u.hash='';return u.href}catch{return null}
}
export function sanitizePersonal(data:unknown):Server[]{
 if(!Array.isArray(data))return [];
 const ids=new Set(OFFICIAL_SERVERS.map(s=>s.id)),urls=new Set(OFFICIAL_SERVERS.map(s=>s.url));
 const result:Server[]=[];
 for(const s of data){
  if(!s||typeof s.id!=='string'||!s.id.trim()||typeof s.name!=='string'||!s.name.trim()||typeof s.url!=='string')continue;
  const url=normalizeServerUrl(s.url);
  if(!url||ids.has(s.id)||urls.has(url))continue;
  ids.add(s.id);urls.add(url);result.push({id:s.id,name:s.name.trim().slice(0,100),url});
 }
 return result;
}
export function readPersonal():Server[]{try{return sanitizePersonal(JSON.parse(localStorage.getItem('ravel.servers')||'[]'))}catch{return []}}
export function allServers(personal:Server[]):Server[]{return [...OFFICIAL_SERVERS,...sanitizePersonal(personal)]}
