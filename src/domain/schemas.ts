import { z } from 'zod';

const nonEmptyId = z.string().trim().min(1);
const patchId = z.string().regex(/^\d+\.\d+[a-z]?$/, 'Invalid patch identifier');

export const patchSchema = z.object({
  id: patchId,
  displayName: z.string().trim().min(1),
  releasedAt: z.string().datetime({ offset: true }).optional(),
  status: z.enum(['inProgress', 'active', 'previous', 'archived', 'withdrawn']),
  snapshotId: nonEmptyId,
  rulesVersion: nonEmptyId,
});

export const statValueSchema = z.record(z.string().min(1), z.number().finite());

export const championSchema = z.object({
  id: nonEmptyId,
  name: z.string().trim().min(1),
  roles: z.array(z.enum(['baron', 'jungle', 'mid', 'dragon', 'support'])).min(1),
  resourceType: z.string().trim().min(1),
  baseStats: statValueSchema,
  growthRules: z.record(z.string().min(1), z.string().trim().min(1)),
  forms: z.array(nonEmptyId).min(1),
  patchId,
  iconUrl: z.string().url().optional(),
});

export const itemSchema = z.object({
  id: nonEmptyId,
  name: z.string().trim().min(1),
  cost: z.number().int().positive(),
  stats: statValueSchema,
  passives: z.array(nonEmptyId),
  actives: z.array(nonEmptyId),
  buildsFrom: z.array(nonEmptyId),
  buildsInto: z.array(nonEmptyId),
  tags: z.array(nonEmptyId),
  patchId,
  iconUrl: z.string().url().optional(),
});

export const goldValueSchema = z.object({
  id: nonEmptyId,
  patchId,
  stat: nonEmptyId,
  goldPerPoint: z.number().positive(),
  source: nonEmptyId,
  complete: z.boolean(),
  derivation: z.string().trim().min(1),
  confidence: z.enum(['verified', 'unavailable']),
});

export const provenanceSchema = z.object({
  sourceId: nonEmptyId,
  sourceUrl: z.string().url().optional(),
  capturedAt: z.string().datetime({ offset: true }),
  verificationStatus: z.enum(['verified', 'candidate', 'excluded']),
  notes: z.string().optional(),
});

export const snapshotSchema = z.object({
  schemaVersion: z.literal(1),
  snapshotIdentity: z.object({ algorithm: z.string().trim().min(1), version: z.string().trim().min(1), digest: z.string().regex(/^[a-f0-9]{64}$/) }).optional(),
  patch: patchSchema,
  champions: z.array(championSchema).min(1),
  items: z.array(itemSchema).min(1),
  goldValues: z.array(goldValueSchema).min(1),
  provenance: z.array(provenanceSchema).min(1),
});

export const publicationManifestSchema = z.object({
  schemaVersion: z.literal(1),
  status: z.enum(['published', 'blocked']),
  activePatchId: patchId.nullable(),
  previousPatchId: patchId.optional(),
  snapshotHashes: z.record(patchId, z.string().regex(/^[a-f0-9]{64}$/)),
  // Parsed as data first so the publication loader can report an explicit
  // unsupported algorithm/version instead of silently dropping the gate.
  snapshotIdentity: z.object({ algorithm: z.string().trim().min(1), version: z.string().trim().min(1) }).optional(),
  publishedAt: z.string().datetime({ offset: true }),
  reason: z.string().trim().min(1).optional(),
  approval: z.object({ actor: nonEmptyId, approvedAt: z.string().datetime({ offset: true }), candidateHash: z.string().regex(/^[a-f0-9]{64}$/), reason: nonEmptyId }).optional(),
});

export type Patch = z.infer<typeof patchSchema>;
export type Champion = z.infer<typeof championSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;
export type PublicationManifest = z.infer<typeof publicationManifestSchema>;
