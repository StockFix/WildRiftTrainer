import type { DemoChampion, DemoItem } from './data/demo-snapshot';
import { candidateGoldValueTable } from './data/demo-gold-values';
import { calculateItemEfficiency, compareEvaluationContexts, createEvaluationContext, RAW_EFFICIENCY_CALCULATION_VERSION, type ContextComparability, type EfficiencyResult, type EvaluationContext } from './domain/calculations';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, levelAtStep, passiveCheckpointAt, validatePassiveStateSemantics, type PassiveCheckpoint, type PassiveTimelineState } from './demo-mechanics';
import { calculateChampionInnateStats, mergeStatMaps, subtractStatMaps, sumInventoryStats, sumItemStats, type StatMap } from './demo-stats';
import { PATCH_7_3_CANDIDATE_TIMELINE_RULES, replayPurchaseOrder, validateItemCatalog, type InventoryEntry, type TimelineReplayFailure, type TimelineState } from './domain/timeline';
import { CANDIDATE_DEMO_EXCLUDED_INPUTS, verifyCandidateEvaluationInputs, type NonCandidateIdentityContract } from './data/candidate-demo-integrity';

export type DemoGoldStatus = 'priced' | 'derived-candidate' | 'partial' | 'unpriced' | 'excluded' | 'unknown' | 'conflict';

export type EfficiencyComparison = {
  status: EfficiencyResult['status'];
  value: number | null;
  statValue: number;
  knownMinimumPercentage: number | null;
  coverage: EfficiencyResult['coverage'];
  breakdown: EfficiencyResult['breakdown'];
  computationalStatus: EfficiencyResult['computationalStatus'];
  computationallyComplete: boolean;
  percentage: number | null;
  verificationStatus: EfficiencyResult['verificationStatus'];
  publicationStatus: EfficiencyResult['publicationStatus'];
  context: EvaluationContext;
  contextId: string;
  warnings: string[];
  explanation: string;
  provenance: 'candidate';
};

export type PassiveEvaluation = {
  passiveStats: StatMap;
  passiveStatus: 'supported' | 'unavailable' | 'missing-input';
  conditionalEffects: string[];
};

export type DemoPathStep = {
  index: number;
  itemId: string;
  item: DemoItem;
  level: number;
  spend: number;
  cumulativeSpend: number;
  championInnateStats: StatMap;
  cumulativeItemStats: StatMap;
  passiveStats: StatMap;
  /** Backwards-compatible alias for the pre-channel champion + item total. */
  cumulativeStats: StatMap;
  totalEffectiveStats: StatMap;
  passiveStatus: PassiveEvaluation['passiveStatus'];
  conditionalEffects: string[];
  standalone: EfficiencyComparison;
  marginal: EfficiencyComparison;
  cumulative: EfficiencyComparison;
  /** The complete, internally coherent result for this exact timeline prefix. */
  projection: PrefixProjection;
};
export type PrefixProjection = {
  prefix: number;
  of: number;
  label: string;
  inventory: InventoryEntry[];
  spend: number;
  transactionCost: number;
  checkpoints: PassiveCheckpoint[];
  checkpoint: PassiveCheckpoint | null;
  itemStats: StatMap;
  innateStats: StatMap;
  baseStats: StatMap;
  passiveStats: StatMap;
  totalEffectiveStats: StatMap;
  efficiency: {
    standalone: EfficiencyComparison;
    marginal: EfficiencyComparison;
    cumulative: EfficiencyComparison;
  };
};
export type DemoPath = {
  steps: DemoPathStep[];
  orderExplanation: string;
  /** Context used for every efficiency channel in this path. */
  context?: EvaluationContext;
  /** Explicit result of validating a supplied context against this path's inputs. */
  contextComparison?: ContextComparability;
  status?: ContextComparability['status'];
  replay: { ok: true; state: TimelineState };
};

export type WholeBuildSummary = {
  prefix: number;
  of: number;
  label: string;
  itemIds: string[];
  itemNames: string[];
  totalSpend: number;
  totalEffectiveStats: StatMap;
  cumulativeItemStats: StatMap;
  cumulative: EfficiencyComparison | null;
  provenance: 'candidate';
  formula: string;
};

