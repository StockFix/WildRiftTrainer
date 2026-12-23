import type { DemoChampion, DemoItem } from './data/demo-snapshot';
import type { InventoryEntry } from './domain/timeline';

export type StatMap = Record<string, number>;

/**
 * Growth formula reviewed against the Wild Rift data module's stat fields and
 * the documented League/Wild Rift champion-stat equation. The champion
 * numbers remain candidate data; this formula is only a deterministic local
 * demo rule and is not evidence that the captured values are patch-verified.
 *
 * For regular stats the level term is:
 *   growth * (level - 1) * (0.7025 + 0.0175 * (level - 1))
 *
 * Wild Rift stores attack-speed growth as a percentage and exposes an attack
 * speed ratio. Its growth term therefore passes through the ratio and /100.
 */
export type ChampionGrowthFormula = (base: number, growth: number, level: number, stat: string, rule: string | undefined, attackSpeedRatio?: number) => number;

export const WILD_RIFT_GROWTH_FORMULA_SOURCE = 'https://wiki.leagueoflegends.com/en-us/Champion_statistic';
export const WILD_RIFT_CHAMPION_DATA_SOURCE = 'https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw';

export const wildRiftCandidateGrowth: ChampionGrowthFormula = (base, growth, level, stat, _rule, attackSpeedRatio = 1) => {
  const boundedLevel = Math.max(1, Math.min(15, Number.isFinite(level) ? level : 1));
  const levelsGained = boundedLevel - 1;
  const growthTerm = growth * levelsGained * (0.7025 + 0.0175 * levelsGained);
  return stat === 'attackSpeed'
    ? base + (growthTerm / 100) * attackSpeedRatio
    : base + growthTerm;
};

/** Backwards-compatible name for callers that explicitly request no growth. */
export const unverifiedCandidateGrowth: ChampionGrowthFormula = (base) => base;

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

export function calculateChampionInnateStats(champion: DemoChampion, level: number, growthFormula: ChampionGrowthFormula = wildRiftCandidateGrowth): StatMap {
  const stats = { ...champion.baseStats };
  for (const [stat, growth] of Object.entries(champion.growthStats)) {
    stats[stat] = growthFormula(stats[stat] ?? 0, growth, level, stat, champion.growthRules[stat], champion.baseStats.attackSpeedRatio);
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

export function calculateChampionStats(champion: DemoChampion, level: number, itemStats: StatMap, growthFormula: ChampionGrowthFormula = wildRiftCandidateGrowth): StatMap {
  const stats = calculateChampionInnateStats(champion, level, growthFormula);
  for (const [stat, value] of Object.entries(itemStats)) stats[stat] = (stats[stat] ?? 0) + value;
  return stats;
}
