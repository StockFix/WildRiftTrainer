import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { importItems73Candidates } from '../src/import/items-7-3-candidates';

const rawPath = join(process.cwd(), 'operator/raw/items_7_3.yml');
const outputPath = join(process.cwd(), 'operator/candidates/items_7_3.json');
const raw = await readFile(rawPath, 'utf8');
const candidates = importItems73Candidates(raw, { capturedAt: new Date().toISOString() });
await mkdir(join(process.cwd(), 'operator/candidates'), { recursive: true });
await writeFile(outputPath, `${JSON.stringify({ patchId: '7.3', status: 'candidate', records: candidates }, null, 2)}\n`, 'utf8');
console.log(`Imported ${candidates.length} item candidates to ${outputPath}`);
