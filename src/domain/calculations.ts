import type { Item } from './schemas';

/**
 * Derive raw stat prices from base components only. Effects are intentionally
 * ignored: they belong to separate evaluation panels, not raw efficiency.
 */
export function deriveGoldValuesFromBaseItems(items: Item[]): Record<string, number> {
  const values: Record<string, number> = {};
  for (const item of items) {
    if (item.buildsFrom.length > 0 || item.cost <= 0) continue;
    for (const [stat, quantity] of Object.entries(item.stats)) {
      if (quantity <= 0) continue;
      const goldPerPoint = item.cost / quantity;
      const existing = values[stat];
      if (existing != null && existing !== goldPerPoint) {
        throw new Error(`Conflicting base gold values for ${stat}: ${existing} and ${goldPerPoint}.`);
      }
      values[stat] = goldPerPoint;
    }
  }
  return values;
}

export type EfficiencyResult = {
  status: 'complete' | 'partial' | 'unavailable';
  value: number | null;
  statValue: number;
  breakdown: { stat: string; quantity: number; goldPerPoint: number | null; value: number | null }[];
};

export function calculateItemEfficiency(item: Item, values: Record<string, number>): EfficiencyResult {
  const breakdown = Object.entries(item.stats).map(([stat, quantity]) => {
    const goldPerPoint = values[stat] ?? null;
    return { stat, quantity, goldPerPoint, value: goldPerPoint == null ? null : quantity * goldPerPoint };
  });
  const statValue = breakdown.reduce((sum, entry) => sum + (entry.value ?? 0), 0);
  const complete = breakdown.length > 0 && breakdown.every((entry) => entry.value != null);
  const unavailable = breakdown.every((entry) => entry.value == null);
  return { status: complete ? 'complete' : unavailable ? 'unavailable' : 'partial', value: complete && item.cost > 0 ? (statValue / item.cost) * 100 : null, statValue, breakdown };
}
