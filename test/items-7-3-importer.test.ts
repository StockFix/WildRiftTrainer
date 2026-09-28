import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { importItems73Candidates, ITEMS_7_3_SOURCE_URL } from '../src/import/items-7-3-candidates';

const raw = `- amount: 120.00%
  category: PHYSICAL DAMAGE ITEMS
  cost: 3000
  formula: (40*41.67)/3000
  image: https://example.com/sword.png
  name: Test Blade
  stats:
  - type: Attack Damage
    value: 40
  - type: '% Attack Speed'
    value: 20
  - passive: Conditional Edge
    type: Armor Penetration
    value: 15
  - type: Unstable Passives' Stats
- amount: 100%
  category: MID TIER ITEMS
  cost: 500
  formula: Base Item
  name: Long Sword
  stats:
  - type: Attack Damage
    value: 12
`;

describe('7.3 item candidate importer', () => {
  it('normalizes explicit stats and excludes passive or conditional stat variants', () => {
    const [blade] = importItems73Candidates(raw, { capturedAt: '2026-09-27T00:00:00Z' });

    expect(blade).toMatchObject({
      id: 'item.test-blade',
      name: 'Test Blade',
      cost: 3000,
      category: 'PHYSICAL DAMAGE ITEMS',
      stats: { attackDamage: 40, attackSpeedPercent: 20 },
      referenceAmountPercent: 120,
      referenceFormula: '(40*41.67)/3000',
      buildsFrom: [],
      tags: ['physical-damage-items'],
    });
    expect(blade.stats).not.toHaveProperty('armorPenetration');
  });

  it('preserves source, capture, patch, and artifact hash provenance', () => {
    const artifactHash = createHash('sha256').update(raw).digest('hex');
    const [candidate] = importItems73Candidates(raw, { capturedAt: '2026-09-27T00:00:00Z' });

    expect(candidate.provenance).toEqual({
      sourceId: 'changchiyou-wildrift-gold-efficiency-items-7.3',
      sourceUrl: ITEMS_7_3_SOURCE_URL,
      capturedAt: '2026-09-27T00:00:00Z',
      status: 'candidate',
      reason: 'Requires independent item and recipe verification.',
      patchId: '7.3',
      artifactHash,
    });
  });

  it('uses canonical IDs and best-effort recipe references when supplied', () => {
    const withRecipe = `${raw.replace('  name: Long Sword', '  name: Long Sword\n  builds_from:\n  - Test Blade')}`;
    const candidates = importItems73Candidates(withRecipe, {
      capturedAt: '2026-09-27T00:00:00Z',
      artifactHash: 'a'.repeat(64),
    });

    expect(candidates[1].id).toBe('item.long-sword');
    expect(candidates[1].buildsFrom).toEqual(['item.test-blade']);
  });
});
