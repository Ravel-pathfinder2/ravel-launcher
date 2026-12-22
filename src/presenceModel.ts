export const PRESENCE_KEY='ravel.discordPresence.v1';
export type PresenceActivity='launcher'|'codex'|'table';
export type PresenceStatus='off'|'pending'|'sent'|'unavailable'|'clear_unconfirmed';
export function readPresenceOptIn(value:string|null):boolean{return value==='true'}
/** Only fixed categories are sent to the native IPC; never a Server or profile. */
export function presenceActivity(enabled:boolean,portalReady:boolean,view:'codex'|'table'|null,viewReady:boolean):PresenceActivity|null{
 if(!enabled||!portalReady)return null;
 return view&&viewReady?view:'launcher';
}
