import { describe, expect, it } from 'vitest';
import { createEmptyTimeline, purchaseItem, removeTimelineEvent, replaceTimelineEvent } from '../src/domain/timeline';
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

it('rejects a duplicate non-boot item in the current build', () => {
  const first = purchaseItem(createEmptyTimeline(), [sword], sword.id);
  expect(first.ok).toBe(true);
  if (!first.ok) return;
  expect(purchaseItem(first.state, [sword], sword.id)).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM' });
});

it('removes and replaces an exact timeline position, replaying spend deterministically', () => {
  const shield = item({ id: 'item.shield', name: 'Shield', cost: 700 });
  const wand = item({ id: 'item.wand', name: 'Wand', cost: 900, stats: { abilityPower: 20 } });
  let state = createEmptyTimeline();
  for (const entry of [sword, shield]) {
    const result = purchaseItem(state, [sword, shield, wand], entry.id);
    expect(result.ok).toBe(true);
    if (result.ok) state = result.state;
  }
  const replacement = replaceTimelineEvent(state, 0, wand.id, [sword, shield, wand]);
  expect(replacement.ok).toBe(true);
  if (!replacement.ok) return;
  expect(replacement.state.events.map((event) => event.itemId)).toEqual([wand.id, shield.id]);
  expect(replacement.state.cumulativeSpend).toBe(1600);
  const removed = removeTimelineEvent(replacement.state, 0, [sword, shield, wand]);
  expect(removed.events.map((event) => event.itemId)).toEqual([shield.id]);
  expect(removed.cumulativeSpend).toBe(700);
});

it('does not replace a position with an item already used elsewhere', () => {
  const shield = item({ id: 'item.shield', name: 'Shield', cost: 700 });
  let state = createEmptyTimeline();
  for (const entry of [sword, shield]) {
    const result = purchaseItem(state, [sword, shield], entry.id);
    if (result.ok) state = result.state;
  }
  expect(replaceTimelineEvent(state, 0, shield.id, [sword, shield])).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM' });
});

it('rejects re-purchasing an item after its inventory entry was consumed', () => {
  const component = item({ id: 'item.component', name: 'Component', cost: 300 });
  const finished = item({ id: 'item.finished', name: 'Finished', cost: 900, buildsFrom: [component.id] });
  const first = purchaseItem(createEmptyTimeline(), [component, finished], component.id);
  expect(first.ok).toBe(true);
  if (!first.ok) return;
  const complete = purchaseItem(first.state, [component, finished], finished.id);
  expect(complete.ok).toBe(true);
  if (!complete.ok) return;
  expect(purchaseItem(complete.state, [component, finished], component.id)).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM' });
});
