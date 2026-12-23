import { z } from 'zod';
import artifact from '../data/riftdeck-items-local.json';

export const riftDeckStatMap = {
  ability_haste: 'abilityHaste',
  ability_power: 'abilityPower',
  attack_damage: 'attackDamage',
  life: 'maxHealth',
  life_reg: 'healthRegenerationPercent',
  mana: 'maxMana',
  mana_reg: 'manaRegenerationPercent',
  percentage_magic_penetration: 'magicPenetrationPercent',
  physic_vamp: 'physicalVampPercent',
  magic_vamp: 'magicVampPercent',
  healing_and_shield: 'healAndShieldStrengthPercent',
} as const;

type AppStat = (typeof riftDeckStatMap)[keyof typeof riftDeckStatMap] | 'lifestealPercent' | 'magicPenetration' | 'armorPenetration' | 'armorPenetrationPercent' | 'moveSpeedPercent' | 'tenacityPercent';
export type CandidateDerivationStatus = 'priced' | 'derived-candidate' | 'partial' | 'unpriced' | 'excluded' | 'unknown' | 'conflict';
export type CandidateDerivationConfidence = 'candidate' | 'partial' | 'unknown' | 'conflict';
export type CandidateDerivationEstimateKind = 'point' | 'interval' | 'unknown';

const riftDeckRecordSchema = z.object({
  sourceRecordId: z.string().min(1),
  name: z.string().min(1),
  sourceTier: z.enum(['Básico', 'Nivel Medio']),
  sourceTypes: z.array(z.string()),
  price: z.number().positive(),
  imageUrl: z.string().url().or(z.literal('/assets/item-placeholder.svg')),
  active: z.boolean(),
  stats: z.record(z.string(), z.number().positive()),
  mappingNotes: z.array(z.string()),
});
const riftDeckArtifactSchema = z.object({
  schemaVersion: z.literal(1),
  status: z.literal('candidate'),
  sourceId: z.string().min(1),
  sourceUrl: z.string().url(),
  capturedAt: z.string().datetime({ offset: true }),
  sourceDeclaredPatch: z.null(),
  assumedPatch: z.null(),
  context: z.string().min(1),
  sourceCaptureSha256: z.string().regex(/^[a-f0-9]{64}$/),
  sourceEtag: z.string().min(1),
  sourceLastModified: z.string().min(1),
  recordCount: z.number().int().positive(),
  positivePriceRecordCount: z.number().int().positive(),
  zeroPriceRecordCount: z.number().int().nonnegative(),
  licenseStatus: z.literal('unknown'),
  redistributionAllowed: z.literal('unknown'),
  imageOrigin: z.string().url().or(z.literal('/assets/item-placeholder.svg')),
  imageLicenseStatus: z.literal('unknown'),
  records: z.array(riftDeckRecordSchema).min(1),
});

export const riftDeckCandidateArtifact = riftDeckArtifactSchema.parse(artifact);
export type RiftDeckCandidateRecord = z.infer<typeof riftDeckRecordSchema>;

export type Derivation = {
  statKey: AppStat;
  status: 'derived-candidate' | 'partial' | 'unknown' | 'conflict';
  confidence: CandidateDerivationConfidence;
  estimateKind: CandidateDerivationEstimateKind;
  goldPerPoint: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  sourceRecordId: string | null;
  sourceItemName: string | null;
  sourceItemCost: number | null;
  targetQuantity: number | null;
  pricedInputs: Array<{ stat: string; quantity: number; goldPerPoint: number }>;
  unresolvedInputs: string[];
  dependencyIds: string[];
  formula: string;
  sourceUrl: string | null;
  sourceTitle: string | null;
  semanticMapping: {
    sourceStat: string | null;
    targetStat: AppStat;
    patchId: string;
    reason: string;
  };
  reason: string;
};

