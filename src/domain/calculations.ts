import type { Item } from './schemas';

export type EfficiencyResult = {
  status: 'complete' | 'partial';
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
  const complete = breakdown.every((entry) => entry.value != null);
  return { status: complete ? 'complete' : 'partial', value: complete && item.cost > 0 ? (statValue / item.cost) * 100 : null, statValue, breakdown };
}
