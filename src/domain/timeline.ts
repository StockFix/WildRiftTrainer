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

export type TimelineRuleContract = {
  /** Stable identifier for the rules used to derive this timeline. */
  version: string;
  maxInventorySlots: number;
  maxBootLines: number;
  /** Candidate datasets use an empty recipe graph and charge each item directly. */
  requireEmptyRecipes: boolean;
  transactionCost: 'recipe-delta' | 'full-direct';
  /** Whether an item already present in the canonical history can be bought again. */
  historicalDuplicatePolicy: 'reject' | 'allow-components';
  /** Candidate builds reject repeated completed-item IDs regardless of history policy. */
  duplicateCompletedItemPolicy: 'reject' | 'allow';
  /** Optional seam for synthetic fixtures whose component metadata is explicit. */
  componentPredicate?: (item: Item) => boolean;
  allowRepeatedComponents?: boolean;
};

export const DEFAULT_TIMELINE_RULES: TimelineRuleContract = {
  version: 'timeline-recipes-v1',
  maxInventorySlots: 6,
  maxBootLines: 1,
  requireEmptyRecipes: false,
  transactionCost: 'recipe-delta',
  historicalDuplicatePolicy: 'reject',
  duplicateCompletedItemPolicy: 'reject',
};

/** Patch 7.3 local candidate contract: no recipes, no inferred components, direct full cost. */
export const PATCH_7_3_CANDIDATE_TIMELINE_RULES: TimelineRuleContract = {
  version: 'candidate-completed-items-only-v2',
  maxInventorySlots: 6,
  maxBootLines: 1,
  requireEmptyRecipes: true,
  transactionCost: 'full-direct',
  historicalDuplicatePolicy: 'reject',
  duplicateCompletedItemPolicy: 'reject',
};

/** Explicit alias used by candidate/demo adapters; keep the policy identity stable. */
export const CANDIDATE_DEMO_TIMELINE_RULES = PATCH_7_3_CANDIDATE_TIMELINE_RULES;

export type TimelineRules = Partial<TimelineRuleContract>;

export type ItemCatalogValidation<T extends Item = Item> =
  | { ok: true; itemsById: ReadonlyMap<string, T> }
  | { ok: false; duplicateIds: readonly string[]; message: string };

export type PurchaseRejection = {
  ok: false;
  code: 'UNKNOWN_ITEM' | 'INVALID_COST' | 'DUPLICATE_ITEM_ID' | 'SLOT_LIMIT' | 'BOOT_LINE_LIMIT' | 'MISSING_RECIPE_COMPONENT' | 'DUPLICATE_ITEM' | 'NON_EMPTY_RECIPE' | 'INVALID_POSITION';
  message: string;
  reason: string;
  affectedEvent: { index: number; itemId: string };
};

export type PurchaseSuccess = { ok: true; state: TimelineState; event: PurchaseEvent };
export type PurchaseResult = PurchaseSuccess | PurchaseRejection;

export type TimelineEditRejection = TimelineState & PurchaseRejection & { state: TimelineState };
export type TimelineReplayFailure = TimelineEditRejection;
export type TimelineReplayResult =
  | { ok: true; state: TimelineState }
  | TimelineReplayFailure;

export type TimelineEditSuccess = TimelineState & { ok: true; state: TimelineState };
export type TimelineEditResult = TimelineEditSuccess | (TimelineState & TimelineEditRejection);

const emptyState = (): TimelineState => ({ inventory: [], events: [], cumulativeSpend: 0 });

const resolvedRules = (rules?: TimelineRules): TimelineRuleContract => ({ ...DEFAULT_TIMELINE_RULES, ...rules });

/**
 * Build the only item identity map accepted by timeline and candidate replay.
 * A repeated ID is ambiguous even when one of the records happens to match.
 */
