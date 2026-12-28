import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import lock from '../package-lock.json';
import championEnvelope from '../operator/candidates/champion-wiki-candidates-7-3i.json';
import rosterCapture from '../operator/candidates/official-roster-7-3i.json';
import itemEnvelope from '../src/data/demo-items-7-3i-candidates.json';
import { championCandidateSchema } from '../src/import/candidate-schemas';
import { currentCandidateItemsFromEnvelope, isSourceBoot, sourceEfficiencyEvidence, sourceRecordStats, selectableCompletedCandidates, championTotals } from '../src/source-build-model';

const allItems = currentCandidateItemsFromEnvelope(itemEnvelope);
const items = selectableCompletedCandidates(allItems);
const champions = championEnvelope.records.map((record) => championCandidateSchema.parse(record));

describe('current candidate preview', () => {
  it('[t_ba79603d] S1 aligns package and lockfile release versions', () => {
    expect(pkg.version).toBe('0.3.0');
    expect(lock.version).toBe('0.3.0');
    expect(lock.packages[''].version).toBe('0.3.0');
  });

  it('[t_ba79603d] S1 retains each record provenance from its distinct source envelope', () => {
    expect(itemEnvelope).toMatchObject({ patchId: '7.3i', status: 'candidate' });
    expect(championEnvelope).toMatchObject({ patchId: null, status: 'candidate' });
    expect(allItems.every((item) => item.provenance.sourceId === itemEnvelope.source.sourceId && item.provenance.patchId === '7.3i' && item.provenance.capturedAt === itemEnvelope.source.capturedAt && item.provenance.sourceRevision === itemEnvelope.source.revision && item.provenance.artifactHash === itemEnvelope.source.artifactHash && item.provenance.status === 'candidate')).toBe(true);
    expect(champions.every((champion) => champion.provenance.sourceId === championEnvelope.sourceId && champion.provenance.patchId === null && champion.provenance.capturedAt === championEnvelope.capturedAt && champion.provenance.sourceRevision === championEnvelope.sourceRevision && champion.provenance.artifactHash === championEnvelope.artifactHash && champion.provenance.status === 'candidate')).toBe(true);
    expect(rosterCapture.sourceId).not.toBe(championEnvelope.sourceId);
  });

  it('[t_ba79603d] S3 retains unverified and unavailable source values', () => {
    expect(itemEnvelope.records.every((item) => item.provenance.status === 'candidate')).toBe(true);
    expect(championEnvelope.records.every((champion) => champion.provenance.status === 'candidate')).toBe(true);
    expect(champions.find((champion) => champion.id === 'champion.sylas')?.provenance.patchId).toBeNull();
    expect(allItems.find((item) => item.id === 'item.stormsurge')?.cost).toBe(2900);
  });

  it('[t_ba79603d] S3 keeps source formula text as reference and does not infer unavailable fields', () => {
    const formulaItem = allItems.find((item) => typeof item.sourceRecord?.formula === 'string')!;
    const evidence = sourceEfficiencyEvidence(formulaItem);
    expect(evidence).toMatchObject({ formula: formulaItem.sourceRecord?.formula, mode: 'source-reference-only' });
    expect(formulaItem.provenance.status).toBe('candidate');
    expect(champions.every((champion) => champion.provenance.patchId === null)).toBe(true);
    expect(rosterCapture.verificationStatus).toBe('candidate');
  });

  it('[t_ba79603d] S4 preserves ordered totals with real candidate inputs', () => {
    const boot = items.find(isSourceBoot)!;
    const stormsurge = items.find((item) => item.id === 'item.stormsurge')!;
    const build = [boot, stormsurge];
    const totals = championTotals(champions.find((champion) => champion.id === 'champion.aatrox')!, build);
    const directRows = sourceRecordStats(stormsurge).filter((row) => !row.excluded);
    expect(build.map((item) => item.cost)).toEqual([boot.cost, 2900]);
    for (const row of directRows) expect(Object.values(totals)).toContain(row.value);
    expect(items).toContainEqual(stormsurge);
  });
});
