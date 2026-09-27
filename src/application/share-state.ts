import { z } from 'zod';

export const timelinePayloadSchema = z.object({
  schemaVersion: z.literal(1),
  patchId: z.string().min(1),
  championId: z.string().min(1),
  role: z.string().min(1),
  level: z.number().int().min(1).max(15),
  itemIds: z.array(z.string().min(1)).max(6),
});
export type TimelinePayload = z.infer<typeof timelinePayloadSchema>;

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

export function encodeTimeline(payload: TimelinePayload): string {
  return encodeBase64Url(JSON.stringify(timelinePayloadSchema.parse(payload)));
}

export function decodeTimeline(value: string): TimelinePayload | null {
  try {
    return timelinePayloadSchema.parse(JSON.parse(decodeBase64Url(value)));
  } catch {
    return null;
  }
}
