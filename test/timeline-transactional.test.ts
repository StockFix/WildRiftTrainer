import { describe, expect, it } from 'vitest';
import {
  PATCH_7_3_CANDIDATE_TIMELINE_RULES,
  createEmptyTimeline,
  purchaseItem,
  removeTimelineEvent,
  reorderTimeline,
  replayPurchaseOrder,
  replaceTimelineEvent,
  type TimelineState,
} from '../src/domain/timeline';
import type { Item } from '../src/domain/schemas';

const item = (partial: Partial<Item> & Pick<Item, 'id' | 'name' | 'cost'>): Item => {
  const { id, name, cost, ...rest } = partial;
  return {
    id, name, cost, stats: {}, passives: [], actives: [], buildsFrom: [], buildsInto: [], tags: [], patchId: '7.2e', ...rest,
  };
};

const component = item({ id: 'item.component', name: 'Component', cost: 300, buildsInto: ['item.finished'] });
const finished = item({ id: 'item.finished', name: 'Finished', cost: 900, buildsFrom: [component.id] });
const other = item({ id: 'item.other', name: 'Other', cost: 700 });
const catalog = [component, finished, other];

function buy(ids: readonly string[], rules?: Parameters<typeof purchaseItem>[3]): TimelineState {
  let state = createEmptyTimeline();
  for (const id of ids) {
    const result = purchaseItem(state, catalog, id, rules);
    if (!result.ok) throw new Error(result.message);
    state = result.state;
  }
  return state;
}

