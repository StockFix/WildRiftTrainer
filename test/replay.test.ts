import { describe, expect, it } from 'vitest';
import { replayTimeline } from '../src/domain/replay';
import type { Item } from '../src/domain/schemas';

const item = (id: string, cost: number, buildsFrom: string[] = []): Item => ({
  id, name: id, cost, stats: {}, passives: [], actives: [], buildsFrom, buildsInto: [], tags: [], patchId: '7.2e',
});

it('replays a canonical timeline and reports patch cost deltas', () => {
  const result = replayTimeline(
    [{ itemId: 'item.sword' }],
    [item('item.sword', 500)],
    [item('item.sword', 550)],
  );
  expect(result.status).toBe('complete');
  expect(result.steps[0]).toMatchObject({ status: 'replayed', costDelta: 50 });
});

it('does not substitute an unavailable item in the comparison patch', () => {
  const result = replayTimeline(
    [{ itemId: 'item.removed' }],
    [item('item.removed', 500)],
    [],
  );
  expect(result.status).toBe('partial');
  expect(result.steps[0]).toMatchObject({ status: 'not-reproducible', comparisonCost: null });
});

it('reports when a recipe becomes illegal in the comparison patch', () => {
  const result = replayTimeline(
    [{ itemId: 'item.sword' }, { itemId: 'item.completed' }],
    [item('item.sword', 500), item('item.completed', 1200, ['item.sword'])],
    [item('item.sword', 500), item('item.completed', 1200, ['item.missing'])],
  );
  expect(result.status).toBe('partial');
  expect(result.steps[1].status).toBe('not-reproducible');
});
