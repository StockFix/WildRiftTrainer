import type { DemoItem } from './demo-snapshot';

export type CandidateStatPriceStatus = 'priced' | 'excluded' | 'unpriced';
export type CandidateStatPrice = {
  sourceName: string;
  key: string | null;
  status: CandidateStatPriceStatus;
  goldPerPoint: number | null;
};

/**
 * Normalized from operator/raw/stats_7_3.yml. The table is candidate-only:
 * first/second inputs are recomputed from the candidate component values and
 * excluded prices are retained as candidate references, never as verified data.
 */
export const candidateGoldValueTable = {
  patchId: '7.3' as const,
  sourceId: 'changchiyou-wildrift-gold-efficiency-stats-7.3',
  sourceUrl: 'https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/main/_data/stats_7_3.yml',
  sourceArtifact: 'operator/raw/stats_7_3.yml',
  capturedAt: '2026-09-27T17:52:32.226Z',
  status: 'candidate' as const,
  derivation: 'Normalized candidate base-component and excluded-stat inputs; no value is publication-verified and source amount fields are ignored.',
  entries: {
    attackDamage: { sourceName: 'Attack Damage', key: 'attackDamage', status: 'priced', goldPerPoint: 500 / 12 },
    abilityPower: { sourceName: 'Ability Power', key: 'abilityPower', status: 'priced', goldPerPoint: 500 / 20 },
    armor: { sourceName: 'Armor', key: 'armor', status: 'priced', goldPerPoint: 500 / 20 },
    magicResist: { sourceName: 'Magic Resistance', key: 'magicResist', status: 'priced', goldPerPoint: 500 / 20 },
    maxHealth: { sourceName: 'Max Health', key: 'maxHealth', status: 'priced', goldPerPoint: 500 / 150 },
    criticalChancePercent: { sourceName: '% Critical Rate', key: 'criticalChancePercent', status: 'priced', goldPerPoint: 500 / 10 },
    attackSpeedPercent: { sourceName: '% Attack Speed', key: 'attackSpeedPercent', status: 'priced', goldPerPoint: 400 / 12 },
    moveSpeed: { sourceName: 'Move Speed', key: 'moveSpeed', status: 'priced', goldPerPoint: 400 / 25 },
    abilityHaste: { sourceName: 'Ability Haste', key: 'abilityHaste', status: 'priced', goldPerPoint: 300 / 5 },
    lifestealPercent: { sourceName: '% Lifesteal', key: 'lifestealPercent', status: 'unpriced', goldPerPoint: null },
    armorPenetration: { sourceName: 'Armor Penetration', key: 'armorPenetration', status: 'unpriced', goldPerPoint: null },
    armorPenetrationPercent: { sourceName: '% Armor Penetration', key: 'armorPenetrationPercent', status: 'unpriced', goldPerPoint: null },
    magicPenetration: { sourceName: 'Magic Penetration', key: 'magicPenetration', status: 'excluded', goldPerPoint: 46.66 },
    magicPenetrationPercent: { sourceName: '% Magic Penetration', key: 'magicPenetrationPercent', status: 'unpriced', goldPerPoint: null },
    moveSpeedPercent: { sourceName: '% Move Speed', key: 'moveSpeedPercent', status: 'unpriced', goldPerPoint: null },
    maxMana: { sourceName: 'Max Mana', key: 'maxMana', status: 'unpriced', goldPerPoint: null },
    manaRegenerationPercent: { sourceName: '% Mana Regeneration', key: 'manaRegenerationPercent', status: 'excluded', goldPerPoint: 4 },
    omnivampPercent: { sourceName: '% Omnivamp', key: 'omnivampPercent', status: 'excluded', goldPerPoint: 46 },
    tenacityPercent: { sourceName: '% Tenacity', key: 'tenacityPercent', status: 'excluded', goldPerPoint: 10.33 },
    magicVampPercent: { sourceName: '% Magic Vamp', key: 'magicVampPercent', status: 'excluded', goldPerPoint: 46 },
    healthRegenerationPercent: { sourceName: '% Health Regen', key: 'healthRegenerationPercent', status: 'excluded', goldPerPoint: 3 },
    healAndShieldStrengthPercent: { sourceName: '% Heal and shield strength', key: 'healAndShieldStrengthPercent', status: 'unpriced', goldPerPoint: null },
  } satisfies Record<string, CandidateStatPrice>,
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
    magicPenetration: 46.66,
    manaRegenerationPercent: 4,
    omnivampPercent: 46,
    tenacityPercent: 10.33,
    magicVampPercent: 46,
    healthRegenerationPercent: 3,
  } satisfies Record<string, number>,
  unpricedStats: [
    'armorPenetration',
    'armorPenetrationPercent',
    'lifestealPercent',
    'magicPenetrationPercent',
    'moveSpeedPercent',
    'maxMana',
    'healAndShieldStrengthPercent',
  ] as const,
};

export type CandidateGoldCoverage = {
  priced: string[];
  excluded: string[];
  unpriced: string[];
  byStat: Record<string, CandidateStatPriceStatus>;
};

export function candidateGoldValueCoverage(items: readonly DemoItem[]): CandidateGoldCoverage {
  const observed = [...new Set(items.flatMap((item) => Object.keys(item.stats)))].sort();
  const byStat: Record<string, CandidateStatPriceStatus> = {};
  for (const stat of observed) {
    const entry = candidateGoldValueTable.entries[stat as keyof typeof candidateGoldValueTable.entries];
    byStat[stat] = entry?.status ?? 'unpriced';
  }
  return {
    priced: observed.filter((stat) => byStat[stat] === 'priced'),
    excluded: observed.filter((stat) => byStat[stat] === 'excluded'),
    unpriced: [...new Set(observed.filter((stat) => byStat[stat] === 'unpriced').concat(candidateGoldValueTable.unpricedStats))].sort(),
    byStat,
  };
}
