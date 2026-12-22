export const MAINTENANCE_INTERVAL_MS=300_000;
export const SERVICE_LABELS={
 website:'Site web',codex:'Codex','ravel-hub':'Hub personnages','ravel-2':'Serveur 2','ravel-3':'Serveur 3','ravel-4':'Serveur 4'
} as const;
export type MaintenanceService=keyof typeof SERVICE_LABELS;
export type MaintenanceNotice={id:string;kind:'maintenance'|'incident';title:string;message:string;startsAt:number;endsAt:number;services:MaintenanceService[]};
type RecordValue=Record<string,unknown>;
const object=(value:unknown):value is RecordValue=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const bounded=(value:unknown,max:number):value is string=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\x00-\x1f\x7f]/.test(value);
function utc(value:unknown):number|null{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))return null;
 const ms=Date.parse(value);
 return Number.isFinite(ms)&&new Date(ms).toISOString()===value.replace('Z','.000Z')?ms:null;
}
/** Reject an invalid feed as unavailable rather than misrepresenting it as empty. */
export function parseMaintenanceFeed(raw:string):MaintenanceNotice[]{
 if(typeof raw!=='string'||raw.length>32*1024)throw Error('Feed size');
 const root:unknown=JSON.parse(raw);
 if(!object(root)||root.version!==1||!Array.isArray(root.notices)||root.notices.length>20)throw Error('Feed schema');
 const seen=new Set<string>();
 return root.notices.map((value:unknown)=>{
  if(!object(value))throw Error('Notice schema');
  const {id,kind,title,message,startsAt,endsAt,services}=value;
  const start=utc(startsAt),end=utc(endsAt);
  if(typeof id!=='string'||!/^[a-z0-9-]{1,60}$/.test(id)||seen.has(id)
   ||(kind!=='maintenance'&&kind!=='incident')||!bounded(title,100)||!bounded(message,400)
   ||start===null||end===null||start>=end||!Array.isArray(services)||services.length<1||services.length>6
   ||services.some((s:unknown)=>typeof s!=='string'||!Object.hasOwn(SERVICE_LABELS,s))
   ||new Set(services).size!==services.length)throw Error('Invalid notice');
  seen.add(id);
  return {id,kind,title,message,startsAt:start,endsAt:end,services:services as MaintenanceService[]};
 });
}
export function visibleMaintenance(notices:MaintenanceNotice[],now:number){
 return notices.filter(n=>now<n.endsAt).sort((a,b)=>a.startsAt-b.startsAt||a.id.localeCompare(b.id));
}
export function maintenancePhase(notice:MaintenanceNotice,now:number):'upcoming'|'active'|'expired'{
 return now>=notice.endsAt?'expired':now<notice.startsAt?'upcoming':'active';
}
