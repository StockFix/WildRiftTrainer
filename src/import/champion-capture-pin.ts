import { assertArtifactPin } from './artifact-pin';

export const CHAMPION_7_3I_CAPTURE_BYTES = 229726;
export const CHAMPION_7_3I_CAPTURE_HASH = 'a8324ae0fa2ab72f33d4f8ded15880f991fb59959ec76bbecdfc2520673652d3';

export function assertPinnedChampionCapture(bytes: Uint8Array): void {
  assertArtifactPin(bytes, CHAMPION_7_3I_CAPTURE_BYTES, CHAMPION_7_3I_CAPTURE_HASH, 'Champion Wiki 7.3i candidate');
}
