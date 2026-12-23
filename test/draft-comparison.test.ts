import { describe, expect, it } from 'vitest';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { createCandidateDemoEvaluationContext } from '../src/demo-path';
import {
  addDraftPurchase,
  compareDraftComparison,
  createDraftComparison,
  insertDraftPurchase,
  removeDraftPurchase,
  reorderDraftPurchase,
  replaceDraftPurchase,
  selectDraftPrefix,
  type DraftComparison,
} from '../src/domain/draft-comparison';
import { createEvaluationContext } from '../src/domain/calculations';
import { createRawOptionExplorer, exploreRawOptions } from '../src/domain/raw-option-explorer';
import { createNonCandidateIdentityContract } from '../src/data/candidate-demo-integrity';

const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna')!;
const items = candidateDemoDataset.items;
const ids = items.filter((item) => !item.tags.includes('boots')).slice(0, 4).map((item) => item.id);
const values = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));

function comparison(a: readonly string[] = ids.slice(0, 2), b: readonly string[] = ids.slice(1, 3)): DraftComparison {
  const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
  return createDraftComparison({ champion, items, role: champion.roles[0], context, draftA: { itemIds: a }, draftB: { itemIds: b }, goldValues: values, goldValueStatuses: statuses });
}

function contextVariant(overrides: { datasetId?: string; patchId?: string; rulesVersion?: string; championId?: string | null; role?: string | null; calculationVersion?: string; goldTable?: Partial<ReturnType<typeof createCandidateDemoEvaluationContext>['goldTable']> }) {
  const base = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
  return createEvaluationContext({
    mode: base.mode,
    datasetId: overrides.datasetId ?? base.datasetId,
    patchId: overrides.patchId ?? base.patchId,
    rulesVersion: overrides.rulesVersion ?? base.rulesVersion,
    goldTable: { ...base.goldTable, ...overrides.goldTable },
    calculationVersion: overrides.calculationVersion ?? base.calculationVersion,
    verificationStatus: base.verificationStatus,
    championId: overrides.championId === undefined ? base.championId : overrides.championId,
    role: overrides.role === undefined ? base.role : overrides.role,
    excludedInputs: [...base.excludedInputs],
  });
}