export type SemanticOverride = {
  sourceRecordId: string;
  sourceStat: string;
  targetStat: AppStat;
  patchId: string;
  sourceUrl: string;
  sourceTitle: string;
  reason: string;
};

const eligibleTiers = new Set(['Básico', 'Nivel Medio']);

export function appStatForRiftDeckStat(sourceStat: string): AppStat | null {
  return riftDeckStatMap[sourceStat as keyof typeof riftDeckStatMap] ?? null;
}

const candidatePatchId = '7.3';
const candidateItemsSourceRevision = 'afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d';
const candidateItemsSourceUrl = `https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/${candidateItemsSourceRevision}/_data/items_7_3.yml`;
const candidateItemsSourceTitle = 'Wild Rift Gold Efficiency · Patch 7.3 item candidate artifact';

function mapStat(record: RiftDeckCandidateRecord, sourceStat: string, override?: SemanticOverride): AppStat | null {
  if (override?.sourceRecordId === record.sourceRecordId && override.sourceStat === sourceStat) return override.targetStat;
  return appStatForRiftDeckStat(sourceStat);
}

type CandidateItemDerivationInput = {
  targetStat: AppStat;
  sourceStat: string;
  sourceRecordId: string;
  sourceItemName: string;
  sourceItemCost: number;
  targetQuantity: number;
  pricedInputs: Array<{ stat: string; quantity: number; goldPerPoint: number }>;
  formula: string;
  mappingReason: string;
  reason: string;
};

function deriveCandidateItemStat(input: CandidateItemDerivationInput): Derivation {
  const knownValue = input.pricedInputs.reduce((sum, priced) => sum + priced.quantity * priced.goldPerPoint, 0);
  const residual = input.sourceItemCost - knownValue;
  const semanticMapping = {
    sourceStat: input.sourceStat,
    targetStat: input.targetStat,
    patchId: candidatePatchId,
    reason: input.mappingReason,
  };
  const base = {
    statKey: input.targetStat,
    sourceRecordId: input.sourceRecordId,
    sourceItemName: input.sourceItemName,
    sourceItemCost: input.sourceItemCost,
    targetQuantity: input.targetQuantity,
    pricedInputs: input.pricedInputs,
    unresolvedInputs: [] as string[],
    dependencyIds: input.pricedInputs.map((priced) => priced.stat),
    formula: input.formula,
    sourceUrl: candidateItemsSourceUrl,
    sourceTitle: candidateItemsSourceTitle,
    semanticMapping,
  };
  if (residual < 0) {
    return {
      ...base,
      status: 'conflict',
      confidence: 'conflict',
      estimateKind: 'unknown',
      goldPerPoint: null,
      lowerBound: null,
      upperBound: null,
      reason: input.reason,
    };
  }
  const point = residual / input.targetQuantity;
  return {
    ...base,
    status: 'derived-candidate',
    confidence: 'candidate',
    estimateKind: 'point',
    goldPerPoint: point,
    lowerBound: point,
    upperBound: point,
    reason: input.reason,
  };
}

/**
 * Derive one missing stat from frozen Rift Deck rows. Only explicit, positive,
 * basic/intermediate rows are eligible. Dependencies must be priced values from
 * the same table; derived, excluded, and unknown values are never subtracted.
 */
