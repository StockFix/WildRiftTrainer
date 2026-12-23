import type { DemoChampion, DemoItem } from '../data/demo-snapshot';
import { compareEvaluationContexts, createEvaluationContext, type ContextComparability, type EvaluationContext } from './calculations';
import { createCandidateDemoEvaluationContext, replayDemoPath, type DemoGoldStatus, type DemoPath, type EfficiencyComparison, type PrefixProjection } from '../demo-path';
import { PATCH_7_3_CANDIDATE_TIMELINE_RULES, createEmptyTimeline, purchaseItem, removeTimelineEvent, reorderTimeline, replaceTimelineEvent, replayPurchaseOrder, type TimelineEditResult, type TimelineReplayFailure, type TimelineState } from './timeline';
import type { PassiveTimelineState } from '../demo-mechanics';
import { subtractStatMaps, type StatMap } from '../demo-stats';
import { verifyCandidateEvaluationInputs, type CandidateDemoIntegrityResult, type NonCandidateIdentityContract } from '../data/candidate-demo-integrity';


export type DraftSide = 'A' | 'B';

export type DraftPrefixIdentity = {
  index: number;
  length: number;
  label: string;
};

export type DraftDifference = {
  /** Every numeric difference is B minus A; no ordering claim is implied. */
  spend: number | null;
  itemStats: StatMap;
  totalEffectiveStats: StatMap;
  efficiency: {
    standalone: number | null;
    marginal: number | null;
    cumulative: number | null;
  };
};

export type DraftComparisonResult = {
  status: 'comparable' | 'notComparable';
  reason: string | null;
  reasons: string[];
  context: EvaluationContext;
  contextComparison: ContextComparability;
  prefixA: DraftPrefixIdentity;
  prefixB: DraftPrefixIdentity;
  projectionA: PrefixProjection | null;
  projectionB: PrefixProjection | null;
  difference: DraftDifference | null;
  provenance: 'candidate';
  verificationStatus: 'candidate';
  publicationStatus: 'not-publishable';
  caveat: 'Raw efficiency is not build suitability.';
};

export type DraftState = {
  readonly side: DraftSide;
  readonly timeline: TimelineState;
  readonly itemIds: readonly string[];
  readonly selectedPrefix: number;
  readonly path: DemoPath;
  readonly passiveState?: PassiveTimelineState;
};

export type DraftSeed = {
  itemIds?: readonly string[];
  timeline?: TimelineState;
  selectedPrefix?: number;
  passiveState?: PassiveTimelineState;
  context?: EvaluationContext;
};

export type DraftComparison = {
  readonly kind: 'DraftComparison';
  readonly selectedSide: DraftSide;
  readonly context: EvaluationContext;
  readonly contextComparison: ContextComparability;
  readonly champion: DemoChampion;
  readonly role: string;
  readonly items: readonly DemoItem[];
  readonly goldValues: Readonly<Record<string, number>>;
  readonly goldValueStatuses: Readonly<Record<string, DemoGoldStatus>>;
  readonly drafts: Readonly<{ A: DraftState; B: DraftState }>;
  readonly draftA: DraftState;
  readonly draftB: DraftState;
  readonly result: DraftComparisonResult;
  readonly identityContract?: NonCandidateIdentityContract;
};

export type DraftComparisonInput = {
  champion: DemoChampion;
  items: readonly DemoItem[];
  role?: string;
  context?: EvaluationContext;
  /** Optional per-side contexts are accepted only to fail closed on a mismatch. */
  contextA?: EvaluationContext;
  contextB?: EvaluationContext;
  draftA?: DraftSeed | readonly string[];
  draftB?: DraftSeed | readonly string[];
  timelineA?: readonly string[];
  timelineB?: readonly string[];
  itemIdsA?: readonly string[];
  itemIdsB?: readonly string[];
  goldValues?: Readonly<Record<string, number>>;
  goldValueStatuses?: Readonly<Record<string, DemoGoldStatus>>;
  identityContract?: NonCandidateIdentityContract;
  selectedSide?: DraftSide;
};

type DraftEditOperation =
  | { type: 'add'; itemId: string }
  | { type: 'remove'; index: number }
  | { type: 'replace'; index: number; itemId: string }
  | { type: 'reorder'; fromIndex: number; toIndex: number };

const rawDraftPaths = new WeakMap<object, DemoPath>();
type DraftOwner = Omit<DraftComparison, 'result'> | DraftComparison;
const draftOwners = new WeakMap<object, Set<DraftOwner>>();
const guardedPaths = new WeakMap<object, DemoPath>();
const integrityCache = new WeakMap<object, { marker: string; result: CandidateDemoIntegrityResult }>();

export type DraftEditFailure = {
  ok: false;
  code: 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable' | string;
  reason: string;
  comparison: DraftComparison;
  affectedEvent?: { index: number; itemId: string };
};
export type DraftEditResult = { ok: true; comparison: DraftComparison } | DraftEditFailure;

