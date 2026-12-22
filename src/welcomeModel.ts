/** A completed welcome tour is a UI preference, never authentication proof. */
export const WELCOME_KEY='ravel.connected.welcome.v1';
export type WelcomeChoice='connected'|'guest';
export function readWelcomeChoice(value:string|null):WelcomeChoice|null {
 return value==='connected'||value==='guest'?value:null;
}
export function welcomeStage(choice:WelcomeChoice|null,verified:boolean):'discord'|'codex'|'portal' {
 return choice!==null?'portal':verified?'codex':'discord';
}
