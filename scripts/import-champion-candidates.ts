import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { importWildRiftChampionCandidates, WILD_RIFT_CHAMPION_DATA_SOURCE_URL } from '../src/import/champion-wiki-candidates';
import { assertRosterMatchesAllowlist, type OfficialChampion } from '../src/import/official-roster';
import { assertPinnedChampionCapture } from '../src/import/champion-capture-pin';

const raw = await readFile('operator/raw/champion-data-wr-7-3i.lua');
assertPinnedChampionCapture(raw);
const artifactHash = createHash('sha256').update(raw).digest('hex');
const rosterArtifact = JSON.parse(await readFile('operator/candidates/official-roster-7-3i.json', 'utf8')) as { champions: OfficialChampion[] };
assertRosterMatchesAllowlist(rosterArtifact.champions, rosterArtifact.champions.map(({ slug }) => slug));
const capturedAt = '2026-12-28T12:08:40.985Z';
const result = importWildRiftChampionCandidates(raw.toString('utf8'), rosterArtifact.champions, {
  capturedAt, sourceUrl: WILD_RIFT_CHAMPION_DATA_SOURCE_URL, artifactHash,
  sourceRevision: `artifact-sha256:${artifactHash}`, includeRosterIcon: false,
});
if (result.unmatched.length || result.missing.length) throw new Error(`Champion roster mismatch: unmatched=${result.unmatched.join(',')}; missing=${result.missing.join(',')}`);
const artifact = {
  schemaVersion: 1, status: 'candidate', sourceId: 'league-wiki-wild-rift-champion-data',
  sourceUrl: WILD_RIFT_CHAMPION_DATA_SOURCE_URL, capturedAt, artifactHash,
  sourceRevision: `artifact-sha256:${artifactHash}`, patchId: null,
  rosterSource: { sourceId: 'riot-wild-rift-champion-listing', capturedAt: '2026-12-28T10:57:36.797Z', artifactHash: '34bdefd254beb611b8fdf44f21435d715f8049d1c797aad7b5011fbce8a6276b' },
  records: result.candidates, report: { unmatched: result.unmatched, missing: result.missing },
};
await writeFile('operator/candidates/champion-wiki-candidates-7-3i.json', `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');
console.log(`Imported ${result.candidates.length} champion candidates; unmatched=${result.unmatched.length}; missing=${result.missing.length}; sha256=${artifactHash}.`);
