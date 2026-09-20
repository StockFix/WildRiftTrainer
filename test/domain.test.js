import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBuild, calculateItemEfficiency, rankBuilds } from '../src/domain.js';

const values = { attackDamage: 35, criticalChance: 40 };
const sword = { id: 'sword', cost: 500, stats: { attackDamage: 12 } };
const crit = { id: 'crit', cost: 1000, stats: { attackDamage: 20, criticalChance: 25 } };

test('calculates complete item efficiency from explicit stats', () => {
  assert.deepEqual(calculateItemEfficiency(sword, values), { status: 'complete', value: 84, statValue: 420, breakdown: [{ stat: 'attackDamage', quantity: 12, goldPerPoint: 35, value: 420 }], warnings: [] });
});

test('marks an item partial when a base value is missing', () => {
  const result = calculateItemEfficiency({ ...sword, stats: { attackDamage: 12, unknown: 1 } }, values);
  assert.equal(result.status, 'partial');
  assert.equal(result.value, null);
  assert.match(result.warnings[0], /unknown/);
});

test('calculates build cost and rejects duplicate items with a warning', () => {
  const result = calculateBuild([sword, sword], values);
  assert.equal(result.cost, 1000);
  assert.equal(result.status, 'warning');
  assert.equal(result.warnings.length, 1);
});

test('ranks builds by win rate and marks insufficient samples', () => {
  const result = rankBuilds([{ id: 'a', games: 10, winRate: 60 }, { id: 'b', games: 100, winRate: 55 }], { minimumGames: 50 });
  assert.equal(result[0].id, 'a');
  assert.equal(result[0].eligible, false);
  assert.equal(result[1].eligible, true);
});
