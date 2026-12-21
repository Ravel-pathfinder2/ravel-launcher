import { version } from '../package.json';
import { STATUS_SERVICES, STATUS_LABELS, normalizeServiceState, type ServiceSnapshot } from './status';

export type DiagnosticInput = {
  online: boolean;
  checkedAt: number | null;
  results: ServiceSnapshot;
  supported: boolean;
};

export const LAUNCHER_VERSION = version;
export const ENGINE_LABEL = 'Tauri / WebView système';

/** An allowlisted report, deliberately not a dump of localStorage, URLs or browser logs. */
export function buildDiagnosticReport({ online, checkedAt, results, supported }: DiagnosticInput): string {
  const checked = typeof checkedAt === 'number' && Number.isFinite(checkedAt) && Math.abs(checkedAt) <= 8.64e15;
  return [
    'Ravel Launcher — Rapport de diagnostic',
    `Version : ${LAUNCHER_VERSION}`,
    `Moteur : ${ENGINE_LABEL}`,
    `Réseau (indication du système) : ${online ? 'connecté' : 'hors ligne'}`,
    `Sonde HTTP native : ${supported ? 'disponible' : 'indisponible'}`,
    `Dernier contrôle (UTC) : ${supported && checked ? new Date(checkedAt!).toISOString() : 'aucun'}`,
    '',
    ...STATUS_SERVICES.map(service => `${service.name} : ${STATUS_LABELS[supported && checked ? normalizeServiceState(results[service.id]) : 'unknown']}`),
    '',
    'La réponse HTTP ne garantit pas la disponibilité effective d’une partie.',
    'Ce rapport ne contient ni accès Foundry, ni cookies, ni adresses personnalisées, ni journaux de navigation.',
  ].join('\n');
}
