import type { Item } from './schemas';

export type InventoryEntry = { itemId: string; instanceId: string };
export type PurchaseEvent = {
  type: 'Purchase';
  itemId: string;
  consumedItemIds: string[];
  transactionCost: number;
};

export type TimelineState = {
  inventory: InventoryEntry[];
  events: PurchaseEvent[];
  cumulativeSpend: number;
};

export type PurchaseRejection = {
  ok: false;
  code: 'UNKNOWN_ITEM' | 'SLOT_LIMIT' | 'BOOT_LINE_LIMIT' | 'MISSING_RECIPE_COMPONENT';
  message: string;
};

export type PurchaseSuccess = { ok: true; state: TimelineState; event: PurchaseEvent };
export type PurchaseResult = PurchaseSuccess | PurchaseRejection;

const emptyState = (): TimelineState => ({ inventory: [], events: [], cumulativeSpend: 0 });

const countBootLines = (inventory: InventoryEntry[], itemsById: Map<string, Item>): number =>
  inventory.filter(({ itemId }) => itemsById.get(itemId)?.tags.includes('boots') ?? false).length;

const findRecipeComponents = (state: TimelineState, item: Item): InventoryEntry[] => {
  const remaining = [...state.inventory];
  return item.buildsFrom.map((componentId) => {
    const index = remaining.findIndex((entry) => entry.itemId === componentId);
    if (index < 0) return undefined;
    return remaining.splice(index, 1)[0];
  }).filter((entry): entry is InventoryEntry => Boolean(entry));
};

export function createEmptyTimeline(): TimelineState {
  return emptyState();
}

export function purchaseItem(state: TimelineState, items: readonly Item[], itemId: string): PurchaseResult {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const item = itemsById.get(itemId);
  if (!item) return { ok: false, code: 'UNKNOWN_ITEM', message: `Unknown item: ${itemId}.` };

  const existingBoots = countBootLines(state.inventory, itemsById);
  const isBoot = item.tags.includes('boots');
  const componentEntries = item.buildsFrom.length ? findRecipeComponents(state, item) : [];
  const hasCompleteRecipe = componentEntries.length === item.buildsFrom.length;
  const consumes = hasCompleteRecipe ? componentEntries : [];
  const nextSlotCount = state.inventory.length - consumes.length + 1;

  if (nextSlotCount > 6) {
    return { ok: false, code: 'SLOT_LIMIT', message: 'The purchase would exceed six inventory slots.' };
  }
  if (isBoot && existingBoots > 0 && !consumes.some((entry) => itemsById.get(entry.itemId)?.tags.includes('boots'))) {
    return { ok: false, code: 'BOOT_LINE_LIMIT', message: 'Only one boot line is allowed.' };
  }
  if (item.buildsFrom.length > 0 && !hasCompleteRecipe) {
    return {
      ok: false,
      code: 'MISSING_RECIPE_COMPONENT',
      message: `Missing components for ${item.name}.`,
    };
  }

  const consumedIds = consumes.map((entry) => entry.instanceId);
  const consumedCost = consumes.reduce((sum, entry) => sum + (itemsById.get(entry.itemId)?.cost ?? 0), 0);
  const transactionCost = Math.max(0, item.cost - consumedCost);
  const remainingInventory = state.inventory.filter((entry) => !consumedIds.includes(entry.instanceId));
  const instanceId = `${item.id}:${state.events.length + 1}`;
  const nextState: TimelineState = {
    inventory: [...remainingInventory, { itemId: item.id, instanceId }],
    events: [...state.events, { type: 'Purchase', itemId, consumedItemIds: consumedIds, transactionCost }],
    cumulativeSpend: state.cumulativeSpend + transactionCost,
  };

  return { ok: true, state: nextState, event: nextState.events.at(-1)! };
}

/** Replays canonical item identities after a position change. */
export function replayPurchaseOrder(itemIds: readonly string[], items: readonly Item[]): TimelineState {
  let state = createEmptyTimeline();
  for (const itemId of itemIds) {
    const result = purchaseItem(state, items, itemId);
    if (!result.ok) return state;
    state = result.state;
  }
  return state;
}

export function reorderTimeline(state: TimelineState, fromIndex: number, toIndex: number, items: readonly Item[]): TimelineState {
  if (!Number.isInteger(fromIndex) || !Number.isInteger(toIndex) || fromIndex < 0 || toIndex < 0 || fromIndex >= state.events.length || toIndex >= state.events.length) return state;
  const itemIds = state.events.map((event) => event.itemId);
  const [moved] = itemIds.splice(fromIndex, 1);
  itemIds.splice(toIndex, 0, moved);
  return replayPurchaseOrder(itemIds, items);
}
