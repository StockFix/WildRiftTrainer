import { describe, expect, it } from 'vitest';
import { parseOfficialChampionRoster } from '../src/import/official-roster';

it('captures the official artwork URL attached to a champion card', () => {
  const records = parseOfficialChampionRoster(
    '<a href="/en-us/champions/ahri/"><img src="https://cdn.example/ahri.jpg" />AHRI</a>',
    'https://wildrift.leagueoflegends.com/en-us/champions/',
  );
  expect(records[0].iconUrl).toBe('https://cdn.example/ahri.jpg');
});