export function deriveRiftDeckStat(
  targetStat: AppStat,
  records: readonly RiftDeckCandidateRecord[],
  pricedValues: Readonly<Record<string, number>>,
  overrides: readonly SemanticOverride[] = [],
): Derivation {
  const candidates = records
    .filter((record) => record.active && record.price > 0 && eligibleTiers.has(record.sourceTier))
    .map((record) => {
      const override = overrides.find((candidate) => candidate.sourceRecordId === record.sourceRecordId);
      const targetEntry = Object.entries(record.stats).find(([sourceStat]) => mapStat(record, sourceStat, override) === targetStat);
      if (!targetEntry) return null;
      const unresolvedInputs: string[] = [];
      const pricedInputs: Derivation['pricedInputs'] = [];
      let knownValue = 0;
      for (const [sourceStat, quantity] of Object.entries(record.stats)) {
        if (sourceStat === targetEntry[0]) continue;
        const mapped = mapStat(record, sourceStat, override);
        const value = mapped ? pricedValues[mapped] : undefined;
        if (mapped && value !== undefined) {
          knownValue += quantity * value;
          pricedInputs.push({ stat: mapped, quantity, goldPerPoint: value });
        } else {
          unresolvedInputs.push(mapped ?? sourceStat);
        }
      }
      const residual = record.price - knownValue;
      const targetQuantity = targetEntry[1];
      return {
        record,
        targetSourceStat: targetEntry[0],
        targetQuantity,
        residual,
        unresolvedInputs,
        pricedInputs,
        point: residual / targetQuantity,
      };
    })
    .filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null)
    .sort((left, right) => {
      const leftClean = left.unresolvedInputs.length === 0 ? 0 : 1;
      const rightClean = right.unresolvedInputs.length === 0 ? 0 : 1;
      return leftClean - rightClean || left.record.price - right.record.price || left.record.sourceRecordId.localeCompare(right.record.sourceRecordId);
    });

  const candidate = candidates[0];
  if (!candidate) {
    return {
      statKey: targetStat, status: 'unknown', confidence: 'unknown', estimateKind: 'unknown', goldPerPoint: null, lowerBound: null, upperBound: null,
      sourceRecordId: null, sourceItemName: null, sourceItemCost: null, targetQuantity: null, pricedInputs: [], unresolvedInputs: [], dependencyIds: [],
      formula: 'No eligible nonzero-price basic/intermediate isolator.', sourceUrl: null, sourceTitle: null,
      semanticMapping: { sourceStat: null, targetStat, patchId: candidatePatchId, reason: 'No source stat was mapped.' },
      reason: 'No clean candidate row contains the target stat.',
    };
  }
  if (candidate.residual < 0) {
    return {
      statKey: targetStat, status: 'conflict', confidence: 'conflict', estimateKind: 'unknown', goldPerPoint: null, lowerBound: null, upperBound: null,
      sourceRecordId: candidate.record.sourceRecordId, sourceItemName: candidate.record.name, sourceItemCost: candidate.record.price, targetQuantity: candidate.targetQuantity,
      pricedInputs: candidate.pricedInputs, unresolvedInputs: candidate.unresolvedInputs, dependencyIds: candidate.pricedInputs.map((input) => input.stat),
      formula: `${candidate.record.price} - known inputs = ${candidate.residual}; then divide by ${candidate.targetQuantity}`,
      sourceUrl: riftDeckCandidateArtifact.sourceUrl, sourceTitle: 'Frozen Rift Deck candidate capture',
      semanticMapping: { sourceStat: candidate.targetSourceStat, targetStat, patchId: candidatePatchId, reason: 'Generic frozen-capture stat mapping.' },
      reason: 'Known inputs exceed item cost; preserve conflict instead of clamping.',
    };
  }
  const formula = `(${candidate.record.price} - ${candidate.pricedInputs.map((input) => `${input.quantity} × ${input.goldPerPoint}`).join(' - ') || '0'}) / ${candidate.targetQuantity}`;
  if (candidate.unresolvedInputs.length > 0) {
    return {
      statKey: targetStat, status: 'partial', confidence: 'partial', estimateKind: 'interval', goldPerPoint: null, lowerBound: 0, upperBound: candidate.point,
      sourceRecordId: candidate.record.sourceRecordId, sourceItemName: candidate.record.name, sourceItemCost: candidate.record.price, targetQuantity: candidate.targetQuantity,
      pricedInputs: candidate.pricedInputs, unresolvedInputs: candidate.unresolvedInputs, dependencyIds: candidate.pricedInputs.map((input) => input.stat), formula,
      sourceUrl: riftDeckCandidateArtifact.sourceUrl, sourceTitle: 'Frozen Rift Deck candidate capture',
      semanticMapping: { sourceStat: candidate.targetSourceStat, targetStat, patchId: candidatePatchId, reason: 'Generic frozen-capture stat mapping.' },
      reason: 'Unresolved inputs are not treated as zero; interval assumes only nonnegative omitted values.',
    };
  }
  return {
    statKey: targetStat, status: 'derived-candidate', confidence: 'candidate', estimateKind: 'point', goldPerPoint: candidate.point, lowerBound: candidate.point, upperBound: candidate.point,
    sourceRecordId: candidate.record.sourceRecordId, sourceItemName: candidate.record.name, sourceItemCost: candidate.record.price, targetQuantity: candidate.targetQuantity,
    pricedInputs: candidate.pricedInputs, unresolvedInputs: [], dependencyIds: candidate.pricedInputs.map((input) => input.stat), formula,
    sourceUrl: riftDeckCandidateArtifact.sourceUrl, sourceTitle: 'Frozen Rift Deck candidate capture',
    semanticMapping: { sourceStat: candidate.targetSourceStat, targetStat, patchId: candidatePatchId, reason: 'Generic frozen-capture stat mapping.' },
    reason: 'Candidate-only point derived from a frozen source row and priced explicit dependencies.',
  };
}

