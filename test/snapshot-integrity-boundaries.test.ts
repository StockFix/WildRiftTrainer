import { describe, expect, it } from 'vitest';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { candidateDemoIdentity, verifyCandidateEvaluationInputs } from '../src/data/candidate-demo-integrity';
import { createCandidateDemoEvaluationContext, replayDemoPath } from '../src/demo-path';
import { compareDraftComparison, createDraftComparison, addDraftPurchase, removeDraftPurchase, replaceDraftPurchase, reorderDraftPurchase, selectDraftPrefix } from '../src/domain/draft-comparison';
import { createRawOptionExplorer, exploreRawOptions } from '../src/domain/raw-option-explorer';
import { decodeTimelineResult, encodeTimeline, type DemoTimelinePayload } from '../src/application/share-state';
import { verifySnapshotIdentity, computeSnapshotIdentity } from '../src/domain/snapshot-identity';

const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna')!;
const ids = candidateDemoDataset.items.filter((item) => !item.tags.includes('boots')).slice(0, 3).map((item) => item.id);
const values = { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues };
const statuses = Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status]));
const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);

function comparison() {
  return createDraftComparison({ champion, items: candidateDemoDataset.items, role: champion.roles[0], context, draftA: { itemIds: ids.slice(0, 2) }, draftB: { itemIds: ids.slice(1, 3) }, goldValues: values, goldValueStatuses: statuses });
}

describe('snapshot integrity evaluation boundaries', () => {
  it('rejects catalog shape, valuation, exclusions, and detached champion changes', () => {
    const extra = { ...candidateDemoDataset.items[0], id: 'qa.extra-item' };
    expect(replayDemoPath(champion, [], [...candidateDemoDataset.items, extra], undefined, values, statuses, { context })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(replayDemoPath(champion, [ids[0]], candidateDemoDataset.items, undefined, { ...values, attackDamage: values.attackDamage * 2 }, statuses, { context })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(replayDemoPath({ ...champion, baseStats: { ...champion.baseStats, attackDamage: champion.baseStats.attackDamage + 777 } }, [], candidateDemoDataset.items, undefined, values, statuses, { context })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    const divergent = createCandidateDemoEvaluationContext(champion, champion.roles[0], [...context.excludedInputs, 'qa-tampered-exclusion']);
    expect(replayDemoPath(champion, [], candidateDemoDataset.items, undefined, values, statuses, { context: divergent })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
  });

  it('revalidates cached comparisons and every mutation/explorer boundary after runtime tamper', () => {
    const draft = comparison();
    const explorer = createRawOptionExplorer(draft, 'A', 1, draft.context);
    const originalCost = candidateDemoDataset.items[0].cost;
    candidateDemoDataset.items[0].cost += 1;
    try {
      expect(compareDraftComparison(draft)).toMatchObject({ status: 'notComparable', difference: null, projectionA: null, projectionB: null, reasons: ['snapshot-integrity-mismatch'] });
      for (const result of [
        addDraftPurchase(draft, 'A', ids[2]),
        removeDraftPurchase(draft, 'A', 0),
        replaceDraftPurchase(draft, 'A', 0, ids[2]),
        reorderDraftPurchase(draft, 'A', 0, 1),
        selectDraftPrefix(draft, 'A', 1),
      ]) expect(result).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch', comparison: draft });
      expect(exploreRawOptions(draft, 'A', 1)).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-mismatch', options: [] });
      expect(explorer.add(ids[2])).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch', comparison: draft });
    } finally {
      candidateDemoDataset.items[0].cost = originalCost;
    }
  // This intentionally exercises complete-catalog hashing through all guarded boundaries.
  }, 30_000);

  it('rejects conflicting wrapper carriers and preserves typed share failures', () => {
    const content = { patch: { id: '7.2e', snapshotId: '' }, value: 1 };
    const digest = computeSnapshotIdentity(content).digest;
    const valid = { ...content, patch: { ...content.patch, snapshotId: digest } };
    expect(verifySnapshotIdentity({ ...valid, snapshotHash: 'a'.repeat(64) })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    const payload: DemoTimelinePayload = {
      schemaVersion: 3, mode: 'candidate-demo', datasetId: 'candidate-demo:patch-7.3:v2', rulesVersion: 'candidate-completed-items-only-v2', patchId: '7.3', championId: champion.id, role: champion.roles[0], timelineModel: 'purchase-position-level-v1', itemIds: [], categories: [], passiveState: { schemaVersion: 1, rulesetId: 'candidate-passives:patch-7.3:v1', championId: champion.id, mechanicId: 'senna-absolution', availability: 'supported', evaluator: 'senna-absolution:v1', checkpoints: [] }, snapshotIdentity: candidateDemoIdentity,
    };
    expect(decodeTimelineResult(encodeTimeline({ ...payload, snapshotIdentity: { ...candidateDemoIdentity, digest: 'a'.repeat(64) } }), candidateDemoIdentity)).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
  });

  it('rejects runtime replacement of the frozen comparison context before exposing cached evidence', () => {
    const draft = comparison();
    const originalContext = draft.context;
    const replacement = Object.freeze({ ...originalContext, datasetId: 'qa-runtime-replaced-dataset' });
    Object.defineProperty(draft, 'context', { configurable: true, value: replacement });
    const beforeA = draft.draftA;
    const beforeB = draft.draftB;
    const beforeBytes = JSON.stringify(draft);

    expect(compareDraftComparison(draft)).toMatchObject({ status: 'notComparable', difference: null, projectionA: null, projectionB: null, reasons: ['snapshot-integrity-mismatch'] });
    expect(exploreRawOptions(draft, 'A', 1)).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-mismatch', options: [] });
    const selected = selectDraftPrefix(draft, 'A', 1);
    expect(selected).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch', comparison: draft });
    if ('kind' in selected) return;
    expect(selected.comparison).toBe(draft);
    expect(selected.comparison.draftA).toBe(beforeA);
    expect(selected.comparison.draftB).toBe(beforeB);
    expect(JSON.stringify(selected.comparison)).toBe(beforeBytes);
  });

  it('requires complete candidate valuation maps and preserves derived status binding', () => {
    const base = { champion, items: candidateDemoDataset.items, goldValues: values, goldValueStatuses: statuses, context };
    expect(verifyCandidateEvaluationInputs(base)).toMatchObject({ ok: true });
    const missingValue = { ...values } as Record<string, number>;
    delete missingValue.lifestealPercent;
    expect(verifyCandidateEvaluationInputs({ ...base, goldValues: missingValue })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(verifyCandidateEvaluationInputs({ ...base, goldValues: { ...values, 'qa.extra': 1 } })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    const missingStatus = { ...statuses };
    delete missingStatus.lifestealPercent;
    expect(verifyCandidateEvaluationInputs({ ...base, goldValueStatuses: missingStatus })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(verifyCandidateEvaluationInputs({ ...base, goldValues: {}, goldValueStatuses: {} })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(verifyCandidateEvaluationInputs({ ...base, goldValueStatuses: { ...statuses, lifestealPercent: 'priced' } })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
  });
});
