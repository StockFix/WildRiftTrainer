import { describe, expect, it } from 'vitest';
import { validateSnapshot } from '../src/domain/snapshot-validation';
import { computeSnapshotIdentity } from '../src/domain/snapshot-identity';

const validSnapshot = () => {
  const content = {
  schemaVersion: 1,
  patch: { id: '7.2e', displayName: '7.2e', status: 'active', snapshotId: '', rulesVersion: 'rules-1' },
  champions: [{
    id: 'champion.ahri', name: 'Ahri', roles: ['mid'], resourceType: 'mana', baseStats: { attackDamage: 53 },
    growthRules: { attackDamage: 'linear' }, forms: ['base'], patchId: '7.2e',
  }],
  items: [{
    id: 'item.sword', name: 'Sword', cost: 500, stats: { attackDamage: 12 }, passives: [], actives: [],
    buildsFrom: [], buildsInto: [], tags: [], patchId: '7.2e',
  }],
  goldValues: [{
    id: 'gold.attackDamage', patchId: '7.2e', stat: 'attackDamage', goldPerPoint: 35, source: 'riot-review',
    complete: true, derivation: 'isolating basic component', confidence: 'verified',
  }],
  provenance: [{ sourceId: 'riot-review', capturedAt: '2026-09-27T00:00:00Z', verificationStatus: 'verified' }],
  };
  return { ...content, patch: { ...content.patch, snapshotId: computeSnapshotIdentity(content).digest } };
};

describe('validateSnapshot', () => {
  it('accepts a patch-consistent snapshot with provenance', () => {
    expect(validateSnapshot(validSnapshot()).ok).toBe(true);
  });

  it('rejects a champion from a different patch', () => {
    const result = validateSnapshot({ ...validSnapshot(), champions: [{ ...validSnapshot().champions[0], patchId: '7.1' }] });
    expect(result).toMatchObject({ ok: false, issues: [{ code: 'PATCH_MISMATCH' }] });
  });

  it('rejects a derived value with no source provenance', () => {
    const result = validateSnapshot({ ...validSnapshot(), goldValues: [{ ...validSnapshot().goldValues[0], source: 'unknown' }] });
    expect(result).toMatchObject({ ok: false, issues: [{ code: 'MISSING_PROVENANCE' }] });
  });
});
