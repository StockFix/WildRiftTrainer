import type { DemoItem } from './demo-snapshot';

/**
 * Candidate-only Patch 7.3 stat-price inputs. These are retained separately
 * from the public calculation table because the source has not been verified
 * field-by-field against an approved gameplay snapshot.
 */
export const candidateGoldValueTable = {
  patchId: '7.3' as const,
  sourceId: 'changchiyou-wildrift-gold-efficiency-stats-7.3',
  sourceUrl: 'https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/main/_data/stats_7_3.yml',
  capturedAt: '2026-09-27T17:52:32.226Z',
  status: 'candidate' as const,
  derivation: 'Candidate base-component inputs only; no value is publication-verified.',
  values: {
    attackDamage: 500 / 12,
    abilityPower: 500 / 20,
    armor: 500 / 20,
    magicResist: 500 / 20,
    maxHealth: 500 / 150,
    criticalChancePercent: 500 / 10,
    attackSpeedPercent: 400 / 12,
    moveSpeed: 400 / 25,
    abilityHaste: 300 / 5,
  } satisfies Record<string, number>,
  unpricedStats: [
    'armorPenetrationPercent',
    'magicPenetration',
    'magicPenetrationPercent',
    'lifestealPercent',
    'omnivampPercent',
    'moveSpeedPercent',
    'mana',
    'maxMana',
    'manaRegenerationPercent',
    'healAndShieldStrengthPercent',
    'tenacityPercent',
  ] as const,
};

export function candidateGoldValueCoverage(items: readonly DemoItem[]): { priced: string[]; unpriced: string[] } {
  const observed = new Set(items.flatMap((item) => Object.keys(item.stats)));
  const priced = [...observed].filter((stat) => Object.hasOwn(candidateGoldValueTable.values, stat));
  const unpriced = [...new Set([...observed].filter((stat) => !Object.hasOwn(candidateGoldValueTable.values, stat)).concat(candidateGoldValueTable.unpricedStats))];
  return { priced, unpriced };
}
