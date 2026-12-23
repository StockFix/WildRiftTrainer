import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { importWildRiftChampionCandidates } from '../src/import/champion-wiki-candidates';
import type { OfficialChampion } from '../src/import/official-roster';

type RosterArtifact = { sourceUrl: string; capturedAt: string; champions: OfficialChampion[] };

const root = process.cwd();
const rawPath = join(root, 'operator/raw/champion-data-wr.lua');
const rosterPath = join(root, 'operator/candidates/official-roster.json');
const outputPath = process.argv[2] ?? join(root, 'operator/candidates/champion-wiki-candidates.json');
const raw = await readFile(rawPath, 'utf8');
const roster = JSON.parse(await readFile(rosterPath, 'utf8')) as RosterArtifact;
// Exact capture metadata from the reviewed local source audit.
const capturedAt = '2026-10-18T22:42:16Z';
const result = importWildRiftChampionCandidates(raw, roster.champions, {
  capturedAt,
  sourceUrl: 'https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw',
  artifactHash: '97efb0b0bd10fb9367ecb65fba234805ebd401f94c6989bbd962628844aa0c6c',
  sourceRevision: 'artifact-sha256:97efb0b0bd10fb9367ecb65fba234805ebd401f94c6989bbd962628844aa0c6c',
  includeRosterIcon: false,
});
const artifact = {
  schemaVersion: 1,
  status: 'candidate',
  sourceId: 'league-wiki-wild-rift-champion-data',
  sourceUrl: 'https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw',
  capturedAt,
  records: result.candidates,
  report: { unmatched: result.unmatched, missing: result.missing },
};
await mkdir(join(root, 'operator/candidates'), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');
console.log(`Imported ${result.candidates.length} champion candidates to ${outputPath}.`);
console.log(`Unmatched: ${result.unmatched.length}; missing: ${result.missing.length}.`);
