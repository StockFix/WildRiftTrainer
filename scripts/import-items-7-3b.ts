import { readFile, writeFile } from 'node:fs/promises';
import { ITEMS_7_3B_ARTIFACT_BYTES, ITEMS_7_3B_ARTIFACT_HASH, ITEMS_7_3B_CAPTURED_AT, ITEMS_7_3B_PARSER_SCHEMA_VERSION, ITEMS_7_3B_SOURCE_ID, ITEMS_7_3B_SOURCE_REVISION, ITEMS_7_3B_SOURCE_URL } from '../src/data/items-7-3b-source';
import { importItems73Candidates } from '../src/import/items-7-3-candidates';

const raw = await readFile('operator/raw/items_7_3b.yml');
if (raw.byteLength !== ITEMS_7_3B_ARTIFACT_BYTES) throw new Error(`7.3b raw artifact size mismatch: ${raw.byteLength}`);
const { createHash } = await import('node:crypto');
const hash = createHash('sha256').update(raw).digest('hex');
if (hash !== ITEMS_7_3B_ARTIFACT_HASH) throw new Error(`7.3b raw artifact hash mismatch: ${hash}`);
const records = importItems73Candidates(raw.toString('utf8'), {
  capturedAt: ITEMS_7_3B_CAPTURED_AT,
  sourceId: ITEMS_7_3B_SOURCE_ID,
  sourceUrl: ITEMS_7_3B_SOURCE_URL,
  sourceRevision: ITEMS_7_3B_SOURCE_REVISION,
  artifactHash: ITEMS_7_3B_ARTIFACT_HASH,
  patchId: '7.3b',
});
await writeFile('src/data/demo-items-7-3b-candidates.json', `${JSON.stringify({
  schemaVersion: ITEMS_7_3B_PARSER_SCHEMA_VERSION,
  patchId: '7.3b',
  status: 'candidate',
  source: { sourceId: ITEMS_7_3B_SOURCE_ID, sourceUrl: ITEMS_7_3B_SOURCE_URL, revision: ITEMS_7_3B_SOURCE_REVISION, capturedAt: ITEMS_7_3B_CAPTURED_AT, artifactHash: hash, artifactBytes: raw.byteLength },
  records,
}, null, 2)}\n`, 'utf8');
console.log(`Imported ${records.length} source-backed 7.3b candidate records; sha256=${hash}; bytes=${raw.byteLength}.`);
