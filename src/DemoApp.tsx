import { useEffect, useMemo, useState } from 'react';
import { decodeTimeline, encodeTimeline, readStoredTimeline, writeStoredTimeline, type DemoTimelinePayload } from './application/share-state';
import { createEmptyTimeline, purchaseItem, reorderTimeline, type TimelineState } from './domain/timeline';
import { candidateDemoDataset, type DemoChampion, type DemoItem } from './data/demo-snapshot';
import { candidateGoldValueCoverage, candidateGoldValueTable } from './data/demo-gold-values';
import { formatVisibleNumber, getSaveFeedback, getStatDisplay } from './demo-formatting';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, filterDemoItems, getItemCategories, passiveContractFor, PASSIVE_RULESET_ID, validatePassiveStateSemantics, type PassiveCheckpoint, type PassiveTimelineState } from './demo-mechanics';
import { evaluateDemoPath, type DemoPath } from './demo-path';
import { calculateChampionStats, sumInventoryStats } from './demo-stats';
import type { CanonicalRole } from './import/candidate-schemas';

const roleLabel: Record<CanonicalRole, string> = { baron: 'Barón', jungle: 'Jungla', mid: 'Medio', dragon: 'Dragón', support: 'Soporte' };
const money = (value: number) => `${Math.ceil(value).toLocaleString('es-ES')} oro`;
const isRole = (champion: DemoChampion, value: string): value is CanonicalRole => champion.roles.includes(value as CanonicalRole);
const storageKey = 'wildrift-trainer:candidate-demo:patch-7.3:v2';
const isChampion = (champion: DemoChampion, id: string, name: string) => champion.id === id || champion.name.toLocaleLowerCase() === name;
const candidateGoldCoverage = candidateGoldValueCoverage(candidateDemoDataset.items);

export function calculateDemoStats(champion: DemoChampion, level: number, timeline: Pick<TimelineState, 'inventory'>, items: readonly DemoItem[]): Record<string, number> {
  return calculateChampionStats(champion, level, sumInventoryStats(timeline.inventory, items));
}

export function passiveStateFor(champion: DemoChampion, itemCount: number, checkpointsInput: readonly PassiveCheckpoint[] = []): PassiveTimelineState {
  const senna = isChampion(champion, 'champion.senna', 'senna');
  const thresh = isChampion(champion, 'champion.thresh', 'thresh');
  const championId = senna ? 'champion.senna' : thresh ? 'champion.thresh' : champion.id;
  const contract = passiveContractFor(championId);
  const checkpoints = checkpointsInput
    .filter((checkpoint) => checkpoint.afterEventCount <= itemCount)
    .map((checkpoint) => ({ ...checkpoint }));
  return {
    schemaVersion: 1,
    rulesetId: PASSIVE_RULESET_ID,
    championId,
    ...contract,
    checkpoints: contract.availability === 'supported' ? checkpoints : [],
  };
}

function imageFor(item: DemoItem, fallback: string) {
  return item.image ? <img src={item.image} alt={`Icono de ${item.name}`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallback; }} /> : <span aria-hidden="true">◆</span>;
}
function EfficiencyBadge({ label, result }: { label: string; result: DemoPath['steps'][number]['standalone'] }) {
  return <span className={`efficiency efficiency-${result.status}`} title={result.explanation}><b>{label}</b><small>{result.status === 'complete' && result.value !== null ? `${formatVisibleNumber(result.value)}%` : result.status === 'partial' ? 'Parcial · mínimo conocido' : 'No disponible'}</small></span>;
}
function EfficiencyBreakdown({ label, result }: { label: string; result: DemoPath['steps'][number]['standalone'] }) {
  const minimum = result.knownMinimumPercentage === null ? 'no calculable' : `${formatVisibleNumber(result.knownMinimumPercentage)}%`;
  const coverage = result.coverage;
  return <div className="efficiency-breakdown"><EfficiencyBadge label={label} result={result} /><p className="breakdown-summary"><b>Subtotal conocido:</b> {formatVisibleNumber(result.statValue)} oro · <b>Mínimo conocido:</b> {minimum}{result.status === 'partial' ? ' (no es el valor total)' : ''}<br /><b>Cobertura:</b> {coverage.priced}/{coverage.total} atributos valorados ({formatVisibleNumber(coverage.percentage)}%) · {coverage.unpriced} sin precio · {coverage.excluded} excluidos</p><div className="stat-breakdown" aria-label={`Desglose ${label}`}><span className="breakdown-heading">Aporte por estadística</span>{result.breakdown.map((entry) => <span className={`breakdown breakdown-${entry.status}`} key={`${label}-${entry.stat}`}><b>{getStatDisplay(entry.stat).label}</b> · {entry.status === 'priced' ? `valorado: ${formatVisibleNumber(entry.value ?? 0)} oro` : entry.status === 'excluded' ? 'excluido de eficiencia' : 'sin precio'} · cantidad {formatVisibleNumber(entry.quantity)}</span>)}</div></div>;
}

