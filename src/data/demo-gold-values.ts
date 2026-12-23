import type { DemoItem } from './demo-snapshot';
import { patch73CandidateDerivations, riftDeckCandidateArtifact, riftDeckCandidateDerivations, type Derivation } from '../import/riftdeck-candidates';

export type CandidateStatPriceStatus = 'priced' | 'derived-candidate' | 'partial' | 'excluded' | 'unpriced' | 'unknown' | 'conflict';
export type CandidateStatPrice = {
  sourceName: string;
  key: string | null;
  status: CandidateStatPriceStatus;
  goldPerPoint: number | null;
  derivation?: Derivation;
};

/**
 * Normalized from operator/raw/stats_7_3.yml. The table is candidate-only:
 * first/second inputs are recomputed from the candidate component values and
 * excluded prices are retained as candidate references, never as verified data.
 */
export const candidateGoldValueTable = {
  patchId: '7.3' as const,
  sourceId: 'changchiyou-wildrift-gold-efficiency-stats-7.3',
  sourceUrl: 'https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d/_data/stats_7_3.yml',
  sourceRevision: 'afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d',
  artifactHash: '1dcf27cb8be366542e206dd0d9562b7f6b17a0a77a1e4187a9cfeb66632108f6',
  sourceArtifact: 'operator/raw/stats_7_3.yml',
  capturedAt: '2026-09-27T17:52:32.226Z',
  status: 'candidate' as const,
  derivation: 'Normalized candidate base-component inputs plus frozen Rift Deck isolators; no value is publication-verified and excluded source amounts are ignored.',
  candidateArtifact: {
    sourceId: riftDeckCandidateArtifact.sourceId,
    sourceUrl: riftDeckCandidateArtifact.sourceUrl,
    capturedAt: riftDeckCandidateArtifact.capturedAt,
    sourceCaptureSha256: riftDeckCandidateArtifact.sourceCaptureSha256,
    recordCount: riftDeckCandidateArtifact.recordCount,
    licenseStatus: riftDeckCandidateArtifact.licenseStatus,
    redistributionAllowed: riftDeckCandidateArtifact.redistributionAllowed,
  },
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
    lifestealPercent: { sourceName: 'Rift Deck · Cetro Vampírico + Riot Patch 7.3', key: 'lifestealPercent', status: 'derived-candidate', goldPerPoint: riftDeckCandidateDerivations.lifestealPercent.goldPerPoint, derivation: riftDeckCandidateDerivations.lifestealPercent },
    armorPenetration: { sourceName: 'Patch 7.3 · Serrated Dirk', key: 'armorPenetration', status: 'derived-candidate', goldPerPoint: patch73CandidateDerivations.armorPenetration.goldPerPoint, derivation: patch73CandidateDerivations.armorPenetration },
    armorPenetrationPercent: { sourceName: 'Patch 7.3 · Last Whisper', key: 'armorPenetrationPercent', status: 'derived-candidate', goldPerPoint: patch73CandidateDerivations.armorPenetrationPercent.goldPerPoint, derivation: patch73CandidateDerivations.armorPenetrationPercent },
    magicPenetration: { sourceName: 'Magic Penetration', key: 'magicPenetration', status: 'unknown', goldPerPoint: null, derivation: riftDeckCandidateDerivations.magicPenetration },
    magicPenetrationPercent: { sourceName: 'Rift Deck · Amatista del Vacío', key: 'magicPenetrationPercent', status: 'derived-candidate', goldPerPoint: riftDeckCandidateDerivations.magicPenetrationPercent.goldPerPoint, derivation: riftDeckCandidateDerivations.magicPenetrationPercent },
    moveSpeedPercent: { sourceName: 'Patch 7.3 · Aether Wisp', key: 'moveSpeedPercent', status: 'derived-candidate', goldPerPoint: patch73CandidateDerivations.moveSpeedPercent.goldPerPoint, derivation: patch73CandidateDerivations.moveSpeedPercent },
    maxMana: { sourceName: 'Conflicto · Max Mana', key: 'maxMana', status: 'conflict', goldPerPoint: null, derivation: riftDeckCandidateDerivations.maxMana },
    manaRegenerationPercent: { sourceName: '% Mana Regeneration', key: 'manaRegenerationPercent', status: 'excluded', goldPerPoint: 4 },
    omnivampPercent: { sourceName: '% Omnivamp', key: 'omnivampPercent', status: 'excluded', goldPerPoint: 46 },
    tenacityPercent: { sourceName: "Patch 7.3 · Mercury's Treads", key: 'tenacityPercent', status: 'conflict', goldPerPoint: null, derivation: patch73CandidateDerivations.tenacityPercent },
    magicVampPercent: { sourceName: '% Magic Vamp', key: 'magicVampPercent', status: 'excluded', goldPerPoint: 46 },
    healthRegenerationPercent: { sourceName: '% Health Regen', key: 'healthRegenerationPercent', status: 'unknown', goldPerPoint: null, derivation: riftDeckCandidateDerivations.healthRegenerationPercent },
    healAndShieldStrengthPercent: { sourceName: 'Patch 7.3 · Forbidden Idol', key: 'healAndShieldStrengthPercent', status: 'partial', goldPerPoint: null, derivation: patch73CandidateDerivations.healAndShieldStrengthPercent },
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
  } satisfies Record<string, number>,
  derivedValues: {
    lifestealPercent: riftDeckCandidateDerivations.lifestealPercent.goldPerPoint!,
    magicPenetrationPercent: riftDeckCandidateDerivations.magicPenetrationPercent.goldPerPoint!,

    armorPenetration: patch73CandidateDerivations.armorPenetration.goldPerPoint!,
    armorPenetrationPercent: patch73CandidateDerivations.armorPenetrationPercent.goldPerPoint!,
    moveSpeedPercent: patch73CandidateDerivations.moveSpeedPercent.goldPerPoint!,

  } satisfies Record<string, number>,
  /** Stats whose derivation is explicitly unknown, not merely missing a price. */
  unknownStats: [
    'healthRegenerationPercent',
    'magicPenetration',
  ] as const,
  /** No observed demo stat currently has the distinct unpriced status. */
  unpricedStats: [] as const,
};