export const cetroLifestealOverride: SemanticOverride = {
  sourceRecordId: '6a04bc1334f787bb5bb2e035',
  sourceStat: 'physic_vamp',
  targetStat: 'lifestealPercent',
  patchId: '7.3',
  sourceUrl: 'https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/',
  sourceTitle: 'Wild Rift Patch Notes 7.3',
  reason: 'Patch 7.3 replaces this item occurrence’s Physical Vamp: 8% with Lifesteal: 8%; generic physic_vamp remains physicalVampPercent.',
};

export const patch73CandidateDerivations = {
  armorPenetration: deriveCandidateItemStat({
    targetStat: 'armorPenetration',
    sourceStat: 'Armor Penetration',
    sourceRecordId: 'items_7_3:item.serrated-dirk',
    sourceItemName: 'Serrated Dirk',
    sourceItemCost: 1000,
    targetQuantity: 8,
    pricedInputs: [{ stat: 'attackDamage', quantity: 20, goldPerPoint: 500 / 12 }],
    formula: '(1000 - 20 × (500 / 12)) / 8 = 125/6',
    mappingReason: 'Narrow candidate semantic override: the Patch 7.3 row treats Sharp armor penetration as a permanent item contribution; independent policy review remains required.',
    reason: 'Candidate-only point derived from Serrated Dirk after subtracting the independently priced attack damage; permanent-passive semantics remain a review caveat.',
  }),
  armorPenetrationPercent: deriveCandidateItemStat({
    targetStat: 'armorPenetrationPercent',
    sourceStat: '% Armor Penetration',
    sourceRecordId: 'items_7_3:item.last-whisper',
    sourceItemName: 'Last Whisper',
    sourceItemCost: 1200,
    targetQuantity: 15,
    pricedInputs: [{ stat: 'attackDamage', quantity: 15, goldPerPoint: 500 / 12 }],
    formula: '(1200 - 15 × (500 / 12)) / 15 = 115/3',
    mappingReason: 'Narrow candidate semantic override: the Patch 7.3 row treats Last Whisper’s armor-penetration percentage as a permanent item contribution; independent policy review remains required.',
    reason: 'Candidate-only point derived from Last Whisper after subtracting the independently priced attack damage; permanent-passive semantics remain a review caveat.',
  }),
  moveSpeedPercent: deriveCandidateItemStat({
    targetStat: 'moveSpeedPercent',
    sourceStat: '% Move Speed',
    sourceRecordId: 'items_7_3:item.aether-wisp',
    sourceItemName: 'Aether Wisp',
    sourceItemCost: 950,
    targetQuantity: 4,
    pricedInputs: [{ stat: 'abilityPower', quantity: 35, goldPerPoint: 500 / 20 }],
    formula: '(950 - 35 × (500 / 20)) / 4 = 75/4',
    mappingReason: 'Narrow candidate semantic override: the Patch 7.3 row treats Wisp’s movement-speed percentage as a permanent item contribution; independent policy review remains required.',
    reason: 'Candidate-only point derived from Aether Wisp after subtracting the independently priced ability power; permanent-passive semantics remain a review caveat.',
  }),
  healAndShieldStrengthPercent: {
    ...deriveRiftDeckStat('healAndShieldStrengthPercent', riftDeckCandidateArtifact.records, { maxHealth: 500 / 150, abilityHaste: 60 }),
    sourceItemName: 'Forbidden Idol',
    sourceItemCost: 900,
    formula: '(900 - 100 × (500 / 150) - 5 × 60) / 4 = 200/3',
    reason: 'Partial candidate interval from Forbidden Idol; mana regeneration is unresolved and is not treated as zero.',
  },
  tenacityPercent: deriveCandidateItemStat({
    targetStat: 'tenacityPercent',
    sourceStat: '% Tenacity',
    sourceRecordId: 'items_7_3:item.mercury-s-treads',
    sourceItemName: "Mercury's Treads",
    sourceItemCost: 1200,
    targetQuantity: 30,
    pricedInputs: [
      { stat: 'maxHealth', quantity: 150, goldPerPoint: 500 / 150 },
      { stat: 'magicResist', quantity: 25, goldPerPoint: 500 / 20 },
      { stat: 'moveSpeed', quantity: 45, goldPerPoint: 400 / 25 },
    ],
    formula: '(1200 - 150 × (500 / 150) - 25 × (500 / 20) - 45 × (400 / 25)) / 30 = -43/2',
    mappingReason: 'Patch 7.3 candidate row maps the Mercury’s Treads tenacity field to tenacityPercent, but the residual is tested rather than trusted.',
    reason: 'Conflict: known priced inputs exceed Mercury’s Treads cost. Preserve the negative residual and reject both the source exclusion price and any derived candidate point.',
  }),
};

