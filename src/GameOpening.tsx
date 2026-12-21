import React from 'react';

export function GameOpening({ name, animated, closing }: { name: string; animated: boolean; closing: boolean }) {
  return <section className={'game-opening' + (animated ? ' game-opening-animated' : '')} role="status" aria-live="polite">
    <div className="game-opening-mark"><img src="./ravel-shield.ico" alt=""/></div>
    <h1>{closing ? 'Retour au launcher' : 'Votre aventure continue.'}</h1>
    <p>{closing ? 'Fermeture de la vue intégrée…' : `Ouverture de ${name}…`}</p>
    <span className="game-opening-track" aria-hidden="true"><span/></span>
  </section>;
}

export function GameOpeningError({ message, name, onRetry, onStatus }: { message: string; name: string; onRetry: () => void; onStatus: () => void }) {
  return <section className="game-opening game-opening-error" aria-label="Échec d’ouverture">
    <div className="game-opening-mark"><img src="./ravel-shield.ico" alt=""/></div>
    <h1>Ouverture impossible</h1>
    <p className="game-opening-server">{name}</p>
    <p role="alert">{message}</p>
    <div className="server-actions"><button className="primary-action" onClick={onRetry}>↻ Réessayer</button><button onClick={onStatus}>Consulter Ravel Status</button></div>
  </section>;
}
