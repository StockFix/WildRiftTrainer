import { createHash } from 'node:crypto';

export function assertArtifactPin(bytes: Uint8Array, expectedBytes: number, expectedHash: string, label: string): void {
  if (bytes.byteLength !== expectedBytes) throw new Error(`${label} raw artifact size mismatch: expected ${expectedBytes}, got ${bytes.byteLength}`);
  const actualHash = createHash('sha256').update(bytes).digest('hex');
  if (actualHash !== expectedHash) throw new Error(`${label} raw artifact hash mismatch: expected ${expectedHash}, got ${actualHash}`);
}
