import { publicationManifestSchema, snapshotSchema, type PublicationManifest, type Snapshot } from '../domain/schemas';
import { validateSnapshot } from '../domain/snapshot-validation';

export type PublicationLoadResult =
  | { ok: true; manifest: PublicationManifest; active: Snapshot; previous: Snapshot | null; mode: 'published' }
  | { ok: false; manifest: PublicationManifest | null; message: string };

export function parsePublicationManifest(input: unknown): PublicationManifest {
  return publicationManifestSchema.parse(input);
}

export function resolveSnapshot(manifest: PublicationManifest, patchId: string, input: unknown): Snapshot {
  const expectedHash = manifest.snapshotHashes[patchId];
  if (!expectedHash) throw new Error(`Manifest has no snapshot hash for ${patchId}.`);
  const parsed = snapshotSchema.parse(input);
  const validation = validateSnapshot(parsed);
  if (!validation.ok) throw new Error(validation.issues.map((issue) => issue.message).join(' '));
  if (validation.snapshot.patch.id !== patchId) throw new Error(`Snapshot patch ${validation.snapshot.patch.id} does not match ${patchId}.`);
  if (validation.snapshot.patch.snapshotId !== expectedHash) throw new Error(`Snapshot identity ${validation.snapshot.patch.snapshotId} does not match manifest hash ${expectedHash}.`);
  return validation.snapshot;
}

export function loadLocalPublication(manifestInput: unknown, activeInput?: unknown, previousInput?: unknown): PublicationLoadResult {
  let manifest: PublicationManifest;
  try { manifest = parsePublicationManifest(manifestInput); }
  catch { return { ok: false, manifest: null, message: 'The publication manifest is invalid.' }; }
  if (manifest.status !== 'published' || !manifest.activePatchId) return { ok: false, manifest, message: manifest.reason ?? 'No verified snapshot is currently published.' };
  try {
    const active = resolveSnapshot(manifest, manifest.activePatchId, activeInput);
    if (manifest.previousPatchId && !previousInput) throw new Error(`Previous snapshot ${manifest.previousPatchId} is unavailable.`);
    const previous = manifest.previousPatchId ? resolveSnapshot(manifest, manifest.previousPatchId, previousInput) : null;
    return { ok: true, manifest, active, previous, mode: 'published' };
  } catch (error) {
    return { ok: false, manifest, message: error instanceof Error ? error.message : 'Published snapshot failed validation.' };
  }
}
