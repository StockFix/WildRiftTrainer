import { describe, expect, it } from 'vitest';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { createCandidateDemoEvaluationContext } from '../src/demo-path';
import { addDraftPurchase, createDraftComparison, selectDraftPrefix, selectDraftSide } from '../src/domain/draft-comparison';
import {
  DRAFT_COMPARISON_STORAGE_KEY,
  autosaveDraftComparison,
  autosaveDraftEdit,
  copyDraftComparisonShare,
  decodeDraftComparisonResult,
  draftComparisonPayload,
  encodeDraftComparison,
  MAX_DRAFT_COMPARISON_JSON_BYTES,
  prepareDraftComparisonShare,
  readStoredDraftComparisonResult,
  restoreDraftComparison,
} from '../src/application/draft-comparison-persistence';

const maps = {
  goldValues: { ...candidateGoldValueTable.values, ...candidateGoldValueTable.derivedValues },
  goldValueStatuses: Object.fromEntries(Object.entries(candidateGoldValueTable.entries).map(([stat, entry]) => [stat, entry.status])),
};
const champion = candidateDemoDataset.champions.find((entry) => entry.id === 'champion.senna') ?? candidateDemoDataset.champions[0];
const role = champion.roles[0];
const items = candidateDemoDataset.items.filter((item) => item.buildsFrom.length === 0);
const context = createCandidateDemoEvaluationContext(champion, role);
const first = items[0].id;
const second = items[1].id;
const comparison = createDraftComparison({ champion, items: candidateDemoDataset.items, role, context, selectedSide: 'B', draftA: { itemIds: [first], selectedPrefix: 0, passiveState: { schemaVersion: 1, rulesetId: 'candidate-passives:patch-7.3:v1', championId: champion.id, mechanicId: champion.id === 'champion.senna' ? 'senna-absolution' : 'unknown', availability: 'supported', evaluator: 'senna-absolution:v1', checkpoints: [{ afterEventCount: 1, counterValue: 0 }] } }, draftB: { itemIds: [second], selectedPrefix: 1 }, ...maps });

type FakeStorage = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void; removeItem: (key: string) => void };
function storage(): FakeStorage {
  const values = new Map<string, string>();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: (key) => { values.delete(key); } };
}