export function validateItemCatalog<T extends Item>(items: readonly T[]): ItemCatalogValidation<T> {
  const itemsById = new Map<string, T>();
  const duplicateIds = new Set<string>();
  for (const item of items) {
    if (itemsById.has(item.id)) duplicateIds.add(item.id);
    else itemsById.set(item.id, item);
  }
  if (duplicateIds.size > 0) {
    const ids = [...duplicateIds].sort();
    return { ok: false, duplicateIds: ids, message: `Ambiguous duplicate item ID${ids.length === 1 ? '' : 's'}: ${ids.join(', ')}.` };
  }
  return { ok: true, itemsById };
}

const rejection = (
  state: TimelineState,
  code: PurchaseRejection['code'],
  message: string,
  index: number,
  itemId: string,
): TimelineEditRejection => ({
  ...state,
  state,
  ok: false,
  code,
  message,
  reason: message,
  affectedEvent: { index, itemId },
});

const countBootLines = (inventory: InventoryEntry[], itemsById: ReadonlyMap<string, Item>): number =>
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

export function purchaseItem(state: TimelineState, items: readonly Item[], itemId: string, rules?: TimelineRules): PurchaseResult {
  const contract = resolvedRules(rules);
  const catalog = validateItemCatalog(items);
  if (!catalog.ok) return { ok: false, code: 'DUPLICATE_ITEM_ID', message: catalog.message, reason: catalog.message, affectedEvent: { index: state.events.length, itemId } };
  const itemsById = catalog.itemsById;
  const item = itemsById.get(itemId);
  if (!item) return { ok: false, code: 'UNKNOWN_ITEM', message: `Unknown item: ${itemId}.`, reason: `Unknown item: ${itemId}.`, affectedEvent: { index: state.events.length, itemId } };
  if (item.cost <= 0) return { ok: false, code: 'INVALID_COST', message: `Purchasable item ${item.name} must have a positive cost.`, reason: `Purchasable item ${item.name} must have a positive cost.`, affectedEvent: { index: state.events.length, itemId } };
  if (contract.requireEmptyRecipes && item.buildsFrom.length > 0) {
    const message = `${item.name} has a recipe, but this timeline accepts direct completed items only.`;
    return { ok: false, code: 'NON_EMPTY_RECIPE', message, reason: message, affectedEvent: { index: state.events.length, itemId } };
  }
  const existingBoots = countBootLines(state.inventory, itemsById);
  const isBoot = item.tags.includes('boots');
  const componentEntries = item.buildsFrom.length ? findRecipeComponents(state, item) : [];
  const hasCompleteRecipe = componentEntries.length === item.buildsFrom.length;
  const consumes = contract.transactionCost === 'full-direct' ? [] : hasCompleteRecipe ? componentEntries : [];
  const nextSlotCount = state.inventory.length - consumes.length + 1;

  if (nextSlotCount > contract.maxInventorySlots) {
    const message = `The purchase would exceed ${contract.maxInventorySlots} inventory slots.`;
    return { ok: false, code: 'SLOT_LIMIT', message, reason: message, affectedEvent: { index: state.events.length, itemId } };
  }
  if (isBoot && existingBoots >= contract.maxBootLines && !consumes.some((entry) => itemsById.get(entry.itemId)?.tags.includes('boots'))) {
    const message = `Only ${contract.maxBootLines} boot line${contract.maxBootLines === 1 ? '' : 's'} is allowed.`;
    return { ok: false, code: 'BOOT_LINE_LIMIT', message, reason: message, affectedEvent: { index: state.events.length, itemId } };
  }
  const duplicateInInventory = state.inventory.some((entry) => entry.itemId === itemId);
  const duplicateInHistory = state.events.some((event) => event.itemId === itemId);
  const isComponent = contract.componentPredicate?.(item) ?? (item.buildsInto.length > 0 || item.tags.includes('component'));
  const duplicateCompleted = contract.duplicateCompletedItemPolicy === 'reject' && (duplicateInInventory || duplicateInHistory) && !isComponent;
  const duplicateHistorical = duplicateInHistory && !((contract.historicalDuplicatePolicy === 'allow-components' || contract.allowRepeatedComponents === true) && isComponent);
  if (duplicateCompleted || duplicateHistorical) {
    const message = `${item.name} is already in the build.`;
    return { ok: false, code: 'DUPLICATE_ITEM', message, reason: message, affectedEvent: { index: state.events.length, itemId } };
  }
  if (item.buildsFrom.length > 0 && !hasCompleteRecipe) {
    const message = `Missing components for ${item.name}.`;
    return {
      ok: false,
      code: 'MISSING_RECIPE_COMPONENT',
      message,
      reason: message,
      affectedEvent: { index: state.events.length, itemId },
    };
  }

  const consumedIds = consumes.map((entry) => entry.instanceId);
  const consumedCost = consumes.reduce((sum, entry) => sum + (itemsById.get(entry.itemId)?.cost ?? 0), 0);
  const transactionCost = contract.transactionCost === 'full-direct' ? item.cost : Math.max(0, item.cost - consumedCost);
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
export function replayPurchaseOrder(itemIds: readonly string[], items: readonly Item[], rules?: TimelineRules): TimelineReplayResult {
  const catalog = validateItemCatalog(items);
  if (!catalog.ok && itemIds.length > 0) return rejection(createEmptyTimeline(), 'DUPLICATE_ITEM_ID', catalog.message, 0, itemIds[0]);
  let state = createEmptyTimeline();
  for (const [index, itemId] of itemIds.entries()) {
    const result = purchaseItem(state, items, itemId, rules);
    if (!result.ok) return rejection(createEmptyTimeline(), result.code, result.message, index, itemId);
    state = result.state;
  }
  return { ok: true, state };
}

export function reorderTimeline(state: TimelineState, fromIndex: number, toIndex: number, items: readonly Item[], rules?: TimelineRules): TimelineEditResult {
  if (!Number.isInteger(fromIndex) || !Number.isInteger(toIndex) || fromIndex < 0 || toIndex < 0 || fromIndex >= state.events.length || toIndex >= state.events.length) {
    return rejection(state, 'INVALID_POSITION', 'That timeline position does not exist.', Math.max(fromIndex, toIndex), state.events[Math.max(fromIndex, toIndex)]?.itemId ?? '');
  }
  const itemIds = state.events.map((event) => event.itemId);
  const [moved] = itemIds.splice(fromIndex, 1);
  itemIds.splice(toIndex, 0, moved);
  const replay = replayPurchaseOrder(itemIds, items, rules);
  if (!replay.ok) return rejection(state, replay.code, replay.message, replay.affectedEvent.index, replay.affectedEvent.itemId);
  return { ...replay.state, ok: true, state: replay.state };
}

/** Remove one canonical purchase and replay the remaining positions. */
export function removeTimelineEvent(state: TimelineState, index: number, items: readonly Item[], rules?: TimelineRules): TimelineEditResult {
  if (!Number.isInteger(index) || index < 0 || index >= state.events.length) return rejection(state, 'INVALID_POSITION', 'That timeline position does not exist.', index, state.events[index]?.itemId ?? '');
  const replay = replayPurchaseOrder(state.events.filter((_, eventIndex) => eventIndex !== index).map((event) => event.itemId), items, rules);
  if (!replay.ok) return rejection(state, replay.code, replay.message, replay.affectedEvent.index, replay.affectedEvent.itemId);
  return { ...replay.state, ok: true, state: replay.state };
}

export type TimelineReplacementResult =
  | TimelineEditSuccess
  | (TimelineState & TimelineEditRejection);

/** Replace one exact position without changing the rest of the canonical order. */
export function replaceTimelineEvent(state: TimelineState, index: number, itemId: string, items: readonly Item[], rules?: TimelineRules): TimelineReplacementResult {
  if (!Number.isInteger(index) || index < 0 || index >= state.events.length) return rejection(state, 'INVALID_POSITION', 'That timeline position does not exist.', index, itemId);
  const itemIds = state.events.map((event) => event.itemId);
  itemIds[index] = itemId;
  const replay = replayPurchaseOrder(itemIds, items, rules);
  if (!replay.ok) return rejection(state, replay.code, replay.message, replay.affectedEvent.index, replay.affectedEvent.itemId);
  return { ...replay.state, ok: true, state: replay.state };
}
