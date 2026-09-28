import type { DemoChampion, DemoItem } from './data/demo-snapshot';
import type { InventoryEntry } from './domain/timeline';

export type StatMap = Record<string, number>;

/**
 * Candidate demo growth seam. The bundled champion artifact only exposes a
 * linear growth marker, so this function is deliberately isolated from item
 * and passive aggregation. A verified patch formula can replace this seam
 * without changing the rest of the evaluation pipeline.
 */
export type ChampionGrowthFormula = (base: number, growth: number, level: number, stat: string, rule: string | undefined) => number;

export const linearCandidateGrowth: ChampionGrowthFormula = (base, growth, level) => base + growth * Math.max(0, level - 1);

export function sumItemStats(itemIds: readonly string[], items: readonly DemoItem[]): Record<string, number> {
  return itemIds.reduce<Record<string, number>>((totals, itemId) => {
    const item = items.find((candidate) => candidate.id === itemId);
    for (const [stat, value] of Object.entries(item?.stats ?? {})) totals[stat] = (totals[stat] ?? 0) + value;
    return totals;
  }, {});
}

export function sumInventoryStats(inventory: readonly InventoryEntry[], items: readonly DemoItem[]): Record<string, number> {
  return sumItemStats(inventory.map((entry) => entry.itemId), items);
}

export function calculateChampionInnateStats(champion: DemoChampion, level: number, growthFormula: ChampionGrowthFormula = linearCandidateGrowth): StatMap {
  const stats = { ...champion.baseStats };
  for (const [stat, growth] of Object.entries(champion.growthStats)) {
    stats[stat] = growthFormula(stats[stat] ?? 0, growth, level, stat, champion.growthRules[stat]);
  }
  return stats;
}

export function mergeStatMaps(...maps: readonly StatMap[]): StatMap {
  return maps.reduce<StatMap>((totals, map) => {
    for (const [stat, value] of Object.entries(map)) totals[stat] = (totals[stat] ?? 0) + value;
    return totals;
  }, {});
}

export function subtractStatMaps(left: StatMap, right: StatMap): StatMap {
  const stats = { ...left };
  for (const [stat, value] of Object.entries(right)) stats[stat] = (stats[stat] ?? 0) - value;
  return stats;
}

export function calculateChampionStats(champion: DemoChampion, level: number, itemStats: StatMap, growthFormula: ChampionGrowthFormula = linearCandidateGrowth): StatMap {
  const stats = calculateChampionInnateStats(champion, level, growthFormula);
  for (const [stat, value] of Object.entries(itemStats)) stats[stat] = (stats[stat] ?? 0) + value;
  return stats;
}
