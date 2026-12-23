import { describe, expect, it } from 'vitest';
import { computeContentDigest, computeSnapshotIdentity, canonicalizeJson, sha256Hex, verifySnapshotIdentity } from '../src/domain/snapshot-identity';
import { validateSnapshot } from '../src/domain/snapshot-validation';
import { candidateDemoDataset } from '../src/data/demo-snapshot';
import { candidateGoldValueTable } from '../src/data/demo-gold-values';
import { candidateDemoIdentity, candidateDemoIdentityContent, verifyCandidateDemoIntegrity } from '../src/data/candidate-demo-integrity';
import { createCandidateDemoEvaluationContext, replayDemoPath } from '../src/demo-path';
import { createDraftComparison } from '../src/domain/draft-comparison';
import { exploreRawOptions } from '../src/domain/raw-option-explorer';

const snapshotWithoutIdentity = () => ({
  schemaVersion: 1,
  patch: { id: '7.2e', displayName: '7.2e', status: 'active', snapshotId: '', rulesVersion: 'rules-1' },
  champions: [{ id: 'champion.ahri', name: 'Ahri', roles: ['mid'], resourceType: 'mana', baseStats: { attackDamage: 53 }, growthRules: { attackDamage: 'linear' }, forms: ['base'], patchId: '7.2e' }],
  items: [{ id: 'item.sword', name: 'Sword', cost: 500, stats: { attackDamage: 12 }, passives: [], actives: [], buildsFrom: [], buildsInto: [], tags: [], patchId: '7.2e' }],
  goldValues: [{ id: 'gold.attackDamage', patchId: '7.2e', stat: 'attackDamage', goldPerPoint: 35, source: 'riot-review', complete: true, derivation: 'isolating basic component', confidence: 'verified' }],
  provenance: [{ sourceId: 'riot-review', capturedAt: '2026-09-27T00:00:00Z', verificationStatus: 'verified' }],
});

const authenticatedSnapshot = () => {
  const content = snapshotWithoutIdentity();
  return { ...content, patch: { ...content.patch, snapshotId: computeSnapshotIdentity(content).digest } };
};

describe('snapshot identity contract', () => {
  it('matches the SHA-256 and canonical JSON vectors', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(canonicalizeJson({ z: null, b: 2, a: 'é' })).toBe('{"a":"é","b":2,"z":null}');
    expect(computeContentDigest({ b: 1, a: 2 })).toBe(computeContentDigest({ a: 2, b: 1 }));
  });

  it('authenticates identity-free snapshot content and rejects a claimed wrapper identity', () => {
    const snapshot = authenticatedSnapshot();
    expect(verifySnapshotIdentity(snapshot)).toMatchObject({ ok: true, digest: snapshot.patch.snapshotId });
    expect(validateSnapshot(snapshot)).toMatchObject({ ok: true });
    expect(verifySnapshotIdentity({ ...snapshot, snapshotId: 'not-hashed-wrapper' })).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable' });
  });

  it.each([
    ['cost', (snapshot: ReturnType<typeof authenticatedSnapshot>) => ({ ...snapshot, items: [{ ...snapshot.items[0], cost: 501 }] })],
    ['stat', (snapshot: ReturnType<typeof authenticatedSnapshot>) => ({ ...snapshot, champions: [{ ...snapshot.champions[0], baseStats: { attackDamage: 54 } }] })],
    ['provenance', (snapshot: ReturnType<typeof authenticatedSnapshot>) => ({ ...snapshot, provenance: [{ ...snapshot.provenance[0], notes: 'tampered provenance' }] })],
    ['gold valuation', (snapshot: ReturnType<typeof authenticatedSnapshot>) => ({ ...snapshot, goldValues: [{ ...snapshot.goldValues[0], goldPerPoint: 36 }] })],
    ['missing field', (snapshot: ReturnType<typeof authenticatedSnapshot>) => ({ ...snapshot, items: [{ ...snapshot.items[0], stats: undefined }] })],
  ])('rejects tampered %s content with the unchanged declared digest', (_label, mutate) => {
    const result = validateSnapshot(mutate(authenticatedSnapshot()));
    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ issues: [{ code: expect.stringMatching(/^snapshot-integrity-/u) }] });
  });

  it('rejects a mismatched expected digest and preserves candidate identity coverage', () => {
    expect(verifySnapshotIdentity(authenticatedSnapshot(), 'a'.repeat(64))).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(verifySnapshotIdentity({ ...authenticatedSnapshot(), snapshotIdentity: { algorithm: 'md5', version: 'snapshot-identity-v0', digest: 'a'.repeat(64) } })).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable' });
    expect(verifyCandidateDemoIntegrity()).toMatchObject({ ok: true, identity: candidateDemoIdentity });
    const changedDataset = { ...candidateDemoDataset, items: [{ ...candidateDemoDataset.items[0], cost: candidateDemoDataset.items[0].cost + 1 }, ...candidateDemoDataset.items.slice(1)] };
    expect(verifyCandidateDemoIntegrity(changedDataset, candidateGoldValueTable)).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
    expect(computeContentDigest(candidateDemoIdentityContent())).toBe(candidateDemoIdentity.digest);
  });

  it('rejects unsupported or conflicting nested patch identity declarations', () => {
    const authenticated = authenticatedSnapshot();
    expect(verifySnapshotIdentity({ ...authenticated, patch: { ...authenticated.patch, snapshotIdentity: { algorithm: 'sha256', version: 'snapshot-identity-v1', digest: authenticated.patch.snapshotId } } })).toMatchObject({ ok: true });
    expect(verifySnapshotIdentity({ ...authenticated, patch: { ...authenticated.patch, hashAlgorithm: 'md5' } })).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable' });
    expect(verifySnapshotIdentity({ ...authenticated, patch: { ...authenticated.patch, hashVersion: 'snapshot-identity-v0' } })).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable' });
    expect(verifySnapshotIdentity({ ...authenticated, patch: { ...authenticated.patch, snapshotIdentity: { algorithm: 'md5', version: 'snapshot-identity-v0', digest: 'a'.repeat(64) } } })).toMatchObject({ ok: false, code: 'snapshot-integrity-unavailable' });
    expect(verifySnapshotIdentity({ ...authenticated, patch: { ...authenticated.patch, snapshotIdentity: { algorithm: 'sha256', version: 'snapshot-identity-v1', digest: 'a'.repeat(64) } } })).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
  });

  it('suppresses path, comparison and raw-option numeric evidence after candidate tampering', () => {
    const item = candidateDemoDataset.items[0];
    const originalCost = item.cost;
    item.cost += 1;
    try {
      const champion = candidateDemoDataset.champions[0];
      const context = createCandidateDemoEvaluationContext(champion, champion.roles[0]);
      const replay = replayDemoPath(champion, [], candidateDemoDataset.items, undefined, candidateGoldValueTable.values, {}, { role: champion.roles[0], context });
      expect(replay).toMatchObject({ ok: false, code: 'snapshot-integrity-mismatch' });
      const comparison = createDraftComparison({ champion, items: candidateDemoDataset.items, role: champion.roles[0], context, draftA: { itemIds: [] }, draftB: { itemIds: [] } });
      expect(comparison.result).toMatchObject({ status: 'notComparable', difference: null, reasons: expect.arrayContaining(['snapshot-integrity-mismatch']) });
      expect(exploreRawOptions(comparison, 'A', 0)).toMatchObject({ status: 'unavailable', reason: 'snapshot-integrity-mismatch', options: [] });
    } finally {
      item.cost = originalCost;
    }
  });
});