function asSeed(value: DraftSeed | readonly string[] | undefined, fallback: readonly string[]): DraftSeed {
  if (value === undefined) return { itemIds: fallback };
  if (typeof value === 'object' && ('itemIds' in value || 'timeline' in value || 'selectedPrefix' in value || 'passiveState' in value || 'context' in value)) return value as DraftSeed;
  return { itemIds: [...(value as readonly string[])] };
}

function cloneTimeline(state: TimelineState): TimelineState {
  return {
    inventory: state.inventory.map((entry) => ({ ...entry })),
    events: state.events.map((event) => ({ ...event, consumedItemIds: [...event.consumedItemIds] })),
    cumulativeSpend: state.cumulativeSpend,
  };
}

function immutableContext(value: EvaluationContext): EvaluationContext {
  if (Object.isFrozen(value) && Object.isFrozen(value.goldTable) && Object.isFrozen(value.excludedInputs)) return value;
  return createEvaluationContext({
    mode: value.mode,
    datasetId: value.datasetId,
    patchId: value.patchId,
    rulesVersion: value.rulesVersion,
    goldTable: { ...value.goldTable },
    calculationVersion: value.calculationVersion,
    verificationStatus: value.verificationStatus,
    championId: value.championId,
    role: value.role,
    excludedInputs: [...value.excludedInputs],
  });
}

function contextFor(input: DraftComparisonInput, role: string): { context: EvaluationContext; shared: EvaluationContext } {
  const context = immutableContext(createCandidateDemoEvaluationContext(input.champion, role));
  const shared = immutableContext(input.context ?? context);
  return { context, shared };
}

function compareContextToCanonical(expected: EvaluationContext, actual: EvaluationContext): ContextComparability {
  const reasons: string[] = [];
  if (actual.mode !== expected.mode) reasons.push('mode');
  if (actual.datasetId !== expected.datasetId) reasons.push('datasetId');
  if (actual.patchId !== expected.patchId) reasons.push('patchId');
  if (actual.rulesVersion !== expected.rulesVersion) reasons.push('rulesVersion');
  if (actual.championId !== expected.championId) reasons.push('championId');
  if (actual.role !== expected.role) reasons.push('role');
  if (actual.goldTable.identity !== expected.goldTable.identity) reasons.push('goldTable.identity');
  if (actual.goldTable.revision !== expected.goldTable.revision) reasons.push('goldTable.revision');
  if (actual.goldTable.hash !== expected.goldTable.hash) reasons.push('goldTable.hash');
  if (actual.goldTable.artifact !== expected.goldTable.artifact) reasons.push('goldTable.artifact');
  if (actual.calculationVersion !== expected.calculationVersion) reasons.push('calculationVersion');
  if (actual.verificationStatus !== expected.verificationStatus) reasons.push('verificationStatus');
  if ([...actual.excludedInputs].sort().join('|') !== [...expected.excludedInputs].sort().join('|')) reasons.push('excludedInputs');
  return reasons.length === 0 ? { status: 'comparable' } : { status: 'notComparable', reasons };
}

function compareCanonicalContexts(expected: EvaluationContext, contexts: readonly EvaluationContext[]): ContextComparability {
  const reasons = contexts.flatMap((context) => {
    const comparison = compareContextToCanonical(expected, context);
    return comparison.status === 'notComparable' ? comparison.reasons : [];
  });
  const uniqueReasons = [...new Set(reasons)];
  return uniqueReasons.length === 0 ? { status: 'comparable' } : { status: 'notComparable', reasons: uniqueReasons };
}

function suppliedContexts(input: DraftComparisonInput, sharedContext: EvaluationContext, seedA: DraftSeed, seedB: DraftSeed): readonly EvaluationContext[] {
  return [
    sharedContext,
    ...(input.context ? [input.context] : []),
    ...(input.contextA ? [input.contextA] : []),
    ...(input.contextB ? [input.contextB] : []),
    ...(seedA.context ? [seedA.context] : []),
    ...(seedB.context ? [seedB.context] : []),
  ];
}

function seedItemIds(seed: DraftSeed, items: readonly DemoItem[]): readonly string[] {
  if (seed.timeline) return seed.timeline.events.map((event) => event.itemId);
  return [...(seed.itemIds ?? [])];
}

