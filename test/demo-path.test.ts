import { describe, expect, it } from 'vitest';
import { passiveStateFor } from '../src/DemoApp';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { evaluateDemoPath } from '../src/demo-path';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, levelAtStep, validatePassiveCheckpoints } from '../src/demo-mechanics';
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
