import React, { useState } from 'react';
import { type Resource, type ResourcePrefs, moveResource, normalizeResourceUrl, orderedResources, resourceIconPath, gameResources } from './resources';

type Props = {
  official: Resource[];
  prefs: ResourcePrefs;
  onChange: (prefs: ResourcePrefs) => void;
  onOpen: (url: string) => Promise<void>;
};

function ResourceMark({ resource }: { resource: Resource }) {
  const icon = resourceIconPath(resource);
  return <span className={'resource-mark '+resource.group+(resource.id === 'ravel-fandom' ? ' light-icon' : '')} aria-hidden="true">
    {icon && <img src={icon} alt="" draggable={false} onError={e => { e.currentTarget.hidden = true; }}/>}
    <span>{resource.mark}</span>
  </span>;
}

/** All six built-in tools remain available during play, independently of home pins. */
export function GameResourceShortcuts({ official, prefs, onOpen }: Pick<Props, 'official' | 'prefs' | 'onOpen'>) {
  return <div className="game-resource-bar" role="group" aria-label="Raccourcis de ressources">
    {gameResources(prefs, official).map(resource => <button key={resource.id} type="button" className="game-resource-button" data-resource={resource.id}
      title={'Ouvrir '+resource.name+' dans le navigateur'}
      aria-label={'Ouvrir '+resource.name+' dans le navigateur'}
      onClick={() => void onOpen(resource.url)}>
      <ResourceMark resource={resource}/>
    </button>)}
  </div>;
}

export function ResourceFavorites({ official, prefs, onChange, onOpen, onBrowse }: Props & { onBrowse: () => void }) {
  const favorites = orderedResources(prefs, official).filter(r => prefs.pinned.includes(r.id));
  const [notice, setNotice] = useState('');
  async function open(resource: Resource) {
    setNotice('');
    try { await onOpen(resource.url); } catch { setNotice('Impossible d’ouvrir le navigateur pour '+resource.name+'.'); }
  }
  return <section className="resource-favorites">
    <div className="section-heading"><h2>Ressources favorites</h2><button className="resource-text-button" onClick={onBrowse}>Toutes les ressources →</button></div>
    {favorites.length ? <div className="resource-shortcuts">{favorites.map(r => <div key={r.id} className="resource-shortcut"><button onClick={() => void open(r)} title={'Ouvrir '+r.name+' dans le navigateur'}><ResourceMark resource={r}/><span>{r.name}</span><span className="resource-external" aria-hidden="true"/></button><button className="resource-unpin" aria-label={'Désépingler '+r.name} title="Désépingler" onClick={() => onChange({...prefs, pinned:prefs.pinned.filter(id => id !== r.id)})}>★</button></div>)}</div> : <p>Épinglez vos liens préférés depuis le centre de ressources.</p>}
    {notice && <p className="server-error" role="alert">{notice}</p>}
  </section>;
}

