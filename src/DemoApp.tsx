import { useEffect, useMemo, useState } from 'react';
import { decodeTimeline, encodeTimeline, readStoredTimeline, writeStoredTimeline, type DemoTimelinePayload } from './application/share-state';
import { createEmptyTimeline, PATCH_7_3_CANDIDATE_TIMELINE_RULES, purchaseItem, removeTimelineEvent, replaceTimelineEvent, reorderTimeline, type TimelineState } from './domain/timeline';
import { candidateDemoDataset, type DemoChampion, type DemoItem } from './data/demo-snapshot';
import { candidateDemoIdentity, verifyCandidateDemoIntegrity } from './data/candidate-demo-integrity';
import { candidateGoldValueCoverage, candidateGoldValueTable, type CandidateStatPrice } from './data/demo-gold-values';
import { formatVisibleNumber, getSaveFeedback, getStatDisplay } from './demo-formatting';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, filterDemoItems, getItemCategories, materializeSennaCheckpoints, passiveContractFor, PASSIVE_RULESET_ID, updatePassiveCheckpoint, validatePassiveStateSemantics, type PassiveCheckpoint, type PassiveTimelineState } from './demo-mechanics';
import { calculateWholeBuildEfficiency, compareWholeBuildOrders, evaluateDemoPath, type DemoPath } from './demo-path';
import { BuildEfficiencyPanel } from './BuildEfficiencyPanel';
import { DraftComparisonDemo } from './DraftComparisonDemo';
import { SennaCheckpointTable } from './SennaCheckpointTable';
import { ChampionStatProfile } from './ChampionStatProfile';
import { calculateChampionStats, sumInventoryStats } from './demo-stats';
import type { CanonicalRole } from './import/candidate-schemas';

const roleLabel: Record<CanonicalRole, string> = { baron: 'Barón', jungle: 'Jungla', mid: 'Medio', dragon: 'Dragón', support: 'Soporte' };
const money = (value: number) => `${Math.ceil(value).toLocaleString('es-ES')} oro`;
const isRole = (champion: DemoChampion, value: string): value is CanonicalRole => champion.roles.includes(value as CanonicalRole);
const storageKey = 'wildrift-trainer:candidate-demo:patch-7.3:v2';
const isChampion = (champion: DemoChampion, id: string, name: string) => champion.id === id || champion.name.toLocaleLowerCase() === name;
const candidateGoldCoverage = candidateGoldValueCoverage(candidateDemoDataset.items);
const candidateDerivationEntries = Object.entries(candidateGoldValueTable.entries).filter(([, entry]) => 'derivation' in entry) as Array<[string, CandidateStatPrice & { derivation: NonNullable<CandidateStatPrice['derivation']> }]>;
const cetroDerivation = candidateDerivationEntries.find(([stat]) => stat === 'lifestealPercent')?.[1].derivation;

export function calculateDemoStats(champion: DemoChampion, level: number, timeline: Pick<TimelineState, 'inventory'>, items: readonly DemoItem[]): Record<string, number> {
  return calculateChampionStats(champion, level, sumInventoryStats(timeline.inventory, items));
}

