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
    expect(result.breakdown[0]).toMatchObject({ stat: 'attackDamage', quantity: 30, goldPerPoint: 50, value: 1500, status: 'priced', estimateKind: 'point', evidence: { estimateKind: 'point', lowerBound: 50, upperBound: 50, derivationStatus: 'direct' } });
    expect(result.knownMinimumPercentage).toBe(150);
    expect(result.coverage).toEqual({ priced: 1, derivedCandidate: 0, partial: 0, unpriced: 0, excluded: 0, unknown: 0, conflict: 0, total: 1, percentage: 100, candidatePercentage: 100 });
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
      { attackDamage: 50 },
      { attackDamage: 'priced', tenacityPercent: 'conflict' },
    );
    expect(result.status).toBe('partial');
    expect(result.statValue).toBe(500);
    expect(result.value).toBeNull();
    expect(result.knownMinimumPercentage).toBe(50);
    expect(result.coverage).toEqual({ priced: 1, derivedCandidate: 0, partial: 0, unpriced: 0, excluded: 0, unknown: 0, conflict: 1, total: 2, percentage: 50, candidatePercentage: 50 });
    expect(result.breakdown).toMatchObject([
      { stat: 'attackDamage', quantity: 10, goldPerPoint: 50, value: 500, status: 'priced', estimateKind: 'point', evidence: { derivationStatus: 'direct' } },
      { stat: 'tenacityPercent', quantity: 20, goldPerPoint: null, value: null, status: 'conflict', estimateKind: 'unknown', evidence: { derivationStatus: 'conflict' } },
    ]);
  });
});