/** Build-level result for one selected prefix; never substitutes per-item badges. */
export function calculateWholeBuildEfficiency(path: DemoPath, prefix = path.steps.length): WholeBuildSummary {
  const boundedPrefix = Math.max(0, Math.min(Math.trunc(prefix), path.steps.length));
  const step = boundedPrefix > 0 ? path.steps[boundedPrefix - 1] : undefined;
  return {
    prefix: boundedPrefix,
    of: path.steps.length,
    label: `Prefijo ${boundedPrefix} de ${path.steps.length}`,
    itemIds: path.steps.slice(0, boundedPrefix).map((entry) => entry.itemId),
    itemNames: path.steps.slice(0, boundedPrefix).map((entry) => entry.item.name),
    totalSpend: step?.projection.spend ?? 0,
    totalEffectiveStats: { ...(step?.projection.totalEffectiveStats ?? {}) },
    cumulativeItemStats: { ...(step?.projection.itemStats ?? {}) },
    cumulative: step?.projection.efficiency.cumulative ?? null,
    provenance: 'candidate',
    formula: 'Eficiencia acumulada = valor de estadísticas explícitas conocidas del prefijo ÷ oro gastado × 100; pasivas y efectos no evaluados permanecen separados.',
  };
}

export type WholeBuildOrderComparison = {
  status: 'comparable' | 'notComparable';
  spendDelta: number;
  efficiencyDelta: number | null;
  statDelta: StatMap;
  caveat: string;
};

export function compareWholeBuildOrders(current: WholeBuildSummary, alternative: WholeBuildSummary): WholeBuildOrderComparison {
  if (current.cumulative?.contextId !== alternative.cumulative?.contextId) {
    return { status: 'notComparable', spendDelta: 0, efficiencyDelta: null, statDelta: {}, caveat: 'Los contextos de cálculo no coinciden; no se emite una diferencia numérica.' };
  }
  const currentEfficiency = current.cumulative?.percentage ?? null;
  const alternativeEfficiency = alternative.cumulative?.percentage ?? null;
  return {
    status: 'comparable',
    spendDelta: alternative.totalSpend - current.totalSpend,
    efficiencyDelta: currentEfficiency === null || alternativeEfficiency === null ? null : alternativeEfficiency - currentEfficiency,
    statDelta: subtractStatMaps(alternative.totalEffectiveStats, current.totalEffectiveStats),
    caveat: 'Comparación descriptiva del orden actual frente a un orden alternativo; no es una recomendación ni declara un ganador.',
  };
}

