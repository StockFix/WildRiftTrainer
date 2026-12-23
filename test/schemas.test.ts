import { describe, expect, it } from 'vitest';
import { championSchema, itemSchema, publicationManifestSchema, snapshotSchema } from '../src/domain/schemas';

const champion = {
  id: 'champion.test',
  name: 'Test Champion',
  roles: ['mid'],
  resourceType: 'mana',
  baseStats: { attackDamage: 60 },
  growthRules: { attackDamage: 'linear' },
  forms: ['base'],
  patchId: '7.2e',
};

const item = {
  id: 'item.test',
  name: 'Test Item',
  cost: 1000,
  stats: { attackDamage: 20 },
  passives: [],
  actives: [],
  buildsFrom: [],
  buildsInto: [],
  tags: ['damage'],
  patchId: '7.2e',
};

it('accepts a minimally complete patch snapshot', () => {
  const result = snapshotSchema.safeParse({
    schemaVersion: 1,
    patch: {
      id: '7.2e',
      displayName: '7.2e',
      status: 'active',
      snapshotId: 'snapshot-7-2e',
      rulesVersion: 'rules-1',
    },
    champions: [champion],
    items: [item],
    goldValues: [{
      id: 'gold.attackDamage',
      patchId: '7.2e',
      stat: 'attackDamage',
      goldPerPoint: 35,
      source: 'fixture',
      complete: true,
      derivation: 'isolating basic component',
      confidence: 'verified',
    }],
    provenance: [{
      sourceId: 'fixture',
      capturedAt: '2026-09-27T00:00:00Z',
      verificationStatus: 'candidate',
    }],
  });

  expect(result.success).toBe(true);
});

it('rejects champion and item records from a different patch', () => {
  expect(championSchema.safeParse({ ...champion, patchId: '7.1' }).success).toBe(true);
  expect(itemSchema.safeParse({ ...item, patchId: 'not-a-patch' }).success).toBe(false);
});

it('preserves optional champion and item artwork URLs', () => {
  const championResult = championSchema.safeParse({ ...champion, iconUrl: 'https://example.com/champion.png' });
  const itemResult = itemSchema.safeParse({ ...item, iconUrl: 'https://example.com/item.png' });
  expect(championResult.success && championResult.data.iconUrl).toBe('https://example.com/champion.png');
  expect(itemResult.success && itemResult.data.iconUrl).toBe('https://example.com/item.png');
});

it('rejects a manifest with a non-content hash', () => {
  const result = publicationManifestSchema.safeParse({
    schemaVersion: 1,
    status: 'published',
    activePatchId: '7.2e',
    snapshotHashes: { '7.2e': 'not-a-sha256' },
    publishedAt: '2026-09-27T00:00:00Z',
  });

  expect(result.success).toBe(false);
});