export function passiveStateFor(champion: DemoChampion, itemCount: number, checkpointsInput?: readonly PassiveCheckpoint[]): PassiveTimelineState {
  const senna = isChampion(champion, 'champion.senna', 'senna');
  const thresh = isChampion(champion, 'champion.thresh', 'thresh');
  const championId = senna ? 'champion.senna' : thresh ? 'champion.thresh' : champion.id;
  const contract = passiveContractFor(championId);
  const checkpoints = (checkpointsInput === undefined && senna ? materializeSennaCheckpoints(itemCount) : checkpointsInput ?? [])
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
  const source = item.image?.startsWith('/') ? item.image : fallback;
  return <img src={source} alt={`Icono de ${item.name}`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallback; }} />;
}
function statusLabel(status: DemoPath['steps'][number]['standalone']['breakdown'][number]['status']) {
  return status === 'priced' ? 'valorado' : status === 'derived-candidate' ? 'derivado candidato' : status === 'partial' ? 'intervalo parcial' : status === 'excluded' ? 'excluido de eficiencia' : status === 'conflict' ? 'conflicto de derivación' : status === 'unknown' ? 'desconocido' : 'sin precio';
}
function derivationFor(stat: string) {
  const entry = candidateGoldValueTable.entries[stat as keyof typeof candidateGoldValueTable.entries];
  return entry && 'derivation' in entry ? entry.derivation : undefined;
}
function EfficiencyBadge({ label, result }: { label: string; result: DemoPath['steps'][number]['standalone'] }) {
  const completeLabel = 'Candidato completo';
  return <span className={`efficiency efficiency-${result.status}`} title={result.explanation}><b>{label}</b><small>{result.status === 'complete' && result.value !== null ? `${completeLabel} · ${formatVisibleNumber(result.value)}%` : result.status === 'partial' ? result.coverage.conflict > 0 ? 'Parcial · conflicto visible' : 'Parcial · mínimo conocido' : 'No disponible'}</small></span>;
}
function EfficiencyBreakdown({ label, result }: { label: string; result: DemoPath['steps'][number]['standalone'] }) {
  const minimum = result.knownMinimumPercentage === null ? 'no calculable' : `${formatVisibleNumber(result.knownMinimumPercentage)}%`;
  const coverage = result.coverage;
  return <div className="efficiency-breakdown"><EfficiencyBadge label={label} result={result} /><p className="breakdown-summary"><b>Subtotal conocido:</b> {formatVisibleNumber(result.statValue)} oro · <b>Mínimo conocido:</b> {minimum}{result.status === 'partial' ? ' (no es el valor total)' : ''}<br /><b>Cobertura:</b> publicada {coverage.priced}/{coverage.total} atributos ({formatVisibleNumber(coverage.percentage)}%) · <b>candidata:</b> {coverage.priced + coverage.derivedCandidate}/{coverage.total} ({formatVisibleNumber(coverage.candidatePercentage)}%) · {coverage.derivedCandidate} derivados · {coverage.partial} intervalos parciales · {coverage.unpriced} sin precio · {coverage.excluded} excluidos · {coverage.unknown} desconocidos · {coverage.conflict} conflictos</p><div className="stat-breakdown" aria-label={`Desglose ${label}`}><span className="breakdown-heading">Aporte por estadística</span>{result.breakdown.map((entry) => { const evidence = entry.evidence; const interval = evidence.estimateKind === 'interval' ? ` · intervalo: ${evidence.lowerBound}–${evidence.upperBound} oro/unidad · dependencias sin resolver: ${evidence.unresolvedInputs.join(', ')}` : ''; const derivation = evidence.derivation as { sourceItemName?: string | null; formula?: string; reason?: string; sourceTitle?: string | null } | null; const derivationText = derivation ? ` · fuente: ${derivation.sourceItemName ?? 'sin aislador'} · fórmula: ${derivation.formula ?? 'no disponible'} · motivo: ${derivation.reason ?? 'no disponible'} · procedencia: ${derivation.sourceTitle ?? 'sin fuente'}` : ''; return <span className={`breakdown breakdown-${entry.status}`} key={`${label}-${entry.stat}`}><b>{getStatDisplay(entry.stat).label}</b> · {statusLabel(entry.status)}{entry.value !== null ? `: ${formatVisibleNumber(entry.value)} oro` : ''} · cantidad {formatVisibleNumber(entry.quantity)} · evidencia: {evidence.sourceStatus}/{evidence.derivationStatus}{derivationText}{interval}</span>; })}</div></div>;
}