export type DemoPathReplayResult =
  | { ok: true; path: DemoPath }
  | (TimelineReplayFailure & { path?: undefined })
  | { ok: false; state: TimelineState; inventory: InventoryEntry[]; events: TimelineState['events']; cumulativeSpend: number; code: 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable'; message: string; reason: string; affectedEvent: { index: number; itemId: string }; path?: undefined };

function comparison(result: EfficiencyResult, label: string): EfficiencyComparison {
  const statusText = result.status === 'complete' ? 'valor candidato calculado; no verificado para publicación.' : result.status === 'notComparable' ? 'no comparable: el contexto, tabla o versión no coincide.' : result.coverage.partial > 0 ? 'parcial: hay intervalos con dependencias sin resolver; sus límites no entran en el subtotal ni en el porcentaje.' : result.coverage.conflict > 0 ? 'parcial: existe un conflicto de derivación; no se asigna valor al atributo conflictivo.' : 'parcial/no disponible; falta precio candidato para uno o más atributos.';
  return {
    status: result.status,
    value: result.value,
    statValue: result.statValue,
    knownMinimumPercentage: result.knownMinimumPercentage,
    coverage: result.coverage,
    breakdown: result.breakdown,
    computationalStatus: result.computationalStatus,
    computationallyComplete: result.computationallyComplete,
    percentage: result.percentage,
    verificationStatus: result.verificationStatus,
    publicationStatus: result.publicationStatus,
    context: result.context,
    contextId: result.contextId,
    warnings: result.warnings,
    provenance: 'candidate',
    explanation: `${label}: ${statusText}`,
  };
}

export const CANDIDATE_EXCLUDED_INPUTS = CANDIDATE_DEMO_EXCLUDED_INPUTS;

export function createCandidateDemoEvaluationContext(champion: DemoChampion, role?: string, excludedInputs: readonly string[] = CANDIDATE_DEMO_EXCLUDED_INPUTS): EvaluationContext {
  return createEvaluationContext({
    mode: 'candidate-demo',
    datasetId: 'candidate-demo:patch-7.3:v2',
    patchId: '7.3',
    rulesVersion: 'candidate-completed-items-only-v2',
    goldTable: {
      identity: candidateGoldValueTable.sourceId,
      artifact: candidateGoldValueTable.sourceArtifact,
      revision: candidateGoldValueTable.sourceRevision,
      hash: candidateGoldValueTable.artifactHash,
    },
    calculationVersion: RAW_EFFICIENCY_CALCULATION_VERSION,
    verificationStatus: 'candidate',
    championId: champion.id,
    role: role ?? champion.roles[0] ?? null,
    excludedInputs: [...excludedInputs],
  });
}

function candidateGoldEvidence() {
  return Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => {
    const derivation = 'derivation' in entry ? entry.derivation : undefined;
    return [stat, {
      sourceName: entry.sourceName,
      sourceStatus: entry.status === 'priced' ? 'candidate-table' : `candidate-${entry.status}`,
      derivationStatus: derivation?.status ?? (entry.status === 'priced' ? 'direct' : entry.status),
      estimateKind: derivation?.estimateKind ?? (entry.status === 'priced' || entry.status === 'derived-candidate' ? 'point' : entry.status === 'partial' ? 'interval' : 'unknown'),
      lowerBound: derivation?.lowerBound ?? (entry.status === 'priced' || entry.status === 'derived-candidate' ? entry.goldPerPoint : null),
      upperBound: derivation?.upperBound ?? (entry.status === 'priced' || entry.status === 'derived-candidate' ? entry.goldPerPoint : null),
      unresolvedInputs: derivation?.unresolvedInputs ?? [],
      derivation,
    }];
  }));
}

function passiveAtStep(champion: DemoChampion, step: number, itemTotals: StatMap, state: PassiveTimelineState | undefined): PassiveEvaluation {
  if (!state || !validatePassiveStateSemantics(state, champion.id)) return { passiveStats: {}, passiveStatus: 'unavailable', conditionalEffects: ['Contrato de pasiva no compatible; no se emiten deltas.'] };
  if (state.availability === 'unavailable') {
    const bard = calculateBardChimes();
    return { passiveStats: {}, passiveStatus: 'unavailable', conditionalEffects: [bard.reason] };
  }
  const checkpoint = passiveCheckpointAt(state, step);
  if (!checkpoint) return { passiveStats: {}, passiveStatus: 'missing-input', conditionalEffects: ['Falta un checkpoint explícito para esta posición.'] };
  if (state.championId === 'champion.senna') {
    const stats = calculateSennaSouls(checkpoint.counterValue, itemTotals.criticalChancePercent ?? 0);
    return {
      passiveStats: { attackDamage: stats.attackDamage, attackRange: stats.attackRange, criticalChancePercent: stats.passiveCriticalChancePercent, physicalVampPercent: stats.physicalVampPercent },
      passiveStatus: 'supported',
      conditionalEffects: ['La conversión por exceso de crítico se mantiene como salida de pasiva; no entra en eficiencia de oro.'],
    };
  }
  if (state.championId === 'champion.thresh') {
    const stats = calculateThreshSouls(checkpoint.counterValue);
    return { passiveStats: { armor: stats.bonusArmor, abilityPower: stats.bonusAbilityPower }, passiveStatus: 'supported', conditionalEffects: ['Escudo y daño de Damnation: no disponible sin entradas de combate explícitas.'] };
  }
  return { passiveStats: {}, passiveStatus: 'unavailable', conditionalEffects: ['La mecánica acumulativa no tiene contrato numérico revisado.'] };
}

export class DemoPathReplayError extends Error {
  readonly result: Exclude<DemoPathReplayResult, { ok: true }>;

  constructor(result: Exclude<DemoPathReplayResult, { ok: true }>) {
    super(`Demo path replay failed at event ${result.affectedEvent.index}: ${result.reason}`);
    this.name = 'DemoPathReplayError';
    this.result = result;
  }
}