function buildDraft(side: DraftSide, seed: DraftSeed, input: DraftComparisonInput, context: EvaluationContext): DraftState {
  const itemIds = seedItemIds(seed, input.items);
  const replay = replayPurchaseOrder(itemIds, input.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  if (!replay.ok) throw new Error(`${replay.code}: ${replay.reason}`);
  const pathResult = replayDemoPath(input.champion, itemIds, input.items, seed.passiveState, input.goldValues ?? {}, input.goldValueStatuses ?? {}, { role: input.role, context, identityContract: input.identityContract });
  if (!pathResult.ok) throw new Error(`${pathResult.code}: ${pathResult.reason}`);
  const selectedPrefix = Math.max(0, Math.min(seed.selectedPrefix ?? itemIds.length, itemIds.length));
  return {
    side,
    timeline: cloneTimeline(replay.state),
    itemIds: [...itemIds],
    selectedPrefix,
    path: pathResult.path,
    passiveState: seed.passiveState ? { ...seed.passiveState, checkpoints: seed.passiveState.checkpoints.map((checkpoint) => ({ ...checkpoint })) } : undefined,
  };
}

function unavailableDraft(side: DraftSide, seed: DraftSeed, input: DraftComparisonInput, context: EvaluationContext, reason: string): DraftState {
  const itemIds = seedItemIds(seed, input.items);
  return {
    side,
    timeline: createEmptyTimeline(),
    itemIds: [...itemIds],
    selectedPrefix: 0,
    path: {
      steps: [],
      orderExplanation: `Candidate snapshot unavailable: ${reason}. No numeric evaluation is emitted.`,
      context,
      contextComparison: { status: 'notComparable', reasons: [reason] },
      status: 'notComparable',
      replay: { ok: true, state: createEmptyTimeline() },
    },
    passiveState: seed.passiveState ? { ...seed.passiveState, checkpoints: seed.passiveState.checkpoints.map((checkpoint) => ({ ...checkpoint })) } : undefined,
  };
}

function prefixIdentity(draft: DraftState): DraftPrefixIdentity {
  return { index: draft.selectedPrefix, length: draft.itemIds.length, label: `Prefix ${draft.selectedPrefix} of ${draft.itemIds.length}` };
}

function projectionAt(draft: DraftState): PrefixProjection | null {
  return draft.selectedPrefix > 0 ? draft.path.steps[draft.selectedPrefix - 1]?.projection ?? null : null;
}

function unavailablePath(path: DemoPath, code: string): DemoPath {
  return {
    steps: [],
    orderExplanation: `Candidate snapshot unavailable: ${code}. No numeric evaluation is emitted.`,
    context: path.context,
    contextComparison: { status: 'notComparable', reasons: [code] },
    status: 'notComparable',
    replay: { ok: true, state: createEmptyTimeline() },
  };
}

function unavailableEfficiency(): EfficiencyComparison {
  return {
    status: 'notComparable', value: null, statValue: 0, knownMinimumPercentage: null,
    coverage: { priced: 0, derivedCandidate: 0, partial: 0, unpriced: 0, excluded: 0, unknown: 0, conflict: 0, total: 0, percentage: 0, candidatePercentage: 0 },
    breakdown: [], computationalStatus: 'notComparable', computationallyComplete: false,
    percentage: null, verificationStatus: 'candidate', publicationStatus: 'not-publishable',
    context: createCandidateDemoEvaluationContext({ id: 'unavailable', name: 'Unavailable', roles: [], baseStats: {} } as unknown as DemoChampion),
    contextId: '', warnings: ['snapshot-integrity-mismatch'],
    explanation: 'Candidate snapshot unavailable. No numeric evaluation is emitted.', provenance: 'candidate',
  };
}

function unavailableProjection(): PrefixProjection {
  return {
    prefix: 0, of: 0, label: 'Candidate snapshot unavailable. No numeric evaluation is emitted.', inventory: [],
    spend: null as unknown as number, transactionCost: null as unknown as number, checkpoints: [], checkpoint: null,
    itemStats: {}, innateStats: {}, baseStats: {}, passiveStats: {}, totalEffectiveStats: {},
    efficiency: { standalone: unavailableEfficiency(), marginal: unavailableEfficiency(), cumulative: unavailableEfficiency() },
  };
}

function unavailableDifference(): DraftDifference {
  return { spend: null, itemStats: {}, totalEffectiveStats: {}, efficiency: { standalone: null, marginal: null, cumulative: null } };
}

type IntegrityOwner = DraftOwner | DraftState;

function integrityForDraft(draft: DraftState): CandidateDemoIntegrityResult {
  const owners = draftOwners.get(draft);
  if (!owners || owners.size === 0) return { ok: false, code: 'snapshot-integrity-unavailable', reason: 'DraftComparison owner is unavailable.', expectedDigest: null, computedDigest: null };
  let identity: CandidateDemoIntegrityResult extends { ok: true; identity: infer T } ? T : never;
  for (const owner of owners) {
    const result = integrityFor(owner);
    if (!result.ok) return result;
    identity = result.identity as typeof identity;
  }
  return { ok: true, identity: identity! };
}

function integrityForOwner(owner: IntegrityOwner): CandidateDemoIntegrityResult {
  return 'side' in owner ? integrityForDraft(owner) : integrityFor(owner);
}

function guardedObject<T extends object>(owner: IntegrityOwner, target: T, unavailable: T): T {
  return new Proxy(target, {
    get: (source, property, receiver) => {
      const integrity = integrityForOwner(owner);
      return Reflect.get(integrity.ok ? source : unavailable, property, receiver);
    },
  });
}

function guardedMap(owner: IntegrityOwner, target: StatMap): StatMap {
  return guardedObject(owner, target, {});
}

function guardedEfficiency(owner: IntegrityOwner, target: EfficiencyComparison): EfficiencyComparison {
  const unavailable = unavailableEfficiency();
  return new Proxy(target, {
    get: (source, property, receiver) => {
      const integrity = integrityForOwner(owner);
      const selected = integrity.ok ? source : unavailable;
      if (property === 'coverage') return guardedObject(owner, selected.coverage, unavailable.coverage);
      if (property === 'breakdown') return guardedObject(owner, selected.breakdown, []);
      if (property === 'warnings') return guardedObject(owner, selected.warnings, []);
      return Reflect.get(selected, property, receiver);
    },
  });
}

function guardedEfficiencyGroup(owner: IntegrityOwner, target: PrefixProjection['efficiency']): PrefixProjection['efficiency'] {
  const unavailable = unavailableProjection().efficiency;
  return new Proxy(target, {
    get: (source, property, receiver) => {
      const integrity = integrityForOwner(owner);
      const selected = integrity.ok ? source : unavailable;
      if (property === 'standalone' || property === 'marginal' || property === 'cumulative') return guardedEfficiency(owner, selected[property]);
      return Reflect.get(selected, property, receiver);
    },
  });
}

function guardedProjection(owner: IntegrityOwner, target: PrefixProjection): PrefixProjection {
  const unavailable = unavailableProjection();
  return new Proxy(target, {
    get: (source, property, receiver) => {
      const integrity = integrityForOwner(owner);
      const selected = integrity.ok ? source : unavailable;
      if (property === 'itemStats' || property === 'innateStats' || property === 'baseStats' || property === 'passiveStats' || property === 'totalEffectiveStats') return guardedMap(owner, selected[property] as StatMap);
      if (property === 'efficiency') return guardedEfficiencyGroup(owner, selected.efficiency);
      if (property === 'inventory' || property === 'checkpoints') return guardedObject(owner, selected[property] as object, [] as never);
      if (property === 'checkpoint') return selected.checkpoint ? guardedObject(owner, selected.checkpoint, { afterEventCount: 0, counterValue: 0 }) : null;
      return Reflect.get(selected, property, receiver);
    },
  });
}

function guardedDifference(owner: IntegrityOwner, target: DraftDifference): DraftDifference {
  const unavailable = unavailableDifference();
  return new Proxy(target, {
    get: (source, property, receiver) => {
      const integrity = integrityForOwner(owner);
      const selected = integrity.ok ? source : unavailable;
      if (property === 'itemStats' || property === 'totalEffectiveStats') return guardedMap(owner, selected[property] as StatMap);
      if (property === 'efficiency') return guardedObject(owner, selected.efficiency, unavailable.efficiency);
      return Reflect.get(selected, property, receiver);
    },
  });
}

function guardedResult(owner: DraftOwner, target: DraftComparisonResult): DraftComparisonResult {
  return new Proxy(target, {
    get: (source, property, receiver) => {
      const integrity = integrityFor(owner);
      const unavailable = integrity.ok ? null : unavailableResult(owner as DraftComparison, integrity);
      const selected = integrity.ok ? source : unavailable!;
      if (property === 'projectionA' || property === 'projectionB') {
        const projection = selected[property] as PrefixProjection | null;
        return projection ? guardedProjection(owner, projection) : null;
      }
      if (property === 'difference') return selected.difference ? guardedDifference(owner, selected.difference) : null;
      if (property === 'reasons') return guardedObject(owner, selected.reasons, unavailable?.reasons ?? []);
      if (property === 'contextComparison') return guardedObject(owner, selected.contextComparison, unavailable?.contextComparison ?? { status: 'notComparable', reasons: ['snapshot-integrity-mismatch'] });
      return Reflect.get(selected, property, receiver);
    },
  });
}

function guardedPathFor(draft: DraftState, path: DemoPath): DemoPath {
  const existing = guardedPaths.get(draft);
  if (existing) return existing;
  const steps = path.steps.map((step) => new Proxy(step, {
    get: (target, property, receiver) => {
      const integrity = integrityForDraft(draft);
      if (!integrity.ok) {
        if (property === 'projection') return null;
        const value = Reflect.get(target, property, receiver);
        if (typeof value === 'number') return null;
        if (Array.isArray(value)) return [];
        if (value && typeof value === 'object') return {};
        if (typeof value === 'string') return '';
        return value;
      }
      if (property === 'projection') {
        const projection = Reflect.get(target, property, receiver) as PrefixProjection | null | undefined;
        return projection ? guardedProjection(draft, projection) : null;
      }
      return Reflect.get(target, property, receiver);
    },
  }));
  const guardedSteps = new Proxy(steps, {
    get: (target, property, receiver) => {
      const integrity = integrityForDraft(draft);
      return integrity.ok ? Reflect.get(target, property, receiver) : Reflect.get([], property, receiver);
    },
  });
  const guarded = new Proxy(path, {
    get: (target, property, receiver) => {
      if (property === 'steps') {
        return guardedSteps;
      }
      if (property === 'replay') {
        const integrity = integrityForDraft(draft);
        return integrity?.ok ? Reflect.get(target, property, receiver) : { ok: true, state: createEmptyTimeline() };
      }
      return Reflect.get(target, property, receiver);
    },
  });
  guardedPaths.set(draft, guarded);
  return guarded;
}

function guardDraftPath(comparison: Omit<DraftComparison, 'result'> | DraftComparison, draft: DraftState): void {
  const owners = draftOwners.get(draft) ?? new Set<DraftOwner>();
  owners.add(comparison);
  draftOwners.set(draft, owners);
  if (rawDraftPaths.has(draft)) return;
  const path = draft.path;
  rawDraftPaths.set(draft, path);
  Object.defineProperty(draft, 'path', {
    configurable: false,
    enumerable: true,
    get: () => {
      const integrity = integrityForDraft(draft);
      return integrity.ok ? guardedPathFor(draft, path) : unavailablePath(path, integrity.code);
    },
  });
}

function efficiencyDifference(left: PrefixProjection, right: PrefixProjection, channel: 'standalone' | 'marginal' | 'cumulative'): number | null {
  const a = left.efficiency[channel];
  const b = right.efficiency[channel];
  return a.value !== null && b.value !== null ? b.value - a.value : null;
}

function calculateResult(comparison: Omit<DraftComparison, 'result'>): DraftComparisonResult {
  const prefixA = prefixIdentity(comparison.drafts.A);
  const prefixB = prefixIdentity(comparison.drafts.B);
  const contextComparison = comparison.contextComparison;
  const projectionA = projectionAt(comparison.drafts.A);
  const projectionB = projectionAt(comparison.drafts.B);
  const reasons: string[] = contextComparison.status === 'notComparable' ? ['context-mismatch', ...contextComparison.reasons] : [];
  if (prefixA.index !== prefixB.index) reasons.push('prefixes-differ');
  if (!projectionA || !projectionB) reasons.push('prefix-projection-unavailable');
  if (projectionA && projectionB) {
    const channels = ['standalone', 'marginal', 'cumulative'] as const;
    if (channels.some((channel) => {
      const results = [projectionA.efficiency[channel], projectionB.efficiency[channel]];
      return results.some((result) => result.status === 'unavailable' || result.status === 'notComparable' || result.value === null);
    })) reasons.push('evidence-unavailable');
  }
  const uniqueReasons = [...new Set(reasons)];
  const status = uniqueReasons.length === 0 ? 'comparable' : 'notComparable';
  const difference = projectionA && projectionB && status === 'comparable' ? {
    spend: projectionB.spend - projectionA.spend,
    itemStats: subtractStatMaps(projectionB.itemStats, projectionA.itemStats),
    totalEffectiveStats: subtractStatMaps(projectionB.totalEffectiveStats, projectionA.totalEffectiveStats),
    efficiency: {
      standalone: efficiencyDifference(projectionA, projectionB, 'standalone'),
      marginal: efficiencyDifference(projectionA, projectionB, 'marginal'),
      cumulative: efficiencyDifference(projectionA, projectionB, 'cumulative'),
    },
  } : null;
  return {
    status,
    reason: uniqueReasons[0] ?? null,
    reasons: uniqueReasons,
    context: comparison.context,
    contextComparison,
    prefixA,
    prefixB,
    projectionA,
    projectionB,
    difference,
    provenance: 'candidate',
    verificationStatus: 'candidate',
    publicationStatus: 'not-publishable',
    caveat: 'Raw efficiency is not build suitability.',
  };
}

function computeIntegrity(comparison: Omit<DraftComparison, 'result'> | DraftComparison): CandidateDemoIntegrityResult {
  const integrity = verifyCandidateEvaluationInputs({
    champion: comparison.champion,
    items: comparison.items,
    goldValues: comparison.goldValues,
    goldValueStatuses: comparison.goldValueStatuses,
    context: comparison.context,
    identityContract: comparison.identityContract,
  });
  if (!integrity.ok) return integrity;
  if (comparison.identityContract) return integrity;
  const expectedContext = createCandidateDemoEvaluationContext(comparison.champion, comparison.role);
  const contexts = [
    comparison.context,
    rawDraftPaths.get(comparison.drafts.A)?.context ?? comparison.drafts.A.path.context,
    rawDraftPaths.get(comparison.drafts.B)?.context ?? comparison.drafts.B.path.context,
  ].filter((context): context is EvaluationContext => Boolean(context));
  const canonicalReasons = [...new Set(contexts.flatMap((context) => {
    const result = compareEvaluationContexts(expectedContext, context);
    return result.status === 'notComparable' ? result.reasons : [];
  }))];
  const canonicalComparison: ContextComparability = canonicalReasons.length === 0 ? { status: 'comparable' } : { status: 'notComparable', reasons: canonicalReasons };
  if (!immutableContext(comparison.context) || canonicalComparison.status === 'notComparable') {
    const reasons = canonicalComparison.status === 'notComparable' ? canonicalComparison.reasons.join(', ') : 'immutableContext';
    return {
      ok: false,
      code: 'snapshot-integrity-mismatch',
      reason: `DraftComparison context does not match the canonical EvaluationContext (${reasons}).`,
      expectedDigest: null,
      computedDigest: null,
    };
  }
  return integrity;
}

function integrityMarker(comparison: Omit<DraftComparison, 'result'> | DraftComparison): string | null {
  try {
    const pathA = rawDraftPaths.get(comparison.drafts.A);
    const pathB = rawDraftPaths.get(comparison.drafts.B);
    const markerInput = {
      champion: comparison.champion,
      items: comparison.items,
      goldValues: comparison.goldValues,
      goldValueStatuses: comparison.goldValueStatuses,
      context: comparison.context,
      pathContexts: [pathA?.context ?? comparison.drafts.A.path.context, pathB?.context ?? comparison.drafts.B.path.context],
      identityContract: comparison.identityContract ?? null,
      role: comparison.role,
    };
    const inspection = inspectIntegrityValue(markerInput);
    if (inspection.circular) return 'unsupported:cyclic-integrity-carrier';
    // JSON.stringify silently drops nested undefined/function values. Encode
    // unsupported values through a tagged replacer, and keep valid and
    // unsupported markers in separate namespaces so a failed state cannot
    // collide with a valid marker. Native serialization keeps cache reads
    // inexpensive while still distinguishing verifier-relevant value kinds.
    let unsupported = false;
    const marker = JSON.stringify(markerInput, (_key, value: unknown) => {
      if (value === undefined) { unsupported = true; return { __draftIntegrityValue: 'undefined' }; }
      if (typeof value === 'number' && !Number.isFinite(value)) { unsupported = true; return { __draftIntegrityValue: String(value) }; }
      if (typeof value === 'function') { unsupported = true; return { __draftIntegrityValue: 'function' }; }
      if (typeof value === 'bigint') { unsupported = true; return { __draftIntegrityValue: 'bigint', value: value.toString() }; }
      if (typeof value === 'symbol') { unsupported = true; return { __draftIntegrityValue: 'symbol' }; }
      return value;
    });
    return marker === undefined ? 'unsupported:unserializable-integrity-carrier' : `${unsupported ? 'unsupported:' : 'valid:'}${marker}`;
  } catch {
    return 'unsupported:unserializable-integrity-carrier';
  }
}

type IntegrityInspection = { unsupported: boolean; circular: boolean };

function inspectIntegrityValue(value: unknown, ancestors = new Set<object>()): IntegrityInspection {
  if (value === undefined || typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') return { unsupported: true, circular: false };
  if (typeof value === 'number' && !Number.isFinite(value)) return { unsupported: true, circular: false };
  if (value === null || typeof value !== 'object') return { unsupported: false, circular: false };
  if (ancestors.has(value)) return { unsupported: false, circular: true };
  const nextAncestors = new Set(ancestors);
  nextAncestors.add(value);
  try {
    for (const key of Object.keys(value)) {
      const nested = inspectIntegrityValue((value as Record<string, unknown>)[key], nextAncestors);
      if (nested.circular) return nested;
      if (nested.unsupported) return nested;
    }
  } catch {
    return { unsupported: true, circular: false };
  }
  return { unsupported: false, circular: false };
}

function integrityFor(comparison: Omit<DraftComparison, 'result'> | DraftComparison, visiting = new Set<object>()): CandidateDemoIntegrityResult {
  try {
    const marker = integrityMarker(comparison);
    const markerIsUnsupported = marker?.startsWith('unsupported:') ?? false;
    let result: CandidateDemoIntegrityResult;
    if (marker !== null) {
      const cached = integrityCache.get(comparison);
      if (cached?.marker === marker) result = cached.result;
      else {
        result = computeIntegrity(comparison);
        if (result.ok && markerIsUnsupported) result = { ok: false, code: 'snapshot-integrity-unavailable', reason: 'DraftComparison integrity marker contains an unsupported value.', expectedDigest: null, computedDigest: null };
        integrityCache.set(comparison, { marker, result });
      }
    } else {
      result = computeIntegrity(comparison);
      // Some path/context carriers are not part of verifyCandidateEvaluationInputs
      // directly. They still participate in the comparison's bound state, so an
      // unsupported value there must not leave a successful result uncached and
      // fail open through the canonical-context checks.
      if (result.ok) result = { ok: false, code: 'snapshot-integrity-unavailable', reason: 'DraftComparison integrity marker contains an unsupported value.', expectedDigest: null, computedDigest: null };
    }
    if (!result.ok || visiting.has(comparison)) return result;
    visiting.add(comparison);
    for (const draft of [comparison.drafts.A, comparison.drafts.B]) {
      for (const owner of draftOwners.get(draft) ?? []) {
        if (owner === comparison) continue;
        const shared = integrityFor(owner, visiting);
        if (!shared.ok) {
          visiting.delete(comparison);
          return shared;
        }
      }
    }
    visiting.delete(comparison);
    return result;
  } catch {
    return { ok: false, code: 'snapshot-integrity-unavailable', reason: 'DraftComparison integrity could not be evaluated safely.', expectedDigest: null, computedDigest: null };
  }
}

/** Complete integrity decision for every bound comparison carrier. */
export function draftComparisonIntegrity(comparison: DraftComparison): CandidateDemoIntegrityResult {
  return integrityFor(comparison);
}

function unavailableResult(comparison: DraftComparison, integrity: Extract<CandidateDemoIntegrityResult, { ok: false }>): DraftComparisonResult {
  return {
    status: 'notComparable',
    reason: integrity.code,
    reasons: [integrity.code],
    context: comparison.context,
    contextComparison: { status: 'notComparable', reasons: [integrity.code] },
    prefixA: prefixIdentity(comparison.drafts.A),
    prefixB: prefixIdentity(comparison.drafts.B),
    projectionA: null,
    projectionB: null,
    difference: null,
    provenance: 'candidate',
    verificationStatus: 'candidate',
    publicationStatus: 'not-publishable',
    caveat: 'Raw efficiency is not build suitability.',
  };
}

function withResult(comparison: Omit<DraftComparison, 'result'>): DraftComparison {
  const completed = { ...comparison } as Omit<DraftComparison, 'result'>;
  guardDraftPath(completed, completed.drafts.A);
  guardDraftPath(completed, completed.drafts.B);
  Object.defineProperty(completed, 'result', {
    configurable: false,
    enumerable: true,
    get: () => {
      const integrity = integrityFor(completed);
      const result = integrity.ok ? calculateResult(completed) : unavailableResult(completed as DraftComparison, integrity);
      return guardedResult(completed, result);
    },
  });
  return completed as DraftComparison;
}

export function createDraftComparison(input: DraftComparisonInput): DraftComparison {
  const role = input.role ?? input.champion.roles[0] ?? '';
  const { context, shared: sharedContext } = contextFor(input, role);
  const fallbackA = input.timelineA ?? input.itemIdsA ?? [];
  const fallbackB = input.timelineB ?? input.itemIdsB ?? [];
  const seedA = asSeed(input.draftA, fallbackA);
  const seedB = asSeed(input.draftB, fallbackB);
  const integrity = verifyCandidateEvaluationInputs({ champion: input.champion, items: input.items, goldValues: input.goldValues, goldValueStatuses: input.goldValueStatuses, context: sharedContext, identityContract: input.identityContract });
  const contextComparison = integrity.ok ? compareCanonicalContexts(context, suppliedContexts(input, sharedContext, seedA, seedB)) : { status: 'notComparable' as const, reasons: [integrity.code] };
  const canBuild = integrity.ok && contextComparison.status === 'comparable';
  const draftA = canBuild ? buildDraft('A', seedA, { ...input, role }, context) : unavailableDraft('A', seedA, { ...input, role }, context, integrity.ok ? 'context-mismatch' : integrity.code);
  const draftB = canBuild ? buildDraft('B', seedB, { ...input, role }, context) : unavailableDraft('B', seedB, { ...input, role }, context, integrity.ok ? 'context-mismatch' : integrity.code);
  const shared = {
    kind: 'DraftComparison' as const,
    selectedSide: input.selectedSide ?? 'A',
    context,
    contextComparison,
    champion: input.champion,
    role,
    items: [...input.items],
    goldValues: { ...(input.goldValues ?? {}) },
    goldValueStatuses: { ...(input.goldValueStatuses ?? {}) },
    drafts: { A: draftA, B: draftB },
    draftA,
    draftB,
    identityContract: input.identityContract,
  };
  return withResult(shared);
}

function fail(comparison: DraftComparison, code: string, reason: string, affectedEvent?: { index: number; itemId: string }): DraftEditFailure {
  return { ok: false, code, reason, comparison, ...(affectedEvent ? { affectedEvent } : {}) };
}

function editDraft(comparison: DraftComparison, side: DraftSide, operation: DraftEditOperation): DraftEditResult {
  if (comparison.contextComparison.status === 'notComparable') return fail(comparison, 'CONTEXT_MISMATCH', 'DraftComparison context mismatch; both drafts were preserved.');
  const integrity = integrityFor(comparison);
  if (!integrity.ok) return fail(comparison, integrity.code, integrity.reason);
  const current = comparison.drafts[side];
  let result: TimelineEditResult | ReturnType<typeof purchaseItem>;
  if (operation.type === 'add') result = purchaseItem(current.timeline, comparison.items, operation.itemId, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  else if (operation.type === 'remove') result = removeTimelineEvent(current.timeline, operation.index, comparison.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  else if (operation.type === 'replace') result = replaceTimelineEvent(current.timeline, operation.index, operation.itemId, comparison.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  else result = reorderTimeline(current.timeline, operation.fromIndex, operation.toIndex, comparison.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  if (!result.ok) return fail(comparison, result.code, result.reason, result.affectedEvent);
  const itemIds = result.state.events.map((event) => event.itemId);
  const nextSeed: DraftSeed = { itemIds, selectedPrefix: Math.min(current.selectedPrefix, itemIds.length), passiveState: current.passiveState };
  const nextDraft = buildDraft(side, nextSeed, comparison, comparison.context);
  const drafts = side === 'A' ? { A: nextDraft, B: comparison.drafts.B } : { A: comparison.drafts.A, B: nextDraft };
  return { ok: true, comparison: withResult({ ...comparison, drafts, draftA: drafts.A, draftB: drafts.B }) };
}

/** Insert a purchase immediately after a selected prefix and replay every downstream event transactionally. */
export function insertDraftPurchase(comparison: DraftComparison, side: DraftSide, prefix: number, itemId: string): DraftEditResult {
  if (comparison.contextComparison.status === 'notComparable') return fail(comparison, 'CONTEXT_MISMATCH', 'DraftComparison context mismatch; both drafts were preserved.');
  const integrity = integrityFor(comparison);
  if (!integrity.ok) return fail(comparison, integrity.code, integrity.reason);
  const current = comparison.drafts[side];
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > current.itemIds.length) return fail(comparison, 'INVALID_PREFIX', `Prefix ${prefix} is outside the canonical timeline.`, { index: prefix, itemId });
  const itemIds = [...current.itemIds];
  itemIds.splice(prefix, 0, itemId);
  const replay = replayPurchaseOrder(itemIds, comparison.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  if (!replay.ok) return fail(comparison, replay.code, replay.reason, replay.affectedEvent);
  const nextSeed: DraftSeed = { itemIds, selectedPrefix: prefix + 1, passiveState: current.passiveState };
  const nextDraft = buildDraft(side, nextSeed, comparison, comparison.context);
  const drafts = side === 'A' ? { A: nextDraft, B: comparison.drafts.B } : { A: comparison.drafts.A, B: nextDraft };
  return { ok: true, comparison: withResult({ ...comparison, drafts, draftA: drafts.A, draftB: drafts.B }) };
}

export function addDraftPurchase(comparison: DraftComparison, side: DraftSide, itemId: string): DraftEditResult {
  return editDraft(comparison, side, { type: 'add', itemId });
}
export function removeDraftPurchase(comparison: DraftComparison, side: DraftSide, index: number): DraftEditResult {
  return editDraft(comparison, side, { type: 'remove', index });
}
export function replaceDraftPurchase(comparison: DraftComparison, side: DraftSide, index: number, itemId: string): DraftEditResult {
  return editDraft(comparison, side, { type: 'replace', index, itemId });
}
export function reorderDraftPurchase(comparison: DraftComparison, side: DraftSide, fromIndex: number, toIndex: number): DraftEditResult {
  return editDraft(comparison, side, { type: 'reorder', fromIndex, toIndex });
}

export function selectDraftPrefix(comparison: DraftComparison, side: DraftSide, prefix: number): DraftComparison | DraftEditFailure {
  if (comparison.contextComparison.status === 'notComparable') return fail(comparison, 'CONTEXT_MISMATCH', 'DraftComparison context mismatch; both drafts were preserved.');
  const integrity = integrityFor(comparison);
  if (!integrity.ok) return fail(comparison, integrity.code, integrity.reason);
  const current = comparison.drafts[side];
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > current.itemIds.length) return fail(comparison, 'INVALID_PREFIX', `Prefix ${prefix} is outside the canonical timeline.`, { index: prefix, itemId: current.itemIds[prefix] ?? '' });
  const nextDraft = { ...current, selectedPrefix: prefix };
  const drafts = side === 'A' ? { A: nextDraft, B: comparison.drafts.B } : { A: comparison.drafts.A, B: nextDraft };
  return withResult({ ...comparison, drafts, draftA: drafts.A, draftB: drafts.B });
}

/** Change only the comparison UI side; canonical A/B timelines remain untouched. */
export function selectDraftSide(comparison: DraftComparison, side: DraftSide): DraftComparison | DraftEditFailure {
  if (comparison.contextComparison.status === 'notComparable') return fail(comparison, 'CONTEXT_MISMATCH', 'DraftComparison context mismatch; both drafts were preserved.');
  const integrity = integrityFor(comparison);
  if (!integrity.ok) return fail(comparison, integrity.code, integrity.reason);
  return withResult({ ...comparison, selectedSide: side });
}

export const purchaseDraftItem = addDraftPurchase;
export const editDraftComparison = selectDraftPrefix;
export const compareDraftComparison = (comparison: DraftComparison): DraftComparisonResult => {
  const integrity = integrityFor(comparison);
  return guardedResult(comparison, integrity.ok ? calculateResult(comparison) : unavailableResult(comparison, integrity));
};

export function draftTimeline(comparison: DraftComparison, side: DraftSide): readonly string[] {
  return comparison.drafts[side].itemIds;
}

export function emptyDraftComparisonInput(input: Omit<DraftComparisonInput, 'draftA' | 'draftB' | 'timelineA' | 'timelineB' | 'itemIdsA' | 'itemIdsB'>): DraftComparison {
  return createDraftComparison({ ...input, draftA: { itemIds: [] }, draftB: { itemIds: [] } });
}

export { createEmptyTimeline };
export type { TimelineReplayFailure };
