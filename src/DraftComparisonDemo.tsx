import { useEffect, useMemo, useRef, useState } from 'react';
import { autosaveDraftComparison, copyDraftComparisonShare, readStoredDraftComparisonResult, restoreDraftComparison, type DraftComparisonAutosaveResult } from './application/draft-comparison-persistence';
import { candidateDemoDataset, type DemoChampion, type DemoItem } from './data/demo-snapshot';
import { candidateGoldValueTable } from './data/demo-gold-values';
import { createCandidateDemoEvaluationContext } from './demo-path';
import { formatVisibleNumber, getStatDisplay } from './demo-formatting';
import {
  addDraftPurchase,
  createDraftComparison,
  removeDraftPurchase,
  selectDraftSide,
  selectDraftPrefix,
  type DraftComparison,
  type DraftSide,
} from './domain/draft-comparison';
import { addRawOptionPurchase, createRawOptionExplorer, type RawOptionValuationStatus } from './domain/raw-option-explorer';

const comparisonItems = candidateDemoDataset.items.filter((item) => !item.tags.includes('boots')).slice(0, 10);
const money = (value: number) => `${Math.ceil(value).toLocaleString('es-ES')} oro`;

function itemName(items: readonly DemoItem[], id: string) {
  return items.find((item) => item.id === id)?.name ?? id;
}

