import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { snapshotSchema, publicationManifestSchema, type Snapshot } from '../domain/schemas';
import { validateSnapshot } from '../domain/snapshot-validation';
import { computeSnapshotIdentity, SNAPSHOT_IDENTITY_ALGORITHM, SNAPSHOT_IDENTITY_VERSION } from '../domain/snapshot-identity';

/** Shared with browser publication validation; snapshotId is excluded by the identity contract. */
export const snapshotContentHash = (snapshot: Snapshot): string => computeSnapshotIdentity(snapshot).digest;

export type ValidationReport = { schemaVersion: 1; patchId: string | null; status: 'valid' | 'invalid'; candidateHash: string | null; blockingErrors: string[]; warnings: string[] };

export async function validateCandidate(candidatePath: string, reportPath: string): Promise<ValidationReport> {
  let input: unknown;
  try { input = JSON.parse(await readFile(candidatePath, 'utf8')); } catch (error) {
    const report: ValidationReport = { schemaVersion: 1, patchId: null, status: 'invalid', candidateHash: null, blockingErrors: [error instanceof Error ? error.message : 'Candidate could not be read.'], warnings: [] };
    await writeJson(reportPath, report); return report;
  }
  const parsed = snapshotSchema.safeParse(input);
  if (!parsed.success) {
    const report: ValidationReport = { schemaVersion: 1, patchId: null, status: 'invalid', candidateHash: null, blockingErrors: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`), warnings: [] };
    await writeJson(reportPath, report); return report;
  }
  const validation = validateSnapshot(input, { requireIdentity: false });
  const blockingErrors = validation.ok ? [] : validation.issues.map((issue) => `${issue.path}: ${issue.message}`);
  const candidateHash = validation.ok ? snapshotContentHash(validation.snapshot) : null;
  const report: ValidationReport = { schemaVersion: 1, patchId: parsed.data.patch.id, status: blockingErrors.length ? 'invalid' : 'valid', candidateHash, blockingErrors, warnings: parsed.data.provenance.some((entry) => entry.verificationStatus !== 'verified') ? ['Not all provenance entries are verified; publication approval must reject this candidate.'] : [] };
  await writeJson(reportPath, report); return report;
}

export async function approveCandidate(reportPath: string, approvalPath: string, actor: string, reason: string): Promise<void> {
  const report = JSON.parse(await readFile(reportPath, 'utf8')) as ValidationReport;
  if (report.status !== 'valid' || !report.candidateHash || report.warnings.length > 0) throw new Error('Only a valid candidate without warnings can be approved.');
  await writeJson(approvalPath, { schemaVersion: 1, candidateHash: report.candidateHash, patchId: report.patchId, actor, approvedAt: new Date().toISOString(), reason });
}

export async function publishCandidate(candidatePath: string, approvalPath: string, manifestPath: string): Promise<void> {
  const input = JSON.parse(await readFile(candidatePath, 'utf8')) as unknown;
  const snapshot = snapshotSchema.parse(input);
  const validation = validateSnapshot(input, { requireIdentity: false });
  if (!validation.ok) throw new Error(validation.issues.map((issue) => issue.message).join(' '));
  const approval = JSON.parse(await readFile(approvalPath, 'utf8')) as { candidateHash: string; patchId: string; actor?: string; approvedAt?: string; reason?: string };
  const hash = snapshotContentHash(snapshot);
  if (hash !== approval.candidateHash || snapshot.patch.id !== approval.patchId) throw new Error('Approval does not match candidate content.');
  if (snapshot.provenance.some((entry) => entry.verificationStatus !== 'verified')) throw new Error('Only verified provenance may be published.');
  const publishedSnapshot = { ...snapshot, snapshotIdentity: { algorithm: SNAPSHOT_IDENTITY_ALGORITHM, version: SNAPSHOT_IDENTITY_VERSION, digest: hash }, patch: { ...snapshot.patch, snapshotId: hash, status: 'active' as const } };
  const existing = await readOptionalJson(manifestPath);
  const previous = existing?.activePatchId && existing.activePatchId !== snapshot.patch.id ? existing.activePatchId : existing?.previousPatchId;
  const manifest = publicationManifestSchema.parse({ schemaVersion: 1, status: 'published', activePatchId: snapshot.patch.id, previousPatchId: previous, snapshotHashes: { ...(existing?.snapshotHashes ?? {}), [snapshot.patch.id]: hash }, snapshotIdentity: { algorithm: SNAPSHOT_IDENTITY_ALGORITHM, version: SNAPSHOT_IDENTITY_VERSION }, publishedAt: new Date().toISOString(), approval: { actor: approval.actor ?? 'unknown-operator', approvedAt: approval.approvedAt ?? new Date().toISOString(), candidateHash: hash, reason: approval.reason ?? 'Approved candidate' } });
  const snapshotPath = `${dirname(manifestPath)}/snapshots/${hash}.json`;
  await writeJson(snapshotPath, publishedSnapshot);
  await writeJson(manifestPath, manifest);
}

async function readOptionalJson(path: string): Promise<any> { try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; } }
async function writeJson(path: string, value: unknown): Promise<void> { await mkdir(dirname(path), { recursive: true }); const temporary = `${path}.tmp`; await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); await rename(temporary, path); }

if (process.argv[1]?.endsWith('publication-cli.ts')) {
  const [command, ...args] = process.argv.slice(2);
  const run = command === 'validate' ? validateCandidate(args[0], args[1]) : command === 'approve' ? approveCandidate(args[0], args[1], args[2], args[3]) : command === 'publish' ? publishCandidate(args[0], args[1], args[2]) : Promise.reject(new Error('Usage: validate <candidate> <report> | approve <report> <approval> <actor> <reason> | publish <candidate> <approval> <manifest>'));
  run.catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
