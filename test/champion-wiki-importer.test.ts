import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  importWildRiftChampionCandidates,
  WILD_RIFT_CHAMPION_DATA_SOURCE_URL,
} from '../src/import/champion-wiki-candidates';
import championEnvelope from '../operator/candidates/champion-wiki-candidates-7-3i.json';
import rosterCapture from '../operator/candidates/official-roster-7-3i.json';
import { assertPinnedChampionCapture } from '../src/import/champion-capture-pin';

const raw = `-- warning
return {
  ["Ahri"] = {
    ["resource"] = "Mana",
    ["stats"] = {
      ["hp_base"] = 630,
      ["hp_lvl"] = 120,
      ["mp_base"] = 435,
      ["mp_lvl"] = 49,
      ["arm_base"] = 34,
      ["arm_lvl"] = 4.5,
      ["dam_base"] = 53,
      ["dam_lvl"] = 4,
    },
    ["position"] = {"Mid", "Dragon lane"},
  },
  ["Unknown"] = {
    ["resource"] = "Energy",
    ["stats"] = {["hp_base"] = 500, ["hp_lvl"] = 100},
    ["position"] = {"Mystery"},
  },
}`;

const roster = [{
  id: 'champion.ahri', slug: 'ahri', name: 'Ahri',
  sourceUrl: 'https://wildrift.leagueoflegends.com/en-us/champions/ahri/',
  iconUrl: 'https://example.com/ahri.png',
}];

describe('Wild Rift champion wiki candidate importer', () => {
  it('[t_ba79603d] S2 rejects a changed champion capture before candidate generation', () => {
    expect(() => assertPinnedChampionCapture(Buffer.from('captured candidate fixture'))).toThrow(/size mismatch|hash mismatch/);
  });

  it('imports canonical roster data with base and growth stats and mapped roles', () => {
    const result = importWildRiftChampionCandidates(raw, roster, { capturedAt: '2026-09-27T00:00:00Z', patchId: '7.3' });

    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]).toMatchObject({
      id: 'champion.ahri', name: 'Ahri', slug: 'ahri', roles: ['mid', 'dragon'],
      resourceType: 'Mana', iconUrl: 'https://example.com/ahri.png',
      baseStats: { health: 630, mana: 435, armor: 34, attackDamage: 53 },
      growthStats: { health: 120, mana: 49, armor: 4.5, attackDamage: 4 },
      growthRules: { health: 'unknown', mana: 'unknown', armor: 'unknown', attackDamage: 'unknown' },
    });
  });

  it('[t_ba79603d] S2 reports unmatched and missing roster names', () => {
    const result = importWildRiftChampionCandidates(raw, [...roster, {
      id: 'champion.missing', slug: 'missing', name: 'Missing', sourceUrl: 'https://example.com/missing',
    }], { capturedAt: '2026-09-27T00:00:00Z' });
    expect(result.unmatched).toEqual(['Unknown']);
    expect(result.missing).toEqual(['missing']);
    expect(result.candidates.every((candidate) => candidate.id === 'champion.ahri')).toBe(true);
  });

  it('preserves source, capture, hash, patch, and candidate provenance', () => {
    const result = importWildRiftChampionCandidates(raw, roster, { capturedAt: '2026-09-27T00:00:00Z', patchId: '7.3' });
    expect(result.candidates[0].provenance).toEqual({
      sourceId: 'league-wiki-wild-rift-champion-data',
      sourceUrl: WILD_RIFT_CHAMPION_DATA_SOURCE_URL,
      capturedAt: '2026-09-27T00:00:00Z', patchId: '7.3', sourceRevision: 'artifact-sha256:' + createHash('sha256').update(raw).digest('hex'),
      artifactHash: createHash('sha256').update(raw).digest('hex'),
      status: 'candidate', reason: 'Captured League Wiki data requires independent verification.',
    });
  });

  it('retains official records with empty roles when positions are absent or unmapped', () => {
    const noPosition = raw.replace('    ["position"] = {"Mystery"},', '');
    const result = importWildRiftChampionCandidates(noPosition, [...roster, {
      id: 'champion.unknown', slug: 'unknown', name: 'Unknown', sourceUrl: 'https://example.com/unknown',
    }], { capturedAt: '2026-09-27T00:00:00Z' });
    expect(result.candidates.find((candidate) => candidate.slug === 'unknown')?.roles).toEqual([]);
    expect(result.missing).toEqual([]);
  });

  it('[t_ba79603d] S2 matches the Riot roster by name without asserting a champion patch', () => {
    const rosterIds = new Set(rosterCapture.champions.map((record) => record.id));
    const ids = championEnvelope.records.map((record) => record.id);
    expect(championEnvelope).toMatchObject({ status: 'candidate', patchId: null, sourceId: 'league-wiki-wild-rift-champion-data' });
    expect(new Set(ids)).toEqual(rosterIds);
    expect(ids).toHaveLength(rosterIds.size);
    expect(championEnvelope.report).toEqual({ unmatched: [], missing: [] });
    for (const id of ['champion.sylas', 'champion.reksai']) {
      expect(championEnvelope.records.find((record) => record.id === id)?.provenance.patchId).toBeNull();
    }
  });
});