describe('DraftComparison', () => {
  it('keeps canonical timelines and edits isolated between A and B', () => {
    const before = comparison();
    const result = addDraftPurchase(before, 'A', ids[3]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.comparison.draftA.itemIds).toEqual([...ids.slice(0, 2), ids[3]]);
    expect(result.comparison.draftB.itemIds).toEqual(ids.slice(1, 3));
    expect(before.draftA.itemIds).toEqual(ids.slice(0, 2));
    expect(before.draftB.itemIds).toEqual(ids.slice(1, 3));
    expect(result.comparison.draftA.timeline).not.toBe(before.draftA.timeline);
    expect(result.comparison.draftB).toBe(before.draftB);
  });

  it('fails closed for mismatched contexts and preserves both drafts', () => {
    const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const other = createEvaluationContext({
      mode: 'candidate-demo', datasetId: 'candidate-demo:patch-7.3:v2', patchId: '7.3', rulesVersion: 'candidate-completed-items-only-v2',
      goldTable: { identity: 'other', artifact: 'other', revision: 'other', hash: 'other' }, calculationVersion: 'raw-explicit-stat-efficiency:v2', verificationStatus: 'candidate', championId: champion.id, role: champion.roles[0], excludedInputs: [],
    });
    const draft = createDraftComparison({ champion, items, role: champion.roles[0], context, contextA: context, contextB: other, draftA: ids.slice(0, 1), draftB: ids.slice(1, 2), goldValues: values, goldValueStatuses: statuses });
    expect(draft.result.status).toBe('notComparable');
    expect(draft.result.reasons).toContain('context-mismatch');
    const beforeA = draft.draftA;
    const edit = addDraftPurchase(draft, 'B', ids[2]);
    expect(edit).toMatchObject({ ok: false, code: 'CONTEXT_MISMATCH', comparison: draft });
    expect(draft.draftA).toBe(beforeA);
  });

  it('marks unequal selected prefixes as not comparable with both identities', () => {
    const draft = comparison(ids.slice(0, 3), ids.slice(1, 4));
    const selected = selectDraftPrefix(draft, 'A', 1);
    expect('ok' in selected).toBe(false);
    const next = 'kind' in selected ? selected : selected.comparison;
    expect(next.result.status).toBe('notComparable');
    expect(next.result.reasons).toContain('prefixes-differ');
    expect(next.result.prefixA).toMatchObject({ index: 1, length: 3, label: 'Prefix 1 of 3' });
    expect(next.result.prefixB).toMatchObject({ index: 3, length: 3, label: 'Prefix 3 of 3' });
    expect(next.result.projectionA?.prefix).toBe(1);
    expect(next.result.projectionB?.prefix).toBe(3);
  });

  it('returns deterministic neutral differences for equal selected prefixes', () => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    expect(draft.result.status).toBe('comparable');
    expect(draft.result.difference).toMatchObject({
      spend: expect.any(Number),
      itemStats: expect.any(Object),
      totalEffectiveStats: expect.any(Object),
      efficiency: expect.objectContaining({ standalone: expect.any(Number) }),
    });
    expect(draft.result.caveat).toBe('Raw efficiency is not build suitability.');
  });

  it('revalidates public cached result and path projections after runtime context replacement', () => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    expect(draft.result.status).toBe('comparable');
    expect(draft.result.projectionA?.efficiency.standalone.value).toEqual(expect.any(Number));
    expect(draft.result.difference).not.toBeNull();
    expect(draft.drafts.A.path.steps).not.toHaveLength(0);
    const retainedPath = draft.drafts.A.path;
    const retainedStep = retainedPath.steps[0];

    const replacement = contextVariant({ datasetId: 'qa-runtime-replaced-dataset' });
    (draft as unknown as { context: typeof replacement }).context = replacement;

    const publicResult = draft.result;
    expect(publicResult).toMatchObject({
      status: 'notComparable',
      reason: 'snapshot-integrity-mismatch',
      projectionA: null,
      projectionB: null,
      difference: null,
    });
    expect(draft.drafts.A.path.steps).toEqual([]);
    expect(draft.drafts.B.path.steps).toEqual([]);
    expect(draft.draftA.path.steps).toEqual([]);
    expect(draft.draftB.path.steps).toEqual([]);
    expect(retainedPath.steps).toEqual([]);
    expect(retainedStep?.projection).toBeNull();
  // Complete candidate identity validation is repeated across retained read surfaces.
  }, 30_000);

  it('fails closed for retained result, projection, and difference references after context replacement', () => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    const retainedResult = draft.result;
    const retainedProjection = retainedResult.projectionA!;
    const retainedDifference = retainedResult.difference!;
    expect(retainedProjection.efficiency.standalone.value).toEqual(expect.any(Number));
    expect(retainedDifference.spend).toEqual(expect.any(Number));

    (draft as unknown as { context: ReturnType<typeof contextVariant> }).context = contextVariant({ datasetId: 'qa-runtime-replaced-dataset' });

    expect(retainedResult).toMatchObject({ status: 'notComparable', reason: 'snapshot-integrity-mismatch', projectionA: null, projectionB: null, difference: null });
    expect(retainedProjection.spend).toBeNull();
    expect(retainedProjection.efficiency.standalone.value).toBeNull();
    expect(retainedProjection.itemStats).toEqual({});
    expect(retainedDifference.spend).toBeNull();
    expect(retainedDifference.efficiency.standalone).toBeNull();
    expect(retainedDifference.itemStats).toEqual({});
  // Complete candidate identity validation is repeated across retained read surfaces.
  }, 30_000);

  it('does not let a valid derived comparison rebind a shared draft path owner', () => {
    const original = comparison(ids.slice(0, 2), ids.slice(1, 3));
    const retainedPath = original.draftB.path;
    const retainedStep = retainedPath.steps[1];
    const derived = selectDraftPrefix(original, 'A', 2);
    expect('ok' in derived).toBe(false);
    if ('ok' in derived) return;
    expect(derived.draftB).toBe(original.draftB);
    expect(derived.result.status).toBe('comparable');
    expect(derived.draftB.path.steps).toHaveLength(2);

    (original as unknown as { context: ReturnType<typeof contextVariant> }).context = contextVariant({ datasetId: 'qa-runtime-replaced-dataset' });

    expect(original.draftB.path.steps).toEqual([]);
    expect(retainedPath.steps).toEqual([]);
    expect(retainedStep?.projection).toBeNull();
    expect(derived.draftB.path.steps).toEqual([]);
    expect(derived.result).toMatchObject({ status: 'notComparable', reason: 'snapshot-integrity-mismatch', projectionA: null, projectionB: null, difference: null });
  });

  it.each(['goldValues', 'goldValueStatuses'] as const)('does not reuse a valid integrity result after an extra undefined %s key', (mapName) => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    const retainedPath = draft.draftA.path;
    const retainedStep = retainedPath.steps[0];
    const explorer = createRawOptionExplorer(draft, 'A', 0, draft.context);
    expect(draft.result).toMatchObject({ status: 'comparable', difference: expect.any(Object) });
    expect(exploreRawOptions(draft, 'A', 0).options.length).toBeGreaterThan(0);
    expect(retainedPath.steps.length).toBeGreaterThan(0);

    (draft[mapName] as Record<string, unknown>)['qa.extra.undefined'] = undefined;

    expect(draft.result).toMatchObject({
      status: 'notComparable',
      reason: 'snapshot-integrity-mismatch',
      projectionA: null,
      projectionB: null,
      difference: null,
    });
    expect(compareDraftComparison(draft)).toMatchObject({
      status: 'notComparable',
      reason: 'snapshot-integrity-mismatch',
      projectionA: null,
      projectionB: null,
      difference: null,
    });
    expect(draft.draftA.path.steps).toEqual([]);
    expect(draft.draftB.path.steps).toEqual([]);
    expect(retainedPath.steps).toEqual([]);
    expect(retainedStep?.projection).toBeNull();

    const before = {
      comparison: draft,
      draftA: draft.draftA,
      draftB: draft.draftB,
      comparisonBytes: JSON.stringify(draft),
      draftABytes: JSON.stringify(draft.draftA),
      draftBBytes: JSON.stringify(draft.draftB),
    };
    const attempts = [
      () => addDraftPurchase(draft, 'A', ids[3]),
      () => removeDraftPurchase(draft, 'A', 0),
      () => replaceDraftPurchase(draft, 'A', 0, ids[3]),
      () => reorderDraftPurchase(draft, 'A', 0, 1),
      () => insertDraftPurchase(draft, 'A', 0, ids[3]),
      () => selectDraftPrefix(draft, 'A', 0),
    ];
    for (const attempt of attempts) {
      let result: ReturnType<typeof addDraftPurchase> | ReturnType<typeof selectDraftPrefix> | undefined;
      expect(() => { result = attempt(); }).not.toThrow();
      expect(result!).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch', comparison: draft });
      expect((result as { comparison: DraftComparison }).comparison).toBe(before.comparison);
      expect(draft.draftA).toBe(before.draftA);
      expect(draft.draftB).toBe(before.draftB);
    }
    expect(JSON.stringify(draft)).toBe(before.comparisonBytes);
    expect(JSON.stringify(draft.draftA)).toBe(before.draftABytes);
    expect(JSON.stringify(draft.draftB)).toBe(before.draftBBytes);

    expect(exploreRawOptions(draft, 'A', 0)).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-mismatch', options: [] });
    expect(explorer.explore()).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-mismatch', options: [] });
    expect(explorer.list()).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-mismatch', options: [] });
    expect(explorer.add(ids[3])).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch', comparison: draft });
  }, 30_000);

  it.each(['item', 'champion', 'context'] as const)('fails closed after cached nested undefined tampering in the %s carrier', (carrier) => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    const retainedResult = draft.result;
    const retainedProjection = retainedResult.projectionA!;
    const retainedDifference = retainedResult.difference!;
    const retainedPath = draft.draftA.path;
    const retainedStep = retainedPath.steps[0];
    const explorer = createRawOptionExplorer(draft, 'A', 0, draft.context);
    expect(retainedProjection.efficiency.standalone.value).toEqual(expect.any(Number));
    expect(retainedDifference.spend).toEqual(expect.any(Number));
    expect(explorer.explore().status).toBe('available');

    if (carrier === 'item') {
      const mutableItems = draft.items as unknown as Array<Record<string, unknown>>;
      mutableItems[0] = { ...mutableItems[0], qaExtraUndefined: undefined };
    } else if (carrier === 'champion') {
      Object.defineProperty(draft, 'champion', {
        configurable: true,
        value: { ...draft.champion, baseStats: { ...draft.champion.baseStats, qaExtraUndefined: undefined } },
      });
    } else {
      Object.defineProperty(draft, 'context', {
        configurable: true,
        value: { ...draft.context, goldTable: { ...draft.context.goldTable, qaExtraUndefined: undefined } },
      });
    }

    const before = {
      comparison: draft,
      draftA: draft.draftA,
      draftB: draft.draftB,
      comparisonBytes: JSON.stringify(draft),
      draftABytes: JSON.stringify(draft.draftA),
      draftBBytes: JSON.stringify(draft.draftB),
    };
    expect(draft.result).toMatchObject({ status: 'notComparable', projectionA: null, projectionB: null, difference: null });
    expect(compareDraftComparison(draft)).toMatchObject({ status: 'notComparable', projectionA: null, projectionB: null, difference: null });
    expect(draft.draftA.path.steps).toEqual([]);
    expect(retainedPath.steps).toEqual([]);
    expect(retainedStep?.projection).toBeNull();
    expect(retainedResult).toMatchObject({ status: 'notComparable', projectionA: null, projectionB: null, difference: null });
    expect(retainedProjection.spend).toBeNull();
    expect(retainedProjection.efficiency.standalone.value).toBeNull();
    expect(retainedDifference.spend).toBeNull();

    const attempts = [
      () => addDraftPurchase(draft, 'A', ids[3]),
      () => removeDraftPurchase(draft, 'A', 0),
      () => replaceDraftPurchase(draft, 'A', 0, ids[3]),
      () => reorderDraftPurchase(draft, 'A', 0, 1),
      () => insertDraftPurchase(draft, 'A', 0, ids[3]),
      () => selectDraftPrefix(draft, 'A', 0),
    ];
    for (const attempt of attempts) {
      let result: ReturnType<typeof addDraftPurchase> | ReturnType<typeof selectDraftPrefix> | undefined;
      expect(() => { result = attempt(); }).not.toThrow();
      expect(result).toMatchObject({ ok: false, comparison: draft });
      expect(['snapshot-integrity-mismatch', 'snapshot-integrity-unavailable']).toContain((result as { code: string }).code);
      expect((result as { comparison: DraftComparison }).comparison).toBe(before.comparison);
      expect(draft.draftA).toBe(before.draftA);
      expect(draft.draftB).toBe(before.draftB);
      expect(JSON.stringify(draft)).toBe(before.comparisonBytes);
      expect(JSON.stringify(draft.draftA)).toBe(before.draftABytes);
      expect(JSON.stringify(draft.draftB)).toBe(before.draftBBytes);
    }

    expect(exploreRawOptions(draft, 'A', 0)).toMatchObject({ status: 'unavailable', options: [] });
    expect(explorer.explore()).toMatchObject({ status: 'unavailable', options: [] });
    expect(explorer.list()).toMatchObject({ status: 'unavailable', options: [] });
    expect(explorer.add(ids[3])).toMatchObject({ ok: false, comparison: draft });
  }, 30_000);

  it.each([
    ['undefined', (): unknown => undefined],
    ['NaN', (): unknown => Number.NaN],
    ['+Infinity', (): unknown => Number.POSITIVE_INFINITY],
    ['-Infinity', (): unknown => Number.NEGATIVE_INFINITY],
    ['function', (): unknown => function qaUnsupported() {}],
    ['bigint', (): unknown => 1n],
    ['symbol', (): unknown => Symbol('qa')],
  ] as const)('fails closed across retained explorer surfaces for nested identity-contract %s', (_name, makeValue) => {
    const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const identityContract = createNonCandidateIdentityContract({ champion, items, goldValues: values, goldValueStatuses: statuses, context });
    const draft = createDraftComparison({ champion, items, role: champion.roles[0], context, draftA: { itemIds: ids.slice(0, 2) }, draftB: { itemIds: ids.slice(1, 3) }, goldValues: values, goldValueStatuses: statuses, identityContract });
    const explorer = createRawOptionExplorer(draft, 'A', 1, draft.context);
    expect(draft.result.status).toBe('comparable');
    expect(explorer.explore().status).toBe('available');
    const beforeA = draft.draftA;
    const beforeB = draft.draftB;
    Object.defineProperty(draft, 'identityContract', { configurable: true, value: { ...identityContract, qaNested: { value: makeValue() } } });

    for (const result of [
      addDraftPurchase(draft, 'A', ids[3]),
      removeDraftPurchase(draft, 'A', 0),
      replaceDraftPurchase(draft, 'A', 0, ids[3]),
      reorderDraftPurchase(draft, 'A', 0, 1),
      insertDraftPurchase(draft, 'A', 0, ids[3]),
      selectDraftPrefix(draft, 'A', 0),
    ]) expect(result).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable', comparison: draft });

    for (const result of [exploreRawOptions(draft, 'A', 1), explorer.explore(), explorer.list()]) {
      expect(result).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-unavailable', options: [], legalOptions: [], candidates: [] });
      expect(result.options.some((option) => typeof option.rawEfficiency === 'number')).toBe(false);
    }
    expect(explorer.add(ids[3])).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable', comparison: draft });
    expect(draft.draftA).toBe(beforeA);
    expect(draft.draftB).toBe(beforeB);
  }, 30_000);

  it.each(['comparison', 'path'] as const)('does not throw for cyclic %s context carriers', (carrier) => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    const explorer = createRawOptionExplorer(draft, 'A', 1, draft.context);
    void draft.result;
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    const replacement = { ...draft.context, goldTable: { ...draft.context.goldTable, qaNested: cycle } };
    if (carrier === 'comparison') Object.defineProperty(draft, 'context', { configurable: true, value: replacement });
    else Object.defineProperty(draft.draftA.path, 'context', { configurable: true, value: replacement });

    const attempts = [
      () => draft.result,
      () => compareDraftComparison(draft),
      () => exploreRawOptions(draft, 'A', 1),
      () => explorer.explore(),
      () => explorer.list(),
      () => explorer.add(ids[3]),
      () => addDraftPurchase(draft, 'A', ids[3]),
      () => removeDraftPurchase(draft, 'A', 0),
      () => replaceDraftPurchase(draft, 'A', 0, ids[3]),
      () => reorderDraftPurchase(draft, 'A', 0, 1),
      () => insertDraftPurchase(draft, 'A', 0, ids[3]),
      () => selectDraftPrefix(draft, 'A', 0),
    ];
    for (const attempt of attempts) {
      let value: unknown;
      expect(() => { value = attempt(); }).not.toThrow();
      if (value && typeof value === 'object' && 'status' in value) {
        expect(['notComparable', 'unavailable']).toContain(value.status);
        if (value.status === 'unavailable') expect(value).toMatchObject({ reason: 'snapshot-integrity-unavailable', options: [] });
        else expect(value).toMatchObject({ reason: 'snapshot-integrity-unavailable' });
      }
      if (value && typeof value === 'object' && 'ok' in value) expect(value).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable' });
    }
  }, 30_000);

  it('preserves the canonical A draft on an invalid replacement', () => {
    const draft = comparison(ids.slice(0, 2), ids.slice(1, 3));
    const beforeA = draft.draftA;
    const beforeBytes = JSON.stringify(draft.draftA.timeline);
    const result = replaceDraftPurchase(draft, 'A', 0, ids[1]);
    expect(result).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM' });
    if (result.ok) return;
    expect(result.comparison).toBe(draft);
    expect(result.comparison.draftA).toBe(beforeA);
    expect(JSON.stringify(result.comparison.draftA.timeline)).toBe(beforeBytes);
    expect(draft.draftB.itemIds).toEqual(ids.slice(1, 3));
  });

  it('validates an identical wrong shared context against the canonical context', () => {
    const wrongGoldTable = contextVariant({ goldTable: { identity: 'wrong-gold-table', revision: 'wrong-revision', hash: 'z'.repeat(64) } });
    const draft = createDraftComparison({ champion, items, role: champion.roles[0], context: wrongGoldTable, contextA: wrongGoldTable, contextB: wrongGoldTable, draftA: ids.slice(0, 1), draftB: ids.slice(1, 2), goldValues: values, goldValueStatuses: statuses });

    expect(draft.contextComparison).toEqual({ status: 'notComparable', reasons: ['goldTable.identity', 'goldTable.revision', 'goldTable.hash'] });
    expect(draft.result.status).toBe('notComparable');
    expect(draft.result.difference).toBeNull();
  });

  it('aggregates every shared canonical context mismatch instead of comparing wrong sides to each other', () => {
    const wrong = contextVariant({ datasetId: 'wrong-dataset', patchId: 'wrong-patch', rulesVersion: 'wrong-rules', championId: 'champion.thresh', role: 'mid', calculationVersion: 'wrong-calculation' });
    const draft = createDraftComparison({ champion, items, role: champion.roles[0], context: wrong, contextA: wrong, contextB: wrong, draftA: ids.slice(0, 1), draftB: ids.slice(1, 2), goldValues: values, goldValueStatuses: statuses });

    expect(draft.result.status).toBe('notComparable');
    expect(draft.result.difference).toBeNull();
    expect(draft.result.reasons).toEqual(expect.arrayContaining(['context-mismatch', 'datasetId', 'patchId', 'rulesVersion', 'championId', 'role', 'calculationVersion']));
  });

  it('aggregates one-sided mismatches and rejects every mutation without changing references or bytes', () => {
    const canonical = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const wrong = contextVariant({ role: 'mid' });
    const draft = createDraftComparison({ champion, items, role: champion.roles[0], context: canonical, contextA: wrong, contextB: canonical, draftA: ids.slice(0, 2), draftB: ids.slice(1, 3), goldValues: values, goldValueStatuses: statuses });
    const before = { comparison: draft, draftA: draft.draftA, draftB: draft.draftB, bytesA: JSON.stringify(draft.draftA), bytesB: JSON.stringify(draft.draftB) };
    const attempts = [
      addDraftPurchase(draft, 'A', ids[3]),
      removeDraftPurchase(draft, 'A', 0),
      replaceDraftPurchase(draft, 'A', 0, ids[3]),
      reorderDraftPurchase(draft, 'A', 0, 1),
    ];

    for (const result of attempts) {
      expect(result).toMatchObject({ ok: false, code: 'CONTEXT_MISMATCH', comparison: draft });
      if (result.ok) continue;
      expect(result.comparison).toBe(before.comparison);
      expect(result.comparison.draftA).toBe(before.draftA);
      expect(result.comparison.draftB).toBe(before.draftB);
      expect(JSON.stringify(result.comparison.draftA)).toBe(before.bytesA);
      expect(JSON.stringify(result.comparison.draftB)).toBe(before.bytesB);
    }

    const prefixResult = selectDraftPrefix(draft, 'A', 0);
    expect('kind' in prefixResult).toBe(false);
    if ('kind' in prefixResult) return;
    expect(prefixResult).toMatchObject({ ok: false, code: 'CONTEXT_MISMATCH', comparison: draft });
    expect(prefixResult.comparison).toBe(before.comparison);
    expect(prefixResult.comparison.draftA).toBe(before.draftA);
    expect(prefixResult.comparison.draftB).toBe(before.draftB);
    expect(JSON.stringify(prefixResult.comparison.draftA)).toBe(before.bytesA);
    expect(JSON.stringify(prefixResult.comparison.draftB)).toBe(before.bytesB);
  });

  it.each(['A', 'B'] as const)('does not let canonical side context mask a conflicting DraftSeed.context on side %s', (wrongSide) => {
    const canonical = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const wrong = contextVariant({ role: 'mid' });
    const draft = createDraftComparison({
      champion,
      items,
      role: champion.roles[0],
      context: canonical,
      contextA: canonical,
      contextB: canonical,
      draftA: { itemIds: ids.slice(0, 2), ...(wrongSide === 'A' ? { context: wrong } : {}) },
      draftB: { itemIds: ids.slice(1, 3), ...(wrongSide === 'B' ? { context: wrong } : {}) },
      goldValues: values,
      goldValueStatuses: statuses,
    });
    const before = {
      comparison: draft,
      draftA: draft.draftA,
      draftB: draft.draftB,
      bytesA: JSON.stringify(draft.draftA),
      bytesB: JSON.stringify(draft.draftB),
    };

    expect(draft.contextComparison).toEqual({ status: 'notComparable', reasons: ['role'] });
    expect(draft.result.status).toBe('notComparable');
    expect(draft.result.difference).toBeNull();

    const attempts = [
      addDraftPurchase(draft, wrongSide, ids[3]),
      removeDraftPurchase(draft, wrongSide, 0),
      replaceDraftPurchase(draft, wrongSide, 0, ids[3]),
      reorderDraftPurchase(draft, wrongSide, 0, 1),
    ];
    for (const result of attempts) {
      expect(result).toMatchObject({ ok: false, code: 'CONTEXT_MISMATCH', comparison: draft });
      if (result.ok) continue;
      expect(result.comparison).toBe(before.comparison);
      expect(result.comparison.draftA).toBe(before.draftA);
      expect(result.comparison.draftB).toBe(before.draftB);
      expect(JSON.stringify(result.comparison.draftA)).toBe(before.bytesA);
      expect(JSON.stringify(result.comparison.draftB)).toBe(before.bytesB);
    }

    const prefixResult = selectDraftPrefix(draft, wrongSide, 0);
    expect('kind' in prefixResult).toBe(false);
    if ('kind' in prefixResult) return;
    expect(prefixResult).toMatchObject({ ok: false, code: 'CONTEXT_MISMATCH', comparison: draft });
    expect(prefixResult.comparison).toBe(before.comparison);
    expect(prefixResult.comparison.draftA).toBe(before.draftA);
    expect(prefixResult.comparison.draftB).toBe(before.draftB);
    expect(JSON.stringify(prefixResult.comparison.draftA)).toBe(before.bytesA);
    expect(JSON.stringify(prefixResult.comparison.draftB)).toBe(before.bytesB);
  });
});
