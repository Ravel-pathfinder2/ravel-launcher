export type Resource = { id: string; name: string; url: string; description: string; mark: string; group: 'ravel' | 'pathfinder' | 'personal' };
export type ResourcePrefs = { custom: Resource[]; order: string[]; pinned: string[] };
export const RESOURCE_STORAGE_KEY = 'ravel.resources.v1';
export const EMPTY_RESOURCE_PREFS: ResourcePrefs = { custom: [], order: [], pinned: [] };

export function normalizeResourceUrl(raw: string): string | null {
  if (raw.length > 2048 || /[\u0000-\u0020\u007f]/.test(raw.trim())) return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function officialResources(codexUrl: string): Resource[] {
  return [
    { id: 'codex', name: 'Ravel Codex', url: codexUrl, description: 'Votre compte, vos personnages et les services Ravel.', mark: 'R', group: 'ravel' },
    { id: 'ravel-fandom', name: 'Ravel Fandom', url: 'https://ravel.fandom.com/fr/wiki/Wiki_Ravel', description: 'Histoires, personnages et univers communautaire.', mark: 'RF', group: 'ravel' },
    { id: 'pathfinderwiki', name: 'PathfinderWiki', url: 'https://pathfinderwiki.com/', description: 'Encyclopédie de Golarion et de ses peuples.', mark: 'PW', group: 'pathfinder' },
    { id: 'aon', name: 'Archives of Nethys', url: 'https://2e.aonprd.com/', description: 'Référentiel des règles de Pathfinder 2e.', mark: 'AoN', group: 'pathfinder' },
    { id: 'pathbuilder', name: 'Pathbuilder 2e', url: 'https://pathbuilder2e.com/', description: 'Création et planification de personnages.', mark: 'PB', group: 'pathfinder' },
    { id: 'demiplane', name: 'Demiplane', url: 'https://app.demiplane.com/nexus/pathfinder2e', description: 'Pathfinder Nexus et bibliothèque numérique.', mark: 'D', group: 'pathfinder' },
  ];
}

// Bundled resource icons supplied by the maintainer; personal links retain monograms.
const RESOURCE_ICONS: Readonly<Record<string, string>> = Object.freeze({
  'codex': './codex.png',
  'ravel-fandom': './ravel-fandom.png',
  'pathfinderwiki': './pathfinderwiki.png',
  'aon': './aon.png',
  'pathbuilder': './pathbuilder.png',
  'demiplane': './demiplane-icon.png',
});

export function resourceIconPath(resource: Resource): string | undefined {
  return resource.group !== 'personal' && Object.hasOwn(RESOURCE_ICONS, resource.id) ? RESOURCE_ICONS[resource.id] : undefined;
}

export function gameResources(prefs: ResourcePrefs, official: Resource[]): Resource[] {
  return orderedResources(prefs, official).filter(resource => resource.group !== 'personal');
}

export function sanitizeResourcePrefs(data: unknown, official: Resource[]): ResourcePrefs {
  const raw = data && typeof data === 'object' ? data as Partial<ResourcePrefs> : EMPTY_RESOURCE_PREFS;
  const ids = new Set(official.map(r => r.id));
  const urls = new Set(official.map(r => normalizeResourceUrl(r.url)));
  const custom: Resource[] = [];
  if (Array.isArray(raw.custom)) {
    for (const entry of raw.custom) {
      if (custom.length >= 50) break;
      if (!entry || typeof entry.id !== 'string' || !entry.id.startsWith('custom-') || entry.id.length > 100 || ids.has(entry.id)
        || typeof entry.name !== 'string' || !entry.name.trim() || typeof entry.url !== 'string') continue;
      const url = normalizeResourceUrl(entry.url);
      if (!url || urls.has(url)) continue;
      const name = entry.name.trim().slice(0, 80);
      custom.push({ id: entry.id, name, url, description: new URL(url).hostname, mark: name.slice(0, 2).toUpperCase(), group: 'personal' });
      ids.add(entry.id);
      urls.add(url);
    }
  }
  const knownIds = (data: unknown): string[] => Array.isArray(data) ? [...new Set(data.filter((id): id is string => typeof id === 'string' && ids.has(id)))] : [];
  const order = knownIds(raw.order);
  return { custom, order: [...order, ...[...ids].filter(id => !order.includes(id))], pinned: knownIds(raw.pinned) };
}

export function orderedResources(prefs: ResourcePrefs, official: Resource[]): Resource[] {
  const clean = sanitizeResourcePrefs(prefs, official);
  const items = new Map([...official, ...clean.custom].map(resource => [resource.id, resource]));
  return clean.order.flatMap(id => items.has(id) ? [items.get(id)!] : []);
}

export function moveResource(order: string[], from: string, to: string): string[] {
  const index = order.indexOf(from), destination = order.indexOf(to);
  if (index < 0 || destination < 0 || index === destination) return order;
  const next = [...order];
  next.splice(index, 1);
  next.splice(destination, 0, from);
  return next;
}

export function readResourcePrefs(official: Resource[]): ResourcePrefs {
  try { return sanitizeResourcePrefs(JSON.parse(localStorage.getItem(RESOURCE_STORAGE_KEY) || 'null'), official); }
  catch { return sanitizeResourcePrefs(null, official); }
}
