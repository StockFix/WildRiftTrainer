import type { DemoChampion, DemoItem } from './data/demo-snapshot';
import type { InventoryEntry } from './domain/timeline';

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

export function calculateChampionStats(champion: DemoChampion, level: number, itemStats: Record<string, number>): Record<string, number> {
  const stats = { ...champion.baseStats };
  for (const [stat, growth] of Object.entries(champion.growthStats)) stats[stat] = (stats[stat] ?? 0) + growth * Math.max(0, level - 1);
  for (const [stat, value] of Object.entries(itemStats)) stats[stat] = (stats[stat] ?? 0) + value;
  return stats;
}
