import { createHash } from 'node:crypto';
import { parseOfficialChampionRoster, type OfficialChampion } from './official-roster';

export const OFFICIAL_CHAMPION_LISTING_URL = 'https://wildrift.leagueoflegends.com/en-us/champions/';

export type RosterCapture = {
  schemaVersion: 1;
  sourceId: 'riot-wild-rift-champion-listing';
  sourceUrl: string;
  capturedAt: string;
  artifactHash: string;
  verificationStatus: 'candidate';
  champions: OfficialChampion[];
};

type FetchLike = (input: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'text'>>;

export async function captureOfficialRoster(
  fetchImpl: FetchLike = fetch,
  capturedAt = new Date().toISOString(),
): Promise<RosterCapture> {
  const response = await fetchImpl(OFFICIAL_CHAMPION_LISTING_URL, {
    headers: { accept: 'text/html' },
  });
  if (!response.ok) {
    throw new Error(`Official champion listing request failed with ${response.status}.`);
  }

  const html = await response.text();
  const artifactHash = createHash('sha256').update(html).digest('hex');
  const champions = parseOfficialChampionRoster(html, OFFICIAL_CHAMPION_LISTING_URL);
  if (champions.length === 0) {
    throw new Error('Official champion listing produced no champion records.');
  }

  return {
    schemaVersion: 1,
    sourceId: 'riot-wild-rift-champion-listing',
    sourceUrl: OFFICIAL_CHAMPION_LISTING_URL,
    capturedAt,
    artifactHash,
    verificationStatus: 'candidate',
    champions,
  };
}
