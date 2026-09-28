import { describe, expect, it } from 'vitest';
import { calculateItemEfficiency, deriveGoldValuesFromBaseItems } from '../src/domain/calculations';
import type { Item } from '../src/domain/schemas';

const item = (id: string, cost: number, stats: Record<string, number>): Item => ({
  id,
  name: id,
  cost,
  stats,
  passives: [],
  actives: [],
  buildsFrom: [],
  buildsInto: [],
  tags: [],
  patchId: '7.3',
});

describe('base-stat gold efficiency', () => {
  it('values a 1000-gold item with 30 AD at 150% when the base is 500 for 10 AD', () => {
    const result = calculateItemEfficiency(item('item.test', 1000, { attackDamage: 30 }), { attackDamage: 50 });
    expect(result.statValue).toBe(1500);
    expect(result.value).toBe(150);
    expect(result.breakdown).toEqual([{ stat: 'attackDamage', quantity: 30, goldPerPoint: 50, value: 1500, status: 'priced' }]);
    expect(result.knownMinimumPercentage).toBe(150);
    expect(result.coverage).toEqual({ priced: 1, unpriced: 0, excluded: 0, total: 1, percentage: 100 });
  });

  it('derives the value of a stat from a verified base component, not a passive or active', () => {
    const result = deriveGoldValuesFromBaseItems([
      item('item.long-sword', 500, { attackDamage: 10 }),
      item('item.passive-only', 1000, {}),
    ]);
    expect(result).toEqual({ attackDamage: 50 });
  });

  it('does not report a percentage when no verified gold values exist', () => {
    const result = calculateItemEfficiency(item('item.unpriced', 1000, { attackDamage: 30 }), {});
    expect(result.status).toBe('unavailable');
    expect(result.value).toBeNull();
  });

  it('keeps excluded prices out of the known subtotal and marks their provenance', () => {
    const result = calculateItemEfficiency(
      item('item.excluded', 1000, { attackDamage: 10, tenacityPercent: 20 }),
      { attackDamage: 50, tenacityPercent: 10.33 },
      { attackDamage: 'priced', tenacityPercent: 'excluded' },
    );
    expect(result.status).toBe('partial');
    expect(result.statValue).toBe(500);
    expect(result.value).toBeNull();
    expect(result.knownMinimumPercentage).toBe(50);
    expect(result.coverage).toEqual({ priced: 1, unpriced: 0, excluded: 1, total: 2, percentage: 50 });
    expect(result.breakdown).toEqual([
      { stat: 'attackDamage', quantity: 10, goldPerPoint: 50, value: 500, status: 'priced' },
      { stat: 'tenacityPercent', quantity: 20, goldPerPoint: null, value: null, status: 'excluded' },
    ]);
  });
});
