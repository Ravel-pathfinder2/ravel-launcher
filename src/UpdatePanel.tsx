import React from 'react';
import { LAUNCHER_VERSION } from './diagnostics';

const RELEASE_PAGE = 'https://github.com/Saurusius/ravel-launcher/releases';
type State = { kind: 'idle' | 'checking' | 'none' | 'error' } | { kind: 'available'; version: string };

export default function UpdatePanel({ checkUpdates, openReleasePage }: {
  checkUpdates: () => Promise<string | null>;
  openReleasePage: (url: string) => Promise<void>;
}) {
  const [state, setState] = React.useState<State>({ kind: 'idle' });
  const [opening, setOpening] = React.useState(false);
  const [browserError, setBrowserError] = React.useState(false);
  const checking = React.useRef(false);
  const preview = LAUNCHER_VERSION.split('+', 1)[0].includes('-');

  async function check() {
    if (checking.current) return;
    checking.current = true;
    setState({ kind: 'checking' });
    setBrowserError(false);
    try {
      const newer = await checkUpdates();
      setState(newer === null ? { kind: 'none' } : { kind: 'available', version: newer });
    } catch { setState({ kind: 'error' }); }
    finally { checking.current = false; }
  }

  async function openReleases() {
    setOpening(true);
    setBrowserError(false);
    try { await openReleasePage(RELEASE_PAGE); }
    catch { setBrowserError(true); }
    finally { setOpening(false); }
  }

  return <section className="portal-settings-group update-panel" aria-label="Mises à jour">
    <h2>Mises à jour</h2>
    <dl className="update-facts">
      <div><dt>Version installée</dt><dd>v{LAUNCHER_VERSION}</dd></div>
      <div><dt>Canal</dt><dd>{preview ? 'Préversion' : 'Stable'}</dd></div>
    </dl>
    <div className="server-actions">
      <button type="button" disabled={state.kind === 'checking'} onClick={() => void check()}>{state.kind === 'checking' ? 'Recherche…' : 'Rechercher une nouvelle version'}</button>
      <button type="button" disabled={opening} onClick={() => void openReleases()}>Releases officielles ↗</button>
    </div>
    <div className="update-result" role="status" aria-live="polite">
      {state.kind === 'checking' && <p>Consultation des publications officielles…</p>}
      {state.kind === 'available' && <p className="update-available">Version v{state.version} disponible. Consultez les releases officielles pour les détails.</p>}
      {state.kind === 'none' && <p>Aucune version compatible plus récente trouvée dans les publications récentes.</p>}
      {state.kind === 'error' && <p className="server-error">Vérification indisponible. Réessayez plus tard.</p>}
    </div>
    {browserError && <p className="server-error" role="alert">Impossible d’ouvrir le navigateur.</p>}
    <p className="update-note">Vérification uniquement à votre demande. Aucun téléchargement ni installation automatique tant que les mises à jour signées ne sont pas activées.</p>
  </section>;
}
