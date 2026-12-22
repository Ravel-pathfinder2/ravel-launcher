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
