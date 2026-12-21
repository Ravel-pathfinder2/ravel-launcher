import { DEFAULT_CODEX, OFFICIAL_SERVERS } from './defaults';

export type ServiceState = 'responding' | 'http-error' | 'unreachable' | 'unknown';
export type ServiceSnapshot = Record<string, ServiceState>;
export type StatusProbe = (url: string) => Promise<unknown>;
export const STATUS_INTERVAL_MS = 60_000;
export const OFFICIAL_WEBSITE = 'https://www.ravel.pathfinder2.fr/';

// Information communiquée par l'équipe Ravel. Affichage uniquement : aucun ordre de redémarrage.
export const GAME_RESTART_SCHEDULE = {
  time: '10 h 00',
  timezone: 'Europe/Paris',
  timezoneLabel: 'heure de Paris',
  serverIds: OFFICIAL_SERVERS.filter(server => !server.hub).map(server => server.id),
};
export const STATUS_SERVICES = [
  { id: 'website', name: 'Site web Ravel', description: 'Site public', url: OFFICIAL_WEBSITE },
  { id: 'codex', name: 'Ravel Codex', description: 'Plateforme communautaire', url: DEFAULT_CODEX },
  ...OFFICIAL_SERVERS.map(s => ({ id: s.id, name: s.hub ? 'Hub personnages' : s.name, description: s.hub ? 'Serveur 1 · stockage des personnages' : 'Table Foundry VTT', url: s.url })),
];

export const STATUS_LABELS: Record<ServiceState, string> = {
  responding: 'En ligne (HTTP)',
  'http-error': 'Erreur HTTP',
  unreachable: 'Injoignable depuis cet appareil',
  unknown: 'Non vérifié',
};

export const STATUS_SHORT_LABELS: Record<ServiceState, string> = {
  responding: 'En ligne',
  'http-error': 'Erreur HTTP',
  unreachable: 'Injoignable',
  unknown: 'Non vérifié',
};

export function normalizeServiceState(value: unknown): ServiceState {
  return value === 'responding' || value === 'http-error' || value === 'unreachable' ? value : 'unknown';
}

export async function collectServiceStatus(probe: StatusProbe): Promise<ServiceSnapshot> {
  const results = await Promise.all(STATUS_SERVICES.map(async service => {
    try { return [service.id, normalizeServiceState(await probe(service.url))] as const; }
    catch { return [service.id, 'unknown'] as const; }
  }));
  return Object.fromEntries(results);
}

export function summarizeStatus(snapshot: ServiceSnapshot) {
  const states = STATUS_SERVICES.map(s => normalizeServiceState(snapshot[s.id]));
  const responding = states.filter(s => s === 'responding').length;
  const anomalies = states.filter(s => s === 'http-error' || s === 'unreachable').length;
  const unknown = states.length - responding - anomalies;
  const tone = anomalies ? 'warning' : unknown ? 'unknown' : 'responding';
  const label = anomalies ? 'Anomalies de connexion détectées' : unknown ? 'Statut partiellement ou non vérifié' : 'Tous les services répondent en HTTP';
  return { responding, anomalies, unknown, total: states.length, tone, label };
}
