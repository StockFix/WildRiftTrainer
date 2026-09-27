import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { captureOfficialRoster } from '../src/import/official-roster-capture';

const outputIndex = process.argv.indexOf('--output');
const outputPath = outputIndex >= 0 ? process.argv[outputIndex + 1] : 'operator/candidates/official-roster.json';
if (!outputPath) throw new Error('Missing value for --output.');

const capture = await captureOfficialRoster();
const target = resolve(outputPath);
await mkdir(dirname(target), { recursive: true });
await writeFile(target, `${JSON.stringify(capture, null, 2)}\n`, 'utf8');
console.log(`Captured ${capture.champions.length} champion candidates to ${target}`);