export function DemoApp() {
  const integrity = useMemo(() => verifyCandidateDemoIntegrity(), []);
  const [championId, setChampionId] = useState(candidateDemoDataset.champions[0].id);
  const [role, setRole] = useState<CanonicalRole>(candidateDemoDataset.champions[0].roles[0]);
  const [passiveCheckpoints, setPassiveCheckpoints] = useState<Record<string, PassiveCheckpoint[]>>({});
  const [timeline, setTimeline] = useState<TimelineState>(createEmptyTimeline());
  const [query, setQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [selectedStep, setSelectedStep] = useState(-1);
  const [replacementPosition, setReplacementPosition] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const champion = candidateDemoDataset.champions.find((entry) => entry.id === championId) ?? candidateDemoDataset.champions[0];
  const categories = useMemo(() => getItemCategories(candidateDemoDataset.items), []);
  const filteredMatches = useMemo(() => filterDemoItems(candidateDemoDataset.items, query, selectedCategories, true), [query, selectedCategories]);
  const visibleItems = useMemo(() => filterDemoItems(candidateDemoDataset.items, query, selectedCategories, expanded), [query, selectedCategories, expanded]);
  const storedCheckpoints = passiveCheckpoints[champion.id] ?? [];
  const checkpoints = useMemo(() => isChampion(champion, 'champion.senna', 'senna')
    ? materializeSennaCheckpoints(timeline.events.length, storedCheckpoints)
    : storedCheckpoints.map((checkpoint) => ({ ...checkpoint })), [champion, timeline.events.length, storedCheckpoints]);
  const activeCheckpointPosition = selectedStep >= 0 ? selectedStep + 1 : timeline.events.length;
  const soulCount = checkpoints.find((checkpoint) => checkpoint.afterEventCount === activeCheckpointPosition)?.counterValue;
  const setSoulCount = (value: number) => {
    const position = selectedStep >= 0 ? selectedStep + 1 : timeline.events.length;
    if (position < 1) return;
    const result = updatePassiveCheckpoint(checkpoints, position, value, timeline.events.length, isChampion(champion, 'champion.senna', 'senna'));
    if (!result.ok) { setFeedback(`Checkpoint rechazado: ${result.reason}`); return; }
    setPassiveCheckpoints((current) => ({ ...current, [champion.id]: result.checkpoints }));
    setFeedback(`Checkpoint de la posición ${position} actualizado; se conservaron los valores válidos vecinos.`);
  };
  const passiveState = useMemo(() => passiveStateFor(champion, timeline.events.length, checkpoints), [champion, timeline.events.length, checkpoints]);
  const goldValueStatuses = useMemo(() => Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])), []);
  const goldValues = useMemo(() => ({ ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues }), []);
  const path = useMemo(() => integrity.ok ? evaluateDemoPath(champion, timeline.events.map((event) => event.itemId), candidateDemoDataset.items, passiveState, goldValues, goldValueStatuses, { role }) : null, [champion, role, timeline.events, passiveState, goldValueStatuses, goldValues, integrity.ok]);
  const selectedPrefix = selectedStep >= 0 ? selectedStep + 1 : timeline.events.length;
  const alternativePath = useMemo(() => {
    if (!path) return null;
    const alternativeIds = timeline.events.map((event) => event.itemId).slice().reverse();
    try { return evaluateDemoPath(champion, alternativeIds, candidateDemoDataset.items, passiveState, goldValues, goldValueStatuses, { role }); } catch { return null; }
  }, [champion, goldValueStatuses, goldValues, passiveState, path, role, timeline.events]);
  const wholeBuild = path ? calculateWholeBuildEfficiency(path, selectedPrefix) : null;
  const alternativeBuild = alternativePath && wholeBuild ? calculateWholeBuildEfficiency(alternativePath, selectedPrefix) : null;
  const wholeBuildComparison = wholeBuild && alternativeBuild ? compareWholeBuildOrders(wholeBuild, alternativeBuild) : null;
  const usedItemIds = useMemo(() => new Set(timeline.events.map((event) => event.itemId)), [timeline.events]);

  useEffect(() => {
    const encoded = new URLSearchParams(window.location.search).get('build');
    let stored = null;
    if (!integrity.ok) return;
    try { stored = readStoredTimeline(window.localStorage, storageKey, candidateDemoIdentity); } catch { /* Browser storage can be unavailable. */ }
    const payload = encoded ? decodeTimeline(encoded, candidateDemoIdentity) : stored;
    if (!payload || payload.schemaVersion !== 3 || payload.mode !== 'candidate-demo' || payload.datasetId !== 'candidate-demo:patch-7.3:v2' || payload.rulesVersion !== 'candidate-completed-items-only-v2' || payload.patchId !== '7.3') return;
    const selected = candidateDemoDataset.champions.find((entry) => entry.id === payload.championId);
    if (!selected || !isRole(selected, payload.role)) return;
    if (!validatePassiveStateSemantics(payload.passiveState, selected.id)) return;
    let restored = createEmptyTimeline();
    for (const itemId of payload.itemIds) { const result = purchaseItem(restored, candidateDemoDataset.items, itemId, PATCH_7_3_CANDIDATE_TIMELINE_RULES); if (!result.ok) return; restored = result.state; }
    setChampionId(selected.id); setRole(payload.role); setSelectedCategories(payload.categories); setPassiveCheckpoints({ [selected.id]: payload.passiveState.checkpoints.map((checkpoint) => ({ ...checkpoint })) }); setTimeline(restored); setSelectedStep(restored.events.length - 1);
  }, [integrity.ok]);

  if (!integrity.ok) return <main className="shell"><section className="notice publication-blocked" role="alert"><strong>Demo detenida</strong><h1>Snapshot candidato no disponible.</h1><p>{integrity.reason}</p><p>Razón tipada: {integrity.code}. Se suprimen evaluación, comparación, exploración de opciones y restauración de estado.</p></section></main>;
  if (!path) return <main className="shell"><section className="notice publication-blocked" role="alert"><strong>Demo detenida</strong><p>La evaluación del snapshot candidato no está disponible.</p></section></main>;
  const activeStep = selectedStep >= 0 ? path.steps[selectedStep] : undefined;
  const currentStats = activeStep?.totalEffectiveStats ?? calculateDemoStats(champion, 1, timeline, candidateDemoDataset.items);
  const visibleInventory = activeStep?.projection.inventory ?? timeline.inventory;
  const visibleSpend = activeStep?.projection.spend ?? timeline.cumulativeSpend;
  const passiveSummary: any = isChampion(champion, 'champion.senna', 'senna') ? calculateSennaSouls(soulCount ?? 0) : isChampion(champion, 'champion.thresh', 'thresh') ? calculateThreshSouls(soulCount ?? 0) : calculateBardChimes();

  const focusCatalog = (position: number | null = null) => {
    setReplacementPosition(position);
    requestAnimationFrame(() => {
      const search = document.getElementById('item-search');
      search?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      search?.focus();
    });
    setFeedback(position === null ? 'Selecciona un objeto para añadirlo al final.' : `Selecciona el reemplazo para el paso ${position + 1}.`);
  };
  const addItem = (itemId: string) => {
    if (replacementPosition !== null) {
      const replacement = replaceTimelineEvent(timeline, replacementPosition, itemId, candidateDemoDataset.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
      if (!replacement.ok) { setFeedback(replacement.message); return; }
      setTimeline(replacement.state); setSelectedStep(replacementPosition); setReplacementPosition(null); setFeedback(`Paso ${replacementPosition + 1} reemplazado. Se recalcularon estadísticas y eficiencia.`);
      return;
    }
    const result = purchaseItem(timeline, candidateDemoDataset.items, itemId, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
    if (!result.ok) { setFeedback(result.code === 'SLOT_LIMIT' ? 'No se puede añadir: el inventario tiene seis espacios.' : result.code === 'BOOT_LINE_LIMIT' ? 'No se puede añadir: solo se permite una línea de botas.' : result.message); return; }
    setTimeline(result.state); setSelectedStep(result.state.events.length - 1); setFeedback('Compra añadida al timeline.');
  };
  const moveEvent = (fromIndex: number, toIndex: number) => { const result = reorderTimeline(timeline, fromIndex, toIndex, candidateDemoDataset.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES); if (!result.ok) { setFeedback(`No se pudo reordenar: ${result.reason}`); return; } setTimeline(result.state); setSelectedStep(toIndex); setFeedback('Orden reproducido: niveles y métricas recalculados por posición.'); };
  const removeEvent = (index: number) => { const result = removeTimelineEvent(timeline, index, candidateDemoDataset.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES); if (!result.ok) { setFeedback(`No se pudo quitar el paso ${result.affectedEvent.index + 1}: ${result.reason}`); return; } setTimeline(result.state); setSelectedStep((current) => current > index ? current - 1 : current === index ? Math.min(index, timeline.events.length - 2) : current); setReplacementPosition(null); setFeedback(`Paso ${index + 1} eliminado. Se recalcularon estadísticas y eficiencia.`); };
  const chooseChampion = (nextId: string) => { const next = candidateDemoDataset.champions.find((entry) => entry.id === nextId); if (!next) return; setChampionId(next.id); if (!isRole(next, role)) setRole(next.roles[0]); setFeedback('Campeón cambiado. La build se conserva; pulsa «Recalcular valores» para actualizar los derivados.'); };
  const clearBuild = () => { setTimeline(createEmptyTimeline()); setPassiveCheckpoints({}); setSelectedStep(-1); setReplacementPosition(null); setFeedback('Build vaciada de forma explícita.'); };
  const shareBuild = () => {
    const currentIntegrity = verifyCandidateDemoIntegrity();
    if (!currentIntegrity.ok) { setFeedback(`No se puede guardar: ${currentIntegrity.code}.`); return; }
    const payload: DemoTimelinePayload = { schemaVersion: 3, mode: 'candidate-demo', datasetId: 'candidate-demo:patch-7.3:v2', rulesVersion: 'candidate-completed-items-only-v2', patchId: '7.3', championId, role, timelineModel: 'purchase-position-level-v1', itemIds: timeline.events.map((event) => event.itemId), categories: selectedCategories.filter((category): category is DemoTimelinePayload['categories'][number] => categories.includes(category as never)), passiveState, snapshotIdentity: currentIntegrity.identity };
    let encoded: string;
    try { encoded = encodeTimeline(payload); } catch (error) { setFeedback(`No se puede guardar: el estado introducido no es válido (${error instanceof Error ? error.message : 'error de validación'}).`); return; }
    const url = new URL(window.location.href); url.searchParams.set('build', encoded); window.history.replaceState({}, '', url);
    let wasStored = false; try { wasStored = writeStoredTimeline(window.localStorage, storageKey, payload); } catch { /* Browser storage can be unavailable. */ }
    try { const clipboardWrite = navigator.clipboard?.writeText(url.toString()); if (clipboardWrite) void clipboardWrite.catch(() => undefined); } catch { /* URL remains the portable fallback. */ }
    setFeedback(getSaveFeedback(wasStored));
  };
  const catalogMessage = filteredMatches.length === 0 ? query.trim() ? `No hay objetos para «${query.trim()}» con las categorías seleccionadas.` : 'No hay objetos en las categorías seleccionadas.' : `${filteredMatches.length} resultados · se muestran ${visibleItems.length}. Compra directa al coste completo; no se asumen recetas.`;

  return <>
    <header className="topbar"><a className="brand" href="#constructor"><span className="brand-mark">WR</span><span>Wild Rift <b>Trainer</b></span></a><nav><a href="#constructor">Constructor</a><a href="#catalog">Catálogo</a><a href="#provenance">Fuentes</a></nav><span className="patch-badge">DEMO · ITEMS {candidateDemoDataset.itemSource.patchId}</span></header>
    <main className="shell">
      <section className="hero" id="constructor"><div><p className="eyebrow">Demo local · constructor de builds</p><h1>Compra con contexto.<br /><em>Juega preparado.</em></h1><p className="hero-copy">Prueba el flujo de campeón, rol y compras sin usar datos de gameplay externos en runtime.</p></div><div className="status-card"><span>DATOS CANDIDATOS · NO VERIFICADOS</span><strong>{candidateDemoDataset.displayName}</strong><small>{candidateDemoDataset.champions.length} campeones · {candidateDemoDataset.items.length} objetos completos clasificados</small></div></section>
      <section className="notice demo-warning" role="status"><strong>Advertencia de demo: no es una publicación oficial</strong>{candidateDemoDataset.limitations.map((limitation) => <p key={limitation}>{limitation}</p>)}<p>El manifiesto público está bloqueado. La demo carga artefactos locales y no solicita datos de gameplay a fuentes externas. No se hace scraping en runtime.</p></section>
      <DraftComparisonDemo champion={champion} role={role} />
      <section className="constructor-grid">
        <aside className="panel setup-panel"><div className="panel-heading"><span className="step">01</span><div><p className="eyebrow">Contexto</p><h2>Tu campeón</h2></div></div><label>Campeón<select value={championId} onChange={(event) => chooseChampion(event.target.value)}>{candidateDemoDataset.champions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><label>Rol<select value={role} onChange={(event) => { if (isRole(champion, event.target.value)) setRole(event.target.value); }}>{champion.roles.map((entry) => <option key={entry} value={entry}>{roleLabel[entry]}</option>)}</select></label><div className="champion-summary"><strong>{champion.name}</strong><span>{roleLabel[role]} · Nivel por posición</span><small>Recurso: {champion.resourceType}</small></div><ChampionStatProfile champion={champion} level={activeStep?.level ?? 1} /><p className="approximation-note"><strong>Nivel determinista de demo</strong><br />Compra 1 → nivel 1 · 2 → 3 · 3 → 6 · 4 → 9 · 5 → 12 · 6+ → 15. Se aplica la fórmula candidata revisada de crecimiento no lineal; los valores de campeón siguen siendo datos candidatos/no verificados.</p><div className="setup-actions"><button type="button" onClick={() => setFeedback('Valores derivados recalculados para el contexto actual.')}>Recalcular valores</button><button type="button" className="secondary-button" onClick={clearBuild}>Vaciar build</button></div></aside>
        <section className="panel items-panel" id="catalog"><div className="panel-heading"><span className="step">02</span><div><p className="eyebrow">Compra · solo completos</p><h2>Añade objetos</h2></div></div><label className="sr-only" htmlFor="item-search">Buscar objeto</label><input id="item-search" className="search-input" type="search" placeholder="Buscar objeto completo" value={query} onChange={(event) => setQuery(event.target.value)} /><div className="category-filters" aria-label="Filtrar por categoría"><span className="filter-label">Categorías · elige una o varias</span>{categories.map((category) => <label key={category} className="category-option"><input type="checkbox" checked={selectedCategories.includes(category)} onChange={() => setSelectedCategories((current) => current.includes(category) ? current.filter((value) => value !== category) : [...current, category])} />{category}</label>)}</div><p className="muted catalog-note">{catalogMessage}</p><p className="muted catalog-note">Tabla de oro candidata · {candidateGoldValueTable.sourceArtifact}: {candidateGoldCoverage.priced.length} atributos con precio candidato, {candidateGoldCoverage.derivedCandidate.length} derivados candidatos, {candidateGoldCoverage.partial.length} intervalos parciales, {candidateGoldCoverage.excluded.length} excluidos con referencia, {candidateGoldCoverage.conflict.length} en conflicto, {candidateGoldCoverage.unpriced.length} sin precio y {candidateGoldCoverage.unknown.length} desconocidos. La procedencia no es verificada para publicación.</p><div className="coverage-list" aria-label="Cobertura de precios por estadística">{Object.entries(candidateGoldCoverage.byStat).map(([stat, status]) => { const detailedStatus = candidateGoldValueTable.entries[stat as keyof typeof candidateGoldValueTable.entries]?.status ?? status; const derivation = derivationFor(stat); return <span key={stat} className={`coverage-${detailedStatus}`}>{getStatDisplay(stat).label}: {detailedStatus}{derivation?.estimateKind === 'interval' ? ` · intervalo ${derivation.lowerBound}–${derivation.upperBound} · dependencias: ${derivation.unresolvedInputs.join(', ')} · fuente: ${derivation.sourceItemName ?? 'sin aislador'} · fórmula: ${derivation.formula} · procedencia: ${derivation.sourceTitle ?? 'sin fuente'}` : ''}</span>; })}</div><div className="item-list">{replacementPosition !== null && <p className="replace-hint" role="status">Reemplazando el paso {replacementPosition + 1}. Elige un objeto que aún no esté usado.</p>}{visibleItems.map((item) => { const used = usedItemIds.has(item.id); const currentReplacement = replacementPosition !== null && path.steps[replacementPosition]?.itemId === item.id; return <button className="item-row" key={item.id} disabled={used && !currentReplacement} aria-disabled={used && !currentReplacement} onClick={() => addItem(item.id)}><span className="item-icon">{imageFor(item, '/assets/item-placeholder.svg')}</span><span className="item-info"><strong>{item.name}</strong><small>{Object.entries(item.stats).map(([stat, value]) => `${getStatDisplay(stat).label} +${formatVisibleNumber(value)}${getStatDisplay(stat).unit}`).join(' · ') || 'Pasiva/valor sin precio · no disponible'}</small><small className="provenance-inline">{used && !currentReplacement ? 'Ya está en la build' : replacementPosition !== null ? 'Reemplazo disponible' : `Candidato · ${item.sourceCategory}`}</small></span><span className="item-value"><b>{money(item.cost)}</b><small>{used && !currentReplacement ? 'Usado' : 'Añadir'}</small></span></button>; })}{filteredMatches.length > 6 && <button type="button" className="catalog-toggle" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Mostrar solo seis' : `Mostrar todos (${filteredMatches.length})`}</button>}{filteredMatches.length === 0 && <p className="muted">Prueba otra búsqueda o quita un filtro.</p>}</div></section>
        <aside className="panel summary-panel"><div className="panel-heading"><span className="step">03</span><div><p className="eyebrow">Estado actual</p><h2>Tu build</h2></div></div><div className="inventory"><strong>{activeStep?.projection.label ?? 'Inventario'} {visibleInventory.length}/6</strong>{visibleInventory.length === 0 ? <p className="muted">Añade un objeto para comenzar.</p> : visibleInventory.map((entry) => <span className="inventory-pill" key={entry.instanceId}>{candidateDemoDataset.items.find((item) => item.id === entry.itemId)?.name}</span>)}</div><div className="metric"><span>Oro gastado</span><strong>{money(visibleSpend)}</strong></div><div className="metric"><span>Estadísticas del campeón · {activeStep ? `nivel aproximado ${activeStep.level}` : 'nivel 1'}</span><strong>{Object.keys(currentStats).length || '—'}</strong></div>{activeStep && <div className="stat-group"><span className="stat-group-label">Aportes acumulados de objetos</span><div className="stat-list">{Object.entries(activeStep.cumulativeItemStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>+{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div>}<div className="stat-group"><span className="stat-group-label">Totales efectivos · campeón + objetos + pasiva</span><div className="stat-list">{Object.entries(currentStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div>{activeStep && <><div className="stat-group"><span className="stat-group-label">Canal innato · nivel aproximado {activeStep.level}</span><div className="stat-list">{Object.entries(activeStep.championInnateStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div><div className="stat-group"><span className="stat-group-label">Canal de pasiva · {activeStep.passiveStatus}</span><div className="stat-list">{Object.entries(activeStep.passiveStats).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>+{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div>{activeStep.conditionalEffects.map((effect) => <small className="muted" key={effect}>{effect}</small>)}</div><div className="efficiency-detail"><span className="stat-group-label">Eficiencia explícita · {candidateGoldValueTable.status} · recomputada</span><div className="efficiency-grid"><EfficiencyBadge label="Independiente" result={activeStep.standalone} /><EfficiencyBadge label="Marginal" result={activeStep.marginal} /><EfficiencyBadge label="Acumulada" result={activeStep.cumulative} /></div><small className="muted">La pasiva y los efectos condicionales quedan fuera del valor de oro. Los precios se normalizan desde {candidateGoldValueTable.sourceArtifact}; no se usa el amount copiado.</small></div></>}</aside>
      </section>
      {wholeBuild && alternativeBuild && wholeBuildComparison && <BuildEfficiencyPanel current={wholeBuild} alternative={alternativeBuild} comparison={wholeBuildComparison} />}

      <section className="panel passive-panel">
        <div className="panel-heading"><span className="step">P</span><div><p className="eyebrow">Pasiva · separada de objetos</p><h2>{champion.name}</h2></div></div>
        {isChampion(champion, 'champion.bard', 'bard') ? <p className="unavailable-message">{passiveSummary.reason}</p> : !isChampion(champion, 'champion.senna', 'senna') && !isChampion(champion, 'champion.thresh', 'thresh') ? <p className="unavailable-message">La mecánica acumulativa de {champion.name} no tiene una fórmula numérica Patch 7.3 revisada en esta demo. Estado explícito: desconocido/no disponible.</p> : <>
          <p className="muted">Introduce un contador explícito si quieres sustituir el valor candidato. Por defecto, la demo muestra 0/20/40/60 stacks por posición y continúa +20; nunca copia el contador final a todos los pasos. Los valores que romperían el orden se rechazan y conservan el último estado válido.</p>
          {isChampion(champion, 'champion.senna', 'senna') && <SennaCheckpointTable checkpoints={checkpoints} selectedPosition={activeCheckpointPosition} />}
          <label>{isChampion(champion, 'champion.thresh', 'thresh') ? 'Almas de Thresh' : 'Mist / almas de Senna'} <input type="number" min="0" max="10000" step="1" value={soulCount ?? ''} onChange={(event) => { const value = Number(event.target.value); if (event.target.value === '' || !Number.isFinite(value)) { setFeedback('Checkpoint rechazado: introduce un entero válido; se conserva el último valor.'); return; } setSoulCount(Math.trunc(value)); }} /></label>
          <div className="passive-grid">{isChampion(champion, 'champion.thresh', 'thresh') ? <><div><span>Armadura permanente</span><b>+{formatVisibleNumber(passiveSummary.bonusArmor)}</b></div><div><span>Poder de habilidad permanente</span><b>+{formatVisibleNumber(passiveSummary.bonusAbilityPower)}</b></div><div><span>Escudo / daño condicional</span><b>No disponible</b></div></> : <><div><span>Daño de ataque permanente</span><b>+{formatVisibleNumber(passiveSummary.attackDamage)}</b></div><div><span>Alcance por umbral</span><b>+{formatVisibleNumber(passiveSummary.attackRange)} u</b></div><div><span>Crítico Patch 7.3</span><b>+{formatVisibleNumber(passiveSummary.criticalChancePercent)}%</b></div><div><span>Robo de vida por exceso</span><b>+{formatVisibleNumber(passiveSummary.physicalVampPercent)}%</b></div></>}</div>
        </>}
      </section>

      {feedback && <p className="notice" role="status">{feedback}</p>}
      <section className="panel timeline-panel"><div className="timeline-head"><div><p className="eyebrow">04 · Revisión</p><h2>Timeline de compras</h2></div><div className="timeline-actions"><span className="provenance-chip">Candidato · no verificado</span><button className="share-button" onClick={shareBuild}>Guardar / compartir</button></div></div><p className="muted">Arrastra una compra o usa los controles accesibles de teclado. El orden solo mueve identidades; después se reproducen compras, niveles y métricas. {path.orderExplanation}</p><div className="timeline-keyboard-controls" aria-label="Reordenar compra seleccionada"><span>Compra seleccionada: {activeStep?.item.name ?? 'ninguna'}</span><button type="button" onClick={() => focusCatalog()}>Añadir al final</button><button type="button" disabled={selectedStep <= 0} onClick={() => moveEvent(selectedStep, selectedStep - 1)}>Subir</button><button type="button" disabled={selectedStep < 0 || selectedStep >= path.steps.length - 1} onClick={() => moveEvent(selectedStep, selectedStep + 1)}>Bajar</button></div>{path.steps.length === 0 ? <p className="muted">Cada compra aparecerá aquí con su coste incremental.</p> : <div className="timeline">{path.steps.map((step, index) => <article className={`timeline-event ${selectedStep === index ? 'selected' : ''}`} key={`${step.itemId}-${index}`} draggable onDragStart={() => setDraggedIndex(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedIndex !== null) moveEvent(draggedIndex, index); setDraggedIndex(null); }}><button className="timeline-select" aria-label={`Seleccionar ${step.item.name}`} aria-pressed={selectedStep === index} onClick={() => setSelectedStep(index)}><span>{index + 1}</span><span className="timeline-thumb">{imageFor(step.item, '/assets/item-placeholder.svg')}</span><small>{money(step.spend)}</small></button><div className="reorder-actions"><button type="button" aria-label={`Subir ${step.item.name}`} disabled={index === 0} onClick={() => moveEvent(index, index - 1)}>Subir</button><button type="button" aria-label={`Bajar ${step.item.name}`} disabled={index === path.steps.length - 1} onClick={() => moveEvent(index, index + 1)}>Bajar</button><button type="button" aria-label={`Reemplazar ${step.item.name}`} onClick={() => focusCatalog(index)}>Reemplazar</button><button type="button" className="remove-event" aria-label={`Quitar ${step.item.name}`} onClick={() => removeEvent(index)}>X</button></div></article>)}</div>}{activeStep && <div className="detail-box"><div><span className="eyebrow">Resultados del paso · nivel {activeStep.level}</span><h3>{activeStep.item.name}</h3><p>{activeStep.standalone.explanation}</p><div className="efficiency-row"><EfficiencyBreakdown label="Independiente" result={activeStep.standalone} /><EfficiencyBreakdown label="Marginal" result={activeStep.marginal} /><EfficiencyBreakdown label="Acumulada" result={activeStep.cumulative} /></div></div><div>{activeStep.passiveStatus === 'supported' ? Object.entries(activeStep.passiveStats).map(([stat, value]) => <span className="breakdown" key={stat}>Pasiva · {getStatDisplay(stat).label}: +{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</span>) : <span className="breakdown">Pasiva: {activeStep.passiveStatus === 'missing-input' ? 'falta checkpoint explícito' : 'no disponible'}</span>}</div></div>}</section>
      <section className="notice" id="provenance"><strong>Fuentes y procedencia estructurada</strong><p><b>Semántica de objetos Patch {candidateDemoDataset.itemSource.patchId}</b> · estado: {candidateDemoDataset.itemSource.status} · artefacto local: {candidateDemoDataset.itemSource.localArtifact}. {candidateDemoDataset.itemSource.caveat} · <a href={candidateDemoDataset.itemSource.sourceUrl} target="_blank" rel="noreferrer">fuente contextual congelada</a></p>{candidateDemoDataset.provenance.map((source) => <p key={source.sourceId}><b>{source.sourceId}</b> · estado: {source.status} · captura: {source.capturedAt} · patch: {source.patchId ?? 'no declarado'} · revisión: {source.sourceRevision ?? 'solo hash de artefacto'} · hash: {source.artifactHash ?? 'no incluido en este sobre'}<br />{source.reason} · <a href={source.sourceUrl} target="_blank" rel="noreferrer">fuente contextual</a></p>)}<p><b>Derivaciones Rift Deck:</b> artefacto congelado de {candidateGoldValueTable.candidateArtifact.recordCount} registros · captura {candidateGoldValueTable.candidateArtifact.capturedAt} · licencia {candidateGoldValueTable.candidateArtifact.licenseStatus} · patch declarado: no disponible · contexto: aisladores básicos/intermedios no versionados · <a href={candidateGoldValueTable.candidateArtifact.sourceUrl} target="_blank" rel="noreferrer">fuente {candidateGoldValueTable.candidateArtifact.sourceUrl}</a>.</p>{candidateDerivationEntries.map(([stat, entry]) => <p key={stat}><b>{getStatDisplay(stat).label} · {entry.derivation.status}:</b> {entry.derivation.sourceItemName ?? 'sin aislador válido'} · fórmula {entry.derivation.formula} · {entry.derivation.goldPerPoint !== null ? `${entry.derivation.goldPerPoint.toFixed(6)} oro/unidad` : entry.derivation.upperBound !== null ? `intervalo ${entry.derivation.lowerBound ?? 0}–${entry.derivation.upperBound.toFixed(6)} oro/unidad · dependencias sin resolver: ${entry.derivation.unresolvedInputs.join(', ') || 'ninguna'}` : 'valor desconocido'} · confianza: ${entry.derivation.confidence} · mapeo: ${entry.derivation.semanticMapping.sourceStat ?? 'sin fuente'} → ${entry.derivation.semanticMapping.targetStat} · motivo: ${entry.derivation.reason} · dependencias: ${entry.derivation.dependencyIds.join(', ') || 'ninguna'}.</p>)}<p><b>Cetro Vampírico:</b> (1200 − 20 × {formatVisibleNumber(candidateGoldValueTable.values.attackDamage)} oro/AD) ÷ 8% = {cetroDerivation?.goldPerPoint?.toFixed(6)} oro/% · <b>derivado candidato</b>. Solo Patch 7.3 aplica el override Riot a lifesteal; <i>physic_vamp</i> genérico sigue siendo vampirismo físico.</p><p>Las imágenes y datos muestran URLs candidatas; no implican licencia ni publicación.</p></section>
    </main><footer>Wild Rift Trainer · Demo local · Sin recomendaciones automáticas</footer>
  </>;
}