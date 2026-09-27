import type { Item } from './schemas';
import { purchaseItem, type PurchaseEvent, type TimelineState } from './timeline';

export type ReplayStep = {
  index: number;
  itemId: string;
  status: 'replayed' | 'not-reproducible';
  activeCost: number;
  comparisonCost: number | null;
  costDelta: number | null;
  reason?: string;
};

export type ReplayResult = {
  status: 'complete' | 'partial';
  steps: ReplayStep[];
  comparisonState: TimelineState;
};

export function replayTimeline(
  events: readonly Pick<PurchaseEvent, 'itemId'>[],
  activeItems: readonly Item[],
  comparisonItems: readonly Item[],
): ReplayResult {
  let comparisonState = { inventory: [], events: [], cumulativeSpend: 0 } as TimelineState;
  const steps: ReplayStep[] = [];
  let blockedReason: string | undefined;

  for (const [index, event] of events.entries()) {
    const activeItem = activeItems.find((item) => item.id === event.itemId);
    const comparisonItem = comparisonItems.find((item) => item.id === event.itemId);
    if (blockedReason) {
      steps.push({ index, itemId: event.itemId, status: 'not-reproducible', activeCost: activeItem?.cost ?? 0, comparisonCost: null, costDelta: null, reason: blockedReason });
      continue;
    }
    if (!activeItem) {
      blockedReason = 'Active snapshot does not contain the event item.';
      steps.push({ index, itemId: event.itemId, status: 'not-reproducible', activeCost: 0, comparisonCost: null, costDelta: null, reason: 'Active snapshot does not contain the event item.' });
      continue;
    }
    if (!comparisonItem) {
      blockedReason = 'Comparison snapshot does not contain this item.';
      steps.push({ index, itemId: event.itemId, status: 'not-reproducible', activeCost: activeItem.cost, comparisonCost: null, costDelta: null, reason: 'Comparison snapshot does not contain this item.' });
      continue;
    }
    const result = purchaseItem(comparisonState, comparisonItems, event.itemId);
    if (!result.ok) {
      blockedReason = result.message;
      steps.push({ index, itemId: event.itemId, status: 'not-reproducible', activeCost: activeItem.cost, comparisonCost: null, costDelta: null, reason: result.message });
      continue;
    }
    comparisonState = result.state;
    steps.push({ index, itemId: event.itemId, status: 'replayed', activeCost: activeItem.cost, comparisonCost: comparisonItem.cost, costDelta: comparisonItem.cost - activeItem.cost });
  }

  return { status: steps.every((step) => step.status === 'replayed') ? 'complete' : 'partial', steps, comparisonState };
}
