import { describe, expect, it } from 'vitest';
import {
  calculateItemEfficiency,
  compareEvaluationContexts,
  createEvaluationContext,
  deriveGoldValuesFromBaseItems,
  deriveGoldValuesFromBaseItemsDetailed,
  GoldValueDerivationConflictError,
  InvalidPurchasableCostError,
  RAW_EFFICIENCY_CALCULATION_VERSION,
  type EvaluationContext,
} from '../src/domain/calculations';
import { itemSchema, type Item } from '../src/domain/schemas';
import { createEmptyTimeline, purchaseItem } from '../src/domain/timeline';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { evaluateDemoPath } from '../src/demo-path';

const item = (id: string, cost: number, stats: Record<string, number>): Item => ({
  id,
  name: id,
  cost,
  stats,
  passives: [],
  actives: [],
  buildsFrom: [],
  buildsInto: [],
  tags: [],
  patchId: '7.3',
});

const contextInput = (championId = 'champion.senna', role = 'support', overrides: Partial<Omit<EvaluationContext, 'contextId' | 'goldTable' | 'excludedInputs'>> & { goldTable?: Partial<EvaluationContext['goldTable']>; excludedInputs?: string[] } = {}): Omit<EvaluationContext, 'contextId'> => ({
  mode: 'candidate-demo',
  datasetId: 'candidate-demo:patch-7.3:v2',
  patchId: '7.3',
  rulesVersion: 'candidate-completed-items-only-v2',
  calculationVersion: RAW_EFFICIENCY_CALCULATION_VERSION,
  verificationStatus: 'candidate',
  championId,
  role,
  ...overrides,
  goldTable: { identity: 'gold-table-7.3', artifact: 'operator/raw/stats_7_3.yml', revision: 'revision-7.3', hash: 'a'.repeat(64), ...overrides.goldTable },
  excludedInputs: overrides.excludedInputs ?? ['item.passives', 'observed-performance'],
});
const context = (championId = 'champion.senna', role = 'support', overrides: Parameters<typeof contextInput>[2] = {}) => createEvaluationContext(contextInput(championId, role, overrides));
const candidateValues: Record<string, number> = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
const candidateStatuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));