export default function Resources({ official, prefs, onChange, onOpen }: Props) {
  const resources = orderedResources(prefs, official);
  const order = resources.map(r => r.id);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [openNotice, setOpenNotice] = useState('');
  const [dragging, setDragging] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  function reset() { setName(''); setUrl(''); setEditing(null); }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalizeResourceUrl(url);
    if (!normalized || !name.trim()) { setNotice('Indiquez un nom et une adresse HTTPS valide, sans identifiants.'); return; }
    if (resources.some(r => r.id !== editing && normalizeResourceUrl(r.url) === normalized)) { setNotice('Ce lien existe déjà.'); return; }
    if (!editing && prefs.custom.length >= 50) { setNotice('Limite de 50 raccourcis personnels atteinte.'); return; }
    const cleanName = name.trim().slice(0, 80);
    const resource: Resource = { id: editing || 'custom-'+crypto.randomUUID(), name: cleanName, url: normalized, description: new URL(normalized).hostname, mark: cleanName.slice(0,2).toUpperCase(), group: 'personal' };
    onChange({ ...prefs, custom: editing ? prefs.custom.map(r => r.id === editing ? resource : r) : [...prefs.custom, resource], order: editing ? order : [...order, resource.id] });
    reset(); setNotice('');
  }
  function reorder(from: string, to: string) { onChange({ ...prefs, order: moveResource(order, from, to) }); }
  function pin(id: string) { onChange({ ...prefs, pinned: prefs.pinned.includes(id) ? prefs.pinned.filter(p => p !== id) : [...prefs.pinned, id] }); }
  function remove(resource: Resource) {
    if (!window.confirm('Supprimer le raccourci « '+resource.name+' » ?')) return;
    onChange({ custom: prefs.custom.filter(r => r.id !== resource.id), pinned: prefs.pinned.filter(id => id !== resource.id), order: order.filter(id => id !== resource.id) });
    if (editing === resource.id) reset();
  }
  async function open(resource: Resource) {
    setOpenNotice('');
    try { await onOpen(resource.url); } catch { setOpenNotice('Impossible d’ouvrir le navigateur pour '+resource.name+'.'); }
  }
  return <section className="resources-page">
    <div className="resources-hero"><div><h1>Ressources</h1><p>Vos outils Ravel et Pathfinder, à portée de clic.</p></div></div>
    <div className="resource-grid-heading"><h2>Raccourcis</h2><span>Ouverture dans le navigateur · Glissez les poignées pour réorganiser</span></div>
    {openNotice && <p className="server-error" role="alert">{openNotice}</p>}
    <div className="resource-grid">{resources.map((r, i) => <article key={r.id} className={'resource-card '+r.group+(dragging === r.id ? ' dragging' : '')+(target === r.id && dragging !== r.id ? ' drop-target' : '')}
      onDragOver={e => { if (dragging && dragging !== r.id) { e.preventDefault(); e.dataTransfer.dropEffect='move'; setTarget(r.id); } }}
      onDrop={e => { e.preventDefault(); if (dragging) reorder(dragging, r.id); setDragging(null); setTarget(null); }}>
      <div className="resource-top"><ResourceMark resource={r}/><span className="resource-category">{r.group === 'ravel' ? 'RAVEL' : r.group === 'pathfinder' ? 'PATHFINDER' : 'PERSONNEL'}</span><button className="resource-icon-button pin" aria-pressed={prefs.pinned.includes(r.id)} aria-label={(prefs.pinned.includes(r.id) ? 'Désépingler ' : 'Épingler ')+r.name} title={prefs.pinned.includes(r.id) ? 'Retirer de l’accueil' : 'Épingler à l’accueil'} onClick={() => pin(r.id)}>{prefs.pinned.includes(r.id) ? '★' : '☆'}</button></div>
      <button className="resource-open" onClick={() => void open(r)} title={'Ouvrir '+r.name+' dans le navigateur'}><strong>{r.name}</strong><span>{r.description}</span><span className="resource-open-label">Ouvrir dans le navigateur <span className="resource-external" aria-hidden="true"/></span></button>
      <div className="resource-controls"><span className="resource-grip" draggable onDragStart={e => { e.dataTransfer.setData('text/plain',r.id); e.dataTransfer.effectAllowed='move'; setDragging(r.id); }} onDragEnd={() => {setDragging(null);setTarget(null);}} title="Glisser pour déplacer" aria-hidden="true">⠿</span><button disabled={i===0} className="resource-icon-button" onClick={() => reorder(r.id, order[i-1])} aria-label={'Déplacer '+r.name+' avant'} title="Déplacer avant">←</button><button disabled={i===order.length-1} className="resource-icon-button" onClick={() => reorder(r.id, order[i+1])} aria-label={'Déplacer '+r.name+' après'} title="Déplacer après">→</button>{r.group==='personal'&&<><button className="resource-text-button" onClick={() => {setEditing(r.id);setName(r.name);setUrl(r.url);setNotice('');}}>Modifier</button><button className="resource-text-button" onClick={() => remove(r)}>Supprimer</button></>}</div>
    </article>)}</div>
    <form className="resource-form server-form" onSubmit={submit}><h2>{editing ? 'Modifier le raccourci' : 'Ajouter un raccourci personnel'}</h2><div className="resource-fields"><label>Nom<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="Mon outil de jeu"/></label><label>Adresse HTTPS<input required type="url" maxLength={2048} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://…"/></label></div><div className="server-actions"><button type="submit" className="primary-action">{editing ? 'Enregistrer' : '+ Ajouter'}</button>{editing&&<button type="button" onClick={reset}>Annuler</button>}</div></form>
    {notice && <p className="server-error" role="alert">{notice}</p>}
  </section>;
}

