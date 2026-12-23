import { itemCandidateSchema, type ItemCandidate } from './candidate-schemas';

type LegacyCatalogItem = {
  id: string;
  name: string;
  category?: string;
  cost: number;
  stats?: { name: string; value: number }[];
  image?: string;
};

const statKey: Record<string, string> = {
  'Attack Damage': 'attackDamage',
  'Ability Power': 'abilityPower',
  Armor: 'armor',
  'Magic Resist': 'magicResist',
  'Max Health': 'maxHealth',
  'Max Mana': 'maxMana',
  'Attack Speed': 'attackSpeedPercent',
  '% Attack Speed': 'attackSpeedPercent',
  '% Critical Rate': 'criticalChancePercent',
  '% Move Speed': 'moveSpeedPercent',
  'Move Speed': 'moveSpeed',
};

export function extractLegacyItemCandidates(items: readonly LegacyCatalogItem[], capturedAt: string): ItemCandidate[] {
  return items.map((item) => {
    const excludedByAsset = item.image?.includes('communitydragon') || item.image?.includes('project.jade');
    const stats = Object.fromEntries((item.stats ?? []).map((entry) => [statKey[entry.name] ?? `unmapped:${entry.name}`, entry.value]));
    return itemCandidateSchema.parse({
      id: item.id,
      name: item.name,
      cost: item.cost,
      stats,
      category: item.category,
      sourceCategories: item.category ? item.category.split(',').map((token) => token.trim()).filter(Boolean) : [],
      baseStats: Object.entries(stats).map(([mappedStat, value]) => ({ sourceType: mappedStat, value, mappedStat, status: 'recognized' as const })),
      permanentPassives: [],
      conditionalPassives: [],
      evaluatedVariants: [],
      buildsFrom: [],
      tags: [],
      assetUrl: item.image,
      provenance: {
        sourceId: 'legacy-catalog-gold-efficiency-candidate',
        capturedAt,
        status: excludedByAsset ? 'excluded' : 'candidate',
        reason: excludedByAsset ? 'Legacy asset is not approved for the Wild Rift MVP.' : 'Requires independent item and recipe verification.',
      },
    });
  });
}
