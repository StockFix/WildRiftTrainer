import { z } from 'zod';

export const canonicalRoleSchema = z.enum(['baron', 'jungle', 'mid', 'dragon', 'support']);
export type CanonicalRole = z.infer<typeof canonicalRoleSchema>;

export const candidateProvenanceSchema = z.object({
  sourceId: z.string().min(1),
  sourceUrl: z.string().url().optional(),
  capturedAt: z.string().datetime({ offset: true }),
  patchId: z.string().min(1).optional(),
  artifactHash: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  status: z.enum(['candidate', 'verified', 'excluded']),
  reason: z.string().optional(),
});

export const championCandidateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  roles: z.array(canonicalRoleSchema),
  resourceType: z.string().min(1).optional(),
  baseStats: z.record(z.string(), z.number().finite()).optional(),
  growthStats: z.record(z.string(), z.number().finite()).optional(),
  growthRules: z.record(z.string(), z.string()).optional(),
  iconUrl: z.string().url().optional(),
  provenance: candidateProvenanceSchema,
});

export const itemCandidateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  cost: z.number().int().nonnegative(),
  stats: z.record(z.string(), z.number().finite()),
  category: z.string().min(1).optional(),
  buildsFrom: z.array(z.string()),
  tags: z.array(z.string()),
  assetUrl: z.string().url().optional(),
  referenceAmountPercent: z.number().finite().optional(),
  referenceFormula: z.string().min(1).optional(),
  provenance: candidateProvenanceSchema,
});

export type ChampionCandidate = z.infer<typeof championCandidateSchema>;
export type ItemCandidate = z.infer<typeof itemCandidateSchema>;
