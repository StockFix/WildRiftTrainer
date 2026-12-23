import { z } from 'zod';
import { validatePassiveStateSemantics } from '../demo-mechanics';
import { identityDescriptorMatches, SNAPSHOT_IDENTITY_ALGORITHM, SNAPSHOT_IDENTITY_VERSION, type SnapshotIdentityDescriptor } from '../domain/snapshot-identity';

const baseTimelinePayloadSchema = z.object({
  schemaVersion: z.literal(1),
  patchId: z.string().min(1),
  championId: z.string().min(1),
  role: z.string().min(1),
  level: z.number().int().min(1).max(15),
  soulCount: z.number().int().min(0).max(10000).optional(),
  itemIds: z.array(z.string().min(1)).max(24),
}).superRefine((payload, context) => {
  if (new Set(payload.itemIds).size !== payload.itemIds.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['itemIds'], message: 'A shared build cannot contain the same item more than once.' });
  }
});

const passiveStateSchema = z.object({
  schemaVersion: z.literal(1),
  rulesetId: z.literal('candidate-passives:patch-7.3:v1'),
  championId: z.string().min(1),
  mechanicId: z.enum(['senna-absolution', 'thresh-damnation', 'bard-chimes', 'unknown']),
  availability: z.enum(['supported', 'unavailable']),
  evaluator: z.enum(['senna-absolution:v1', 'thresh-damnation:v1', 'bard-chimes:unavailable:v1', 'unsupported:v1']),
  checkpoints: z.array(z.object({ afterEventCount: z.number().int().min(1), counterValue: z.number().int().min(0) })).max(24),
}).superRefine((state, context) => {
  for (let index = 1; index < state.checkpoints.length; index += 1) {
    const previous = state.checkpoints[index - 1];
    const current = state.checkpoints[index];
    if (current.afterEventCount <= previous.afterEventCount) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['checkpoints', index, 'afterEventCount'], message: 'Checkpoints must use increasing timeline positions.' });
    }
    if (current.counterValue < previous.counterValue) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['checkpoints', index, 'counterValue'], message: 'Cumulative passive counters cannot decrease.' });
    }
  }
  if (!validatePassiveStateSemantics(state)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: 'Passive semantic contract is not supported.' });
  }
});

export const demoTimelinePayloadSchema = z.object({
  schemaVersion: z.literal(3),
  mode: z.literal('candidate-demo'),
  datasetId: z.literal('candidate-demo:patch-7.3:v2'),
  rulesVersion: z.literal('candidate-completed-items-only-v2'),
  patchId: z.literal('7.3'),
  championId: z.string().min(1),
  role: z.string().min(1),
  timelineModel: z.literal('purchase-position-level-v1'),
  itemIds: z.array(z.string().min(1)).max(24),
  categories: z.array(z.enum(['Botas', 'Daño mágico', 'Daño físico', 'Defensa'])),
  passiveState: passiveStateSchema,
  snapshotIdentity: z.object({ algorithm: z.literal(SNAPSHOT_IDENTITY_ALGORITHM), version: z.literal(SNAPSHOT_IDENTITY_VERSION), digest: z.string().regex(/^[a-f0-9]{64}$/) }).optional(),
}).superRefine((payload, context) => {
  if (new Set(payload.itemIds).size !== payload.itemIds.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['itemIds'], message: 'A shared build cannot contain the same item more than once.' });
  }
  if (!validatePassiveStateSemantics(payload.passiveState, payload.championId)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['passiveState'], message: 'Top-level and passive champion contracts must agree.' });
  }
  if (payload.passiveState.checkpoints.some((checkpoint) => checkpoint.afterEventCount > payload.itemIds.length)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['passiveState', 'checkpoints'], message: 'Passive checkpoints must refer to existing timeline positions.' });
  }
});

// v2 demo payloads are intentionally not in this union: their single counter cannot
// represent position-based checkpoints without ambiguity, so the loader rejects them.
export const timelinePayloadSchema = z.union([baseTimelinePayloadSchema, demoTimelinePayloadSchema]);
export type TimelinePayload = z.infer<typeof baseTimelinePayloadSchema>;
export type DemoTimelinePayload = z.infer<typeof demoTimelinePayloadSchema>;
export type AnyTimelinePayload = TimelinePayload | DemoTimelinePayload;
export type TimelineRestoreResult =
  | { ok: true; payload: AnyTimelinePayload }
  | { ok: false; code: 'snapshot-integrity-mismatch' | 'snapshot-integrity-unavailable'; reason: string };

const encodeBase64Url = (value: string): string => {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const decodeBase64Url = (value: string): string => {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
};

export function encodeTimeline(payload: AnyTimelinePayload): string {
  return encodeBase64Url(JSON.stringify(timelinePayloadSchema.parse(payload)));
}
export function decodeTimeline(value: string, expectedIdentity?: SnapshotIdentityDescriptor): AnyTimelinePayload | null {
  const result = decodeTimelineResult(value, expectedIdentity);
  return result.ok ? result.payload : null;
}
export function decodeTimelineResult(value: string, expectedIdentity?: SnapshotIdentityDescriptor): TimelineRestoreResult {
  try {
    const payload = timelinePayloadSchema.parse(JSON.parse(decodeBase64Url(value)));
    if (payload.schemaVersion === 3 && expectedIdentity && !payload.snapshotIdentity) return { ok: false, code: 'snapshot-integrity-unavailable', reason: 'Shared candidate state has no snapshot identity descriptor.' };
    if (payload.schemaVersion === 3 && expectedIdentity && !identityDescriptorMatches(payload.snapshotIdentity, expectedIdentity)) return { ok: false, code: 'snapshot-integrity-mismatch', reason: 'Shared candidate state has a conflicting snapshot identity descriptor.' };
    return { ok: true, payload };
  } catch (error) {
    return { ok: false, code: 'snapshot-integrity-unavailable', reason: error instanceof Error ? error.message : 'Shared timeline state is unavailable.' };
  }
}
export const readStoredTimeline = (storage: Pick<Storage, 'getItem'>, key: string, expectedIdentity?: SnapshotIdentityDescriptor): AnyTimelinePayload | null => {
  try { const value = storage.getItem(key); return value ? decodeTimeline(value, expectedIdentity) : null; } catch { return null; }
};
export const readStoredTimelineResult = (storage: Pick<Storage, 'getItem'>, key: string, expectedIdentity?: SnapshotIdentityDescriptor): TimelineRestoreResult => {
  try { const value = storage.getItem(key); return value ? decodeTimelineResult(value, expectedIdentity) : { ok: false, code: 'snapshot-integrity-unavailable', reason: 'No stored timeline state is available.' }; } catch { return { ok: false, code: 'snapshot-integrity-unavailable', reason: 'Browser storage is unavailable.' }; }
};
export const writeStoredTimeline = (storage: Pick<Storage, 'setItem'>, key: string, payload: AnyTimelinePayload): boolean => {
  try { storage.setItem(key, encodeTimeline(payload)); return true; } catch { return false; }
};
