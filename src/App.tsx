import { useEffect, useState } from 'react';
import { decodeTimeline, encodeTimeline, readStoredTimeline, writeStoredTimeline } from './application/share-state';
import { loadLocalPublication, type PublicationLoadResult } from './application/publication';
import { calculateItemEfficiency } from './domain/calculations';
import { replayTimeline } from './domain/replay';
import { createEmptyTimeline, purchaseItem, type TimelineState } from './domain/timeline';
import type { Snapshot } from './domain/schemas';

const roleLabel: Record<string, string> = { baron: 'Baron', jungle: 'Jungle', mid: 'Mid', dragon: 'Dragon', support: 'Support' };
const money = (value: number) => `${Math.round(value).toLocaleString('es-ES')} oro`;
const prettyStat = (value: string) => value.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase());

async function fetchPublication(): Promise<PublicationLoadResult> {
  const response = await fetch('/data/publication-manifest.json');
  if (!response.ok) return { ok: false, manifest: null, message: `No se pudo cargar el manifiesto (${response.status}).` };
  const manifest = await response.json();
  if (manifest.status !== 'published' || !manifest.activePatchId) return loadLocalPublication(manifest);
  const activeHash = manifest.snapshotHashes[manifest.activePatchId];
  const previousHash = manifest.previousPatchId ? manifest.snapshotHashes[manifest.previousPatchId] : null;
  const [activeResponse, previousResponse] = await Promise.all([fetch(`/data/snapshots/${activeHash}.json`), previousHash ? fetch(`/data/snapshots/${previousHash}.json`) : Promise.resolve(null)]);
  if (!activeResponse.ok) return { ok: false, manifest, message: 'El snapshot activo no está disponible.' };
  if (previousHash && !previousResponse?.ok) return { ok: false, manifest, message: 'El snapshot anterior declarado no está disponible.' };
  return loadLocalPublication(manifest, await activeResponse.json(), previousResponse?.ok ? await previousResponse.json() : undefined);
}

function BlockedPublication({ result }: { result: Extract<PublicationLoadResult, { ok: false }> }) {
  return <main className="shell"><section className="notice publication-blocked"><strong>Publicación detenida</strong><h1>No hay datos verificados disponibles todavía.</h1><p>{result.message}</p><p>El constructor no carga el fixture de desarrollo ni el catálogo histórico PC/Jade. Un operador debe completar, revisar y aprobar un snapshot íntegro de Wild Rift antes de publicarlo.</p><small>Estado: {result.manifest?.status ?? 'manifiesto inválido'}</small></section></main>;
}

export function App() {
  const [publication, setPublication] = useState<PublicationLoadResult | null>(null);
  useEffect(() => { fetchPublication().then(setPublication).catch((error) => setPublication({ ok: false, manifest: null, message: error instanceof Error ? error.message : 'Error de publicación.' })); }, []);
  if (!publication) return <main className="shell"><section className="notice"><strong>Cargando publicación…</strong></section></main>;
  if (!publication.ok) return <BlockedPublication result={publication} />;
  return <Constructor publication={publication} />;
}

