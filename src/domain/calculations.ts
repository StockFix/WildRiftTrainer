import type { Item } from './schemas';

export const RAW_EFFICIENCY_CALCULATION_VERSION = 'raw-explicit-stat-efficiency:v2';
export const CANDIDATE_DEMO_EVALUATION_MODE = 'candidate-demo' as const;

export type EvaluationContext = {
  readonly mode: 'candidate-demo';
  readonly datasetId: string;
  readonly patchId: string;
  readonly rulesVersion: string;
  readonly goldTable: {
    readonly identity: string;
    readonly artifact: string;
    readonly revision: string;
    readonly hash: string;
  };
  readonly calculationVersion: string;
  readonly verificationStatus: 'candidate';
  readonly championId: string | null;
  readonly role: string | null;
  readonly excludedInputs: readonly string[];
  readonly contextId: string;
};

function cloneContextGraph<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => cloneContextGraph(entry)) as T;
  const clone: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) clone[key] = cloneContextGraph(entry);
  return clone as T;
}

function freezeContextGraph<T>(value: T, seen = new WeakSet<object>()): T {
  if (value === null || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  for (const entry of Object.values(value as Record<string, unknown>)) freezeContextGraph(entry, seen);
  return Object.freeze(value);
}

export function createEvaluationContext(input: Omit<EvaluationContext, 'contextId'>): EvaluationContext {
  const detached = cloneContextGraph(input);
  const contextId = [
    detached.mode,
    detached.datasetId,
    detached.patchId,
    detached.rulesVersion,
    detached.goldTable.identity,
    detached.goldTable.artifact,
    detached.goldTable.revision,
    detached.goldTable.hash,
    detached.calculationVersion,
    detached.verificationStatus,
    detached.championId ?? 'none',
    detached.role ?? 'none',
    [...detached.excludedInputs].sort().join(','),
  ].join('|');
  return freezeContextGraph({ ...detached, excludedInputs: [...detached.excludedInputs], contextId });
}

export function evaluationContextsMatch(left: EvaluationContext, right: EvaluationContext): boolean {
  return compareEvaluationContexts(left, right).status === 'comparable';
}

export type ContextComparability = { status: 'comparable' } | { status: 'notComparable'; reasons: string[] };

export function compareEvaluationContexts(left: EvaluationContext, right: EvaluationContext): ContextComparability {
  const reasons: string[] = [];
  if (left.mode !== right.mode) reasons.push('mode');
  if (left.datasetId !== right.datasetId) reasons.push('datasetId');
  if (left.patchId !== right.patchId) reasons.push('patchId');
  if (left.rulesVersion !== right.rulesVersion) reasons.push('rulesVersion');
  if (left.goldTable.identity !== right.goldTable.identity || left.goldTable.artifact !== right.goldTable.artifact || left.goldTable.revision !== right.goldTable.revision || left.goldTable.hash !== right.goldTable.hash) reasons.push('goldTable');
  if (left.calculationVersion !== right.calculationVersion) reasons.push('calculationVersion');
  if (left.verificationStatus !== right.verificationStatus) reasons.push('verificationStatus');
  if (left.championId !== right.championId) reasons.push('championId');
  if (left.role !== right.role) reasons.push('role');
  if ([...left.excludedInputs].sort().join('|') !== [...right.excludedInputs].sort().join('|')) reasons.push('excludedInputs');
  if (reasons.length === 0 && left.contextId !== right.contextId) reasons.push('contextId');
  return reasons.length === 0 ? { status: 'comparable' } : { status: 'notComparable', reasons };
}

export class InvalidPurchasableCostError extends Error {
  readonly code = 'INVALID_PURCHASABLE_COST' as const;

  constructor(cost: number) {
    super(`Purchasable item cost must be greater than zero; received ${cost}.`);
    this.name = 'InvalidPurchasableCostError';
  }
}

export class GoldValueDerivationConflictError extends Error {
  readonly code = 'GOLD_VALUE_DERIVATION_CONFLICT' as const;

  constructor(stat: string, existing: number, next: number) {
    super(`Conflicting approved base gold values for ${stat}: ${existing} and ${next}.`);
    this.name = 'GoldValueDerivationConflictError';
  }
}

export type BaseItemDerivation = {
  values: Record<string, number>;
  unresolved: Array<{ itemId: string; stats: string[]; reason: string }>;
  conflicts: Array<{ stat: string; values: number[]; reason: string }>;
};

/**
 * Only a one-stat, positive-price base item is an approved isolator. A
 * multi-stat base item is retained as unresolved rather than assigning its
 * full cost to every stat. Effects are intentionally ignored.
 */
export function deriveGoldValuesFromBaseItemsDetailed(items: readonly Item[]): BaseItemDerivation {
  const values: Record<string, number> = {};
  const unresolved: BaseItemDerivation['unresolved'] = [];
  const conflicts: BaseItemDerivation['conflicts'] = [];
  for (const item of items) {
    if (item.cost <= 0) throw new InvalidPurchasableCostError(item.cost);
    if (item.buildsFrom.length > 0) continue;
    const explicitStats = Object.entries(item.stats).filter(([, quantity]) => quantity > 0);
    if (explicitStats.length === 0) continue;
    if (explicitStats.length !== 1) {
      unresolved.push({ itemId: item.id, stats: explicitStats.map(([stat]) => stat), reason: 'Multi-stat base item has no reviewed isolating equation.' });
      continue;
    }
    const [stat, quantity] = explicitStats[0];
    const goldPerPoint = item.cost / quantity;
    const existing = values[stat];
    if (existing != null && existing !== goldPerPoint) {
      const conflict = conflicts.find((entry) => entry.stat === stat);
      if (conflict) {
        if (!conflict.values.includes(goldPerPoint)) conflict.values.push(goldPerPoint);
      } else {
        conflicts.push({ stat, values: [existing, goldPerPoint], reason: 'Approved single-stat isolators disagree.' });
      }
      delete values[stat];
      continue;
    }
    if (conflicts.some((entry) => entry.stat === stat)) continue;
    values[stat] = goldPerPoint;
  }
  return { values, unresolved, conflicts };
}

/** Backwards-compatible values-only view of the restricted approved derivations. */
export function deriveGoldValuesFromBaseItems(items: readonly Item[]): Record<string, number> {
  const result = deriveGoldValuesFromBaseItemsDetailed(items);
  if (result.conflicts.length > 0) {
    const conflict = result.conflicts[0];
    throw new GoldValueDerivationConflictError(conflict.stat, conflict.values[0], conflict.values[1]);
  }
  return result.values;
}

export type EfficiencyStatStatus = 'priced' | 'derived-candidate' | 'partial' | 'unpriced' | 'excluded' | 'unknown' | 'conflict';
export type EfficiencyEstimateKind = 'point' | 'interval' | 'unknown';
export type EfficiencyEvidenceInput = {
  sourceName?: string;
  sourceStatus?: string;
  derivationStatus?: string;
  estimateKind?: EfficiencyEstimateKind;
  lowerBound?: number | null;
  upperBound?: number | null;
  unresolvedInputs?: string[];
  derivation?: unknown;
};

export type EfficiencyBreakdown = {
  stat: string;
  quantity: number;
  goldPerPoint: number | null;
  value: number | null;
  status: EfficiencyStatStatus;
  estimateKind: EfficiencyEstimateKind;
  lowerBound: number | null;
  upperBound: number | null;
  unresolvedInputs: string[];
  evidence: {
    estimateKind: EfficiencyEstimateKind;
    lowerBound: number | null;
    upperBound: number | null;
    sourceStatus: string;
    derivationStatus: string;
    unresolvedInputs: string[];
    sourceName: string | null;
    derivation: unknown;
  };
};

export type EfficiencyResult = {
  status: 'complete' | 'partial' | 'unavailable' | 'notComparable';
  computationalStatus: 'complete' | 'partial' | 'unavailable' | 'notComparable';
  computationallyComplete: boolean;
  verificationStatus: 'candidate';
  publicationStatus: 'not-publishable';
  context: EvaluationContext;
  contextId: string;
  value: number | null;
  percentage: number | null;
  statValue: number;
  knownMinimumPercentage: number | null;
  warnings: string[];
  coverage: {
    priced: number;
    derivedCandidate: number;
    partial: number;
    unpriced: number;
    excluded: number;
    unknown: number;
    conflict: number;
    total: number;
    percentage: number;
    candidatePercentage: number;
  };
  breakdown: EfficiencyBreakdown[];
};

export type EfficiencyCalculationOptions = {
  context?: EvaluationContext;
  expectedContext?: EvaluationContext;
  goldValueEvidence?: Record<string, EfficiencyEvidenceInput>;
};

const defaultContext = createEvaluationContext({
  mode: CANDIDATE_DEMO_EVALUATION_MODE,
  datasetId: 'unspecified-candidate-dataset',
  patchId: '7.3',
  rulesVersion: 'unspecified-rules',
  goldTable: { identity: 'unspecified-gold-table', artifact: 'unspecified', revision: 'unspecified', hash: 'unspecified' },
  calculationVersion: RAW_EFFICIENCY_CALCULATION_VERSION,
  verificationStatus: 'candidate',
  championId: null,
  role: null,
  excludedInputs: ['passives', 'actives', 'observed-performance'],
});

function emptyResult(item: Item, context: EvaluationContext, status: 'notComparable'): EfficiencyResult {
  return {
    status, computationalStatus: status, computationallyComplete: false, verificationStatus: 'candidate', publicationStatus: 'not-publishable', context, contextId: context.contextId,
    value: null, percentage: null, statValue: 0, knownMinimumPercentage: null, warnings: [`context-mismatch:${item.id}`],
    coverage: { priced: 0, derivedCandidate: 0, partial: 0, unpriced: 0, excluded: 0, unknown: 0, conflict: 0, total: 0, percentage: 0, candidatePercentage: 0 }, breakdown: [],
  };
}

export function calculateItemEfficiency(item: Item, values: Record<string, number>, statuses: Record<string, EfficiencyStatStatus> = {}, options: EfficiencyCalculationOptions = {}): EfficiencyResult {
  if (item.cost <= 0) throw new InvalidPurchasableCostError(item.cost);
  const context = options.context ?? defaultContext;
  if (options.expectedContext && !evaluationContextsMatch(context, options.expectedContext)) return emptyResult(item, context, 'notComparable');
  const evidenceByStat = options.goldValueEvidence ?? {};
  const breakdown = Object.entries(item.stats).map(([stat, quantity]) => {
    const status = statuses[stat] ?? (values[stat] == null ? 'unpriced' : 'priced');
    const metadata = evidenceByStat[stat] ?? {};
    const goldPerPoint = status === 'priced' || status === 'derived-candidate' ? values[stat] ?? null : null;
    const estimateKind: EfficiencyEstimateKind = metadata.estimateKind ?? (status === 'partial' ? 'interval' : status === 'priced' || status === 'derived-candidate' ? 'point' : 'unknown');
    const lowerBound = metadata.lowerBound ?? (estimateKind === 'point' ? goldPerPoint : null);
    const upperBound = metadata.upperBound ?? (estimateKind === 'point' ? goldPerPoint : null);
    const unresolvedInputs = [...(metadata.unresolvedInputs ?? [])];
    const sourceStatus = metadata.sourceStatus ?? (status === 'priced' ? 'candidate-table' : status);
    const derivationStatus = metadata.derivationStatus ?? (status === 'priced' ? 'direct' : status);
    const entry = { stat, quantity, goldPerPoint, value: goldPerPoint == null ? null : quantity * goldPerPoint, status, estimateKind, lowerBound, upperBound, unresolvedInputs, evidence: { estimateKind, lowerBound, upperBound, sourceStatus, derivationStatus, unresolvedInputs, sourceName: metadata.sourceName ?? null, derivation: metadata.derivation ?? null } };
    return entry;
  });
  const statValue = breakdown.reduce((sum, entry) => sum + (entry.value ?? 0), 0);
  const complete = breakdown.every((entry) => entry.value != null);
  const unavailable = breakdown.length > 0 && breakdown.every((entry) => entry.value == null) && !breakdown.some((entry) => entry.status === 'partial' || entry.status === 'conflict' || entry.status === 'excluded');
  const coverage = {
    priced: breakdown.filter((entry) => entry.status === 'priced' && entry.value != null).length,
    derivedCandidate: breakdown.filter((entry) => entry.status === 'derived-candidate' && entry.value != null).length,
    partial: breakdown.filter((entry) => entry.status === 'partial').length,
    unpriced: breakdown.filter((entry) => entry.status === 'unpriced').length,
    excluded: breakdown.filter((entry) => entry.status === 'excluded').length,
    unknown: breakdown.filter((entry) => entry.status === 'unknown').length,
    conflict: breakdown.filter((entry) => entry.status === 'conflict').length,
    total: breakdown.length,
    percentage: breakdown.length === 0 ? 0 : (breakdown.filter((entry) => entry.status === 'priced' && entry.value != null).length / breakdown.length) * 100,
    candidatePercentage: breakdown.length === 0 ? 0 : (breakdown.filter((entry) => (entry.status === 'priced' || entry.status === 'derived-candidate') && entry.value != null).length / breakdown.length) * 100,
  };
  const percentage = (statValue / item.cost) * 100;
  const warnings = breakdown.length === 0 ? ['effect/passive-not-evaluated'] : [];
  const status: EfficiencyResult['status'] = complete ? 'complete' : unavailable ? 'unavailable' : 'partial';
  return { status, computationalStatus: status, computationallyComplete: complete, verificationStatus: 'candidate', publicationStatus: 'not-publishable', context, contextId: context.contextId, value: complete ? percentage : null, percentage: complete ? percentage : null, knownMinimumPercentage: percentage, warnings, coverage, statValue, breakdown };
}
