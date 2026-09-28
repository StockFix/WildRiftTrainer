import { z } from 'zod';

const baseTimelinePayloadSchema = z.object({
  schemaVersion: z.literal(1),
  patchId: z.string().min(1),
  championId: z.string().min(1),
  role: z.string().min(1),
  level: z.number().int().min(1).max(15),
  soulCount: z.number().int().min(0).max(10000).optional(),
  itemIds: z.array(z.string().min(1)).max(24),
});

const demoV2Schema = z.object({
  schemaVersion: z.literal(2),
  mode: z.literal('candidate-demo'),
  datasetId: z.literal('candidate-demo:patch-7.3:v1'),
  rulesVersion: z.literal('candidate-completed-items-only-v1'),
  patchId: z.literal('7.3'),
  championId: z.string().min(1),
  role: z.string().min(1),
  level: z.number().int().min(1).max(15),
  soulCount: z.number().int().min(0).max(10000).optional(),
  itemIds: z.array(z.string().min(1)).max(24),
});

const passiveStateSchema = z.object({
  schemaVersion: z.literal(1),
  rulesetId: z.literal('candidate-passives:patch-7.3:v1'),
  championId: z.string().min(1),
  mechanicId: z.enum(['senna-absolution', 'thresh-damnation', 'bard-chimes', 'unknown']),
  availability: z.enum(['supported', 'unavailable']),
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
});

export const timelinePayloadSchema = z.union([baseTimelinePayloadSchema, demoV2Schema, demoTimelinePayloadSchema]);
export type TimelinePayload = z.infer<typeof baseTimelinePayloadSchema>;
export type LegacyDemoTimelinePayload = z.infer<typeof demoV2Schema>;
export type DemoTimelinePayload = z.infer<typeof demoTimelinePayloadSchema>;
export type AnyTimelinePayload = TimelinePayload | LegacyDemoTimelinePayload | DemoTimelinePayload;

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
export function decodeTimeline(value: string): AnyTimelinePayload | null {
  try { return timelinePayloadSchema.parse(JSON.parse(decodeBase64Url(value))); } catch { return null; }
}
export const readStoredTimeline = (storage: Pick<Storage, 'getItem'>, key: string): AnyTimelinePayload | null => {
  try { const value = storage.getItem(key); return value ? decodeTimeline(value) : null; } catch { return null; }
};
export const writeStoredTimeline = (storage: Pick<Storage, 'setItem'>, key: string, payload: AnyTimelinePayload): boolean => {
  try { storage.setItem(key, encodeTimeline(payload)); return true; } catch { return false; }
};