export function DemoApp() {
  const [championId, setChampionId] = useState(candidateDemoDataset.champions[0].id);
  const [role, setRole] = useState<CanonicalRole>(candidateDemoDataset.champions[0].roles[0]);
  const [passiveCheckpoints, setPassiveCheckpoints] = useState<Record<string, PassiveCheckpoint[]>>({});
  const [timeline, setTimeline] = useState<TimelineState>(createEmptyTimeline());
  const [query, setQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [selectedStep, setSelectedStep] = useState(-1);
  const [feedback, setFeedback] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const champion = candidateDemoDataset.champions.find((entry) => entry.id === championId) ?? candidateDemoDataset.champions[0];
  const categories = useMemo(() => getItemCategories(candidateDemoDataset.items), []);
  const filteredMatches = useMemo(() => filterDemoItems(candidateDemoDataset.items, query, selectedCategories, true), [query, selectedCategories]);
  const visibleItems = useMemo(() => filterDemoItems(candidateDemoDataset.items, query, selectedCategories, expanded), [query, selectedCategories, expanded]);
  const checkpoints = passiveCheckpoints[champion.id] ?? [];
  const activeCheckpointPosition = selectedStep >= 0 ? selectedStep + 1 : timeline.events.length;
  const soulCount = checkpoints.find((checkpoint) => checkpoint.afterEventCount === activeCheckpointPosition)?.counterValue;
  const setSoulCount = (value: number | undefined) => setPassiveCheckpoints((current) => {
    const position = selectedStep >= 0 ? selectedStep + 1 : timeline.events.length;
    if (position < 1) return current;
    const next = (current[champion.id] ?? []).filter((checkpoint) => checkpoint.afterEventCount !== position);
    if (value !== undefined) next.push({ afterEventCount: position, counterValue: value });
    next.sort((left, right) => left.afterEventCount - right.afterEventCount);
    return { ...current, [champion.id]: next };
  });
  const passiveState = useMemo(() => passiveStateFor(champion, timeline.events.length, checkpoints), [champion, timeline.events.length, checkpoints]);
  const goldValueStatuses = useMemo(() => Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])), []);
  const path = useMemo(() => evaluateDemoPath(champion, timeline.events.map((event) => event.itemId), candidateDemoDataset.items, passiveState, candidateGoldValueTable.values, goldValueStatuses), [champion, timeline.events, passiveState, goldValueStatuses]);
  const activeStep = selectedStep >= 0 ? path.steps[selectedStep] : undefined;
  const currentStats = activeStep?.totalEffectiveStats ?? calculateDemoStats(champion, 1, timeline, candidateDemoDataset.items);
  const passiveSummary: any = isChampion(champion, 'champion.senna', 'senna') ? calculateSennaSouls(soulCount ?? 0) : isChampion(champion, 'champion.thresh', 'thresh') ? calculateThreshSouls(soulCount ?? 0) : calculateBardChimes();

  useEffect(() => {
    const encoded = new URLSearchParams(window.location.search).get('build');
    let stored = null;
    try { stored = readStoredTimeline(window.localStorage, storageKey); } catch { /* Browser storage can be unavailable. */ }
    const payload = encoded ? decodeTimeline(encoded) : stored;
    if (!payload || payload.schemaVersion !== 3 || payload.mode !== 'candidate-demo' || payload.datasetId !== 'candidate-demo:patch-7.3:v2' || payload.rulesVersion !== 'candidate-completed-items-only-v2' || payload.patchId !== '7.3') return;
    const selected = candidateDemoDataset.champions.find((entry) => entry.id === payload.championId);
    if (!selected || !isRole(selected, payload.role)) return;
    if (!validatePassiveStateSemantics(payload.passiveState, selected.id)) return;
    let restored = createEmptyTimeline();
    for (const itemId of payload.itemIds) { const result = purchaseItem(restored, candidateDemoDataset.items, itemId); if (!result.ok) return; restored = result.state; }
    setChampionId(selected.id); setRole(payload.role); setSelectedCategories(payload.categories); setPassiveCheckpoints({ [selected.id]: payload.passiveState.checkpoints.map((checkpoint) => ({ ...checkpoint })) }); setTimeline(restored); setSelectedStep(restored.events.length - 1);
  }, []);

  const addItem = (itemId: string) => {
    const result = purchaseItem(timeline, candidateDemoDataset.items, itemId);
    if (!result.ok) { setFeedback(result.code === 'SLOT_LIMIT' ? 'No se puede añadir: el inventario tiene seis espacios.' : result.code === 'BOOT_LINE_LIMIT' ? 'No se puede añadir: solo se permite una línea de botas.' : result.message); return; }
    setTimeline(result.state); setSelectedStep(result.state.events.length - 1); setFeedback('Compra añadida al timeline.');
  };
  const moveEvent = (fromIndex: number, toIndex: number) => { setTimeline((current) => reorderTimeline(current, fromIndex, toIndex, candidateDemoDataset.items)); setSelectedStep(toIndex); setFeedback('Orden reproducido: niveles y métricas recalculados por posición.'); };
  const chooseChampion = (nextId: string) => { const next = candidateDemoDataset.champions.find((entry) => entry.id === nextId); if (!next) return; setChampionId(next.id); if (!isRole(next, role)) setRole(next.roles[0]); setFeedback('Campeón cambiado. La build se conserva; pulsa «Recalcular valores» para actualizar los derivados.'); };
  const clearBuild = () => { setTimeline(createEmptyTimeline()); setPassiveCheckpoints({}); setSelectedStep(-1); setFeedback('Build vaciada de forma explícita.'); };
  const shareBuild = () => {
    const payload: DemoTimelinePayload = { schemaVersion: 3, mode: 'candidate-demo', datasetId: 'candidate-demo:patch-7.3:v2', rulesVersion: 'candidate-completed-items-only-v2', patchId: '7.3', championId, role, timelineModel: 'purchase-position-level-v1', itemIds: timeline.events.map((event) => event.itemId), categories: selectedCategories.filter((category): category is DemoTimelinePayload['categories'][number] => categories.includes(category as never)), passiveState };
    const encoded = encodeTimeline(payload); const url = new URL(window.location.href); url.searchParams.set('build', encoded); window.history.replaceState({}, '', url);
    let wasStored = false; try { wasStored = writeStoredTimeline(window.localStorage, storageKey, payload); } catch { /* Browser storage can be unavailable. */ }
    try { const clipboardWrite = navigator.clipboard?.writeText(url.toString()); if (clipboardWrite) void clipboardWrite.catch(() => undefined); } catch { /* URL remains the portable fallback. */ }
    setFeedback(getSaveFeedback(wasStored));
  };
  const catalogMessage = filteredMatches.length === 0 ? query.trim() ? `No hay objetos para «${query.trim()}» con las categorías seleccionadas.` : 'No hay objetos en las categorías seleccionadas.' : `${filteredMatches.length} resultados · se muestran ${visibleItems.length}. Compra directa al coste completo; no se asumen recetas.`;

  return <>
    <header className="topbar"><a className="brand" href="#constructor"><span className="brand-mark">WR</span><span>Wild Rift <b>Trainer</b></span></a><nav><a href="#constructor">Constructor</a><a href="#catalog">Catálogo</a><a href="#provenance">Fuentes</a></nav><span className="patch-badge">DEMO · PATCH {candidateDemoDataset.patchId}</span></header>
    <main className="shell">
      <section className="hero" id="constructor"><div><p className="eyebrow">Demo local · constructor de builds</p><h1>Compra con contexto.<br /><em>Juega preparado.</em></h1><p className="hero-copy">Prueba el flujo de campeón, rol y compras sin usar datos de gameplay externos en runtime.</p></div><div className="status-card"><span>DATOS CANDIDATOS · NO VERIFICADOS</span><strong>{candidateDemoDataset.displayName}</strong><small>{candidateDemoDataset.champions.length} campeones · {candidateDemoDataset.items.length} objetos completos clasificados</small></div></section>
      <section className="notice demo-warning" role="status"><strong>Advertencia de demo: no es una publicación oficial</strong>{candidateDemoDataset.limitations.map((limitation) => <p key={limitation}>{limitation}</p>)}<p>El manifiesto público está bloqueado. La demo carga artefactos locales y no solicita datos de gameplay a fuentes externas.</p></section>
      <section className="constructor-grid">
        <aside className="panel setup-panel"><div className="panel-heading"><span className="step">01</span><div><p className="eyebrow">Contexto</p><h2>Tu campeón</h2></div></div><label>Campeón<select value={championId} onChange={(event) => chooseChampion(event.target.value)}>{candidateDemoDataset.champions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><label>Rol<select value={role} onChange={(event) => { if (isRole(champion, event.target.value)) setRole(event.target.value); }}>{champion.roles.map((entry) => <option key={entry} value={entry}>{roleLabel[entry]}</option>)}</select></label><div className="champion-summary"><strong>{champion.name}</strong><span>{roleLabel[role]} · Nivel por posición</span><small>Recurso: {champion.resourceType}</small></div><p className="approximation-note"><strong>Nivel aproximado</strong><br />Compra 1 → nivel 1 · 2 → 6 · 3 → 9 · 4 → 12 · 5 → 15. Desde la compra 6 se mantiene en nivel 15. Es una aproximación de demo, no una progresión observada.</p><div className="setup-actions"><button type="button" onClick={() => setFeedback('Valores derivados recalculados para el contexto actual.')}>Recalcular valores</button><button type="button" className="secondary-button" onClick={clearBuild}>Vaciar build</button></div></aside>
        <section className="panel items-panel" id="catalog"><div className="panel-heading"><span className="step">02</span><div><p className="eyebrow">Compra · solo completos</p><h2>Añade objetos</h2></div></div><label className="sr-only" htmlFor="item-search">Buscar objeto</label><input id="item-search" className="search-input" type="search" placeholder="Buscar objeto completo" value={query} onChange={(event) => setQuery(event.target.value)} /><div className="category-filters" aria-label="Filtrar por categoría"><span className="filter-label">Categorías · elige una o varias</span>{categories.map((category) => <label key={category} className="category-option"><input type="checkbox" checked={selectedCategories.includes(category)} onChange={() => setSelectedCategories((current) => current.includes(category) ? current.filter((value) => value !== category) : [...current, category])} />{category}</label>)}</div><p className="muted catalog-note">{catalogMessage}</p><p className="muted catalog-note">Tabla de oro candidata · {candidateGoldValueTable.sourceArtifact}: {candidateGoldCoverage.priced.length} atributos con precio candidato, {candidateGoldCoverage.excluded.length} excluidos con referencia y {candidateGoldCoverage.unpriced.length} sin precio. La procedencia no es verificada para publicación.</p><div className="coverage-list" aria-label="Cobertura de precios por estadística">{Object.entries(candidateGoldCoverage.byStat).map(([stat, status]) => <span key={stat} className={`coverage-${status}`}>{getStatDisplay(stat).label}: {status}</span>)}</div><div className="item-list">{visibleItems.map((item) => <button className="item-row" key={item.id} onClick={() => addItem(item.id)}><span className="item-icon">{imageFor(item, '/assets/item-placeholder.svg')}</span><span className="item-info"><strong>{item.name}</strong><small>{Object.entries(item.stats).map(([stat, value]) => `${getStatDisplay(stat).label} +${formatVisibleNumber(value)}${getStatDisplay(stat).unit}`).join(' · ') || 'Pasiva/valor sin precio · no disponible'}</small><small className="provenance-inline">Candidato · {item.sourceCategory}</small></span><span className="item-value"><b>{money(item.cost)}</b><small>No disponible · tabla candidata sin verificar</small></span></button>)}{filteredMatches.length > 6 && <button type="button" className="catalog-toggle" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Mostrar solo seis' : `Mostrar todos (${filteredMatches.length})`}</button>}{filteredMatches.length === 0 && <p className="muted">Prueba otra búsqueda o quita un filtro.</p>}</div></section>
        <aside className="panel summary-panel"><div className="panel-heading"><span className="step">03</span><div><p className="eyebrow">Estado actual</p><h2>Tu build</h2></div></div><div className="inventory"><strong>Inventario {timeline.inventory.length}/6</strong>{timeline.inventory.length === 0 ? <p className="muted">Añade un objeto para comenzar.</p> : timeline.inventory.map((entry) => <span className="inventory-pill" key={entry.instanceId}>{candidateDemoDataset.items.find((item) => item.id === entry.itemId)?.name}</span>)}</div><div className="metric"><span>Oro gastado</span><strong>{money(timeline.cumulativeSpend)}</strong></div><div className="metric"><span>Estadísticas del campeón · {activeStep ? `nivel aproximado ${activeStep.level}` : 'nivel 1'}</span><strong>{Object.keys(currentStats).length || '—'}</strong></div>{activeStep && <div className="stat-group"><span className="stat-group-label">Aportes acumulados de objetos</span><div className="stat-list">{Object.entries(activeStep.cumulativeItemStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>+{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div>}<div className="stat-group"><span className="stat-group-label">Totales efectivos · campeón + objetos + pasiva</span><div className="stat-list">{Object.entries(currentStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div>{activeStep && <><div className="stat-group"><span className="stat-group-label">Canal innato · nivel aproximado {activeStep.level}</span><div className="stat-list">{Object.entries(activeStep.championInnateStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div><div className="stat-group"><span className="stat-group-label">Canal de pasiva · {activeStep.passiveStatus}</span><div className="stat-list">{Object.entries(activeStep.passiveStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>+{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div>{activeStep.conditionalEffects.map((effect) => <small className="muted" key={effect}>{effect}</small>)}</div><div className="efficiency-detail"><span className="stat-group-label">Eficiencia explícita · {candidateGoldValueTable.status} · recomputada</span><div className="efficiency-grid"><EfficiencyBadge label="Independiente" result={activeStep.standalone} /><EfficiencyBadge label="Marginal" result={activeStep.marginal} /><EfficiencyBadge label="Acumulada" result={activeStep.cumulative} /></div><small className="muted">La pasiva y los efectos condicionales quedan fuera del valor de oro. Los precios se normalizan desde {candidateGoldValueTable.sourceArtifact}; no se usa el amount copiado.</small></div></>}</aside>
      </section>
      <section className="panel passive-panel"><div className="panel-heading"><span className="step">P</span><div><p className="eyebrow">Pasiva · separada de objetos</p><h2>{champion.name}</h2></div></div>{isChampion(champion, 'champion.bard', 'bard') ? <p className="unavailable-message">{passiveSummary.reason}</p> : !isChampion(champion, 'champion.senna', 'senna') && !isChampion(champion, 'champion.thresh', 'thresh') ? <p className="unavailable-message">La mecánica acumulativa de {champion.name} no tiene una fórmula numérica Patch 7.3 revisada en esta demo. Estado explícito: desconocido/no disponible.</p> : <><p className="muted">Introduce un contador explícito. Nunca se infiere desde nivel, compras o tiempo; se evalúa en cada posición del timeline. Estado candidato y no verificado.</p><label>{isChampion(champion, 'champion.thresh', 'thresh') ? 'Almas de Thresh' : 'Mist / almas de Senna'} <input type="number" min="0" max="10000" step="1" value={soulCount ?? ''} onChange={(event) => setSoulCount(event.target.value === '' ? undefined : Math.max(0, Math.min(10000, Math.trunc(Number(event.target.value) || 0))))} /></label><div className="passive-grid">{isChampion(champion, 'champion.thresh', 'thresh') ? <><div><span>Armadura permanente</span><b>+{formatVisibleNumber(passiveSummary.bonusArmor)}</b></div><div><span>Poder de habilidad permanente</span><b>+{formatVisibleNumber(passiveSummary.bonusAbilityPower)}</b></div><div><span>Escudo / daño condicional</span><b>No disponible</b></div></> : <><div><span>Daño de ataque permanente</span><b>+{formatVisibleNumber(passiveSummary.attackDamage)}</b></div><div><span>Alcance por umbral</span><b>+{formatVisibleNumber(passiveSummary.attackRange)} u</b></div><div><span>Crítico Patch 7.3</span><b>+{formatVisibleNumber(passiveSummary.criticalChancePercent)}%</b></div><div><span>Robo de vida por exceso</span><b>+{formatVisibleNumber(passiveSummary.physicalVampPercent)}%</b></div></>}</div></>}</section>
      {feedback && <p className="notice" role="status">{feedback}</p>}
      <section className="panel timeline-panel"><div className="timeline-head"><div><p className="eyebrow">04 · Revisión</p><h2>Timeline de compras</h2></div><div className="timeline-actions"><span className="provenance-chip">Candidato · no verificado</span><button className="share-button" onClick={shareBuild}>Guardar / compartir</button></div></div><p className="muted">Arrastra una compra o usa los controles accesibles de teclado. El orden solo mueve identidades; después se reproducen compras, niveles y métricas. {path.orderExplanation}</p><div className="timeline-keyboard-controls" aria-label="Reordenar compra seleccionada"><span>Compra seleccionada: {activeStep?.item.name ?? 'ninguna'}</span><button type="button" disabled={selectedStep <= 0} onClick={() => moveEvent(selectedStep, selectedStep - 1)}>Subir</button><button type="button" disabled={selectedStep < 0 || selectedStep >= path.steps.length - 1} onClick={() => moveEvent(selectedStep, selectedStep + 1)}>Bajar</button></div>{path.steps.length === 0 ? <p className="muted">Cada compra aparecerá aquí con su coste incremental.</p> : <div className="timeline">{path.steps.map((step, index) => <article className={`timeline-event ${selectedStep === index ? 'selected' : ''}`} key={`${step.itemId}-${index}`} draggable onDragStart={() => setDraggedIndex(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedIndex !== null) moveEvent(draggedIndex, index); setDraggedIndex(null); }}><button className="timeline-select" aria-label={`Seleccionar ${step.item.name}`} aria-pressed={selectedStep === index} onClick={() => setSelectedStep(index)}><span>{index + 1}</span><span className="timeline-thumb">{imageFor(step.item, '/assets/item-placeholder.svg')}</span><small>{money(step.spend)}</small></button><div className="reorder-actions"><button type="button" aria-label={`Subir ${step.item.name}`} disabled={index === 0} onClick={() => moveEvent(index, index - 1)}>Subir</button><button type="button" aria-label={`Bajar ${step.item.name}`} disabled={index === path.steps.length - 1} onClick={() => moveEvent(index, index + 1)}>Bajar</button></div></article>)}</div>}{activeStep && <div className="detail-box"><div><span className="eyebrow">Resultados del paso · nivel {activeStep.level}</span><h3>{activeStep.item.name}</h3><p>{activeStep.standalone.explanation}</p><div className="efficiency-row"><EfficiencyBreakdown label="Independiente" result={activeStep.standalone} /><EfficiencyBreakdown label="Marginal" result={activeStep.marginal} /><EfficiencyBreakdown label="Acumulada" result={activeStep.cumulative} /></div></div><div>{activeStep.passiveStatus === 'supported' ? Object.entries(activeStep.passiveStats).map(([stat, value]) => <span className="breakdown" key={stat}>Pasiva · {getStatDisplay(stat).label}: +{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</span>) : <span className="breakdown">Pasiva: {activeStep.passiveStatus === 'missing-input' ? 'falta checkpoint explícito' : 'no disponible'}</span>}</div></div>}</section>
      <section className="notice" id="provenance"><strong>Fuentes y procedencia estructurada</strong>{candidateDemoDataset.provenance.map((source) => <p key={source.sourceId}><b>{source.sourceId}</b> · estado: {source.status} · captura: {source.capturedAt} · patch: {source.patchId} · hash: {source.artifactHash ?? 'no incluido en este sobre'}<br />{source.reason} · <a href={source.sourceUrl} target="_blank" rel="noreferrer">fuente contextual</a></p>)}<p>Las imágenes y datos muestran URLs candidatas; no implican licencia ni publicación.</p></section>
    </main><footer>Wild Rift Trainer · Demo local · Sin recomendaciones automáticas</footer>
  </>;
}