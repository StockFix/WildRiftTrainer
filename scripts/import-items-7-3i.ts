import { readFile, writeFile } from 'node:fs/promises';
import { assertArtifactPin } from '../src/import/artifact-pin';
import {
  ITEMS_7_3I_ARTIFACT_BYTES, ITEMS_7_3I_ARTIFACT_HASH, ITEMS_7_3I_CAPTURED_AT,
  ITEMS_7_3I_PARSER_SCHEMA_VERSION, ITEMS_7_3I_SOURCE_ID, ITEMS_7_3I_SOURCE_REVISION,
  ITEMS_7_3I_SOURCE_URL,
} from '../src/data/items-7-3i-source';
import { importItems73Candidates } from '../src/import/items-7-3-candidates';

const raw = await readFile('operator/raw/items_7_3i.yml');
assertArtifactPin(raw, ITEMS_7_3I_ARTIFACT_BYTES, ITEMS_7_3I_ARTIFACT_HASH, '7.3i');
const hash = ITEMS_7_3I_ARTIFACT_HASH;
const records = importItems73Candidates(raw.toString('utf8'), {
  capturedAt: ITEMS_7_3I_CAPTURED_AT, sourceId: ITEMS_7_3I_SOURCE_ID, sourceUrl: ITEMS_7_3I_SOURCE_URL,
  sourceRevision: ITEMS_7_3I_SOURCE_REVISION, artifactHash: ITEMS_7_3I_ARTIFACT_HASH, patchId: '7.3i',
});
if (records.length !== 243) throw new Error(`7.3i catalog record count mismatch: expected 243, got ${records.length}`);
const artifact = {
  schemaVersion: ITEMS_7_3I_PARSER_SCHEMA_VERSION, patchId: '7.3i', status: 'candidate',
  source: { sourceId: ITEMS_7_3I_SOURCE_ID, sourceUrl: ITEMS_7_3I_SOURCE_URL, revision: ITEMS_7_3I_SOURCE_REVISION, capturedAt: ITEMS_7_3I_CAPTURED_AT, artifactHash: hash, artifactBytes: raw.byteLength },
  records,
};
await writeFile('src/data/demo-items-7-3i-candidates.json', `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');
const legacyArt = JSON.parse(await readFile('src/data/demo-item-art-index.json', 'utf8')) as { items: Record<string, { file: string; sha256: string; bytes: number } | { unavailable: string }> };
const imageUrls = [...new Set(records.map((item) => item.sourceRecord?.image).filter((image): image is string => typeof image === 'string'))].sort();
const artArtifact = {
  schemaVersion: 1, patchId: '7.3i', status: 'candidate', sourceArtifactHash: hash,
  items: Object.fromEntries(imageUrls.map((url) => [url, legacyArt.items[url] ?? { unavailable: 'No matching previously captured local artwork.' }])),
};
await writeFile('src/data/demo-item-art-7-3i-index.json', `${JSON.stringify(artArtifact, null, 2)}\n`, 'utf8');
console.log(`Imported ${records.length} source-backed 7.3i candidate records and ${imageUrls.length} patch-scoped local art references; sha256=${hash}; bytes=${raw.byteLength}.`);
