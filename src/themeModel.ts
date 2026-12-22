export type ThemeMode='official'|'custom';
export const MODE_KEY='ravel.themeMode.v1';
export const CUSTOM_KEY='ravel.wallpaper';
export const OFFICIAL_CACHE_KEY='ravel.theme.official.v1';
export const OFFICIAL_REFRESH_MS=60*60*1000;
export const BUNDLED_WALLPAPER='./ravel-portal.webp';
const MAX_OFFICIAL_DATA=300_000*4/3+64;
const MAX_CUSTOM_DATA=5*1024*1024;
function imageData(value:unknown,pattern:RegExp,max:number):value is string{
 return typeof value==='string'&&value.length<=max&&pattern.test(value);
}
export function officialData(value:unknown):value is string{
 return imageData(value,/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/,MAX_OFFICIAL_DATA);
}
export function customData(value:unknown):value is string{
 return imageData(value,/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/,MAX_CUSTOM_DATA);
}
// Existing custom images are retained; otherwise new installations start with Ravel.
export function readThemeMode(value:unknown,legacyWallpaper:unknown):ThemeMode{
 if(value==='official'||value==='custom')return value;
 return customData(legacyWallpaper)?'custom':'official';
}
export function activeWallpaper(mode:ThemeMode,custom:unknown,official:unknown):string{
 if(mode==='custom'&&customData(custom))return custom;
 return officialData(official)?official:BUNDLED_WALLPAPER;
}

export type HeroCopy={title:string;subtitle:string};
export type OfficialTheme={image:string;copy:HeroCopy};
export const DEFAULT_HERO_COPY:HeroCopy={
 title:'Votre aventure\ncontinue.',
 subtitle:'Le Codex raconte le monde.\nLe launcher vous y emmène.'
};
function validCopyText(value:unknown,max:number):value is string{
 return typeof value==='string'&&value.trim().length>0&&Array.from(value).length<=max
  &&value.split('\n').length<=2&&!/[\x00-\x09\x0b-\x1f\x7f-\x9f]/.test(value);
}
export function readHeroCopy(value:unknown):HeroCopy|null{
 if(!value||typeof value!=='object')return null;
 const {title,subtitle}=value as Record<string,unknown>;
 return validCopyText(title,60)&&validCopyText(subtitle,160)?{title,subtitle}:null;
}
// Migrate the original wallpaper-only cache without losing the verified offline image.
export function readOfficialTheme(value:unknown):OfficialTheme|null{
 if(typeof value!=='string'||value.length>MAX_OFFICIAL_DATA+4096)return null;
 if(officialData(value))return {image:value,copy:DEFAULT_HERO_COPY};
 try{
  const payload=JSON.parse(value);
  if(!payload||!officialData(payload.image))return null;
  const copy=readHeroCopy(payload.copy);
  return copy?{image:payload.image,copy}:null;
 }catch{return null}
}
export function activeHeroCopy(mode:ThemeMode,official:OfficialTheme|null):HeroCopy{
 return mode==='official'&&official?official.copy:DEFAULT_HERO_COPY;
}
