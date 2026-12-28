import { describe, expect, it } from 'vitest';
import { assertRosterMatchesAllowlist, parseOfficialChampionRoster } from '../src/import/official-roster';

const source = 'https://wildrift.leagueoflegends.com/en-us/champions/';

it('extracts canonical champion identities from the official listing', () => {
  const html = `
    <a href="/en-us/champions/ahri/"><span>AHRI</span></a>
    <a href="/en-us/champions/chogath/">CHO'GATH</a>
    <a href="/en-us/champions/ahri/">AHRI duplicate</a>
  `;

  expect(parseOfficialChampionRoster(html, source)).toEqual([
    {
      id: 'champion.ahri',
      slug: 'ahri',
      name: 'AHRI',
      sourceUrl: `${source}ahri/`,
    },
    {
      id: 'champion.chogath',
      slug: 'chogath',
      name: "CHO'GATH",
      sourceUrl: `${source}chogath/`,
    },
  ]);
});

it('rejects records outside the captured official allowlist', () => {
  const records = parseOfficialChampionRoster(
    '<a href="/en-us/champions/ahri/">AHRI</a><a href="/en-us/champions/jade_test/">Jade</a>',
    source,
  );

  expect(() => assertRosterMatchesAllowlist(records, ['ahri'])).toThrow(/Unknown: jade_test/);
});

it('[t_ba79603d] S2 rejects a frozen roster whose canonical IDs are duplicated or do not match slugs', () => {
  const mismatched = [
    { id: 'champion.ahri', slug: 'ahri', name: 'AHRI', sourceUrl: `${source}ahri/` },
    { id: 'champion.ahri', slug: 'zed', name: 'ZED', sourceUrl: `${source}zed/` },
  ];
  expect(() => assertRosterMatchesAllowlist(mismatched, ['ahri', 'zed'])).toThrow(/canonical IDs/);
});

it('rejects incomplete roster captures', () => {
  const records = parseOfficialChampionRoster('<a href="/en-us/champions/ahri/">AHRI</a>', source);

  expect(() => assertRosterMatchesAllowlist(records, ['ahri', 'zed'])).toThrow(/Missing: zed/);
});