function Constructor({ publication }: { publication: Extract<PublicationLoadResult, { ok: true }> }) {
  const snapshot: Snapshot = publication.active;
  const [championId, setChampionId] = useState(snapshot.champions[0].id);
  const [role, setRole] = useState<string>(snapshot.champions[0].roles[0]);
  const [level, setLevel] = useState(1);
  const [timeline, setTimeline] = useState<TimelineState>(createEmptyTimeline());
  const [selectedStep, setSelectedStep] = useState(-1);
  const [query, setQuery] = useState('');
  const [replay, setReplay] = useState<ReturnType<typeof replayTimeline> | null>(null);
  const champion = snapshot.champions.find((entry) => entry.id === championId)!;
  const goldValues = Object.fromEntries(snapshot.goldValues.map((entry) => [entry.stat, entry.goldPerPoint]));
  const visibleItems = snapshot.items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get('build');
    const payload = saved ? decodeTimeline(saved) : readStoredTimeline(window.localStorage, 'wildrift-trainer:build');
    if (!payload || payload.patchId !== snapshot.patch.id) return;
    const selected = snapshot.champions.find((entry) => entry.id === payload.championId);
    if (!selected) return;
    let restored = createEmptyTimeline();
    for (const itemId of payload.itemIds) { const result = purchaseItem(restored, snapshot.items, itemId); if (!result.ok) return; restored = result.state; }
    setChampionId(selected.id); setRole(payload.role); setLevel(payload.level); setTimeline(restored); setSelectedStep(restored.events.length - 1);
  }, [snapshot]);

  const currentStats = timeline.inventory.reduce<Record<string, number>>((stats, entry) => { for (const [stat, value] of Object.entries(snapshot.items.find((item) => item.id === entry.itemId)?.stats ?? {})) stats[stat] = (stats[stat] ?? 0) + value; return stats; }, {});
  const activeEvent = timeline.events[selectedStep];
  const activeItem = activeEvent && snapshot.items.find((item) => item.id === activeEvent.itemId);
  const activeEfficiency = activeItem ? calculateItemEfficiency(activeItem, goldValues) : null;
  const addItem = (itemId: string) => { const result = purchaseItem(timeline, snapshot.items, itemId); if (result.ok) { setTimeline(result.state); setSelectedStep(result.state.events.length - 1); setReplay(null); } else window.alert(result.message); };
  const shareBuild = () => { const payload = { schemaVersion: 1 as const, patchId: snapshot.patch.id, championId, role, level, itemIds: timeline.events.map((event) => event.itemId) }; const encoded = encodeTimeline(payload); writeStoredTimeline(window.localStorage, 'wildrift-trainer:build', payload); const url = new URL(window.location.href); url.searchParams.set('build', encoded); window.history.replaceState({}, '', url); navigator.clipboard?.writeText(url.toString()); };
  const chooseChampion = (nextId: string) => { const next = snapshot.champions.find((entry) => entry.id === nextId)!; setChampionId(nextId); setRole(next.roles[0]); setTimeline(createEmptyTimeline()); setReplay(null); setSelectedStep(-1); };

  return <><header className="topbar"><a className="brand" href="#constructor"><span className="brand-mark">WR</span><span>Wild Rift <b>Trainer</b></span></a><nav><a href="#constructor">Constructor</a><a href="#catalog">Catálogo</a><a href="#provenance">Provenance</a></nav><span className="patch-badge">PATCH {snapshot.patch.displayName}</span></header>
    <main className="shell"><section className="hero" id="constructor"><div><p className="eyebrow">Constructor de builds · Wild Rift</p><h1>Compra con contexto.<br /><em>Juega preparado.</em></h1><p className="hero-copy">Construye una línea de compras legal y revisa cada prefijo bajo un snapshot inmutable.</p></div><div className="status-card"><span>SNAPSHOT PUBLICADO</span><strong>{snapshot.patch.displayName}</strong><small>Captura y fuentes visibles en provenance.</small></div></section>
      <section className="constructor-grid"><aside className="panel setup-panel"><div className="panel-heading"><span className="step">01</span><div><p className="eyebrow">Contexto</p><h2>Tu campeón</h2></div></div><label>Campeón<select value={championId} onChange={(event) => chooseChampion(event.target.value)}>{snapshot.champions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><label>Rol<select value={role} onChange={(event) => setRole(event.target.value)}>{champion.roles.map((entry) => <option key={entry} value={entry}>{roleLabel[entry] ?? entry}</option>)}</select></label><label>Nivel <output>{level}</output><input type="range" min="1" max="15" value={level} onChange={(event) => setLevel(Number(event.target.value))} /></label><div className="champion-summary">{champion.iconUrl && <img className="champion-icon" src={champion.iconUrl} alt={`${champion.name} icon`} loading="lazy" />}<strong>{champion.name}</strong><span>{roleLabel[role] ?? role} · Nivel {level}</span><small>Recurso: {champion.resourceType}</small></div></aside>
        <section className="panel items-panel" id="catalog"><div className="panel-heading"><span className="step">02</span><div><p className="eyebrow">Compra legal</p><h2>Añade objetos</h2></div></div><input className="search-input" type="search" placeholder="Buscar objeto" value={query} onChange={(event) => setQuery(event.target.value)} /><div className="item-list">{visibleItems.map((item) => { const result = calculateItemEfficiency(item, goldValues); return <button className="item-row" key={item.id} onClick={() => addItem(item.id)}>{item.iconUrl ? <img className="item-icon" src={item.iconUrl} alt="" loading="lazy" /> : <span className="item-icon">◆</span>}<span className="item-info"><strong>{item.name}</strong><small>{Object.entries(item.stats).map(([stat, value]) => `${prettyStat(stat)} +${value}`).join(' · ') || 'Sin estadísticas explícitas'}</small></span><span className="item-value"><b>{money(item.cost)}</b><small>{result.value == null ? 'Parcial' : `${result.value.toFixed(0)}% eficiencia`}</small></span></button>; })}</div></section>
        <aside className="panel summary-panel"><div className="panel-heading"><span className="step">03</span><div><p className="eyebrow">Estado actual</p><h2>Tu build</h2></div></div><div className="inventory"><strong>Inventario {timeline.inventory.length}/6</strong>{timeline.inventory.length === 0 ? <p className="muted">Añade un objeto para comenzar.</p> : timeline.inventory.map((entry) => <span className="inventory-pill" key={entry.instanceId}>{snapshot.items.find((item) => item.id === entry.itemId)?.name}</span>)}</div><div className="metric"><span>Oro gastado</span><strong>{money(timeline.cumulativeSpend)}</strong></div><div className="metric"><span>Estadísticas añadidas</span><strong>{Object.keys(currentStats).length || '—'}</strong></div><div className="stat-list">{Object.entries(currentStats).map(([stat, value]) => <div key={stat}><span>{prettyStat(stat)}</span><b>+{value}</b></div>)}</div></aside></section>
      <section className="panel timeline-panel"><div className="timeline-head"><div><p className="eyebrow">04 · Revisión</p><h2>Timeline de compras</h2></div><div className="timeline-actions"><span className="provenance-chip">Snapshot válido</span><button className="share-button" onClick={shareBuild}>Guardar / compartir</button>{publication.previous && <button className="share-button" onClick={() => setReplay(replayTimeline(timeline.events, snapshot.items, publication.previous!.items))}>Repetir en {publication.previous.patch.displayName}</button>}</div></div>{timeline.events.length === 0 ? <p className="muted">Cada compra aparecerá aquí con su coste incremental.</p> : <div className="timeline">{timeline.events.map((event, index) => { const item = snapshot.items.find((entry) => entry.id === event.itemId)!; return <button className={`timeline-event ${selectedStep === index ? 'selected' : ''}`} key={`${event.itemId}-${index}`} onClick={() => setSelectedStep(index)}><span>{index + 1}</span><strong>{item.name}</strong><small>+{money(event.transactionCost)}{event.consumedItemIds.length ? ` · consume ${event.consumedItemIds.length}` : ''}</small></button>; })}</div>}{activeItem && activeEfficiency && <div className="detail-box"><div><span className="eyebrow">Paso seleccionado</span><h3>{activeItem.name}</h3><p>{activeEfficiency.value == null ? 'Eficiencia parcial: falta valorar alguna estadística.' : `${activeEfficiency.value.toFixed(1)}% de eficiencia explícita`}</p></div><div>{activeEfficiency.breakdown.map((entry) => <span className="breakdown" key={entry.stat}>{prettyStat(entry.stat)}: {entry.value == null ? 'sin valorar' : money(entry.value)}</span>)}</div></div>}{replay && <div className="detail-box"><div><span className="eyebrow">Replay por paso</span><h3>{replay.status === 'complete' ? 'Todos los eventos son reproducibles' : 'Replay parcial'}</h3><p>El signo positivo indica que el evento cuesta más en el snapshot anterior.</p></div><div>{replay.steps.map((step) => <span className="breakdown" key={step.index}>{step.index + 1}. {step.status === 'replayed' ? `${step.costDelta && step.costDelta > 0 ? '+' : ''}${step.costDelta ?? 0} oro` : step.reason}</span>)}</div></div>}</section>
      <section className="notice" id="provenance"><strong>Datos y provenance</strong><p>Snapshot {snapshot.patch.displayName} · reglas {snapshot.patch.rulesVersion}. Las fuentes y fechas de captura forman parte del snapshot; no se consultan fuentes de gameplay en runtime.</p></section></main><footer>Wild Rift Trainer · Snapshot {snapshot.patch.displayName} · Sin estadísticas públicas ni recomendaciones automáticas</footer></>;
}
