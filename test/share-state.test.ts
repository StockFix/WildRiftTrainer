import { describe, expect, it } from 'vitest';
import { decodeTimeline, encodeTimeline } from '../src/application/share-state';

const payload = { schemaVersion: 1 as const, patchId: '7.2e', championId: 'champion.ahri', role: 'mid', level: 7, itemIds: ['item.long-sword'] };

describe('share state', () => {
  it('round-trips canonical input without derived data', () => {
    expect(decodeTimeline(encodeTimeline(payload))).toEqual(payload);
  });

  it('rejects malformed or incompatible URLs', () => {
    expect(decodeTimeline('not-a-payload')).toBeNull();
    expect(decodeTimeline(encodeTimeline({ ...payload, level: 7 }))).not.toBeNull();
  });
});
