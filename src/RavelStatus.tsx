import React from 'react';
import { collectServiceStatus, STATUS_INTERVAL_MS, STATUS_SERVICES, STATUS_LABELS, STATUS_SHORT_LABELS, GAME_RESTART_SCHEDULE, summarizeStatus, type ServiceSnapshot, type ServiceState, type StatusProbe } from './status';

/** One poller for the launcher, shared by Accueil, Jouer and Statut. */
export function useRavelStatus(probe: StatusProbe | undefined, enabled: boolean) {
  const [results, setResults] = React.useState<ServiceSnapshot>({});
  const [checkedAt, setCheckedAt] = React.useState<number | null>(null);
  const [checking, setChecking] = React.useState(false);
  const running = React.useRef(false);
  const mounted = React.useRef(false);
  const enabledRef = React.useRef(enabled);

  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const refresh = React.useCallback(async () => {
    if (!probe || !enabledRef.current || document.hidden || running.current) return;
    running.current = true;
    setChecking(true);
    try {
      const next = await collectServiceStatus(probe);
      if (mounted.current) {
        setResults(next);
        setCheckedAt(Date.now());
      }
    } finally {
      running.current = false;
      if (mounted.current) setChecking(false);
    }
  }, [probe]);

  React.useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled || !probe) return;
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, STATUS_INTERVAL_MS);
    const onVisibilityChange = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      enabledRef.current = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled, probe, refresh]);

  return { results, checkedAt, checking, supported: !!probe, refresh };
}

type StatusModel = ReturnType<typeof useRavelStatus>;
const formatTime = (date: number) => new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function ServiceBadge({ state = 'unknown', compact = false }: { state?: ServiceState; compact?: boolean }) {
  return <span className={'service-badge '+state+(compact ? ' compact-service-badge' : '')} title={STATUS_LABELS[state]}><span className="service-dot" aria-hidden="true"/>{compact ? STATUS_SHORT_LABELS[state] : STATUS_LABELS[state]}</span>;
}

export function StatusOverview({ status, onOpen }: { status: StatusModel; onOpen: () => void }) {
  const summary = summarizeStatus(status.results);
  return <button className="status-overview" onClick={onOpen}>
    <span className={'status-overview-icon '+summary.tone} aria-hidden="true"><span className="service-dot"/></span>
    <span className="status-overview-info">
      <strong>Ravel Status</strong>
      <span>{!status.supported ? 'Vérification indisponible sur ce moteur' : status.checkedAt === null ? status.checking ? 'Vérification des services…' : 'Aucun contrôle terminé' : summary.label}</span>
    </span>
    <span className="status-overview-count">{status.checkedAt !== null ? summary.responding+' / '+summary.total+' répondent' : 'Non vérifié'}</span>
    <span className="status-overview-link" aria-hidden="true">→</span>
  </button>;
}

export default function RavelStatus({ status, announcements }: { status: StatusModel; announcements?: React.ReactNode }) {
  const summary = summarizeStatus(status.results);
  return <section className="status-page">
    <div className="status-hero">
      <div>
        <h1>Ravel Status</h1>
        <p>Accessibilité du site web, du Codex et des serveurs officiels depuis votre appareil.</p>
      </div>
      <div className="status-hero-action">
        <button disabled={!status.supported || status.checking} onClick={() => void status.refresh()}>{status.checking ? 'Vérification…' : '↻ Actualiser'}</button>
        <span role="status">{status.checkedAt !== null ? 'Dernier contrôle : '+formatTime(status.checkedAt) : 'Aucun contrôle terminé'}</span>
      </div>
    </div>
    <div className={'status-summary '+summary.tone}>
      <div className="status-summary-lead"><span className="service-dot" aria-hidden="true"/><div><h2>{status.supported ? status.checkedAt === null && status.checking ? 'Vérification en cours' : summary.label : 'Vérification indisponible sur ce moteur'}</h2><p>{status.supported ? 'Contrôle automatique chaque minute sur le launcher visible.' : 'Le contrôle HTTP natif est disponible avec Tauri.'}</p></div></div>
      <div className="status-counts" aria-label="Résumé du dernier contrôle">
        <div><strong>{summary.responding}</strong><span>Répondent</span></div>
        <div><strong>{summary.anomalies}</strong><span>Avec anomalie</span></div>
        <div><strong>{summary.unknown}</strong><span>Non vérifiés</span></div>
      </div>
    </div>
    {announcements}
    <section className="restart-notice" aria-label="Redémarrage quotidien des serveurs de jeu">
      <span className="restart-clock" aria-hidden="true"/>
      <div className="restart-message"><h2>Redémarrage quotidien</h2><p>Serveurs de jeu {new Intl.ListFormat('fr-FR', { style: 'long', type: 'conjunction' }).format(GAME_RESTART_SCHEDULE.serverIds.map(id=>id.replace('ravel-','')))}. Une reconnexion peut être nécessaire.</p></div>
      <div className="restart-time"><strong>{GAME_RESTART_SCHEDULE.time}</strong><span>Chaque jour · {GAME_RESTART_SCHEDULE.timezoneLabel}</span></div>
    </section>
    <div className="status-services" aria-label="État des services">
      {STATUS_SERVICES.map(service => <article className="status-service" key={service.id}>
        <div className="status-service-name"><span className="status-service-icon" aria-hidden="true">{service.id === 'website' ? <span className="status-web-mark">WWW</span> : service.id === 'codex' ? <img src="./ravel-shield.ico" alt=""/> : <span>{service.id === 'ravel-hub' ? '01' : '0'+service.id.slice(-1)}</span>}</span><div><h2>{service.name}</h2><p>{service.description}</p></div></div>
        <span className="status-service-url">{new URL(service.url).hostname}</span>
        <ServiceBadge state={status.results[service.id]}/>
      </article>)}
    </div>
    <p className="status-footnote">« En ligne » indique une réponse HTTP (succès ou redirection) de l’adresse officielle, pas la disponibilité effective d’une partie ni de l’authentification. Un service injoignable peut aussi signaler un problème réseau local. Le redémarrage quotidien est un horaire informatif, non une détection d’incident ou une commande de redémarrage.</p>
  </section>;
}