describe('transactional timeline edits', () => {
  it('fails closed when conflicting catalog records reuse an item ID', () => {
    const first = item({ id: 'item.same-id', name: 'First definition', cost: 1000 });
    const last = item({ id: 'item.same-id', name: 'Last definition', cost: 2000 });
    const before = JSON.stringify(createEmptyTimeline());
    const result = purchaseItem(createEmptyTimeline(), [first, last], first.id, PATCH_7_3_CANDIDATE_TIMELINE_RULES);

    expect(result).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM_ID', affectedEvent: { index: 0, itemId: first.id } });
    if (result.ok) return;
    expect(result.reason).toContain('item.same-id');
    expect(JSON.stringify(createEmptyTimeline())).toBe(before);
    expect(replayPurchaseOrder([first.id], [first, last], PATCH_7_3_CANDIDATE_TIMELINE_RULES)).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM_ID' });
  });

  it('rejects reordering a dependency and preserves the canonical draft byte-for-byte', () => {
    const state = buy([component.id, finished.id]);
    const before = JSON.stringify(state);
    const result = reorderTimeline(state, 1, 0, catalog);

    expect(result).toMatchObject({ ok: false, code: 'MISSING_RECIPE_COMPONENT', affectedEvent: { index: 0, itemId: finished.id } });
    if (result.ok) return;
    expect(result.reason).toContain('Missing components');
    expect(result.state).toBe(state);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('rejects removing a required dependency without truncating later events', () => {
    const state = buy([component.id, finished.id]);
    const before = JSON.stringify(state);
    const result = removeTimelineEvent(state, 0, catalog);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('MISSING_RECIPE_COMPONENT');
    expect(result.affectedEvent).toEqual({ index: 0, itemId: finished.id });
    expect(result.state).toBe(state);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('rejects an invalid replacement transactionally and reports the first failed event', () => {
    const state = buy([component.id, finished.id]);
    const before = JSON.stringify(state);
    const result = replaceTimelineEvent(state, 0, other.id, catalog);

    expect(result).toMatchObject({ ok: false, code: 'MISSING_RECIPE_COMPONENT', affectedEvent: { index: 1, itemId: finished.id } });
    if (result.ok) return;
    expect(result.state).toBe(state);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('reports the first replay failure for duplicate replacements in either direction', () => {
    const earlierDuplicate = buy([component.id, other.id]);
    const earlierBefore = JSON.stringify(earlierDuplicate);
    const replacingEarlier = replaceTimelineEvent(earlierDuplicate, 0, other.id, catalog);

    expect(replacingEarlier).toMatchObject({
      ok: false,
      code: 'DUPLICATE_ITEM',
      reason: 'Other is already in the build.',
      affectedEvent: { index: 1, itemId: other.id },
    });
    if (replacingEarlier.ok) return;
    expect(replacingEarlier.state).toBe(earlierDuplicate);
    expect(JSON.stringify(earlierDuplicate)).toBe(earlierBefore);

    const laterDuplicate = buy([other.id, component.id]);
    const laterBefore = JSON.stringify(laterDuplicate);
    const replacingLater = replaceTimelineEvent(laterDuplicate, 1, other.id, catalog);

    expect(replacingLater).toMatchObject({
      ok: false,
      code: 'DUPLICATE_ITEM',
      reason: 'Other is already in the build.',
      affectedEvent: { index: 1, itemId: other.id },
    });
    if (replacingLater.ok) return;
    expect(replacingLater.state).toBe(laterDuplicate);
    expect(JSON.stringify(laterDuplicate)).toBe(laterBefore);
  });

  it('returns a typed replay failure instead of an empty successful timeline', () => {
    const result = replayPurchaseOrder([finished.id], catalog);
    expect(result).toMatchObject({ ok: false, code: 'MISSING_RECIPE_COMPONENT', affectedEvent: { index: 0, itemId: finished.id } });
    if (result.ok) return;
    expect(result.state.events).toEqual([]);
    expect(result.reason).toContain('Missing components');
  });

  it('separates historical component repetition from completed-item duplicate policy', () => {
    const rules = { ...PATCH_7_3_CANDIDATE_TIMELINE_RULES, requireEmptyRecipes: false, transactionCost: 'recipe-delta' as const, historicalDuplicatePolicy: 'allow-components' as const };
    const first = purchaseItem(createEmptyTimeline(), catalog, component.id, rules);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const repeated = purchaseItem(first.state, catalog, component.id, rules);
    expect(repeated.ok).toBe(true);
    if (!repeated.ok) return;
    expect(repeated.state.events.map((event) => event.itemId)).toEqual([component.id, component.id]);

    const completed = purchaseItem(repeated.state, catalog, finished.id, rules);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(purchaseItem(completed.state, catalog, finished.id, rules)).toMatchObject({ ok: false, code: 'DUPLICATE_ITEM' });
  });
});

it('enforces the Patch 7.3 candidate direct-only policy', () => {
  const direct = item({ id: 'item.direct', name: 'Direct', cost: 600 });
  let state = createEmptyTimeline();
  for (const entry of [
    item({ id: 'item.one', name: 'One', cost: 100 }), item({ id: 'item.two', name: 'Two', cost: 200 }), item({ id: 'item.three', name: 'Three', cost: 300 }),
    item({ id: 'item.four', name: 'Four', cost: 400 }), item({ id: 'item.five', name: 'Five', cost: 500 }), direct,
  ]) {
    const result = purchaseItem(state, [entry], entry.id, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
    expect(result.ok).toBe(true);
    if (result.ok) state = result.state;
  }
  expect(purchaseItem(state, [item({ id: 'item.seven', name: 'Seven', cost: 700 })], 'item.seven', PATCH_7_3_CANDIDATE_TIMELINE_RULES)).toMatchObject({ ok: false, code: 'SLOT_LIMIT' });
  const boot = item({ id: 'item.boots', name: 'Boots', cost: 500, tags: ['boots'] });
  const bootState = purchaseItem(createEmptyTimeline(), [boot], boot.id, PATCH_7_3_CANDIDATE_TIMELINE_RULES);
  expect(bootState.ok).toBe(true);
  if (!bootState.ok) return;
  expect(purchaseItem(bootState.state, [boot], boot.id, PATCH_7_3_CANDIDATE_TIMELINE_RULES)).toMatchObject({ ok: false, code: 'BOOT_LINE_LIMIT' });
  expect(purchaseItem(createEmptyTimeline(), [finished], finished.id, PATCH_7_3_CANDIDATE_TIMELINE_RULES)).toMatchObject({ ok: false, code: 'NON_EMPTY_RECIPE' });
});
