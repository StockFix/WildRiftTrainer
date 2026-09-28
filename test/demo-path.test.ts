import { describe, expect, it } from 'vitest';
import { passiveStateFor } from '../src/DemoApp';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { evaluateDemoPath } from '../src/demo-path';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, levelAtStep, validatePassiveCheckpoints } from '../src/demo-mechanics';
import { candidateGoldValueTable, candidateGoldValueCoverage } from '../src/data/demo-gold-values';
import { calculateChampionInnateStats } from '../src/demo-stats';
import { createEmptyTimeline, purchaseItem, reorderTimeline } from '../src/domain/timeline';

const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna')!;
const ids = candidateDemoDataset.items.filter((item) => !item.tags.includes('boots')).slice(0, 3).map((item) => item.id);

describe('final demo path model', () => {
  it('maps empty and extended purchase positions deterministically', () => {
    expect(levelAtStep(0)).toBeNull();
    expect([1, 2, 3, 4, 5, 6].map(levelAtStep)).toEqual([1, 6, 9, 12, 15, 15]);
    expect(levelAtStep(-1)).toBeNull();
  });

  it('keeps efficiency statuses honest when the verified table is absent', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 20 }] };
    const path = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, passive);
    expect(path.steps[0]).toMatchObject({ index: 1, level: 1, passiveStatus: 'supported', spend: expect.any(Number), cumulativeItemStats: expect.any(Object), cumulativeStats: expect.any(Object) });
    expect(Object.keys(path.steps[0].cumulativeItemStats).length).toBeGreaterThan(0);
    expect(path.steps[0].cumulativeStats.attackDamage).toBeGreaterThan(champion.baseStats.attackDamage);
    expect(path.steps[0].standalone.status).toBe('unavailable');
    expect(path.steps[0].marginal.status).toBe('unavailable');
    expect(path.steps[0].cumulative.status).toBe('unavailable');
    expect(path.steps[0].passiveStats.attackDamage).toBe(25);
  });

  it('separates all stat channels and recomputes candidate efficiency from normalized prices', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 20 }] };
    const path = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, passive, candidateGoldValueTable.values);
    const step = path.steps[0];
    expect(step.championInnateStats.attackDamage).toBe(champion.baseStats.attackDamage);
    expect(step.cumulativeItemStats.attackDamage).toBeGreaterThan(0);
    expect(step.passiveStats.attackDamage).toBe(25);
    expect(step.totalEffectiveStats.attackDamage).toBe(step.championInnateStats.attackDamage + step.cumulativeItemStats.attackDamage + step.passiveStats.attackDamage);
    expect(step.standalone.provenance).toBe('candidate');
    expect(step.standalone.breakdown.find((entry) => entry.stat === 'attackDamage')?.value).not.toBeNull();
    expect(step.standalone.breakdown.find((entry) => entry.stat === 'lifestealPercent')?.value).toBeNull();
    expect(step.standalone.status).toBe('partial');
    expect(step.marginal.statValue).toBe(step.standalone.statValue);
    expect(step.cumulative.statValue).toBe(step.standalone.statValue);
    expect(step.conditionalEffects.length).toBeGreaterThan(0);
    const coverage = candidateGoldValueCoverage(candidateDemoDataset.items);
    expect(coverage.byStat.lifestealPercent).toBe('unpriced');
  });

  it('filters every excluded candidate stat for standalone, marginal, and cumulative efficiency', () => {
    const wit = candidateDemoDataset.items.find((item) => item.name === "Wit's End");
    expect(wit).toBeDefined();
    const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));
    const excludedStats = Object.entries(candidateGoldValueTable.entries).filter(([, entry]) => entry.status === 'excluded').map(([stat]) => stat);
    expect(excludedStats.length).toBeGreaterThan(0);
    const values = candidateGoldValueTable.values as Record<string, number>;
    for (const stat of excludedStats) expect(values[stat]).toBeUndefined();
    const path = evaluateDemoPath(champion, [wit!.id], candidateDemoDataset.items, undefined, values, statuses);
    const step = path.steps[0];
    for (const result of [step.standalone, step.marginal, step.cumulative]) {
      expect(result.status).toBe('partial');
      expect(result.value).toBeNull();
      expect(result.breakdown.find((entry) => entry.stat === 'tenacityPercent')).toMatchObject({ status: 'excluded', goldPerPoint: null, value: null });
      expect(result.coverage.excluded).toBe(1);
    }
    expect(step.standalone.statValue).toBeGreaterThan(0);
    expect(step.standalone.statValue).toBeLessThan(wit!.cost);
  });

  it('keeps the linear growth seam replaceable and explicit', () => {
    const custom = calculateChampionInnateStats(champion, 6, (base, growth) => base + growth * 99);
    expect(custom.attackDamage).toBe(champion.baseStats.attackDamage + (champion.growthStats.attackDamage * 99));
    expect(champion.growthRules.attackDamage).toBe('linear');
  });

  it('keeps position checkpoints distinct through evaluation and reorder', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }] };
    const path = evaluateDemoPath(champion, ids, candidateDemoDataset.items, passive);
    expect(path.steps.map((step) => step.passiveStats.attackDamage)).toEqual([0, 25, 50]);
    expect(path.steps[0].passiveStatus).toBe('supported');
    let state = createEmptyTimeline();
    for (const id of ids) { const result = purchaseItem(state, candidateDemoDataset.items, id); expect(result.ok).toBe(true); if (result.ok) state = result.state; }
    const reordered = reorderTimeline(state, 0, 2, candidateDemoDataset.items);
    expect(evaluateDemoPath(champion, reordered.events.map((event) => event.itemId), candidateDemoDataset.items, passive).steps.map((step) => step.passiveStats.attackDamage)).toEqual([0, 25, 50]);
    const missing = evaluateDemoPath(champion, reordered.events.map((event) => event.itemId), candidateDemoDataset.items, { ...passive, checkpoints: [] }).steps[0];
    expect(missing.passiveStatus).toBe('missing-input');
    expect(missing.passiveStats).toEqual({});
  });

  it('replays reordered identities and recalculates position levels', () => {
    let state = createEmptyTimeline();
    for (const id of ids) { const result = purchaseItem(state, candidateDemoDataset.items, id); expect(result.ok).toBe(true); if (result.ok) state = result.state; }
    const reordered = reorderTimeline(state, 0, 2, candidateDemoDataset.items);
    expect(reordered.events.map((event) => event.itemId)).toEqual([ids[1], ids[2], ids[0]]);
    expect(reordered.inventory.map((entry) => entry.itemId).sort()).toEqual(state.inventory.map((entry) => entry.itemId).sort());
    const path = evaluateDemoPath(champion, ids, candidateDemoDataset.items);
    expect(path.steps.map((step) => step.level)).toEqual([1, 6, 9]);
    expect(path.steps.every((step) => Object.keys(step.cumulativeItemStats).length > 0 && Object.keys(step.cumulativeStats).length > 0)).toBe(true);
    expect(path.steps[1].cumulativeItemStats.attackDamage).toBeGreaterThanOrEqual(path.steps[0].cumulativeItemStats.attackDamage);
    expect(path.steps[1].cumulativeStats.attackDamage).toBeGreaterThan(path.steps[0].cumulativeStats.attackDamage);
  });

  it('restores explicit zero and missing checkpoints without reconstructing a final value', () => {
    expect(passiveStateFor(champion, 3, [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }]).checkpoints).toEqual([
      { afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 },
    ]);
    expect(passiveStateFor(champion, 3, []).checkpoints).toEqual([]);
  });

  it('fails closed for passive counters and preserves the Patch 7.3 contracts', () => {
    expect(calculateSennaSouls(20).criticalChancePercent).toBe(10);
    expect(calculateSennaSouls(20, 95)).toMatchObject({ rawCriticalChancePercent: 105, criticalChancePercent: 100, physicalVampPercent: 1.75 });
    expect(calculateThreshSouls(3)).toMatchObject({ bonusArmor: 6, bonusAbilityPower: 6, conditionalEffects: 'unavailable' });
    expect(calculateBardChimes().availability).toBe('unavailable');
    expect(validatePassiveCheckpoints([{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 1 }])).toBe(true);
    expect(validatePassiveCheckpoints([{ afterEventCount: 2, counterValue: 1 }, { afterEventCount: 2, counterValue: 2 }])).toBe(false);
    expect(validatePassiveCheckpoints([{ afterEventCount: 1, counterValue: -1 }])).toBe(false);
    expect(validatePassiveCheckpoints([{ afterEventCount: 1, counterValue: 2 }, { afterEventCount: 2, counterValue: 1 }])).toBe(false);
  });

  it('rejects mismatched passive semantics without emitting Senna deltas', () => {
    const mismatched = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'bard-chimes' as const, availability: 'unavailable' as const, evaluator: 'bard-chimes:unavailable:v1' as const, checkpoints: [] };
    const path = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, mismatched);
    expect(path.steps[0].passiveStatus).toBe('unavailable');
    expect(path.steps[0].passiveStats).toEqual({});
  });
});