export type CandidateGoldCoverage = {
  priced: string[];
  derivedCandidate: string[];
  partial: string[];
  excluded: string[];
  unpriced: string[];
  unknown: string[];
  conflict: string[];
  byStat: Record<string, CandidateStatPriceStatus>;
};

export function candidateGoldValueCoverage(items: readonly DemoItem[]): CandidateGoldCoverage {
  const observed = [...new Set([
    ...items.flatMap((item) => Object.keys(item.stats)),
    ...candidateGoldValueTable.unknownStats,
    ...candidateGoldValueTable.unpricedStats,
  ])].sort();
  const byStat: Record<string, CandidateStatPriceStatus> = {};
  for (const stat of observed) {
    const entry = candidateGoldValueTable.entries[stat as keyof typeof candidateGoldValueTable.entries];
    byStat[stat] = entry?.status ?? 'unpriced';
  }
  return {
    priced: observed.filter((stat) => byStat[stat] === 'priced'),
    derivedCandidate: observed.filter((stat) => candidateGoldValueTable.entries[stat as keyof typeof candidateGoldValueTable.entries]?.status === 'derived-candidate'),
    partial: observed.filter((stat) => byStat[stat] === 'partial'),
    excluded: observed.filter((stat) => byStat[stat] === 'excluded'),
    unpriced: observed.filter((stat) => byStat[stat] === 'unpriced'),
    unknown: observed.filter((stat) => byStat[stat] === 'unknown'),
    conflict: observed.filter((stat) => byStat[stat] === 'conflict'),
    byStat,
  };
}