function ComparisonSide({ comparison, side, onRemove, onPrefix }: { comparison: DraftComparison; side: DraftSide; onRemove: (index: number) => void; onPrefix: (value: number) => void }) {
  const draft = comparison.drafts[side];
  const projection = side === 'A' ? comparison.result.projectionA : comparison.result.projectionB;
  const prefix = side === 'A' ? comparison.result.prefixA : comparison.result.prefixB;
  const label = side === 'A' ? 'A' : 'B';
  return <article className="comparison-side" aria-label={`Borrador ${label}`}>
    <div className="comparison-side-heading"><div><p className="eyebrow">Borrador</p><h3>{label}</h3></div><label className="prefix-picker">Prefijo seleccionado<select value={draft.selectedPrefix} onChange={(event) => onPrefix(Number(event.target.value))}>{Array.from({ length: draft.itemIds.length + 1 }, (_, index) => <option key={index} value={index}>{`Prefix ${index} of ${draft.itemIds.length}`}</option>)}</select></label></div>
    <p className="muted comparison-prefix">{prefix.label} · eventos {draft.itemIds.length}</p>
    {draft.itemIds.length === 0 ? <p className="muted">Sin compras. Usa los controles A/B del catálogo.</p> : <ol className="comparison-timeline">{draft.itemIds.map((itemId, index) => <li key={`${itemId}-${index}`} className={draft.selectedPrefix === index + 1 ? 'selected' : ''}><span>{index + 1}. {itemName(comparison.items, itemId)}</span><button type="button" aria-label={`Quitar ${itemName(comparison.items, itemId)} de ${label}`} onClick={() => onRemove(index)}>Quitar</button></li>)}</ol>}
    {projection ? <>
      <div className="comparison-metrics"><div><span>Inventario</span><strong>{projection.inventory.length}/6</strong></div><div><span>Gasto</span><strong>{money(projection.spend)}</strong></div><div><span>Cobertura</span><strong>{projection.efficiency.cumulative.coverage.priced + projection.efficiency.cumulative.coverage.derivedCandidate}/{projection.efficiency.cumulative.coverage.total}</strong></div><div><span>Estado</span><strong>{projection.efficiency.cumulative.status}</strong></div></div>
      <div className="stat-group"><span className="stat-group-label">Proyección {prefix.label}</span><div className="stat-list">{Object.entries(projection.totalEffectiveStats).slice(0, 8).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div>
    </> : <p className="unavailable-message">No hay una proyección para este prefijo.</p>}
  </article>;
}

const rawStatusLabels: Record<RawOptionValuationStatus, string> = {
  priced: 'valorado',
  'derived-candidate': 'derivado candidato',
  partial: 'parcial',
  unknown: 'desconocido',
  unpriced: 'sin precio',
  conflict: 'conflicto',
  excluded: 'excluido',
};

function RawOptionExplorerPanel({ comparison, onChange, onFeedback, onRejected }: { comparison: DraftComparison; onChange: (next: DraftComparison) => void; onFeedback: (message: string) => void; onRejected: () => void }) {
  const [side, setSide] = useState<DraftSide>('A');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<RawOptionValuationStatus | 'all'>('all');
  useEffect(() => setSide(comparison.selectedSide), [comparison.selectedSide]);
  const draft = comparison.drafts[side];
  const explorer = useMemo(() => createRawOptionExplorer(comparison, side, draft.selectedPrefix, comparison.context), [comparison, side, draft.selectedPrefix]);
  const result = explorer.list();
  const options = result.options.filter((option) => {
    const matchesQuery = !query.trim() || `${option.name} ${option.itemId}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    const matchesStatus = status === 'all' || option.valuationStatus === status;
    return matchesQuery && matchesStatus;
  });
  const add = (itemId: string) => {
    const edit = addRawOptionPurchase(explorer, itemId);
    if (!edit.ok) { onRejected(); onFeedback(`${edit.code}: ${edit.reason}`); return; }
    onChange(edit.comparison);
    onFeedback(`Opción añadida a ${side} después del ${result.prefix?.label ?? 'prefijo seleccionado'}.`);
  };
  return <section className="raw-options-panel" aria-label="Explorador de opciones de eficiencia raw">
    <div className="panel-heading"><span className="step">O</span><div><p className="eyebrow">Opciones · raw efficiency</p><h3>Explora la siguiente compra legal</h3></div></div>
    <p className="muted">Elige un lado y un prefijo para consultar opciones directas. Raw efficiency separa precio y estadísticas explícitas; no describe la idoneidad de una build.</p>
    <div className="raw-options-controls">
      <label>Lado<select value={side} onChange={(event) => { const nextSide = event.target.value as DraftSide; const selected = selectDraftSide(comparison, nextSide); if ('kind' in selected) { setSide(nextSide); onChange(selected); onFeedback(`Lado ${nextSide} seleccionado.`); } else { onRejected(); onFeedback(`${selected.code}: ${selected.reason}`); } }}><option value="A">A</option><option value="B">B</option></select></label>
      <label>Prefijo<select value={draft.selectedPrefix} onChange={(event) => { const next = selectDraftPrefix(comparison, side, Number(event.target.value)); if ('kind' in next) { onChange(next); onFeedback(`Prefijo ${event.target.value} seleccionado en ${side}.`); } else { onRejected(); onFeedback(`${next.code}: ${next.reason}`); } }}>{Array.from({ length: draft.itemIds.length + 1 }, (_, index) => <option key={index} value={index}>{`Prefix ${index} of ${draft.itemIds.length}`}</option>)}</select></label>
      <label>Filtrar opciones<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre o ID" /></label>
      <label>Estado<select value={status} onChange={(event) => setStatus(event.target.value as RawOptionValuationStatus | 'all')}><option value="all">todos</option>{Object.entries(rawStatusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    {result.status === 'unavailable' ? <p className="unavailable-message">{result.reasonDetail ?? 'No hay opciones disponibles.'} {result.reason ? `Razón tipada: ${result.reason}.` : ''}</p> : <>
      <p className="muted raw-options-meta">{result.prefix?.label} · {options.length} opciones visibles · estado candidato · {result.provenance} · {result.contextId}</p>
      <div className="raw-options-list">{options.map((option) => <article className="raw-option-card" key={option.itemId}>
        <div><strong>{option.name}</strong><small>{option.itemId} · {money(option.price)} · {option.selectedPrefix.label}</small></div>
        <span className={`raw-status raw-status-${option.valuationStatus}`}>{rawStatusLabels[option.valuationStatus]}</span>
        <div className="raw-option-metric"><span>raw efficiency</span><b>{option.rawEfficiency === null ? 'no rankable' : `${formatVisibleNumber(option.rawEfficiency)}%`}</b><small>cobertura {option.coverage.priced + option.coverage.derivedCandidate}/{option.coverage.total} · {option.verificationStatus} · {option.publicationStatus}</small></div>
        <button type="button" onClick={() => add(option.itemId)} aria-label={`Añadir ${option.name} a ${side}`}>Añadir a {side}</button>
      </article>)}</div>
      {options.length === 0 && <p className="unavailable-message">El filtro no coincide con una opción legal. Prueba otro estado o término.</p>}
      <details className="raw-options-evidence"><summary>Evidencia de elementos no disponibles ({result.excludedCandidates.length})</summary>{result.excludedCandidates.slice(0, 12).map((candidate) => <p key={candidate.itemId}><b>{candidate.name}</b> · {candidate.legalityReason} · procedencia {candidate.provenance?.sourceId ?? 'no disponible'}</p>)}</details>
    </>}
    <p className="comparison-caveat">{result.caveat} Valores parciales, desconocidos, sin precio o en conflicto no entran como cifras de eficiencia; los estados excluidos muestran cero y conservan su evidencia.</p>
  </section>;
}

export function DraftComparisonDemo({ champion, role }: { champion: DemoChampion; role: string }) {
  const context = useMemo(() => createCandidateDemoEvaluationContext(champion, role), [champion, role]);
  const initial = useMemo(() => {
    const first = comparisonItems[0]?.id;
    const second = comparisonItems[1]?.id;
    return createDraftComparison({
      champion,
      items: candidateDemoDataset.items,
      role,
      context,
      draftA: { itemIds: first ? [first] : [] },
      draftB: { itemIds: second ? [second] : [] },
      selectedSide: 'A',
      goldValues: { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues },
      goldValueStatuses: Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])),
    });
  }, [champion, context, role]);
  const [comparison, setComparison] = useState<DraftComparison>(initial);
  const [feedback, setFeedback] = useState('');
  const [autosave, setAutosave] = useState<DraftComparisonAutosaveResult['status']>('unavailable');
  const initialContextId = useRef(context.contextId);

  const persist = (next: DraftComparison) => {
    if (typeof window === 'undefined') { setAutosave('unavailable'); return; }
    const saved = autosaveDraftComparison(window.localStorage, next);
    setAutosave(saved.status);
  };

  useEffect(() => {
    if (initialContextId.current === context.contextId) return;
    const previous = comparison;
    const preservedChampionState = previous.champion.id === champion.id;
    const next = createDraftComparison({
      champion,
      items: candidateDemoDataset.items,
      role,
      context,
      selectedSide: previous.selectedSide,
      draftA: { itemIds: previous.drafts.A.itemIds, selectedPrefix: previous.drafts.A.selectedPrefix, passiveState: preservedChampionState ? previous.drafts.A.passiveState : undefined },
      draftB: { itemIds: previous.drafts.B.itemIds, selectedPrefix: previous.drafts.B.selectedPrefix, passiveState: preservedChampionState ? previous.drafts.B.passiveState : undefined },
      goldValues: { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues },
      goldValueStatuses: Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])),
    });
    initialContextId.current = context.contextId;
    setComparison(next);
    persist(next);
    setFeedback('Contexto cambiado; se conservaron ambos timelines.');
  }, [champion, comparison, context, role]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const encoded = new URLSearchParams(window.location.search).get('draft');
    const restored = encoded
      ? restoreDraftComparison(encoded, { champion, items: candidateDemoDataset.items, expectedContext: context })
      : readStoredDraftComparisonResult(window.localStorage, { champion, items: candidateDemoDataset.items, expectedContext: context });
    if (restored.ok) {
      setComparison(restored.comparison);
      initialContextId.current = context.contextId;
      if (!encoded) setAutosave('saved');
      setFeedback(encoded ? 'Comparación A/B restaurada desde el enlace.' : 'Comparación A/B restaurada desde el autosave local.');
    } else if (encoded) {
      setFeedback(`No se pudo restaurar la comparación: ${restored.code}.`);
    }
  // Restore only once for the initial context; context changes preserve the in-memory timelines above.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyEdit = (result: ReturnType<typeof addDraftPurchase>) => {
    if (!result.ok) { setAutosave('rejected'); setFeedback(`${result.code}: ${result.reason}`); return; }
    setComparison(result.comparison);
    persist(result.comparison);
    setFeedback('Edición aplicada; solo se reprodujo el borrador seleccionado.');
  };
  const add = (side: DraftSide, itemId: string) => { applyEdit(addDraftPurchase(comparison, side, itemId)); };
  const remove = (side: DraftSide, index: number) => { const result = removeDraftPurchase(comparison, side, index); if (!result.ok) { setAutosave('rejected'); setFeedback(`${result.code}: ${result.reason}`); return; } setComparison(result.comparison); persist(result.comparison); setFeedback(`Compra quitada de ${side}; el otro borrador no cambió.`); };
  const prefix = (side: DraftSide, value: number) => { const result = selectDraftPrefix(comparison, side, value); if ('kind' in result) { setComparison(result); persist(result); setFeedback(`Prefijo ${value} seleccionado en ${side}.`); } else { setAutosave('rejected'); setFeedback(`${result.code}: ${result.reason}`); } };
  const result = comparison.result;
  const differenceEntries = result.difference ? Object.entries(result.difference.totalEffectiveStats).filter(([, value]) => value !== 0).slice(0, 8) : [];

  const restore = () => {
    if (typeof window === 'undefined') { setAutosave('unavailable'); return; }
    const encoded = new URLSearchParams(window.location.search).get('draft');
    const result = encoded ? restoreDraftComparison(encoded, { champion, items: candidateDemoDataset.items, expectedContext: context }) : readStoredDraftComparisonResult(window.localStorage, { champion, items: candidateDemoDataset.items, expectedContext: context });
    if (!result.ok) { setFeedback(`No se pudo restaurar: ${result.code} · ${result.reason}`); return; }
    setComparison(result.comparison);
    if (!encoded) setAutosave('saved');
    setFeedback('Comparación A/B restaurada; no se modificó el catálogo ni el contexto actual.');
  };
  const share = async () => {
    if (typeof window === 'undefined') { setAutosave('unavailable'); return; }
    const result = await copyDraftComparisonShare(comparison, window.location.href, navigator.clipboard);
    if (!result.ok) { setFeedback(`No se puede compartir: ${result.code} · ${result.reason}`); return; }
    const url = new URL(result.url);
    window.history.replaceState({}, '', url);
    setFeedback(result.status === 'prepared' ? 'Enlace A/B preparado y copiado al portapapeles.' : 'Enlace A/B preparado; el portapapeles no está disponible.');
  };
  const resetComparison = () => {
    const next = createDraftComparison({
      champion,
      items: candidateDemoDataset.items,
      role,
      context,
      selectedSide: comparison.selectedSide,
      draftA: { itemIds: [] },
      draftB: { itemIds: [] },
      goldValues: { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues },
      goldValueStatuses: Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])),
    });
    setComparison(next);
    persist(next);
    setFeedback('Comparación A/B restablecida de forma explícita.');
  };

  return <section className="panel comparison-panel" id="comparison">
    <div className="panel-heading"><span className="step">AB</span><div><p className="eyebrow">DraftComparison · demo local</p><h2>Dos borradores independientes</h2></div></div>
    <p className="muted">Construye A y B con compras completas directas. Cada borrador conserva su timeline canónico y comparte un contexto inmutable: {comparison.context.contextId}.</p>
    <div className="comparison-actions"><button type="button" onClick={() => void share()}>Guardar / compartir A/B</button><button type="button" className="secondary-button" onClick={restore}>Restaurar A/B</button><button type="button" className="secondary-button" onClick={resetComparison}>Restablecer A/B</button><span role="status">Autosave: {autosave === 'saved' ? 'guardado' : autosave === 'rejected' ? 'rechazado' : 'no disponible'}</span></div>
    <div className="comparison-catalog" aria-label="Añadir compra a un borrador"><strong>Catálogo compacto</strong>{comparisonItems.map((item) => <div className="comparison-catalog-row" key={item.id}><span>{item.name} · {money(item.cost)}</span><button type="button" onClick={() => add('A', item.id)} aria-label={`Añadir ${item.name} a A`}>A</button><button type="button" onClick={() => add('B', item.id)} aria-label={`Añadir ${item.name} a B`}>B</button></div>)}</div>
    <div className="comparison-grid"><ComparisonSide comparison={comparison} side="A" onRemove={(index) => remove('A', index)} onPrefix={(value) => prefix('A', value)} /><ComparisonSide comparison={comparison} side="B" onRemove={(index) => remove('B', index)} onPrefix={(value) => prefix('B', value)} /></div>
    <RawOptionExplorerPanel comparison={comparison} onChange={(next) => { setComparison(next); persist(next); }} onFeedback={setFeedback} onRejected={() => setAutosave('rejected')} />
    {feedback && <p className="notice comparison-feedback" role="status">{feedback}</p>}
    <section className={`comparison-result result-${result.status}`} aria-label="Resultado de comparación"><div className="comparison-result-heading"><div><p className="eyebrow">Diferencia neutral</p><h3>{result.status === 'comparable' ? 'A · B · difference' : 'not comparable'}</h3></div><span className="provenance-chip">candidate · {result.verificationStatus} · {result.publicationStatus}</span></div><p>{result.status === 'comparable' ? `Prefijos iguales: ${result.prefixA.label}. Las diferencias numéricas se expresan como B − A.` : `No comparable: ${result.reasons.join(', ')}.`}</p>{result.difference && <div className="comparison-difference"><div><span>difference · gasto B − A</span><strong>{money(result.difference.spend ?? 0)}</strong></div><div><span>difference · estadísticas efectivas</span><strong>{differenceEntries.length ? differenceEntries.map(([stat, value]) => `${getStatDisplay(stat).label} ${value > 0 ? '+' : ''}${formatVisibleNumber(value)}`).join(' · ') : 'sin diferencia numérica'}</strong></div><div><span>efficiency · acumulada B − A</span><strong>{result.difference.efficiency.cumulative === null ? 'no disponible' : `${formatVisibleNumber(result.difference.efficiency.cumulative)}%`}</strong></div></div>}{result.status !== 'comparable' && <p className="unavailable-message">Razón explícita: {result.reasons.join(', ')}. Se conservan ambos borradores sin combinar valores.</p>}<p className="comparison-caveat">{result.caveat} La cobertura, la procedencia y el estado candidato se muestran sin convertirlos en una conclusión contextual.</p></section>
  </section>;
}
