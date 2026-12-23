import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import championEnvelope from '../operator/candidates/champion-wiki-candidates.json';
import artManifest from '../src/data/demo-champion-art-index.json';

const mimeSignatures: Record<string, (bytes: Buffer) => boolean> = {
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/webp': (bytes) => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
  'image/gif': (bytes) => bytes.toString('ascii', 0, 3) === 'GIF',
};
const championsById = artManifest.champions as Record<string, (typeof artManifest.champions)[keyof typeof artManifest.champions]>;

describe('local Wild Rift champion portrait cache', () => {
  it('maps every frozen champion ID/name exactly once without duplicate asset mappings', () => {
    const ids = championEnvelope.records.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(championsById).sort()).toEqual([...ids].sort());
    const files = Object.values(championsById).flatMap((entry) => 'file' in entry ? [entry.file] : []);
    expect(new Set(files).size).toBe(files.length);
    for (const champion of championEnvelope.records) expect(championsById[champion.id].name).toBe(champion.name);
  });

  it('records source provenance and verified bytes, MIME signatures and hashes for every cached image', () => {
    expect(artManifest.localOnly).toBe(true);
    expect(artManifest.noRuntimeFetch).toBe(true);
    expect(Number.isNaN(Date.parse(artManifest.capturedAt))).toBe(false);
    for (const [id, entry] of Object.entries(championsById)) {
      expect(entry.sourcePage).toMatch(/^https:\/\/wiki\.leagueoflegends\.com\/en-us\/WR(?:%3A|:)/);
      if (!('file' in entry)) {
        expect(entry.unavailable).toBeTruthy();
        continue;
      }
      expect(entry.sourceUrl).toMatch(/^https:\/\/wiki\.leagueoflegends\.com\/en-us\/images\//);
      expect(entry.retrievedAt).toBe(artManifest.capturedAt);
      expect(entry.bytes).toBeGreaterThan(0);
      expect(entry.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(entry.mimeType in mimeSignatures).toBe(true);
      const bytes = readFileSync(`src/data/${entry.file.replace(/^\.\//u, '')}`);
      expect(bytes.byteLength).toBe(entry.bytes);
      expect(mimeSignatures[entry.mimeType](bytes)).toBe(true);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(entry.sha256);
      expect(id).toMatch(/^champion\./u);
    }
  });

  it('renders portraits only by frozen champion ID and local cached URLs with a neutral fallback', () => {
    const source = readFileSync('src/SourceBuildMaker.tsx', 'utf8');
    expect(source).toContain('localChampionArt(champion.id).path');
    expect(source).toContain("import.meta.glob('./data/champion-art/*'");
    expect(source).toContain("'/assets/item-placeholder.svg'");
    expect(source).not.toMatch(/src\s*=\s*["']https?:/u);
    expect(source).not.toMatch(/fetch\s*\(/u);
  });
});
