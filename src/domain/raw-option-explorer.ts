import type { DemoItem } from '../data/demo-snapshot';
import { compareEvaluationContexts, type EfficiencyResult, type EvaluationContext } from './calculations';
import { createCandidateDemoEvaluationContext, replayDemoPath } from '../demo-path';
import {
  insertDraftPurchase,
  type DraftComparison,
  type DraftEditResult,
  type DraftPrefixIdentity,
  type DraftSide,
  draftComparisonIntegrity,
} from './draft-comparison';
import { PATCH_7_3_CANDIDATE_TIMELINE_RULES, replayPurchaseOrder, purchaseItem, validateItemCatalog, type TimelineState } from './timeline';


export type RawOptionReason =
  | 'invalid-context'
  | 'invalid-side'
  | 'invalid-prefix'
  | 'invalid-timeline'
  | 'invalid-catalog'
  | 'snapshot-integrity-mismatch'
  | 'snapshot-integrity-unavailable'
  | 'no-legal-options';

export type RawOptionValuationStatus = EfficiencyResult['breakdown'][number]['status'];

export type RawOptionEfficiency = {
  readonly value: number | null;
  readonly percentage: number | null;
  readonly knownMinimumPercentage: number | null;
  readonly statValue: number;
  readonly status: EfficiencyResult['status'];
  readonly valuationStatus: RawOptionValuationStatus;
  readonly coverage: EfficiencyResult['coverage'];
  readonly calculationVersion: string;
};

export type RawOptionCandidate = {
  readonly itemId: string;
  readonly name: string;
  readonly price: number;
  readonly cost: number;
  readonly selectedPrefix: DraftPrefixIdentity;
  readonly prefixIdentity: DraftPrefixIdentity;
  readonly legality: 'legal';
  readonly legal: true;
  readonly legalityReason: null;
  readonly valuationStatus: RawOptionValuationStatus;
  readonly status: RawOptionValuationStatus;
  readonly rawEfficiency: number | null;
  readonly standaloneEfficiency: number | null;
  readonly marginalEfficiency: number | null;
  readonly efficiency: RawOptionEfficiency;
  readonly metric: RawOptionEfficiency;
  readonly coverage: EfficiencyResult['coverage'];
  readonly provenance: DemoItem['candidateProvenance'] | null;
  readonly contextId: string;
  readonly verificationStatus: 'candidate';
  readonly publicationStatus: 'not-publishable';
};

export type ExcludedRawOption = {
  readonly itemId: string;
  readonly name: string;
  readonly price: number;
  readonly cost: number;
  readonly selectedPrefix: DraftPrefixIdentity;
  readonly prefixIdentity: DraftPrefixIdentity;
  readonly legality: 'excluded';
  readonly legal: false;
  readonly legalityReason: string;
  readonly valuationStatus: 'excluded';
  readonly status: 'excluded';
  readonly rawEfficiency: null;
  readonly standaloneEfficiency: null;
  readonly marginalEfficiency: null;
  readonly coverage: null;
  readonly provenance: DemoItem['candidateProvenance'] | null;
  readonly contextId: string;
  readonly verificationStatus: 'candidate';
  readonly publicationStatus: 'not-publishable';
};

export type RawOptionExplorerResult = {
  readonly status: 'available' | 'unavailable';
  readonly reason: RawOptionReason | null;
  readonly reasonDetail: string | null;
  readonly side: DraftSide;
  readonly prefix: DraftPrefixIdentity | null;
  readonly context: EvaluationContext | null;
  readonly contextId: string | null;
  readonly options: readonly RawOptionCandidate[];
  readonly legalOptions: readonly RawOptionCandidate[];
  readonly candidates: readonly RawOptionCandidate[];
  readonly excludedCandidates: readonly ExcludedRawOption[];
  readonly provenance: 'candidate' | null;
  readonly verificationStatus: 'candidate' | null;
  readonly publicationStatus: 'not-publishable' | null;
  readonly caveat: 'Raw efficiency is not build suitability.';
};

export type RawOptionExplorer = {
  readonly comparison: DraftComparison;
  readonly side: DraftSide;
  readonly prefix: number;
  readonly context: EvaluationContext | null;
  readonly explore: () => RawOptionExplorerResult;
  readonly list: () => RawOptionExplorerResult;
  readonly add: (itemId: string) => DraftEditResult;
};

