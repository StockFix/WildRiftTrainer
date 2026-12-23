import { describe, expect, it } from 'vitest';
import { passiveStateFor } from '../src/DemoApp';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { calculateWholeBuildEfficiency, comparePathOrders, compareWholeBuildOrders, createCandidateDemoEvaluationContext, evaluateDemoPath, replayDemoPath } from '../src/demo-path';
import { createEvaluationContext } from '../src/domain/calculations';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, defaultSennaCheckpointAt, levelAtStep, materializeSennaCheckpoints, updatePassiveCheckpoint, validatePassiveCheckpoints } from '../src/demo-mechanics';
import { candidateGoldValueTable, candidateGoldValueCoverage } from '../src/data/demo-gold-values';
import { calculateChampionInnateStats, WILD_RIFT_CHAMPION_DATA_SOURCE, WILD_RIFT_GROWTH_FORMULA_SOURCE } from '../src/demo-stats';
import { createEmptyTimeline, purchaseItem, reorderTimeline } from '../src/domain/timeline';

const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna')!;
const ids = candidateDemoDataset.items.filter((item) => !item.tags.includes('boots')).slice(0, 3).map((item) => item.id);
const values: Record<string, number> = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));

describe('final demo path model', () => {
  it('maps empty and extended purchase positions deterministically', () => {
    expect(levelAtStep(0)).toBeNull();
    expect([1, 2, 3, 4, 5, 6].map(levelAtStep)).toEqual([1, 3, 6, 9, 12, 15]);
    expect(levelAtStep(-1)).toBeNull();
  });

  it('fails closed when the verified candidate table is absent', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 20 }] };
    expect(replayDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, passive, {}, {}, { role: champion.roles[0] })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
  });

  it('separates all stat channels and recomputes candidate efficiency from normalized prices', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 20 }] };
    const path = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, passive, values, statuses);
    const step = path.steps[0];
    expect(step.championInnateStats.attackDamage).toBe(champion.baseStats.attackDamage);
    expect(step.cumulativeItemStats.attackDamage).toBeGreaterThan(0);
    expect(step.passiveStats.attackDamage).toBe(25);
    expect(step.totalEffectiveStats.attackDamage).toBe(step.championInnateStats.attackDamage + step.cumulativeItemStats.attackDamage + step.passiveStats.attackDamage);
    expect(step.standalone.provenance).toBe('candidate');
    expect(step.standalone.breakdown.find((entry) => entry.stat === 'attackDamage')?.value).not.toBeNull();
    expect(step.standalone.breakdown.find((entry) => entry.stat === 'lifestealPercent')?.status).toBe('derived-candidate');
    expect(step.standalone.status).toBe('complete');
    expect(step.marginal.statValue).toBe(step.standalone.statValue);
    expect(step.cumulative.statValue).toBe(step.standalone.statValue);
    expect(step.conditionalEffects.length).toBeGreaterThan(0);
    const coverage = candidateGoldValueCoverage(candidateDemoDataset.items);
    expect(coverage.byStat.lifestealPercent).toBe('derived-candidate');
  });

  it('filters every excluded or conflicted candidate stat for standalone, marginal, and cumulative efficiency', () => {
    const wit = candidateDemoDataset.items.find((item) => item.name === "Wit's End");
    expect(wit).toBeDefined();
    const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));
    const excludedStats = Object.entries(candidateGoldValueTable.entries).filter(([, entry]) => entry.status === 'excluded').map(([stat]) => stat);
    expect(excludedStats.length).toBeGreaterThan(0);
    for (const stat of excludedStats) expect(values[stat]).toBeUndefined();
    const path = evaluateDemoPath(champion, [wit!.id], candidateDemoDataset.items, undefined, values, statuses);
    const step = path.steps[0];
    for (const result of [step.standalone, step.marginal, step.cumulative]) {
      expect(result.status).toBe('partial');
      expect(result.value).toBeNull();
      expect(result.breakdown.find((entry) => entry.stat === 'tenacityPercent')).toMatchObject({ status: 'conflict', goldPerPoint: null, value: null });
      expect(result.coverage.conflict).toBe(1);
    }
    expect(step.standalone.statValue).toBeGreaterThan(0);
    expect(step.standalone.statValue).toBeLessThan(wit!.cost);
  });

  it('reports candidate-derived coverage separately from publication-priced coverage', () => {
    const itemWithDerivedValue = candidateDemoDataset.items.find((item) => item.stats.maxMana !== undefined);
    expect(itemWithDerivedValue).toBeDefined();
    const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));
    const values = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
    const result = evaluateDemoPath(champion, [itemWithDerivedValue!.id], candidateDemoDataset.items, undefined, values, statuses).steps[0].standalone;
    expect(result.coverage.conflict).toBeGreaterThan(0);
    expect(result.breakdown.find((entry) => entry.stat === 'maxMana')).toMatchObject({ status: 'conflict', value: null });
  });

  it('applies the reviewed candidate formula while retaining an explicit no-growth seam', () => {
    const custom = calculateChampionInnateStats(champion, 6, (base, growth) => base + growth * 99);
    expect(custom.attackDamage).toBe(champion.baseStats.attackDamage + (champion.growthStats.attackDamage * 99));
    expect(champion.growthRules.attackDamage).toBe('unknown');
    const levels = [1, 3, 6].map((level) => calculateChampionInnateStats(champion, level));
    expect(levels[0].health).toBe(champion.baseStats.health);
    expect(levels[1].health).toBeGreaterThan(levels[0].health);
    expect(levels[2].health).toBeGreaterThan(levels[1].health);
    expect(levels[1].armor % 1).not.toBe(0);
    expect(levels[2].armor).toBeGreaterThan(levels[1].armor);
    expect(levels[2].attackSpeed).toBeGreaterThan(levels[1].attackSpeed);
    expect(WILD_RIFT_GROWTH_FORMULA_SOURCE).toContain('Champion_statistic');
    expect(WILD_RIFT_CHAMPION_DATA_SOURCE).toContain('ChampionDataWR');
    expect(calculateChampionInnateStats(champion, 6, (base) => base).health).toBe(champion.baseStats.health);
  });

  it('keeps the Forbidden Idol interval visible but out of all efficiency totals', () => {
    const forbiddenIdol = candidateDemoDataset.items.find((item) => item.stats.healAndShieldStrengthPercent !== undefined);
    expect(forbiddenIdol).toBeDefined();
    const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));
    const path = evaluateDemoPath(champion, [forbiddenIdol!.id], candidateDemoDataset.items, undefined, values, statuses);
    for (const result of [path.steps[0].standalone, path.steps[0].marginal, path.steps[0].cumulative]) {
      expect(result.status).toBe('partial');
      expect(result.value).toBeNull();
      expect(result.coverage.partial).toBe(1);
      expect(result.breakdown.find((entry) => entry.stat === 'healAndShieldStrengthPercent')).toMatchObject({ status: 'partial', estimateKind: 'interval', goldPerPoint: null, value: null });
      expect(result.statValue).toBeLessThan(forbiddenIdol!.cost);
    }
  });

  it('keeps position checkpoints distinct through evaluation and reorder', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }] };
    const path = evaluateDemoPath(champion, ids, candidateDemoDataset.items, passive, values, statuses);
    expect(path.steps.map((step) => step.passiveStats.attackDamage)).toEqual([0, 25, 50]);
    expect(path.steps[0].passiveStatus).toBe('supported');
    let state = createEmptyTimeline();
    for (const id of ids) { const result = purchaseItem(state, candidateDemoDataset.items, id); expect(result.ok).toBe(true); if (result.ok) state = result.state; }
    const reordered = reorderTimeline(state, 0, 2, candidateDemoDataset.items);
    expect(evaluateDemoPath(champion, reordered.events.map((event) => event.itemId), candidateDemoDataset.items, passive, values, statuses).steps.map((step) => step.passiveStats.attackDamage)).toEqual([0, 25, 50]);
    const missing = evaluateDemoPath(champion, reordered.events.map((event) => event.itemId), candidateDemoDataset.items, { ...passive, checkpoints: [] }, values, statuses).steps[0];
    expect(missing.passiveStatus).toBe('missing-input');
    expect(missing.passiveStats).toEqual({});
  });

  it('replays reordered identities and recalculates position levels', () => {
    let state = createEmptyTimeline();
    for (const id of ids) { const result = purchaseItem(state, candidateDemoDataset.items, id); expect(result.ok).toBe(true); if (result.ok) state = result.state; }
    const reordered = reorderTimeline(state, 0, 2, candidateDemoDataset.items);
    expect(reordered.events.map((event) => event.itemId)).toEqual([ids[1], ids[2], ids[0]]);
    expect(reordered.inventory.map((entry) => entry.itemId).sort()).toEqual(state.inventory.map((entry) => entry.itemId).sort());
    const path = evaluateDemoPath(champion, ids, candidateDemoDataset.items, undefined, values, statuses);
    expect(path.steps.map((step) => step.level)).toEqual([1, 3, 6]);
    expect(path.steps.every((step) => Object.keys(step.cumulativeItemStats).length > 0 && Object.keys(step.cumulativeStats).length > 0)).toBe(true);
    expect(path.steps[1].cumulativeItemStats.attackDamage).toBeGreaterThanOrEqual(path.steps[0].cumulativeItemStats.attackDamage);
    expect(path.steps[1].cumulativeStats.attackDamage).toBeGreaterThan(path.steps[0].cumulativeStats.attackDamage);
    const reorderedPath = evaluateDemoPath(champion, reordered.events.map((event) => event.itemId), candidateDemoDataset.items, undefined, values, statuses);
    expect(reorderedPath.steps[2].itemId).toBe(ids[0]);
    expect((reorderedPath.steps[2].totalEffectiveStats.health - (reorderedPath.steps[2].cumulativeItemStats.health ?? 0))).toBeGreaterThan(path.steps[0].totalEffectiveStats.health - (path.steps[0].cumulativeItemStats.health ?? 0));
  });

  it('restores explicit zero and missing checkpoints without reconstructing a final value', () => {
    expect(passiveStateFor(champion, 3, [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }]).checkpoints).toEqual([
      { afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 },
    ]);
    expect(passiveStateFor(champion, 3, []).checkpoints).toEqual([]);
  });

  it('materializes Senna checkpoints by position and keeps explicit overrides', () => {
    expect(defaultSennaCheckpointAt(1)).toEqual({ afterEventCount: 1, counterValue: 0 });
    expect(materializeSennaCheckpoints(4)).toEqual([
      { afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 },
      { afterEventCount: 3, counterValue: 40 }, { afterEventCount: 4, counterValue: 60 },
    ]);
    expect(materializeSennaCheckpoints(4, [{ afterEventCount: 2, counterValue: 7 }])[1]).toEqual({ afterEventCount: 2, counterValue: 7 });
  });

  it('rejects Senna checkpoint edits outside adjacent bounds without mutating the last valid state', () => {
    const valid = [{ afterEventCount: 1, counterValue: 10 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }];
    const aboveNext = updatePassiveCheckpoint(valid, 2, 100, 3, true);
    const belowPrevious = updatePassiveCheckpoint(valid, 2, 5, 3, true);
    expect(aboveNext).toMatchObject({ ok: false, reason: expect.stringContaining('posición siguiente') });
    expect(belowPrevious).toMatchObject({ ok: false, reason: expect.stringContaining('posición anterior') });
    expect(aboveNext.checkpoints).toEqual(valid);
    expect(belowPrevious.checkpoints).toEqual(valid);
    expect(validatePassiveCheckpoints(valid)).toBe(true);
    const accepted = updatePassiveCheckpoint(valid, 2, 30, 3, true);
    expect(accepted).toEqual({ ok: true, checkpoints: [{ afterEventCount: 1, counterValue: 10 }, { afterEventCount: 2, counterValue: 30 }, { afterEventCount: 3, counterValue: 40 }] });
  });

  it('keeps checkpoint values position-indexed through reorder and restore', () => {
    const edited = updatePassiveCheckpoint(materializeSennaCheckpoints(3), 2, 30, 3, true);
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    const restored = passiveStateFor(champion, 3, edited.checkpoints);
    expect(restored.checkpoints).toEqual(edited.checkpoints);
    const path = evaluateDemoPath(champion, ids, candidateDemoDataset.items, restored, values, statuses);
    expect(path.steps.map((step) => step.passiveStats.attackDamage)).toEqual([0, 37.5, 50]);
    let state = createEmptyTimeline();
    for (const id of ids) { const result = purchaseItem(state, candidateDemoDataset.items, id); expect(result.ok).toBe(true); if (result.ok) state = result.state; }
    const reordered = reorderTimeline(state, 0, 2, candidateDemoDataset.items);
    expect(reordered.ok).toBe(true);
    if (!reordered.ok) return;
    const reorderedPath = evaluateDemoPath(champion, reordered.events.map((event) => event.itemId), candidateDemoDataset.items, restored, values, statuses);
    expect(reorderedPath.steps.map((step) => step.passiveStats.attackDamage)).toEqual([0, 37.5, 50]);
  });

  it('exposes whole-build efficiency and a neutral current-versus-alternative order delta', () => {
    const passive = { schemaVersion: 1 as const, rulesetId: 'candidate-passives:patch-7.3:v1' as const, championId: 'champion.senna' as const, mechanicId: 'senna-absolution' as const, availability: 'supported' as const, evaluator: 'senna-absolution:v1' as const, checkpoints: [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }] };
    const first = evaluateDemoPath(champion, ids, candidateDemoDataset.items, passive, values, statuses);
    const second = evaluateDemoPath(champion, [...ids].reverse(), candidateDemoDataset.items, passive, values, statuses);
    const current = calculateWholeBuildEfficiency(first, 2);
    const alternative = calculateWholeBuildEfficiency(second, 2);
    expect(current.label).toBe('Prefijo 2 de 3');
    expect(current.totalSpend).toBeGreaterThan(0);
    expect(current.cumulativeItemStats).not.toEqual({});
    expect(current.formula).toContain('valor de estadísticas');
    expect(compareWholeBuildOrders(current, alternative).status).toBe('comparable');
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
    const path = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, mismatched, values, statuses);
    expect(path.steps[0].passiveStatus).toBe('unavailable');
    expect(path.steps[0].passiveStats).toEqual({});
  });

  it('fails closed when Senna is evaluated with a Thresh context and refuses path comparison', () => {
    const baseContext = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const threshContext = createEvaluationContext({
      mode: baseContext.mode,
      datasetId: baseContext.datasetId,
      patchId: baseContext.patchId,
      rulesVersion: baseContext.rulesVersion,
      goldTable: baseContext.goldTable,
      calculationVersion: baseContext.calculationVersion,
      verificationStatus: baseContext.verificationStatus,
      championId: 'champion.thresh',
      role: baseContext.role,
      excludedInputs: baseContext.excludedInputs,
    });
    const valid = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, undefined, values, statuses, { role: champion.roles[0], context: baseContext });
    const mismatched = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, undefined, values, statuses, { role: champion.roles[0], context: threshContext });

    expect(mismatched.status).toBe('notComparable');
    expect(mismatched.contextComparison).toEqual({ status: 'notComparable', reasons: ['championId'] });
    expect(mismatched.steps[0].standalone.status).toBe('notComparable');
    expect(mismatched.steps[0].marginal.status).toBe('notComparable');
    expect(mismatched.steps[0].cumulative.status).toBe('notComparable');
    expect(comparePathOrders(valid, mismatched)[0]).toContain('championId');
  });
});
