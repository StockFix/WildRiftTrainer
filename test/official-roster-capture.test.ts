import { describe, expect, it } from 'vitest';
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

it('fails closed when the source response is unsuccessful', async () => {
  await expect(captureOfficialRoster(async () => ({ ok: false, status: 503, text: async () => '' })))
    .rejects.toThrow('503');
});

it('fails closed when markup contains no champion records', async () => {
  await expect(captureOfficialRoster(async () => ({ ok: true, status: 200, text: async () => '<main>blocked</main>' })))
    .rejects.toThrow(/no champion records/);
});
