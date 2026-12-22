import React from 'react';

const MOTION_KEY = 'ravel.motion';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const INTRO_DURATION_MS = 3000;

function systemReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

function readMotionPreference() {
  try { return localStorage.getItem(MOTION_KEY) !== 'false'; }
  catch { return true; }
}

export function useLauncherMotion() {
  const [preferred, setPreferred] = React.useState(readMotionPreference);
  const [reduced, setReduced] = React.useState(systemReducedMotion);
  React.useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    const changed = (event: MediaQueryListEvent) => setReduced(event.matches);
    // Refresh immediately in case the preference changed before the effect.
    setReduced(query.matches);
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  }, []);
  const setMotion = (value: boolean) => {
    try { localStorage.setItem(MOTION_KEY, String(value)); } catch {}
    setPreferred(value);
  };
  return { enabled: preferred && !reduced, preferred, reduced, setMotion };
}

export function StartupReveal({ onDone }: { onDone: () => void }) {
  React.useEffect(() => {
    // Fallback against missing animation-end events, never block the launcher indefinitely.
    const timer = window.setTimeout(onDone, INTRO_DURATION_MS + 100);
    return () => window.clearTimeout(timer);
  }, [onDone]);
  return <button type="button" className="startup-reveal" aria-label="Passer l’animation de lancement" autoFocus
    onClick={onDone} onAnimationEnd={event => { if (event.target === event.currentTarget && event.animationName === 'startup-reveal') onDone(); }}>
    <span className="startup-content">
      <span className="startup-emblem" aria-hidden="true">
        <img src="./ravel-shield.ico" alt="" onError={e => { e.currentTarget.hidden = true; }}/>
        <span>RAVEL</span>
      </span>
      <span className="startup-wordmark">RAVEL <small>LAUNCHER</small></span>
    </span>
    <span className="startup-skip" aria-hidden="true">Passer · Entrée</span>
  </button>;
}

/** Finite number of CSS-only embers, no canvas or animation loop in JS. */
export function Embers() {
  return <div className="hero-embers" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <span key={index}/>)}</div>;
}
