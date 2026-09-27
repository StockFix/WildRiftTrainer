import { describe, expect, it } from 'vitest';
import { createEmptyTimeline, purchaseItem } from '../src/domain/timeline';
import type { Item } from '../src/domain/schemas';

const item = (partial: Partial<Item> & Pick<Item, 'id' | 'name' | 'cost'>): Item => {
  const { id, name, cost, ...rest } = partial;
  return {
    id,
    name,
    cost,
    stats: {},
    passives: [],
    actives: [],
    buildsFrom: [],
    buildsInto: [],
    tags: [],
    patchId: '7.2e',
    ...rest,
  };
};

const sword = item({ id: 'item.sword', name: 'Sword', cost: 500 });
const boots = item({ id: 'item.boots', name: 'Boots', cost: 500, tags: ['boots'] });
const upgradedBoots = item({ id: 'item.boots.upgraded', name: 'Upgraded Boots', cost: 1000, buildsFrom: ['item.boots'], tags: ['boots'] });
const completed = item({ id: 'item.completed', name: 'Completed Item', cost: 1200, buildsFrom: ['item.sword'] });

it('records a legal purchase with its incremental cost', () => {
  const result = purchaseItem(createEmptyTimeline(), [sword], sword.id);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.event.transactionCost).toBe(500);
  expect(result.state.cumulativeSpend).toBe(500);
});

it('completes a recipe atomically and charges only the remaining cost', () => {
  const first = purchaseItem(createEmptyTimeline(), [sword, completed], sword.id);
  expect(first.ok).toBe(true);
  if (!first.ok) return;

  const second = purchaseItem(first.state, [sword, completed], completed.id);
  expect(second.ok).toBe(true);
  if (!second.ok) return;
  expect(second.event.consumedItemIds).toEqual(['item.sword:1']);
  expect(second.event.transactionCost).toBe(700);
  expect(second.state.inventory.map((entry) => entry.itemId)).toEqual(['item.completed']);
});

it('rejects a recipe when a required component is absent', () => {
  const result = purchaseItem(createEmptyTimeline(), [sword, completed], completed.id);
  expect(result).toMatchObject({ ok: false, code: 'MISSING_RECIPE_COMPONENT' });
});

it('rejects a second boot line', () => {
  const first = purchaseItem(createEmptyTimeline(), [boots, upgradedBoots], boots.id);
  expect(first.ok).toBe(true);
  if (!first.ok) return;

  const second = purchaseItem(first.state, [boots, upgradedBoots], boots.id);
  expect(second).toMatchObject({ ok: false, code: 'BOOT_LINE_LIMIT' });
});
