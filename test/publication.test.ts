import { describe, expect, it } from 'vitest';
import { loadLocalPublication } from '../src/application/publication';

const blocked = { schemaVersion: 1, status: 'blocked', activePatchId: null, snapshotHashes: {}, publishedAt: '2026-09-27T00:00:00Z', reason: 'Awaiting verified Wild Rift data.' };

it('keeps an incomplete publication out of public calculations', () => {
  expect(loadLocalPublication(blocked)).toMatchObject({ ok: false, message: 'Awaiting verified Wild Rift data.' });
});

describe('publication boundary', () => {
  it('rejects a published snapshot whose identity does not match its manifest', () => {
    const manifest = { ...blocked, status: 'published' as const, activePatchId: '7.2e', snapshotHashes: { '7.2e': 'a'.repeat(64) }, reason: undefined };
    const snapshot = { patch: { id: '7.2e', displayName: '7.2e', status: 'active', snapshotId: 'wrong', rulesVersion: 'rules-1' } };
    expect(loadLocalPublication(manifest, snapshot)).toMatchObject({ ok: false });
  });
});
