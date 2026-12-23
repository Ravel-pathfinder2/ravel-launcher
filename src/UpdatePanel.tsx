import React from 'react';
import { LAUNCHER_VERSION } from './diagnostics';

declare const __RAVEL_REPOSITORY__: string;
const RELEASE_PAGE = `https://github.com/${__RAVEL_REPOSITORY__}/releases`;
const CHECK_INTERVAL = 6 * 60 * 60 * 1000;
export type UpdateOffer = { version: string; installable: boolean; reason: string | null };
type State = { kind: 'idle' | 'checking' | 'none' | 'error' } | { kind: 'available'; offer: UpdateOffer };

// Keep the check alive across portal pages, but never schedule checks in a game or the welcome flow.
export function useLauncherUpdate(active: boolean, checkUpdates: () => Promise<UpdateOffer | null>,
  installUpdate: (version: string) => Promise<void>) {
  const [state, setState] = React.useState<State>({ kind: 'idle' });
  const [installing, setInstalling] = React.useState(false);
  const [installError, setInstallError] = React.useState('');
  const pending = React.useRef(false);
  const lastCheck = React.useRef<number | null>(null);
  const check = React.useCallback(async () => {
    if (!active || pending.current) return;
    pending.current = true;
    lastCheck.current = Date.now();
    setState({ kind: 'checking' });
    setInstallError('');
    try {
      const offer = await checkUpdates();
      setState(offer === null ? { kind: 'none' } : { kind: 'available', offer });
    } catch { setState({ kind: 'error' }); }
    finally { pending.current = false; }
  }, [active, checkUpdates]);

  React.useEffect(() => {
    if (!active) return;
    function autoCheck() {
      if (document.visibilityState === 'visible' &&
          (lastCheck.current === null || Date.now() - lastCheck.current >= CHECK_INTERVAL)) void check();
    }
    autoCheck();
    const timer = window.setInterval(autoCheck, CHECK_INTERVAL);
    document.addEventListener('visibilitychange', autoCheck);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', autoCheck);
    };
  }, [active, check]);

  async function install() {
    if (!active || pending.current || state.kind !== 'available' || !state.offer.installable) return;
    if (!window.confirm('Installer Ravel Launcher v' + state.offer.version + ' ? Le launcher redémarrera. Terminez toute partie avant de continuer.')) return;
    pending.current = true;
    setInstalling(true);
    setInstallError('');
    try { await installUpdate(state.offer.version); }
    catch (error) {
      setInstallError(typeof error === 'string' ? error : 'Installation impossible. Réessayez ou consultez les releases officielles.');
      setInstalling(false);
      pending.current = false;
    }
  }
  return {state, check, install, installing, installError};
}

export type LauncherUpdate = ReturnType<typeof useLauncherUpdate>;

export default function UpdatePanel({ update, openReleasePage }: {
  update: LauncherUpdate;
  openReleasePage: (url: string) => Promise<void>;
}) {
  const {state, check, install, installing, installError} = update;
  const [opening, setOpening] = React.useState(false);
  const [browserError, setBrowserError] = React.useState(false);
  const preview = LAUNCHER_VERSION.split('+', 1)[0].includes('-');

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
      <button type="button" disabled={installing || state.kind === 'checking'} onClick={() => void check()}>{state.kind === 'checking' ? 'Recherche…' : 'Rechercher une nouvelle version'}</button>
      {state.kind === 'available' && state.offer.installable && <button className="primary-action" type="button" disabled={installing} onClick={() => void install()}>{installing ? 'Installation…' : 'Installer et redémarrer'}</button>}
      <button type="button" disabled={opening || installing} onClick={() => void openReleases()}>Releases officielles ↗</button>
    </div>
    <div className="update-result" role="status" aria-live="polite">
      {installing && <p>Téléchargement et vérification de la signature. Ne fermez pas le launcher.</p>}
      {state.kind === 'checking' && <p>Consultation des publications officielles…</p>}
      {state.kind === 'available' && <><p className="update-available">Version v{state.offer.version} disponible.</p>{state.offer.reason && <p>{state.offer.reason}</p>}</>}
      {state.kind === 'none' && <p>Aucune version compatible plus récente trouvée dans les publications récentes.</p>}
      {state.kind === 'error' && <p className="server-error">Vérification indisponible. Réessayez plus tard.</p>}
    </div>
    {installError && <p className="server-error" role="alert">{installError}</p>}
    {browserError && <p className="server-error" role="alert">Impossible d’ouvrir le navigateur.</p>}
    <p className="update-note">Recherche au démarrage puis toutes les six heures dans le portail. Installation signée uniquement après votre confirmation, hors de toute session intégrée.</p>
    <p className="update-note">Les changements de bannière, de texte et de musique sont actualisés séparément, sans changer la version du launcher. Voir Apparence → Thème du launcher.</p>
  </section>;
}
