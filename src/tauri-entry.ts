import {invoke} from '@tauri-apps/api/core';
Object.assign(window,{
 ravel:{
  serverAvailability:(url:string)=>invoke<'responding'|'http-error'|'unreachable'>('server_availability',{url}),
  checkUpdates:()=>invoke<string|null>('check_updates'),
  openServer:(url:string)=>invoke<void>('open_view',{url,kind:'foundry'}),
  openResource:(url:string)=>invoke<void>('open_resource',{url}),
  openCodex:(url:string)=>invoke<void>('open_view',{url,kind:'codex'}),
  closeServer:()=>invoke<void>('close_view'),
  reloadServer:()=>invoke<void>('reload_view'),
  setImmersive:(enabled:boolean)=>invoke<void>('set_immersive',{enabled}),
  toggleFullscreen:()=>invoke<void>('toggle_fullscreen'),
  navigateView:(direction:'back'|'forward')=>invoke<void>('navigate_view',{direction}),
  saveAccess:(data:{identifier:string;key:string})=>invoke<void>('save_access',{data}),
  accessStatus:()=>invoke<{available:boolean;saved:boolean}>('access_status'),
  clearAccess:()=>invoke<void>('clear_access'),
  clearSession:(scope:'codex'|'foundry')=>invoke<void>('clear_session',{scope})
 }
});
void import('./main');

