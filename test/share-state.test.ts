import { describe, expect, it } from 'vitest';
import { decodeTimeline, encodeTimeline, readStoredTimeline, writeStoredTimeline, type DemoTimelinePayload } from '../src/application/share-state';

const payload = { schemaVersion: 1 as const, patchId: '7.2e', championId: 'champion.ahri', role: 'mid', level: 7, itemIds: ['item.long-sword'] };
const demoPayload = { schemaVersion: 2 as const, mode: 'candidate-demo' as const, datasetId: 'candidate-demo:patch-7.3:v1' as const, rulesVersion: 'candidate-completed-items-only-v1' as const, patchId: '7.3' as const, championId: 'champion.ahri', role: 'mid', level: 7, itemIds: ['item.long-sword'] };
const sennaPayload = { ...demoPayload, championId: 'champion.senna', role: 'support', soulCount: 40 };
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
    checkpoints: [{ afterEventCount: 1, counterValue: 20 }],
  },
};

describe('share state', () => {
  it('round-trips canonical input without derived data', () => {
    expect(decodeTimeline(encodeTimeline(payload))).toEqual(payload);
    expect(decodeTimeline(encodeTimeline(demoPayload))).toEqual(demoPayload);
    expect(decodeTimeline(encodeTimeline(sennaPayload))).toEqual(sennaPayload);
    expect(decodeTimeline(encodeTimeline(finalDemoPayload))).toEqual(finalDemoPayload);
  });

  it('rejects malformed or incompatible URLs', () => {
    expect(decodeTimeline('not-a-payload')).toBeNull();
    expect(decodeTimeline(btoa(JSON.stringify({ ...finalDemoPayload, timelineModel: 'wrong' })))).toBeNull();
    expect(decodeTimeline(btoa(JSON.stringify({ ...finalDemoPayload, passiveState: { ...finalDemoPayload.passiveState, checkpoints: [{ afterEventCount: 1, counterValue: 2 }, { afterEventCount: 2, counterValue: 1 }] } })))).toBeNull();
    expect(decodeTimeline(encodeTimeline({ ...payload, level: 7 }))).not.toBeNull();

  });

  it('treats unavailable browser storage as a recoverable condition', () => {
    const broken = { getItem: () => { throw new Error('storage disabled'); }, setItem: () => { throw new Error('storage disabled'); } };
    expect(readStoredTimeline(broken, 'build')).toBeNull();
    expect(writeStoredTimeline(broken, 'build', payload)).toBe(false);
  });
});
