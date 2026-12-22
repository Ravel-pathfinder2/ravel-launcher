import {invoke} from '@tauri-apps/api/core';
import type {UpdateOffer} from './UpdatePanel';
import type {DiscordProfile} from './DiscordAccount';
import type {PresenceActivity, PresenceStatus} from './presenceModel';
Object.assign(window,{
 ravel:{
  fetchOfficialTheme:()=>invoke<string>('fetch_official_theme'),
  fetchMaintenance:()=>invoke<string>('fetch_maintenance'),
  presenceSync:(activity:PresenceActivity|null,retry:boolean)=>invoke<PresenceStatus>('presence_sync',{activity,retry}),
  discordLogin:()=>invoke<DiscordProfile>('discord_login'),
  discordStatus:()=>invoke<DiscordProfile|null>('discord_status'),
  discordLogout:()=>invoke<{revoked:boolean}>('discord_logout'),
  discordCancel:()=>invoke<void>('discord_cancel'),
  serverAvailability:(url:string)=>invoke<'responding'|'http-error'|'unreachable'>('server_availability',{url}),
  checkUpdates:()=>invoke<UpdateOffer|null>('check_updates'),
  installUpdate:(version:string)=>invoke<void>('install_update',{version}),
  openServer:(url:string,foundryProfile:import('./FoundryProfiles').FoundryProfile)=>invoke<void>('open_view',{url,kind:'foundry',foundryProfile}),
  openResource:(url:string)=>invoke<void>('open_resource',{url}),
  openCodex:(url:string)=>invoke<void>('open_view',{url,kind:'codex'}),
  closeServer:()=>invoke<void>('close_view'),
  reloadServer:()=>invoke<void>('reload_view'),
  setImmersive:(enabled:boolean)=>invoke<void>('set_immersive',{enabled}),
  toggleFullscreen:()=>invoke<void>('toggle_fullscreen'),
  navigateView:(direction:'back'|'forward')=>invoke<void>('navigate_view',{direction}),
  saveAccess:(data:{identifier:string;key:string},foundryProfile?:import('./FoundryProfiles').FoundryProfile,serverUrl?:string)=>invoke<void>('save_access',{data,foundryProfile,serverUrl}),
  accessStatus:(foundryProfile?:import('./FoundryProfiles').FoundryProfile,serverUrl?:string)=>invoke<{available:boolean;saved:boolean}>('access_status',{foundryProfile,serverUrl}),
  clearAccess:(foundryProfile?:import('./FoundryProfiles').FoundryProfile,serverUrl?:string)=>invoke<void>('clear_access',{foundryProfile,serverUrl}),
  clearSession:(scope:'codex'|'foundry')=>invoke<void>('clear_session',{scope})
 }
});
// The local media surface reuses the same guarded native close command.
Object.assign(window,{
 ravelMedia:{
  fetchManifest:()=>invoke<import('./mediaModel').MediaManifest>('fetch_theme_media_manifest'),
  fetchAsset:(kind:import('./mediaModel').MediaKind,revision:string)=>invoke<ArrayBuffer|number[]>('fetch_theme_media',{kind,revision}),
  closeSession:(terminate=false)=>invoke<boolean>('close_view',{terminate})
 }
});
void import('./main');