const unavailableBase = (side: DraftSide, reason: RawOptionReason, reasonDetail: string): RawOptionExplorerResult => ({
  status: 'unavailable',
  reason,
  reasonDetail,
  side,
  prefix: null,
  context: null,
  contextId: null,
  options: [],
  legalOptions: [],
  candidates: [],
  excludedCandidates: [],
  provenance: null,
  verificationStatus: null,
  publicationStatus: null,
  caveat: 'Raw efficiency is not build suitability.',
});

function immutableContext(context: EvaluationContext | undefined): boolean {
  return Boolean(
    context &&
      Object.isFrozen(context) &&
      Object.isFrozen(context.goldTable) &&
      Object.isFrozen(context.excludedInputs),
  );
}

function prefixIdentity(draft: DraftComparison['draftA'], prefix: number): DraftPrefixIdentity {
  return { index: prefix, length: draft.itemIds.length, label: `Prefix ${prefix} of ${draft.itemIds.length}` };
}

function contextIsValid(comparison: DraftComparison, supplied?: EvaluationContext): boolean {
  if (!immutableContext(comparison.context)) return false;
  if (comparison.contextComparison.status === 'notComparable') return false;
  if (supplied && (!immutableContext(supplied) || compareEvaluationContexts(comparison.context, supplied).status === 'notComparable')) return false;
  const contexts = [comparison.drafts.A.path.context, comparison.drafts.B.path.context].filter((context): context is EvaluationContext => Boolean(context));
  return contexts.every((context) => compareEvaluationContexts(comparison.context, context).status === 'comparable');
}

function canonicalContextFailure(comparison: DraftComparison): string | null {
  if (comparison.identityContract) return null;
  if (!immutableContext(comparison.context)) return 'The DraftComparison context is not an immutable canonical context.';
  const expected = createCandidateDemoEvaluationContext(comparison.champion, comparison.role);
  const contexts = [comparison.context, comparison.drafts.A.path.context, comparison.drafts.B.path.context];
  for (const context of contexts) {
    if (!context || !immutableContext(context)) return 'A DraftComparison path context is not an immutable canonical context.';
    const result = compareEvaluationContexts(expected, context);
    if (result.status === 'notComparable') return `The DraftComparison context does not match the canonical EvaluationContext (${result.reasons.join(', ')}).`;
  }
  return null;
}