export function replayDemoPath(champion: DemoChampion, itemIds: readonly string[], items: readonly DemoItem[], passiveState?: PassiveTimelineState, goldValues: Record<string, number> = {}, goldValueStatuses: Record<string, DemoGoldStatus> = {}, options: { role?: string; context?: EvaluationContext; identityContract?: NonCandidateIdentityContract } = {}): DemoPathReplayResult {
  const expectedContext = createCandidateDemoEvaluationContext(champion, options.role);
  const context = options.context ?? expectedContext;
  const integrity = verifyCandidateEvaluationInputs({
    champion,
    items,
    goldValues,
    goldValueStatuses,
    context,
    identityContract: options.identityContract,
  });
  if (!integrity.ok) {
    const state = { inventory: [], events: [], cumulativeSpend: 0 } as TimelineState;
    return { ok: false, ...state, state, code: integrity.code, message: integrity.reason, reason: integrity.reason, affectedEvent: { index: 0, itemId: itemIds[0] ?? '' } };
  }
  const catalog = validateItemCatalog(items);
  if (!catalog.ok && itemIds.length > 0) {
    const state = { inventory: [], events: [], cumulativeSpend: 0 } as TimelineState;
    return { ok: false, ...state, state, code: 'DUPLICATE_ITEM_ID', message: catalog.message, reason: catalog.message, affectedEvent: { index: 0, itemId: itemIds[0] } };
  }
  const replay = replayPurchaseOrder(itemIds, items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  if (!replay.ok) return replay;
  const steps: DemoPathStep[] = [];
  const contextComparison = compareEvaluationContexts(context, expectedContext);
  const goldValueEvidence = candidateGoldEvidence();
  for (const [zeroIndex, itemId] of itemIds.entries()) {
    const item = catalog.ok ? catalog.itemsById.get(itemId) : undefined;
    if (!item) return { ok: false, state: { inventory: [], events: [], cumulativeSpend: 0 }, inventory: [], events: [], cumulativeSpend: 0, code: 'UNKNOWN_ITEM', message: `Unknown item: ${itemId}.`, reason: `Unknown item: ${itemId}.`, affectedEvent: { index: zeroIndex, itemId } };
    const prefixReplay = replayPurchaseOrder(itemIds.slice(0, zeroIndex + 1), items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
    if (!prefixReplay.ok) return prefixReplay;
    const previousReplay = zeroIndex === 0 ? { ok: true as const, state: { inventory: [], events: [], cumulativeSpend: 0 } as TimelineState } : replayPurchaseOrder(itemIds.slice(0, zeroIndex), items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
    if (!previousReplay.ok) return previousReplay;
    const prefixState = prefixReplay.state;
    const previousState = previousReplay.state;
    const previousItemStats = sumInventoryStats(previousState.inventory, items);
    const cumulativeItemStats = sumInventoryStats(prefixState.inventory, items);
    const marginalItemStats = subtractStatMaps(cumulativeItemStats, previousItemStats);
    const index = zeroIndex + 1;
    const level = levelAtStep(index) ?? 1;
    const event = prefixState.events.at(-1)!;
    const cumulativeSpend = prefixState.cumulativeSpend;
    const standalone = comparison(calculateItemEfficiency(item, goldValues, goldValueStatuses, { context, expectedContext, goldValueEvidence }), 'Valor independiente');
    const marginal = comparison(calculateItemEfficiency({ ...item, id: `marginal:${index}`, stats: marginalItemStats, cost: Math.max(1, event.transactionCost) }, goldValues, goldValueStatuses, { context, expectedContext, goldValueEvidence }), 'Valor marginal del paso');
    const aggregate = { ...item, id: `path:${index}`, name: `Acumulado hasta ${index}`, cost: cumulativeSpend, stats: cumulativeItemStats };
    const cumulative = comparison(calculateItemEfficiency(aggregate, goldValues, goldValueStatuses, { context, expectedContext, goldValueEvidence }), 'Valor acumulado');
    const championInnateStats = calculateChampionInnateStats(champion, level);
    const passive = passiveAtStep(champion, index, cumulativeItemStats, passiveState);
    const cumulativeStats = mergeStatMaps(championInnateStats, cumulativeItemStats);
    const totalEffectiveStats = mergeStatMaps(cumulativeStats, passive.passiveStats);
    const checkpoints = passiveState?.checkpoints.filter((checkpoint) => checkpoint.afterEventCount <= index).map((checkpoint) => ({ ...checkpoint })) ?? [];
    const projection: PrefixProjection = {
      prefix: index,
      of: itemIds.length,
      label: `Prefix ${index} of ${itemIds.length}`,
      inventory: prefixState.inventory.map((entry) => ({ ...entry })),
      spend: cumulativeSpend,
      transactionCost: event.transactionCost,
      checkpoints,
      checkpoint: checkpoints.find((checkpoint) => checkpoint.afterEventCount === index) ?? null,
      itemStats: cumulativeItemStats,
      innateStats: championInnateStats,
      baseStats: championInnateStats,
      passiveStats: passive.passiveStats,
      totalEffectiveStats,
      efficiency: { standalone, marginal, cumulative },
    };
    steps.push({
      index,
      itemId,
      item,
      level,
      spend: event.transactionCost,
      cumulativeSpend,
      championInnateStats,
      cumulativeItemStats,
      passiveStats: passive.passiveStats,
      cumulativeStats,
      totalEffectiveStats,
      passiveStatus: passive.passiveStatus,
      conditionalEffects: passive.conditionalEffects,
      standalone,
      marginal,
      cumulative,
      projection,
    });
  }
  return { ok: true, path: {
    steps,
    orderExplanation: 'La posición conserva el nivel determinista aproximado (1/3/6/9/12/15; desde la sexta compra se mantiene en 15) y aplica la fórmula candidata revisada de crecimiento no lineal con precisión interna. Al reordenar se reproducen las compras y se recalculan todos los prefijos, incluido el aporte efectivo por nivel; los pasivos siguen los checkpoints explícitos de cada posición.',
    context,
    contextComparison,
    status: contextComparison.status,
    replay,
  } };
}

/** Compatibility facade for the existing UI: invalid input is never truncated; it throws a typed replay error. */
export function evaluateDemoPath(champion: DemoChampion, itemIds: readonly string[], items: readonly DemoItem[], passiveState?: PassiveTimelineState, goldValues: Record<string, number> = {}, goldValueStatuses: Record<string, DemoGoldStatus> = {}, options: { role?: string; context?: EvaluationContext } = {}): DemoPath {
  const result = replayDemoPath(champion, itemIds, items, passiveState, goldValues, goldValueStatuses, options);
  if (!result.ok) throw new DemoPathReplayError(result);
  return result.path;
}

function pathContext(path: DemoPath): EvaluationContext | undefined {
  return path.context ?? path.steps[0]?.standalone.context;
}

function pathContextStatus(path: DemoPath): ContextComparability {
  if (path.contextComparison) return path.contextComparison;
  const context = pathContext(path);
  return context ? { status: 'comparable' } : { status: 'notComparable', reasons: ['missingContext'] };
}

export function comparePathOrders(first: DemoPath, second: DemoPath): string[] {
  const firstStatus = pathContextStatus(first);
  const secondStatus = pathContextStatus(second);
  if (firstStatus.status === 'notComparable' || secondStatus.status === 'notComparable') {
    const reasons = [
      ...(firstStatus.status === 'notComparable' ? firstStatus.reasons : []),
      ...(secondStatus.status === 'notComparable' ? secondStatus.reasons : []),
    ];
    return [`Comparación no comparable: ${[...new Set(reasons)].join(', ')}.`];
  }
  const firstContext = pathContext(first);
  const secondContext = pathContext(second);
  if (!firstContext || !secondContext) return ['Comparación no comparable: missingContext.'];
  const contextComparison = compareEvaluationContexts(firstContext, secondContext);
  if (contextComparison.status === 'notComparable') return [`Comparación no comparable: ${contextComparison.reasons.join(', ')}.`];
  const count = Math.max(first.steps.length, second.steps.length);
  return Array.from({ length: count }, (_, index) => {
    const left = first.steps[index];
    const right = second.steps[index];
    if (!left || !right) return `Paso ${index + 1}: una ruta termina antes.`;
    return left.itemId === right.itemId
      ? `Paso ${index + 1}: misma compra; el prefijo conserva sus valores.`
      : `Paso ${index + 1}: ${left.item.name} frente a ${right.item.name}; compara el gasto, estadísticas acumuladas y estados de eficiencia.`;
  });
}

export { sumItemStats as itemStats };
