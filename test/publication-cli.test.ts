import { describe, expect, it } from 'vitest';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { approveCandidate, publishCandidate, snapshotContentHash, validateCandidate } from '../src/operator/publication-cli';

const candidate = (provenanceStatus: 'verified' | 'candidate' = 'verified') => ({ schemaVersion: 1, patch: { id: '7.2e', displayName: '7.2e', status: 'inProgress', snapshotId: 'candidate', rulesVersion: 'rules-1' }, champions: [{ id: 'champion.test', name: 'Test', roles: ['mid'], resourceType: 'mana', baseStats: { attackDamage: 50 }, growthRules: { attackDamage: 'linear' }, forms: ['base'], patchId: '7.2e' }], items: [{ id: 'item.test', name: 'Test item', cost: 500, stats: { attackDamage: 10 }, passives: [], actives: [], buildsFrom: [], buildsInto: [], tags: [], patchId: '7.2e' }], goldValues: [{ id: 'gold.attackDamage', patchId: '7.2e', stat: 'attackDamage', goldPerPoint: 35, source: 'source.test', complete: true, derivation: 'test', confidence: 'verified' }], provenance: [{ sourceId: 'source.test', capturedAt: '2026-09-27T00:00:00Z', verificationStatus: provenanceStatus }] });

describe('operator publication scaffolding', () => {
  it('writes a blocking report for candidate provenance', async () => { const dir = await mkdtemp(join(tmpdir(), 'wrt-')); const report = await validateCandidate(await writeCandidate(dir, candidate('candidate')), join(dir, 'report.json')); expect(report.status).toBe('valid'); expect(report.warnings).toHaveLength(1); });
  it('approves and publishes a verified candidate atomically', async () => { const dir = await mkdtemp(join(tmpdir(), 'wrt-')); const candidatePath = await writeCandidate(dir, candidate()); const reportPath = join(dir, 'report.json'); const approvalPath = join(dir, 'approval.json'); const manifestPath = join(dir, 'publication-manifest.json'); const report = await validateCandidate(candidatePath, reportPath); await approveCandidate(reportPath, approvalPath, 'test-operator', 'test publication'); await publishCandidate(candidatePath, approvalPath, manifestPath); const manifest = JSON.parse(await readFile(manifestPath, 'utf8')); expect(manifest.status).toBe('published'); expect(manifest.snapshotHashes['7.2e']).toBe(snapshotContentHash(JSON.parse(await readFile(candidatePath, 'utf8')))); });
});

async function writeCandidate(dir: string, value: unknown) { const path = join(dir, 'candidate.json'); const { writeFile } = await import('node:fs/promises'); await writeFile(path, JSON.stringify(value)); return path; }
