import { describe, expect, it } from 'vitest';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { createCandidateDemoEvaluationContext, evaluateDemoPath, replayDemoPath } from '../src/demo-path';
import { PATCH_7_3_CANDIDATE_TIMELINE_RULES, replayPurchaseOrder } from '../src/domain/timeline';

const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna')!;
const ids = candidateDemoDataset.items.filter((item) => !item.tags.includes('boots')).slice(0, 3).map((item) => item.id);
const values: Record<string, number> = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
const passive = {
  schemaVersion: 1 as const,
  rulesetId: 'candidate-passives:patch-7.3:v1' as const,
  championId: 'champion.senna' as const,
  mechanicId: 'senna-absolution' as const,
  availability: 'supported' as const,
  evaluator: 'senna-absolution:v1' as const,
  checkpoints: [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }],
};
const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));

describe('coherent prefix projections', () => {
  it('labels every prefix and keeps state, spend, checkpoint, stats, passive, and efficiency on one prefix', () => {
    const path = evaluateDemoPath(champion, ids, candidateDemoDataset.items, passive, values, statuses, { role: champion.roles[0] });

    expect(path.steps).toHaveLength(ids.length);
    expect(path.replay.ok).toBe(true);
    path.steps.forEach((step, index) => {
      const projection = step.projection;
      expect(projection).toMatchObject({ prefix: index + 1, of: ids.length, label: `Prefix ${index + 1} of ${ids.length}` });
      const replay = replayPurchaseOrder(ids.slice(0, index + 1), candidateDemoDataset.items, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
      expect(replay.ok).toBe(true);
      if (!replay.ok) return;
      expect(projection.inventory).toEqual(replay.state.inventory);
      expect(projection.spend).toBe(step.cumulativeSpend);
      expect(projection.transactionCost).toBe(step.spend);
      expect(projection.itemStats).toEqual(step.cumulativeItemStats);
      expect(projection.innateStats).toEqual(step.championInnateStats);
      expect(projection.passiveStats).toEqual(step.passiveStats);
      expect(projection.totalEffectiveStats).toEqual(step.totalEffectiveStats);
      expect(projection.efficiency).toEqual({ standalone: step.standalone, marginal: step.marginal, cumulative: step.cumulative });
      expect(projection.checkpoint?.afterEventCount ?? null).toBe(index + 1);
    });
  });

  it('replays direct-only permutations with equal final totals and different intermediate prefixes', () => {
    const first = evaluateDemoPath(champion, ids, candidateDemoDataset.items, passive, values, statuses);
    const second = evaluateDemoPath(champion, [ids[1], ids[2], ids[0]], candidateDemoDataset.items, passive, values, statuses);

    expect(first.steps.at(-1)?.projection.spend).toBe(second.steps.at(-1)?.projection.spend);
    expect(first.steps.at(-1)?.projection.itemStats).toEqual(second.steps.at(-1)?.projection.itemStats);
    expect(first.steps[0].projection.itemStats).not.toEqual(second.steps[0].projection.itemStats);
    expect(first.steps[0].projection.label).toBe('Prefix 1 of 3');
    expect(second.steps[2].projection.label).toBe('Prefix 3 of 3');
  });

  it('exposes a discriminated demo replay failure with the first affected event', () => {
    const result = replayDemoPath(champion, [ids[0], 'missing.item', ids[1]], candidateDemoDataset.items, undefined, values, statuses);
    expect(result).toMatchObject({ ok: false, code: 'UNKNOWN_ITEM', affectedEvent: { index: 1, itemId: 'missing.item' } });
    if (result.ok) return;
    expect(result.reason).toContain('Unknown item');
  });

  it('retains one context identity across all projection efficiency channels', () => {
    const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
    const path = evaluateDemoPath(champion, ids.slice(0, 1), candidateDemoDataset.items, undefined, values, statuses, { context, role: champion.roles[0] });
    const projection = path.steps[0].projection;
    expect(new Set(Object.values(projection.efficiency).map((result) => result.contextId))).toEqual(new Set([context.contextId]));
  });
});
