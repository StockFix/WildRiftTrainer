import { useEffect, useMemo, useState } from 'react';
import { decodeTimeline, encodeTimeline } from './application/share-state';
import { calculateItemEfficiency } from './domain/calculations';
import { createEmptyTimeline, purchaseItem, type TimelineState } from './domain/timeline';
import { validateSnapshot } from './domain/snapshot-validation';
import { developmentSnapshot } from './data/development-snapshot';

const roleLabel: Record<string, string> = { baron: 'Baron', jungle: 'Jungle', mid: 'Mid', dragon: 'Dragon', support: 'Support' };
const money = (value: number) => `${Math.round(value).toLocaleString('es-ES')} oro`;
const prettyStat = (value: string) => value.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase());

export function App() {
  const [championId, setChampionId] = useState(developmentSnapshot.champions[0].id);
  const [role, setRole] = useState('mid');
  const [level, setLevel] = useState(1);
  const [timeline, setTimeline] = useState<TimelineState>(createEmptyTimeline());
  const [selectedStep, setSelectedStep] = useState(-1);
  const [query, setQuery] = useState('');
  const champion = developmentSnapshot.champions.find((entry) => entry.id === championId)!;
  const goldValues = Object.fromEntries(developmentSnapshot.goldValues.map((entry) => [entry.stat, entry.goldPerPoint]));
  const snapshotCheck = useMemo(() => validateSnapshot(developmentSnapshot), []);
  const visibleItems = developmentSnapshot.items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  useEffect(() => {
    const queryValue = new URLSearchParams(window.location.search).get('build');
    const savedValue = queryValue ?? window.localStorage.getItem('wildrift-trainer:build');
    const payload = savedValue ? decodeTimeline(savedValue) : null;
    if (!payload || payload.patchId !== developmentSnapshot.patch.id) return;
    const selected = developmentSnapshot.champions.find((entry) => entry.id === payload.championId);
    if (!selected) return;
    let restored = createEmptyTimeline();
    for (const itemId of payload.itemIds) {
      const result = purchaseItem(restored, developmentSnapshot.items, itemId);
      if (!result.ok) return;
      restored = result.state;
    }
    setChampionId(selected.id);
    setRole(payload.role);
    setLevel(payload.level);
    setTimeline(restored);
    setSelectedStep(restored.events.length - 1);
  }, []);
  const currentStats = timeline.inventory.reduce<Record<string, number>>((stats, entry) => {
    const item = developmentSnapshot.items.find((candidate) => candidate.id === entry.itemId);
    for (const [stat, value] of Object.entries(item?.stats ?? {})) stats[stat] = (stats[stat] ?? 0) + value;
    return stats;
  }, {});

  function chooseChampion(nextId: string) {
    setChampionId(nextId);
    setRole(developmentSnapshot.champions.find((entry) => entry.id === nextId)?.roles[0] ?? 'mid');
    setTimeline(createEmptyTimeline());
    setSelectedStep(-1);
  }

  function addItem(itemId: string) {
    const result = purchaseItem(timeline, developmentSnapshot.items, itemId);
    if (result.ok) {
      setTimeline(result.state);
      setSelectedStep(result.state.events.length - 1);
    } else {
      window.alert(result.message);
    }
  }

  const activeEvent = timeline.events[selectedStep];
  const activeItem = activeEvent && developmentSnapshot.items.find((item) => item.id === activeEvent.itemId);
  const activeEfficiency = activeItem ? calculateItemEfficiency(activeItem, goldValues) : null;
  function shareBuild() {
    const encoded = encodeTimeline({ schemaVersion: 1, patchId: developmentSnapshot.patch.id, championId, role, level, itemIds: timeline.events.map((event) => event.itemId) });
    window.localStorage.setItem('wildrift-trainer:build', encoded);
    const url = new URL(window.location.href);
    url.searchParams.set('build', encoded);
    window.history.replaceState({}, '', url);
    navigator.clipboard?.writeText(url.toString());
    window.alert('URL de build copiada y guardada localmente.');
  }

  return <>
    <header className="topbar">
      <a className="brand" href="#constructor"><span className="brand-mark">WR</span><span>Wild Rift <b>Trainer</b></span></a>
      <nav><a href="#constructor">Constructor</a><a href="#catalog">Catálogo</a><a href="#provenance">Provenance</a></nav>
      <span className="patch-badge">PATCH {developmentSnapshot.patch.displayName}</span>
    </header>
    <main className="shell">
      <section className="hero" id="constructor">
        <div><p className="eyebrow">Constructor de builds · Wild Rift</p><h1>Compra con contexto.<br /><em>Juega preparado.</em></h1><p className="hero-copy">Construye una línea de compras legal y revisa cómo cambia tu campeón en cada paso.</p></div>
        <div className="status-card"><span>ESTADO DEL SNAPSHOT</span><strong>Development fixture</strong><small>Los datos reales aún están en validación y no deben publicarse.</small></div>
      </section>

      <section className="constructor-grid">
        <aside className="panel setup-panel"><div className="panel-heading"><span className="step">01</span><div><p className="eyebrow">Contexto</p><h2>Tu campeón</h2></div></div>
          <label>Campeón<select value={championId} onChange={(event) => chooseChampion(event.target.value)}>{developmentSnapshot.champions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
          <label>Rol<select value={role} onChange={(event) => setRole(event.target.value)}>{champion.roles.map((entry) => <option key={entry} value={entry}>{roleLabel[entry]}</option>)}</select></label>
          <label>Nivel <output>{level}</output><input type="range" min="1" max="15" value={level} onChange={(event) => setLevel(Number(event.target.value))} /></label>
          <div className="champion-summary"><strong>{champion.name}</strong><span>{roleLabel[role]} · Nivel {level}</span><small>Recurso: {champion.resourceType}</small></div>
        </aside>

        <section className="panel items-panel" id="catalog"><div className="panel-heading"><span className="step">02</span><div><p className="eyebrow">Compra legal</p><h2>Añade objetos</h2></div></div>
          <input className="search-input" type="search" placeholder="Buscar objeto" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="item-list">{visibleItems.map((item) => { const result = calculateItemEfficiency(item, goldValues); return <button className="item-row" key={item.id} onClick={() => addItem(item.id)}><span className="item-icon">◆</span><span className="item-info"><strong>{item.name}</strong><small>{Object.entries(item.stats).map(([stat, value]) => `${prettyStat(stat)} +${value}`).join(' · ') || 'Sin estadísticas explícitas'}</small></span><span className="item-value"><b>{money(item.cost)}</b><small>{result.value == null ? 'Parcial' : `${result.value.toFixed(0)}% eficiencia`}</small></span></button>; })}</div>
        </section>

        <aside className="panel summary-panel"><div className="panel-heading"><span className="step">03</span><div><p className="eyebrow">Estado actual</p><h2>Tu build</h2></div></div>
          <div className="inventory"><strong>Inventario {timeline.inventory.length}/6</strong>{timeline.inventory.length === 0 ? <p className="muted">Añade un objeto para comenzar.</p> : timeline.inventory.map((entry) => <span className="inventory-pill" key={entry.instanceId}>{developmentSnapshot.items.find((item) => item.id === entry.itemId)?.name}</span>)}</div>
          <div className="metric"><span>Oro gastado</span><strong>{money(timeline.cumulativeSpend)}</strong></div><div className="metric"><span>Estadísticas añadidas</span><strong>{Object.keys(currentStats).length || '—'}</strong></div>
          <div className="stat-list">{Object.entries(currentStats).map(([stat, value]) => <div key={stat}><span>{prettyStat(stat)}</span><b>+{value}</b></div>)}</div>
        </aside>
      </section>

      <section className="panel timeline-panel"><div className="timeline-head"><div><p className="eyebrow">04 · Revisión</p><h2>Timeline de compras</h2></div><div className="timeline-actions"><span className="provenance-chip">{snapshotCheck.ok ? 'Snapshot válido' : 'Snapshot inválido'}</span><button className="share-button" onClick={shareBuild}>Guardar / compartir</button></div></div>{timeline.events.length === 0 ? <p className="muted">Cada compra aparecerá aquí con su coste incremental y sus objetos consumidos.</p> : <div className="timeline">{timeline.events.map((event, index) => { const item = developmentSnapshot.items.find((entry) => entry.id === event.itemId)!; return <button className={`timeline-event ${selectedStep === index ? 'selected' : ''}`} key={`${event.itemId}-${index}`} onClick={() => setSelectedStep(index)}><span>{index + 1}</span><strong>{item.name}</strong><small>+{money(event.transactionCost)}{event.consumedItemIds.length ? ` · consume ${event.consumedItemIds.length}` : ''}</small></button>; })}</div>}{activeItem && activeEfficiency && <div className="detail-box"><div><span className="eyebrow">Paso seleccionado</span><h3>{activeItem.name}</h3><p>{activeEfficiency.value == null ? 'Eficiencia parcial: falta valorar alguna estadística.' : `${activeEfficiency.value.toFixed(1)}% de eficiencia explícita`}</p></div><div>{activeEfficiency.breakdown.map((entry) => <span className="breakdown" key={entry.stat}>{prettyStat(entry.stat)}: {entry.value == null ? 'sin valorar' : money(entry.value)}</span>)}</div></div>}</section>

      <section className="notice" id="provenance"><strong>Datos y provenance</strong><p>Esta versión usa un fixture de desarrollo para validar el flujo. El roster oficial capturado contiene 142 candidatos, pero roles, estadísticas, objetos y recetas todavía requieren verificación por patch antes de publicar.</p><a href="https://wildrift.leagueoflegends.com/en-us/champions/" target="_blank" rel="noreferrer">Ver fuente oficial de campeones ↗</a></section>
    </main>
    <footer>Wild Rift Trainer · Snapshot {developmentSnapshot.patch.displayName} · Sin estadísticas públicas ni recomendaciones automáticas</footer>
  </>;
}
