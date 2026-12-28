import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { assertArtifactPin } from '../src/import/artifact-pin';
import envelope from '../src/data/demo-items-7-3i-candidates.json';
import artEnvelope from '../src/data/demo-item-art-7-3i-index.json';
import { selectableCompletedCandidates, currentCandidateItemsFromEnvelope } from '../src/source-build-model';

describe('Patch 7.3i item candidate importer', () => {
  it('[t_ba79603d] S2 rejects a local pin mismatch before artifact generation', () => {
    const bytes = Buffer.from('pinned source');
    const digest = createHash('sha256').update(bytes).digest('hex');
    expect(() => assertArtifactPin(bytes, bytes.byteLength, digest, 'fixture')).not.toThrow();
    expect(() => assertArtifactPin(bytes, bytes.byteLength + 1, digest, 'fixture')).toThrow(/size mismatch/);
    expect(() => assertArtifactPin(bytes, bytes.byteLength, '0'.repeat(64), 'fixture')).toThrow(/hash mismatch/);
  });

  it('[t_ba79603d] S2 rejects a historical envelope rather than falling back', () => {
    expect(() => currentCandidateItemsFromEnvelope({ ...envelope, patchId: '7.3b' })).toThrow(/pinned 7.3i/);
  });

  it('[t_ba79603d] S2 imports the full pinned catalog without fallback', () => {
    const all = currentCandidateItemsFromEnvelope(envelope);
    const selectable = selectableCompletedCandidates(all);
    const stormsurge = selectable.find((item) => item.id === 'item.stormsurge');

    expect(all).toHaveLength(243);
    expect(all.every((item) => item.provenance.patchId === '7.3i' && item.provenance.status === 'candidate')).toBe(true);
    expect(envelope.source).toMatchObject({
      sourceId: 'changchiyou-wildrift-gold-efficiency-items-7.3i',
      revision: '557295e67e9627bb63eb1cd34dc34e2c26acfd63',
      artifactBytes: 95253,
      artifactHash: 'be43ffbd83a35d78f30e318bb1c191b9576b63643a4832039178ebcafdc458b5',
    });
    expect(selectable).toHaveLength(111);
    expect(stormsurge).toMatchObject({ id: 'item.stormsurge', cost: 2900 });
  });

  it('[t_ba79603d] S1 maps current item art without importing the historical catalog pin', () => {
    const currentImages = envelope.records.map((item) => item.sourceRecord?.image).filter((image): image is string => typeof image === 'string');
    expect(artEnvelope).toMatchObject({ patchId: '7.3i', sourceArtifactHash: envelope.source.artifactHash, status: 'candidate' });
    expect(Object.keys(artEnvelope.items).sort()).toEqual([...new Set(currentImages)].sort());
    expect(JSON.stringify(artEnvelope)).not.toContain('de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6');
  });
});
