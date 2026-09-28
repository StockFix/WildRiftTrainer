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
  knownMinimumPercentage: number | null;
  coverage: {
    priced: number;
    unpriced: number;
    excluded: number;
    total: number;
    percentage: number;
  };
  breakdown: {
    stat: string;
    quantity: number;
    goldPerPoint: number | null;
    value: number | null;
    status: 'priced' | 'unpriced' | 'excluded';
  }[];
};

export function calculateItemEfficiency(item: Item, values: Record<string, number>, statuses: Record<string, 'priced' | 'unpriced' | 'excluded'> = {}): EfficiencyResult {
  const breakdown = Object.entries(item.stats).map(([stat, quantity]) => {
    const status = statuses[stat] ?? (values[stat] == null ? 'unpriced' : 'priced');
    const goldPerPoint = status === 'priced' ? values[stat] ?? null : null;
    return { stat, quantity, goldPerPoint, value: goldPerPoint == null ? null : quantity * goldPerPoint, status };
  });
  const statValue = breakdown.reduce((sum, entry) => sum + (entry.value ?? 0), 0);
  const complete = breakdown.length > 0 && breakdown.every((entry) => entry.value != null);
  const unavailable = breakdown.every((entry) => entry.value == null);
  const coverage = {
    priced: breakdown.filter((entry) => entry.status === 'priced' && entry.value != null).length,
    unpriced: breakdown.filter((entry) => entry.status === 'unpriced').length,
    excluded: breakdown.filter((entry) => entry.status === 'excluded').length,
    total: breakdown.length,
    percentage: breakdown.length === 0 ? 0 : (breakdown.filter((entry) => entry.status === 'priced' && entry.value != null).length / breakdown.length) * 100,
  };
  const knownMinimumPercentage = item.cost > 0 ? (statValue / item.cost) * 100 : null;
  return { status: complete ? 'complete' : unavailable ? 'unavailable' : 'partial', value: complete && item.cost > 0 ? knownMinimumPercentage : null, knownMinimumPercentage, coverage, statValue, breakdown };
}
