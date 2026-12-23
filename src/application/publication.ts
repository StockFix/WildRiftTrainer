import { publicationManifestSchema, type PublicationManifest, type Snapshot } from '../domain/schemas';
import { validateSnapshot } from '../domain/snapshot-validation';
import { SNAPSHOT_IDENTITY_ALGORITHM, SNAPSHOT_IDENTITY_VERSION, type SnapshotIntegrityCode } from '../domain/snapshot-identity';

export type PublicationLoadResult =
  | { ok: true; manifest: PublicationManifest; active: Snapshot; previous: Snapshot | null; mode: 'published' }
  | { ok: false; manifest: PublicationManifest | null; code: SnapshotIntegrityCode | 'publication-unavailable'; message: string };

export class PublicationIntegrityError extends Error {
  readonly code: SnapshotIntegrityCode | 'publication-unavailable';

  constructor(code: SnapshotIntegrityCode | 'publication-unavailable', message: string) {
    super(message);
    this.name = 'PublicationIntegrityError';
    this.code = code;
  }
}

export function parsePublicationManifest(input: unknown): PublicationManifest {
  return publicationManifestSchema.parse(input);
}

export function resolveSnapshot(manifest: PublicationManifest, patchId: string, input: unknown): Snapshot {
  const expectedHash = manifest.snapshotHashes[patchId];
  if (!expectedHash) throw new PublicationIntegrityError('snapshot-integrity-unavailable', `Manifest has no snapshot hash for ${patchId}.`);
  if (manifest.snapshotIdentity && (manifest.snapshotIdentity.algorithm !== SNAPSHOT_IDENTITY_ALGORITHM || manifest.snapshotIdentity.version !== SNAPSHOT_IDENTITY_VERSION)) throw new PublicationIntegrityError('snapshot-integrity-unavailable', 'Publication identity algorithm or version is unsupported.');
  const validation = validateSnapshot(input, { expectedIdentity: expectedHash });
  if (!validation.ok) {
    const integrityIssue = validation.issues.find((issue) => issue.code === 'snapshot-integrity-mismatch' || issue.code === 'snapshot-integrity-unavailable');
    const code = integrityIssue?.code === 'snapshot-integrity-mismatch' || integrityIssue?.code === 'snapshot-integrity-unavailable' ? integrityIssue.code : 'publication-unavailable';
    throw new PublicationIntegrityError(code, integrityIssue?.message ?? validation.issues.map((issue) => issue.message).join(' '));
  }
  if (validation.snapshot.patch.id !== patchId) throw new PublicationIntegrityError('snapshot-integrity-mismatch', `Snapshot patch ${validation.snapshot.patch.id} does not match ${patchId}.`);
  return validation.snapshot;
}

export function loadLocalPublication(manifestInput: unknown, activeInput?: unknown, previousInput?: unknown): PublicationLoadResult {
  let manifest: PublicationManifest;
  try { manifest = parsePublicationManifest(manifestInput); }
  catch { return { ok: false, manifest: null, code: 'publication-unavailable', message: 'The publication manifest is invalid.' }; }
  if (manifest.status !== 'published' || !manifest.activePatchId) return { ok: false, manifest, code: 'publication-unavailable', message: manifest.reason ?? 'No verified snapshot is currently published.' };
  try {
    const active = resolveSnapshot(manifest, manifest.activePatchId, activeInput);
    if (manifest.previousPatchId && !previousInput) throw new PublicationIntegrityError('snapshot-integrity-unavailable', `Previous snapshot ${manifest.previousPatchId} is unavailable.`);
    const previous = manifest.previousPatchId ? resolveSnapshot(manifest, manifest.previousPatchId, previousInput) : null;
    return { ok: true, manifest, active, previous, mode: 'published' };
  } catch (error) {
    if (error instanceof PublicationIntegrityError) return { ok: false, manifest, code: error.code, message: error.message };
    return { ok: false, manifest, code: 'publication-unavailable', message: error instanceof Error ? error.message : 'Published snapshot failed validation.' };
  }
}