describe('DraftComparison schema v4 persistence', () => {
  it('round-trips independent A/B timelines, prefixes, side, checkpoints including zero, and deterministic bytes', () => {
    const payload = draftComparisonPayload(comparison);
    const encoded = encodeDraftComparison(payload);
    expect(encodeDraftComparison(payload)).toBe(encoded);
    expect(decodeDraftComparisonResult(encoded)).toEqual({ ok: true, payload });
    const restored = restoreDraftComparison(encoded, { champion, items: candidateDemoDataset.items, expectedContext: context });
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.comparison.selectedSide).toBe('B');
      expect(restored.comparison.drafts.A.itemIds).toEqual([first]);
      expect(restored.comparison.drafts.B.itemIds).toEqual([second]);
      expect(restored.comparison.drafts.A.selectedPrefix).toBe(0);
      expect(restored.comparison.drafts.A.passiveState?.checkpoints[0].counterValue).toBe(0);
    }
  });

  it('autosaves only accepted comparison state and verifies the storage readback', () => {
    const target = storage();
    expect(autosaveDraftComparison(target, comparison)).toMatchObject({ ok: true, status: 'saved' });
    expect(target.getItem(DRAFT_COMPARISON_STORAGE_KEY)).toBeTruthy();
    const bad = { ok: false as const, code: 'DUPLICATE_ITEM', reason: 'rejected' };
    expect(bad.ok).toBe(false);
    expect(readStoredDraftComparisonResult(target, { champion, items: candidateDemoDataset.items, expectedContext: context }).ok).toBe(true);
    expect(autosaveDraftEdit(target, { ok: false, code: 'DUPLICATE_ITEM', reason: 'rejected' })).toMatchObject({ ok: false, status: 'rejected' });
    const unavailable = { getItem: () => null, setItem: () => { throw new Error('disabled'); } };
    expect(autosaveDraftComparison(unavailable, comparison)).toMatchObject({ ok: false, status: 'unavailable' });
  });

  it('fails closed for tampered identity, conflicting context, malformed data, duplicate and illegal timelines', () => {
    const payload = draftComparisonPayload(comparison);
    const tampered = encodeDraftComparison({ ...payload, snapshotIdentity: { ...payload.snapshotIdentity, digest: 'a'.repeat(64) } });
    expect(decodeDraftComparisonResult(tampered)).toMatchObject({ ok: false, code: 'share-integrity-mismatch' });
    expect(restoreDraftComparison({ ...payload, role: 'mid', context: { ...payload.context, role: 'support' } }, { champion, items: candidateDemoDataset.items, expectedContext: context })).toMatchObject({ ok: false, code: 'share-integrity-mismatch' });
    expect(decodeDraftComparisonResult('not-valid-base64')).toMatchObject({ ok: false, code: 'restore-unavailable' });
    expect(restoreDraftComparison({ ...payload, drafts: { ...payload.drafts, A: { ...payload.drafts.A, itemIds: [first, first] } } }, { champion, items: candidateDemoDataset.items, expectedContext: context })).toMatchObject({ ok: false });
    expect(restoreDraftComparison({ ...payload, drafts: { ...payload.drafts, A: { ...payload.drafts.A, itemIds: ['item.not-legal'] } } }, { champion, items: candidateDemoDataset.items, expectedContext: context })).toMatchObject({ ok: false, code: 'restore-unavailable' });
    const corrupt = storage();
    corrupt.setItem(DRAFT_COMPARISON_STORAGE_KEY, btoa('{"schemaVersion":4,"broken":true}'));
    expect(readStoredDraftComparisonResult(corrupt, { champion, items: candidateDemoDataset.items, expectedContext: context })).toMatchObject({ ok: false, code: 'restore-unavailable' });
    expect(corrupt.getItem(DRAFT_COMPARISON_STORAGE_KEY)).toBeNull();
  });

  it('rejects a self-consistent but unsupported role for the restored champion without expected context', () => {
    const payload = draftComparisonPayload(comparison);
    const unsupportedRole = 'qa-unsupported-role';
    const unsupportedContext = createCandidateDemoEvaluationContext(champion, unsupportedRole);
    const unsupportedPayload = {
      ...payload,
      role: unsupportedRole,
      context: {
        ...payload.context,
        role: unsupportedRole,
        contextId: unsupportedContext.contextId,
      },
    };

    const restored = restoreDraftComparison(unsupportedPayload, { champion, items: candidateDemoDataset.items });

    expect(restored).toMatchObject({ ok: false, code: 'share-integrity-mismatch' });
    expect(restored).not.toHaveProperty('comparison');
  });

  it('bounds share bytes and reports prepared versus clipboard failure truthfully', async () => {
    const payload = draftComparisonPayload(comparison);
    const longIds = Array.from({ length: 24 }, (_, index) => `item-${index}-${'x'.repeat(145)}`);
    const oversized = { ...payload, drafts: { A: { ...payload.drafts.A, itemIds: longIds }, B: { ...payload.drafts.B, itemIds: longIds.map((id) => `${id}-b`) } } };
    expect(() => encodeDraftComparison(oversized)).toThrow(/size limit/iu);
    expect(MAX_DRAFT_COMPARISON_JSON_BYTES).toBe(8192);
    expect(await copyDraftComparisonShare(comparison, 'https://example.test/demo.html', undefined)).toMatchObject({ ok: true, status: 'clipboard-failure' });
    expect(await copyDraftComparisonShare(comparison, 'https://example.test/demo.html', { writeText: async () => undefined })).toMatchObject({ ok: true, status: 'prepared' });
    expect(await copyDraftComparisonShare(comparison, 'https://example.test/demo.html', { writeText: async () => { throw new Error('denied'); } })).toMatchObject({ ok: true, status: 'clipboard-failure' });
  });

  it('allowlists the draft parameter when preparing and copying a share URL', async () => {
    const href = 'https://example.test/demo.html?keep=1&sensitive=qa-sentinel#fragment-state';
    const prepared = prepareDraftComparisonShare(comparison, href);
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;

    const preparedUrl = new URL(prepared.url);
    expect(preparedUrl.origin).toBe('https://example.test');
    expect(preparedUrl.pathname).toBe('/demo.html');
    expect([...preparedUrl.searchParams.keys()]).toEqual(['draft']);
    expect(preparedUrl.searchParams.get('draft')).toBe(prepared.encoded);
    expect(preparedUrl.hash).toBe('');

    let copiedUrl = '';
    const copied = await copyDraftComparisonShare(comparison, href, { writeText: async (value) => { copiedUrl = value; } });
    expect(copied).toMatchObject({ ok: true, status: 'prepared', url: prepared.url });
    expect(copiedUrl).toBe(prepared.url);
    expect(copiedUrl).not.toContain('sensitive=');
    expect(copiedUrl).not.toContain('#fragment-state');
  });

  it('selection changes remain canonical and do not mutate the other side', () => {
    const selected = selectDraftPrefix(comparison, 'A', 1);
    expect('kind' in selected ? selected.drafts.B.itemIds : []).toEqual([second]);
    const side = selectDraftSide(comparison, 'A');
    expect('kind' in side ? side.selectedSide : 'B').toBe('A');
    const added = addDraftPurchase(comparison, 'A', items[2].id);
    expect(added.ok).toBe(true);
    if (added.ok) expect(added.comparison.drafts.B.itemIds).toEqual([second]);
  });
});