function stateAtPrefix(comparison: DraftComparison, side: DraftSide, prefix: number): TimelineState | null {
  const ids = comparison.drafts[side].itemIds.slice(0, prefix);
  const replay = replayPurchaseOrder(ids, comparison.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  return replay.ok ? replay.state : null;
}

function candidateStatus(result: EfficiencyResult): RawOptionValuationStatus {
  const statuses = result.breakdown.map((entry) => entry.status);
  if (statuses.includes('conflict')) return 'conflict';
  if (statuses.includes('partial')) return 'partial';
  if (statuses.includes('unknown')) return 'unknown';
  if (statuses.includes('unpriced')) return 'unpriced';
  if (statuses.includes('excluded')) return 'excluded';
  if (statuses.includes('derived-candidate')) return 'derived-candidate';
  return 'priced';
}

function metricValue(result: EfficiencyResult, itemCost: number): number | null {
  const blocking = result.breakdown.some((entry) => ['partial', 'unknown', 'unpriced', 'conflict'].includes(entry.status));
  const onlyExcludedAreMissing = result.breakdown.every((entry) => entry.value !== null || entry.status === 'excluded');
  return !blocking && onlyExcludedAreMissing ? (result.statValue / itemCost) * 100 : null;
}

function evaluateCandidate(comparison: DraftComparison, item: DemoItem, side: DraftSide, prefix: number, identity: DraftPrefixIdentity): RawOptionCandidate | null {
  const ids = comparison.drafts[side].itemIds.slice(0, prefix);
  const path = replayDemoPath(comparison.champion, [...ids, item.id], comparison.items, undefined, comparison.goldValues, comparison.goldValueStatuses, { role: comparison.role, context: comparison.context, identityContract: comparison.identityContract });
  if (!path.ok) return null;
  const standalone = path.path.steps.at(-1)?.standalone;
  const marginal = path.path.steps.at(-1)?.marginal;
  if (!standalone || !marginal) return null;
  const standaloneResult: EfficiencyResult = {
    status: standalone.status,
    computationalStatus: standalone.computationalStatus,
    computationallyComplete: standalone.computationallyComplete,
    verificationStatus: standalone.verificationStatus,
    publicationStatus: standalone.publicationStatus,
    context: standalone.context,
    contextId: standalone.contextId,
    value: standalone.value,
    percentage: standalone.percentage,
    statValue: standalone.statValue,
    knownMinimumPercentage: standalone.knownMinimumPercentage,
    warnings: standalone.warnings,
    coverage: standalone.coverage,
    breakdown: standalone.breakdown,
  };
  const valuationStatus = candidateStatus(standaloneResult);
  const standaloneValue = metricValue(standaloneResult, item.cost);
  const marginalValue = metricValue({
    ...standaloneResult,
    statValue: marginal.statValue,
    breakdown: marginal.breakdown,
  }, item.cost);
  const value = marginalValue ?? standaloneValue;
  const metric: RawOptionEfficiency = {
    value,
    percentage: value,
    knownMinimumPercentage: standalone.knownMinimumPercentage,
    statValue: standalone.statValue,
    status: standalone.status,
    valuationStatus,
    coverage: standalone.coverage,
    calculationVersion: comparison.context.calculationVersion,
  };
  return {
    itemId: item.id,
    name: item.name,
    price: item.cost,
    cost: item.cost,
    selectedPrefix: identity,
    prefixIdentity: identity,
    legality: 'legal',
    legal: true,
    legalityReason: null,
    valuationStatus,
    status: valuationStatus,
    rawEfficiency: value,
    standaloneEfficiency: standaloneValue,
    marginalEfficiency: marginalValue,
    efficiency: metric,
    metric,
    coverage: standalone.coverage,
    provenance: item.candidateProvenance ?? null,
    contextId: comparison.context.contextId,
    verificationStatus: 'candidate',
    publicationStatus: 'not-publishable',
  };
}

function candidateSort(left: RawOptionCandidate, right: RawOptionCandidate): number {
  if (left.rawEfficiency === null && right.rawEfficiency !== null) return 1;
  if (left.rawEfficiency !== null && right.rawEfficiency === null) return -1;
  if (left.rawEfficiency !== null && right.rawEfficiency !== null && left.rawEfficiency !== right.rawEfficiency) return right.rawEfficiency - left.rawEfficiency;
  return left.name.localeCompare(right.name, 'es', { sensitivity: 'base' }) || left.itemId.localeCompare(right.itemId);
}

function excludedCandidate(item: DemoItem, identity: DraftPrefixIdentity, contextId: string, reason: string): ExcludedRawOption {
  return {
    itemId: item.id,
    name: item.name,
    price: item.cost,
    cost: item.cost,
    selectedPrefix: identity,
    prefixIdentity: identity,
    legality: 'excluded',
    legal: false,
    legalityReason: reason,
    valuationStatus: 'excluded',
    status: 'excluded',
    rawEfficiency: null,
    standaloneEfficiency: null,
    marginalEfficiency: null,
    coverage: null,
    provenance: item.candidateProvenance ?? null,
    contextId,
    verificationStatus: 'candidate',
    publicationStatus: 'not-publishable',
  };
}

export function exploreRawOptions(
  comparison: DraftComparison,
  side: DraftSide,
  prefix = comparison.drafts[side]?.selectedPrefix ?? -1,
  suppliedContext?: EvaluationContext,
): RawOptionExplorerResult {
  if (side !== 'A' && side !== 'B') return unavailableBase(side, 'invalid-side', 'The selected draft side does not exist.');
  const integrity = draftComparisonIntegrity(comparison);
  if (!integrity.ok) return unavailableBase(side, integrity.code, integrity.reason);
  const canonicalFailure = canonicalContextFailure(comparison);
  if (canonicalFailure) return unavailableBase(side, 'snapshot-integrity-mismatch', canonicalFailure);
  if (!contextIsValid(comparison, suppliedContext)) return unavailableBase(side, 'invalid-context', 'The canonical immutable EvaluationContext is missing or does not match the DraftComparison.');
  const draft = comparison.drafts[side];
  const catalog = validateItemCatalog(comparison.items);
  if (!catalog.ok) return unavailableBase(side, 'invalid-catalog', catalog.message);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > draft.itemIds.length) return unavailableBase(side, 'invalid-prefix', 'The selected prefix is outside the canonical timeline.');
  const identity = prefixIdentity(draft, prefix);
  const state = stateAtPrefix(comparison, side, prefix);
  if (!state) return unavailableBase(side, 'invalid-timeline', 'The selected prefix cannot be replayed under the active timeline rules.');

  const usedIds = new Set(draft.itemIds.slice(0, prefix));
  const orderedItems = [...catalog.itemsById.values()].sort((left, right) => left.name.localeCompare(right.name, 'es', { sensitivity: 'base' }) || left.id.localeCompare(right.id));
  const excludedCandidates: ExcludedRawOption[] = [];
  const legalCandidates: RawOptionCandidate[] = [];
  for (const item of orderedItems) {
    let reason: string | null = null;
    if (item.patchId !== comparison.context.patchId) reason = 'Item patch does not match the selected context.';
    else if (item.cost <= 0) reason = 'Item price is not a positive direct cost.';
    else if (item.buildsFrom.length > 0 || item.buildsInto.length > 0) reason = 'Recipes and components are excluded; only direct completed items are selectable.';
    else if (item.tags.includes('component')) reason = 'Components are excluded; only direct completed items are selectable.';
    else if (usedIds.has(item.id)) reason = 'This item ID is already used in the selected prefix.';
    else {
      const legal = purchaseItem(state, comparison.items, item.id, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
      if (!legal.ok) reason = legal.reason;
    }
    if (reason) {
      excludedCandidates.push(excludedCandidate(item, identity, comparison.context.contextId, reason));
      continue;
    }
    const candidate = evaluateCandidate(comparison, item, side, prefix, identity);
    if (candidate) legalCandidates.push(candidate);
    else excludedCandidates.push(excludedCandidate(item, identity, comparison.context.contextId, 'Raw efficiency could not be calculated without introducing an unsupported value.'));
  }
  legalCandidates.sort(candidateSort);
  const available = legalCandidates.length > 0;
  const reason: RawOptionReason | null = available ? null : 'no-legal-options';
  return {
    status: available ? 'available' : 'unavailable',
    reason,
    reasonDetail: available ? null : 'No legal direct completed-item options remain for this prefix.',
    side,
    prefix: identity,
    context: comparison.context,
    contextId: comparison.context.contextId,
    options: legalCandidates,
    legalOptions: legalCandidates,
    candidates: legalCandidates,
    excludedCandidates,
    provenance: 'candidate',
    verificationStatus: 'candidate',
    publicationStatus: 'not-publishable',
    caveat: 'Raw efficiency is not build suitability.',
  };
}

export function createRawOptionExplorer(
  comparison: DraftComparison,
  side: DraftSide,
  prefix = comparison.drafts[side]?.selectedPrefix ?? -1,
  context?: EvaluationContext,
): RawOptionExplorer {
  exploreRawOptions(comparison, side, prefix, context);
  const canonicalContext = immutableContext(comparison.context) ? comparison.context : null;
  return {
    comparison,
    side,
    prefix,
    context: canonicalContext,
    explore: () => exploreRawOptions(comparison, side, prefix, context),
    list: () => exploreRawOptions(comparison, side, prefix, context),
    add: (itemId) => {
      const current = exploreRawOptions(comparison, side, prefix, context);
      if (current.reason === 'snapshot-integrity-mismatch' || current.reason === 'snapshot-integrity-unavailable') return { ok: false, code: current.reason, reason: current.reasonDetail ?? 'Candidate snapshot integrity is unavailable.', comparison };
      if (current.status !== 'available') return { ok: false, code: 'RAW_OPTIONS_UNAVAILABLE', reason: current.reasonDetail ?? 'No legal raw options are available.', comparison };
      if (!current.options.some((candidate) => candidate.itemId === itemId)) return { ok: false, code: 'RAW_OPTION_NOT_LEGAL', reason: 'The selected item is not a legal option for this prefix.', comparison };
      return insertDraftPurchase(comparison, side, prefix, itemId);
    },
  };
}

export function addRawOptionPurchase(explorer: RawOptionExplorer, itemId: string): DraftEditResult {
  return explorer.add(itemId);
}

export const listRawOptions = exploreRawOptions;
export const exploreLegalRawOptions = exploreRawOptions;
export const createLegalRawOptionExplorer = createRawOptionExplorer;
