import { describe, expect, it } from 'vitest';
import { decodeTimeline, encodeTimeline, readStoredTimeline, writeStoredTimeline, type DemoTimelinePayload } from '../src/application/share-state';

const payload = { schemaVersion: 1 as const, patchId: '7.2e', championId: 'champion.ahri', role: 'mid', level: 7, itemIds: ['item.long-sword'] };
const legacyDemoPayload = { schemaVersion: 2 as const, mode: 'candidate-demo' as const, datasetId: 'candidate-demo:patch-7.3:v1' as const, rulesVersion: 'candidate-completed-items-only-v1' as const, patchId: '7.3' as const, championId: 'champion.senna', role: 'support', level: 7, soulCount: 40, itemIds: ['item.long-sword'] };
const finalDemoPayload: DemoTimelinePayload = {
  schemaVersion: 3 as const,
  mode: 'candidate-demo' as const,
  datasetId: 'candidate-demo:patch-7.3:v2' as const,
  rulesVersion: 'candidate-completed-items-only-v2' as const,
  patchId: '7.3' as const,
  championId: 'champion.senna',
  role: 'support',
  timelineModel: 'purchase-position-level-v1' as const,
  itemIds: ['item.long-sword'],
  categories: ['Daño físico'],
  passiveState: {
    schemaVersion: 1 as const,
    rulesetId: 'candidate-passives:patch-7.3:v1' as const,
    championId: 'champion.senna',
    mechanicId: 'senna-absolution' as const,
    availability: 'supported' as const,
    evaluator: 'senna-absolution:v1' as const,
    checkpoints: [{ afterEventCount: 1, counterValue: 20 }],
  },
};

describe('share state', () => {
  it('round-trips canonical input without derived data', () => {
    expect(decodeTimeline(encodeTimeline(payload))).toEqual(payload);
    expect(decodeTimeline(encodeTimeline(finalDemoPayload))).toEqual(finalDemoPayload);
    expect(decodeTimeline(btoa(JSON.stringify(legacyDemoPayload)))).toBeNull();
  });

  it('rejects malformed or incompatible URLs', () => {
    expect(decodeTimeline('not-a-payload')).toBeNull();
    expect(decodeTimeline(btoa(JSON.stringify({ ...finalDemoPayload, timelineModel: 'wrong' })))).toBeNull();
    expect(decodeTimeline(btoa(JSON.stringify({ ...finalDemoPayload, passiveState: { ...finalDemoPayload.passiveState, checkpoints: [{ afterEventCount: 1, counterValue: 2 }, { afterEventCount: 2, counterValue: 1 }] } })))).toBeNull();
    expect(decodeTimeline(encodeTimeline({ ...finalDemoPayload, itemIds: ['item.long-sword', 'item.long-sword', 'item.long-sword'], passiveState: { ...finalDemoPayload.passiveState, checkpoints: [{ afterEventCount: 1, counterValue: 0 }, { afterEventCount: 2, counterValue: 20 }, { afterEventCount: 3, counterValue: 40 }] } }))).toMatchObject({ passiveState: { checkpoints: [{ counterValue: 0 }, { counterValue: 20 }, { counterValue: 40 }] } });
    expect(decodeTimeline(btoa(JSON.stringify({ ...finalDemoPayload, passiveState: { ...finalDemoPayload.passiveState, championId: 'champion.thresh' } })))).toBeNull();
    expect(decodeTimeline(btoa(JSON.stringify({ ...finalDemoPayload, passiveState: { ...finalDemoPayload.passiveState, mechanicId: 'bard-chimes', evaluator: 'bard-chimes:unavailable:v1', availability: 'unavailable', checkpoints: [] } })))).toBeNull();
    expect(decodeTimeline(encodeTimeline({ ...payload, level: 7 }))).not.toBeNull();

  });

  it('treats unavailable browser storage as a recoverable condition', () => {
    const broken = { getItem: () => { throw new Error('storage disabled'); }, setItem: () => { throw new Error('storage disabled'); } };
    expect(readStoredTimeline(broken, 'build')).toBeNull();
    expect(writeStoredTimeline(broken, 'build', payload)).toBe(false);
  });
});
