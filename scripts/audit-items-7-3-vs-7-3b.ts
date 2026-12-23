import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { parse } from 'yaml';
import { ITEMS_7_3B_ARTIFACT_HASH } from '../src/data/items-7-3b-source';

type Row = Record<string, unknown> & { name: string };
type AuditChange = { name: string; kind: 'added-in-7.3b' } | { name: string; kind: 'changed'; fields: string[] };
const parseRows = async (path: string) => parse(await readFile(path, 'utf8')) as Row[];
const previous = await parseRows('operator/raw/items_7_3.yml');
const current = await parseRows('operator/raw/items_7_3b.yml');
const previousByName = new Map(previous.map((row) => [row.name, row]));
const currentByName = new Map(current.map((row) => [row.name, row]));
const changedFields = ['amount', 'category', 'cost', 'formula', 'image', 'stats'];
const changes: AuditChange[] = [];
for (const [name, row] of currentByName) {
  const old = previousByName.get(name);
  if (!old) { changes.push({ name, kind: 'added-in-7.3b' }); continue; }
  const fields = changedFields.filter((field) => !isDeepStrictEqual(old[field], row[field]));
  if (fields.length) changes.push({ name, kind: 'changed', fields });
}
const removed = [...previousByName.keys()].filter((name) => !currentByName.has(name));
const fieldDiffCounts = Object.fromEntries(changedFields.map((field) => [field, changes.filter((change) => change.kind === 'changed' && change.fields.includes(field)).length]));
const report = { previousRecordCount: previous.length, currentRecordCount: current.length, changedOrAddedCount: changes.length, removedCount: removed.length, fieldDiffCounts, changes, removed, currentArtifactHash: ITEMS_7_3B_ARTIFACT_HASH, note: 'Audit-only comparison. Runtime builder exclusively uses source 7.3b; no old fields are merged or used as fallback.' };
console.log(JSON.stringify(report, null, 2));