export const riftDeckCandidateDerivations = {
  maxMana: {
    ...deriveRiftDeckStat('maxMana', riftDeckCandidateArtifact.records, { abilityHaste: 60 }),
    status: 'conflict' as const,
    confidence: 'conflict' as const,
    estimateKind: 'unknown' as const,
    goldPerPoint: null,
    lowerBound: null,
    upperBound: null,
    formula: 'Wild Rift Gold Efficiency Max Mana reference × frozen Rift Deck Tear row × unverified patch context: unresolved three-way conflict',
    reason: 'Three-way conflict among the pinned Wild Rift Gold Efficiency Max Mana reference, the unversioned frozen Rift Deck Tear row, and the unverified patch context; preserve the source stat but assign no numeric point value.',
  },
  magicPenetrationPercent: deriveRiftDeckStat('magicPenetrationPercent', riftDeckCandidateArtifact.records, { abilityPower: 25 }),
  lifestealPercent: deriveRiftDeckStat('lifestealPercent', riftDeckCandidateArtifact.records, { attackDamage: 500 / 12 }, [cetroLifestealOverride]),
  healAndShieldStrengthPercent: deriveRiftDeckStat('healAndShieldStrengthPercent', riftDeckCandidateArtifact.records, { maxHealth: 500 / 150, abilityHaste: 60 }),
  healthRegenerationPercent: deriveRiftDeckStat('healthRegenerationPercent', riftDeckCandidateArtifact.records, { maxHealth: 500 / 150, abilityHaste: 60 }),
  magicPenetration: deriveRiftDeckStat('magicPenetration', riftDeckCandidateArtifact.records, { attackDamage: 500 / 12 }),
};
