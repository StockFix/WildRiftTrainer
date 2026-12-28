import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import rosterCapture from '../operator/candidates/official-roster-7-3i.json';
import { captureOfficialRoster } from '../src/import/official-roster-capture';

it('captures a non-empty official roster as an explicit candidate artifact', async () => {
  const result = await captureOfficialRoster(
    async () => ({
      ok: true,
      status: 200,
      text: async () => '<a href="/en-us/champions/ahri/">AHRI</a>',
    }),
    '2026-09-27T00:00:00.000Z',
  );

  expect(result).toMatchObject({
    schemaVersion: 1,
    sourceId: 'riot-wild-rift-champion-listing',
    verificationStatus: 'candidate',
    capturedAt: '2026-09-27T00:00:00.000Z',
  });
  expect(result.champions).toHaveLength(1);
});

it('[t_ba79603d] S2 retains the captured roster and its release-window additions as identity-only evidence', () => {
  const slugs = new Set(rosterCapture.champions.map((champion) => champion.slug));
  expect(rosterCapture.champions).toHaveLength(144);
  expect(rosterCapture).toMatchObject({
    capturedAt: '2026-12-28T10:57:36.797Z',
    artifactHash: '34bdefd254beb611b8fdf44f21435d715f8049d1c797aad7b5011fbce8a6276b',
    verificationStatus: 'candidate',
  });
  expect(slugs.has('sylas')).toBe(true);
  expect(slugs.has('reksai')).toBe(true);
  expect(rosterCapture.champions.every((champion) => !('baseStats' in champion))).toBe(true);
});

it('[t_ba79603d] S2 retains captured source bytes hash and release-neutral capture time', async () => {
  const html = '<a href="/en-us/champions/ahri/"><span>AHRI</span></a>';
  const capture = await captureOfficialRoster(async () => ({ ok: true, status: 200, text: async () => html }), '2026-12-28T12:00:00.000Z');
  expect(capture).toMatchObject({
    capturedAt: '2026-12-28T12:00:00.000Z',
    artifactHash: createHash('sha256').update(html).digest('hex'),
    sourceUrl: 'https://wildrift.leagueoflegends.com/en-us/champions/',
    verificationStatus: 'candidate',
    champions: [{ id: 'champion.ahri', slug: 'ahri', name: 'AHRI' }],
  });
});

it('fails closed when the source response is unsuccessful', async () => {
  await expect(captureOfficialRoster(async () => ({ ok: false, status: 503, text: async () => '' })))
    .rejects.toThrow('503');
});

it('fails closed when markup contains no champion records', async () => {
  await expect(captureOfficialRoster(async () => ({ ok: true, status: 200, text: async () => '<main>blocked</main>' })))
    .rejects.toThrow(/no champion records/);
});
