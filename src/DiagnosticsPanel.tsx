import React from 'react';
import { buildDiagnosticReport, ENGINE_LABEL, LAUNCHER_VERSION } from './diagnostics';
import type { useRavelStatus } from './RavelStatus';

export default function DiagnosticsPanel({ status, onSessions }: { status: ReturnType<typeof useRavelStatus>; onSessions: () => void }) {
  const [online, setOnline] = React.useState(navigator.onLine);
  const [showReport, setShowReport] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const reportRef = React.useRef<HTMLTextAreaElement>(null);
  React.useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  const report = buildDiagnosticReport({ online, checkedAt: status.checkedAt, results: status.results, supported: status.supported });
  async function copyReport() {
    setShowReport(true);
    try { await navigator.clipboard.writeText(report); setNotice('Rapport copié. Vous pouvez le partager avec l’assistance Ravel.'); }
    catch { setNotice('Copie automatique indisponible. Sélectionnez le rapport et utilisez Ctrl+C (⌘C sur macOS).'); }
  }
  React.useEffect(() => { if (showReport) reportRef.current?.focus(); }, [showReport]);
  function downloadReport() {
    let url: string | undefined;
    try {
      url = URL.createObjectURL(new Blob([report], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ravel-diagnostic.txt';
      document.body.append(a);
      try { a.click(); } finally { a.remove(); }
      setNotice('Téléchargement demandé. Vous pouvez aussi copier le rapport.');
    } catch { setShowReport(true); setNotice('Téléchargement indisponible. Copiez le rapport manuellement.'); }
    finally { if (url) { const temporaryUrl = url; window.setTimeout(() => URL.revokeObjectURL(temporaryUrl), 1000); } }
  }
  return <section className="diagnostic-panel panel" aria-label="Centre de dépannage">
    <div className="diagnostic-heading"><div><h2>Centre de dépannage</h2><p>Contrôlez votre configuration et partagez un rapport avec l’assistance si nécessaire.</p></div><button onClick={onSessions}>Gérer les sessions</button></div>
    <dl className="diagnostic-facts"><div><dt>Version</dt><dd>{LAUNCHER_VERSION}</dd></div><div><dt>Moteur</dt><dd>{ENGINE_LABEL}</dd></div><div><dt>Réseau local (indicatif)</dt><dd className={online ? 'diagnostic-online' : 'diagnostic-offline'}>{online ? 'Connecté' : 'Hors ligne'}</dd></div></dl>
    <p className="diagnostic-privacy">Le rapport se limite à ces informations et au dernier état HTTP des six services officiels. Aucun accès, cookie, serveur personnel ou historique de navigation n’est inclus. Rien n’est envoyé automatiquement.</p>
    <div className="server-actions"><button onClick={() => { setShowReport(value => !value); setNotice(''); }} aria-expanded={showReport}>{showReport ? 'Masquer le rapport' : 'Afficher le rapport'}</button><button onClick={() => void copyReport()}>Copier le rapport</button><button onClick={downloadReport}>Exporter en .txt</button></div>
    {showReport && <label className="diagnostic-report">Rapport de diagnostic<textarea ref={reportRef} readOnly rows={10} value={report} onFocus={e => e.currentTarget.select()}/></label>}
    {notice && <p role="status" className="diagnostic-notice">{notice}</p>}
  </section>;
}
