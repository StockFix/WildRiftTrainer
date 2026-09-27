import type { Snapshot } from '../domain/schemas';

export const developmentSnapshot: Snapshot = {
  schemaVersion: 1,
  patch: {
    id: '7.2e',
    displayName: '7.2e',
    status: 'active',
    snapshotId: 'development-fixture-7-2e',
    rulesVersion: 'timeline-1',
  },
  champions: [
    {
      id: 'champion.ahri', name: 'Ahri', roles: ['mid'], resourceType: 'mana', baseStats: { attackDamage: 53, abilityPower: 0 },
      growthRules: { attackDamage: 'linear' }, forms: ['base'], patchId: '7.2e',
    },
    {
      id: 'champion.jarvan-iv', name: 'Jarvan IV', roles: ['jungle'], resourceType: 'mana', baseStats: { attackDamage: 64, armor: 35 },
      growthRules: { attackDamage: 'linear', armor: 'linear' }, forms: ['base'], patchId: '7.2e',
    },
    {
      id: 'champion.jinx', name: 'Jinx', roles: ['dragon'], resourceType: 'mana', baseStats: { attackDamage: 58, attackSpeed: 0.75 },
      growthRules: { attackDamage: 'linear' }, forms: ['base'], patchId: '7.2e',
    },
  ],
  items: [
    { id: 'item.long-sword', name: 'Long Sword', cost: 500, stats: { attackDamage: 12 }, passives: [], actives: [], buildsFrom: [], buildsInto: ['item.bf-sword'], tags: [], patchId: '7.2e' },
    { id: 'item.bf-sword', name: 'B. F. Sword', cost: 1000, stats: { attackDamage: 25 }, passives: [], actives: [], buildsFrom: ['item.long-sword'], buildsInto: [], tags: ['damage'], patchId: '7.2e' },
    { id: 'item.boots', name: 'Boots', cost: 500, stats: { moveSpeed: 20 }, passives: [], actives: [], buildsFrom: [], buildsInto: ['item.gluttonous-greaves'], tags: ['boots'], patchId: '7.2e' },
    { id: 'item.gluttonous-greaves', name: 'Gluttonous Greaves', cost: 1400, stats: { moveSpeed: 40, attackDamage: 8 }, passives: ['lifesteal'], actives: [], buildsFrom: ['item.boots'], buildsInto: [], tags: ['boots'], patchId: '7.2e' },
  ],
  goldValues: [
    { id: 'gold.attackDamage', patchId: '7.2e', stat: 'attackDamage', goldPerPoint: 35, source: 'development-fixture', complete: true, derivation: 'fixture component isolation', confidence: 'verified' },
    { id: 'gold.moveSpeed', patchId: '7.2e', stat: 'moveSpeed', goldPerPoint: 12, source: 'development-fixture', complete: true, derivation: 'fixture component isolation', confidence: 'verified' },
  ],
  provenance: [{ sourceId: 'development-fixture', capturedAt: '2026-09-27T00:00:00Z', verificationStatus: 'candidate', notes: 'Development-only fixture. Never publish as gameplay data.' }],
};