describe('candidate efficiency evaluation contract', () => {
  it('carries candidate context and point evidence for a complete result', () => {
    const result = calculateItemEfficiency(item('point', 1000, { attackDamage: 20 }), { attackDamage: 50 }, {}, {
      context: context(),
      goldValueEvidence: { attackDamage: { sourceName: 'Attack Damage', sourceStatus: 'candidate-table', derivationStatus: 'direct' } },
    });
    expect(result).toMatchObject({ status: 'complete', computationallyComplete: true, value: 100, percentage: 100, verificationStatus: 'candidate', publicationStatus: 'not-publishable' });
    expect(result.context).toMatchObject({ mode: 'candidate-demo', datasetId: 'candidate-demo:patch-7.3:v2', patchId: '7.3', championId: 'champion.senna', role: 'support' });
    expect(result.context.goldTable).toEqual({ identity: 'gold-table-7.3', artifact: 'operator/raw/stats_7_3.yml', revision: 'revision-7.3', hash: 'a'.repeat(64) });
    expect(result.breakdown[0].evidence).toMatchObject({ estimateKind: 'point', lowerBound: 50, upperBound: 50, sourceStatus: 'candidate-table', derivationStatus: 'direct', unresolvedInputs: [] });
  });

  it('detaches and freezes nested context inputs before calculating contextId', () => {
    const input = contextInput() as unknown as Omit<EvaluationContext, 'contextId'> & { goldTable: { hash: string }; excludedInputs: string[] };
    const created = createEvaluationContext(input);
    const originalId = created.contextId;

    input.goldTable.hash = 'b'.repeat(64);
    input.excludedInputs.push('nested-caller-mutation');

    expect(created.contextId).toBe(originalId);
    expect(created.goldTable.hash).toBe('a'.repeat(64));
    expect(created.excludedInputs).toEqual(['item.passives', 'observed-performance']);
    expect(Object.isFrozen(created)).toBe(true);
    expect(Object.isFrozen(created.goldTable)).toBe(true);
    expect(Object.isFrozen(created.excludedInputs)).toBe(true);
    expect(Reflect.set(created.goldTable as { hash: string }, 'hash', 'c'.repeat(64))).toBe(false);
    expect(created.goldTable.hash).toBe('a'.repeat(64));
  });

  it('carries candidate-derived point evidence separately from direct table evidence', () => {
    const result = calculateItemEfficiency(item('derived', 1000, { armorPenetration: 8 }), { armorPenetration: 125 / 6 }, { armorPenetration: 'derived-candidate' }, {
      context: context(),
      goldValueEvidence: { armorPenetration: { sourceName: 'Serrated Dirk', sourceStatus: 'candidate-derived', derivationStatus: 'derived-candidate', estimateKind: 'point', lowerBound: 125 / 6, upperBound: 125 / 6, derivation: { sourceItemName: 'Serrated Dirk' } } },
    });
    expect(result.status).toBe('complete');
    expect(result.coverage.derivedCandidate).toBe(1);
    expect(result.breakdown[0].evidence).toMatchObject({ estimateKind: 'point', sourceStatus: 'candidate-derived', derivationStatus: 'derived-candidate', sourceName: 'Serrated Dirk' });
  });

  it('attaches one exact context to every demo-path efficiency channel', () => {
    const champion = candidateDemoDataset.champions[0];
    const itemId = candidateDemoDataset.items[0].id;
    const path = evaluateDemoPath(champion, [itemId], candidateDemoDataset.items, undefined, candidateValues, candidateStatuses, { role: champion.roles[0] });
    const contexts = [path.steps[0].standalone, path.steps[0].marginal, path.steps[0].cumulative];
    expect(new Set(contexts.map((result) => result.contextId)).size).toBe(1);
    expect(contexts[0].context).toMatchObject({ mode: 'candidate-demo', datasetId: 'candidate-demo:patch-7.3:v2', patchId: '7.3', role: champion.roles[0], verificationStatus: 'candidate' });
    expect(contexts[0].context.excludedInputs).toContain('item.passives');
  });

  it('keeps multi-stat base items unresolved instead of assigning full cost per stat', () => {
    const result = deriveGoldValuesFromBaseItemsDetailed([item('multi', 1000, { attackDamage: 10, armor: 20 })]);
    expect(result.values).toEqual({});
    expect(result.unresolved).toEqual([{ itemId: 'multi', stats: ['attackDamage', 'armor'], reason: 'Multi-stat base item has no reviewed isolating equation.' }]);
    expect(deriveGoldValuesFromBaseItems([item('multi', 1000, { attackDamage: 10, armor: 20 })])).toEqual({});
  });

  it('types conflicting approved isolators rather than silently selecting one', () => {
    const result = deriveGoldValuesFromBaseItemsDetailed([item('one', 500, { attackDamage: 10 }), item('two', 600, { attackDamage: 10 })]);
    expect(result.values).toEqual({});
    expect(result.conflicts[0]).toMatchObject({ stat: 'attackDamage', values: [50, 60] });
    expect(() => deriveGoldValuesFromBaseItems([item('one', 500, { attackDamage: 10 }), item('two', 600, { attackDamage: 10 })])).toThrow(GoldValueDerivationConflictError);
  });

  it('rejects non-positive purchasable costs at schema, timeline, and calculation boundaries', () => {
    const invalid = item('invalid', 0, { attackDamage: 10 });
    expect(() => itemSchema.parse(invalid)).toThrow();
    expect(() => calculateItemEfficiency(invalid, { attackDamage: 50 })).toThrow(InvalidPurchasableCostError);
    expect(purchaseItem(createEmptyTimeline(), [invalid], invalid.id)).toMatchObject({ ok: false, code: 'INVALID_COST' });
  });

  it('makes zero-explicit-stat items computationally complete at zero and warns about excluded effects', () => {
    const result = calculateItemEfficiency(item('passive-only', 1000, {}), {});
    expect(result).toMatchObject({ status: 'complete', computationallyComplete: true, value: 0, percentage: 0, statValue: 0 });
    expect(result.warnings).toContain('effect/passive-not-evaluated');
  });

  it('keeps partial intervals self-contained in breakdown evidence', () => {
    const result = calculateItemEfficiency(item('partial', 900, { healAndShieldStrengthPercent: 4 }), {}, { healAndShieldStrengthPercent: 'partial' }, {
      context: context(),
      goldValueEvidence: { healAndShieldStrengthPercent: { sourceName: 'Forbidden Idol', sourceStatus: 'candidate-derived', derivationStatus: 'partial', estimateKind: 'interval', lowerBound: 0, upperBound: 66.6666666667, unresolvedInputs: ['manaRegenerationPercent'] } },
    });
    expect(result.status).toBe('partial');
    expect(result.breakdown[0]).toMatchObject({ status: 'partial', value: null, evidence: { estimateKind: 'interval', lowerBound: 0, upperBound: 66.6666666667, unresolvedInputs: ['manaRegenerationPercent'] } });
  });

  it('keeps excluded, unknown, and conflict states distinct and non-valued', () => {
    const result = calculateItemEfficiency(item('states', 1000, { attackDamage: 10, tenacityPercent: 10, magicPenetration: 10, maxMana: 10 }), { attackDamage: 50, tenacityPercent: 99, magicPenetration: 99, maxMana: 99 }, {
      attackDamage: 'priced', tenacityPercent: 'excluded', magicPenetration: 'unknown', maxMana: 'conflict',
    });
    expect(result.status).toBe('partial');
    expect(result.breakdown.map((entry) => [entry.stat, entry.status, entry.value])).toEqual([
      ['attackDamage', 'priced', 500], ['tenacityPercent', 'excluded', null], ['magicPenetration', 'unknown', null], ['maxMana', 'conflict', null],
    ]);
    expect(result.coverage).toMatchObject({ priced: 1, excluded: 1, unknown: 1, conflict: 1 });
  });

  it('returns typed notComparable for mismatched contexts', () => {
    const left = context();
    const right = context('champion.thresh', 'support');
    expect(compareEvaluationContexts(left, right)).toEqual({ status: 'notComparable', reasons: ['championId'] });
    const result = calculateItemEfficiency(item('mismatch', 500, { attackDamage: 10 }), { attackDamage: 50 }, {}, { context: left, expectedContext: right });
    expect(result).toMatchObject({ status: 'notComparable', computationalStatus: 'notComparable', value: null, percentage: null });
  });

  it.each([
    ['datasetId', { datasetId: 'other-dataset' }, 'support'],
    ['patchId', { patchId: '7.2' }, 'support'],
    ['rulesVersion', { rulesVersion: 'other-rules' }, 'support'],
    ['calculationVersion', { calculationVersion: 'other-calculation' }, 'support'],
    ['role', {}, 'mid'],
    ['gold-table identity', { goldTable: { identity: 'other-table' } }, 'support'],
    ['gold-table revision', { goldTable: { revision: 'other-revision' } }, 'support'],
    ['gold-table hash', { goldTable: { hash: 'b'.repeat(64) } }, 'support'],
  ])('reports %s mismatches as notComparable', (channel, overrides, role) => {
    const left = context();
    const right = context('champion.senna', role, overrides);
    const comparison = compareEvaluationContexts(left, right);
    expect(comparison.status).toBe('notComparable');
    expect(comparison.status === 'notComparable' ? comparison.reasons : []).toContain(channel.startsWith('gold-table') ? 'goldTable' : channel);
  });
});
