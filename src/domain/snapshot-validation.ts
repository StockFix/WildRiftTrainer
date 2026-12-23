import { snapshotSchema, type Snapshot } from './schemas';
import { verifySnapshotIdentity } from './snapshot-identity';

export type SnapshotValidationIssue = {
  code: 'DUPLICATE_ID' | 'PATCH_MISMATCH' | 'UNKNOWN_REFERENCE' | 'MISSING_PROVENANCE' | 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable';
  path: string;
  message: string;
};

export type SnapshotValidationResult =
  | { ok: true; snapshot: Snapshot }
  | { ok: false; issues: SnapshotValidationIssue[] };

export type SnapshotValidationOptions = {
  /** Candidate import validation may calculate a new identity before publication. */
  requireIdentity?: boolean;
  expectedIdentity?: string;
};

export function validateSnapshot(input: unknown, options: SnapshotValidationOptions = {}): SnapshotValidationResult {
  const parsed = snapshotSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        code: 'snapshot-integrity-unavailable',
        path: issue.path.join('.') || '$',
        message: issue.message,
      })),
    };
  }

  const snapshot = parsed.data;
  const issues: SnapshotValidationIssue[] = [];
  const provenanceIds = new Set(snapshot.provenance.map((entry) => entry.sourceId));
  const championIds = new Set<string>();
  const itemIds = new Set<string>();

  for (const champion of snapshot.champions) {
    if (championIds.has(champion.id)) issues.push({ code: 'DUPLICATE_ID', path: 'champions', message: `Duplicate champion ID: ${champion.id}.` });
    championIds.add(champion.id);
    if (champion.patchId !== snapshot.patch.id) issues.push({ code: 'PATCH_MISMATCH', path: `champions.${champion.id}.patchId`, message: `Champion belongs to ${champion.patchId}, snapshot is ${snapshot.patch.id}.` });
  }

  for (const item of snapshot.items) {
    if (itemIds.has(item.id)) issues.push({ code: 'DUPLICATE_ID', path: 'items', message: `Duplicate item ID: ${item.id}.` });
    itemIds.add(item.id);
    if (item.patchId !== snapshot.patch.id) issues.push({ code: 'PATCH_MISMATCH', path: `items.${item.id}.patchId`, message: `Item belongs to ${item.patchId}, snapshot is ${snapshot.patch.id}.` });
    for (const reference of [...item.buildsFrom, ...item.buildsInto]) {
      if (!itemIds.has(reference) && !snapshot.items.some((candidate) => candidate.id === reference)) {
        issues.push({ code: 'UNKNOWN_REFERENCE', path: `items.${item.id}`, message: `Item references unknown item: ${reference}.` });
      }
    }
  }

  for (const value of snapshot.goldValues) {
    if (value.patchId !== snapshot.patch.id) issues.push({ code: 'PATCH_MISMATCH', path: `goldValues.${value.id}.patchId`, message: `Gold value belongs to ${value.patchId}, snapshot is ${snapshot.patch.id}.` });
    if (!provenanceIds.has(value.source)) issues.push({ code: 'MISSING_PROVENANCE', path: `goldValues.${value.id}.source`, message: `Missing provenance for source: ${value.source}.` });
  }

  if (options.requireIdentity !== false && issues.length === 0) {
    const identity = verifySnapshotIdentity(input, options.expectedIdentity);
    if (!identity.ok) issues.push({ code: identity.code, path: 'patch.snapshotId', message: identity.reason });
  }

  return issues.length ? { ok: false, issues } : { ok: true, snapshot };
}
