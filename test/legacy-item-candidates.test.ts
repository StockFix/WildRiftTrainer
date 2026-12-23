import { describe, expect, it } from 'vitest';
import { extractLegacyItemCandidates } from '../src/import/legacy-item-candidates';

describe('legacy item candidate extraction', () => {
  it('normalizes known explicit stat names and retains candidate provenance', () => {
    const [candidate] = extractLegacyItemCandidates([{
      id: '7.2e-sword', name: 'Sword', cost: 500, category: 'Damage',
      stats: [{ name: 'Attack Damage', value: 12 }], image: 'https://example.com/sword.png',
    }], '2026-09-27T00:00:00Z');
    expect(candidate.stats).toEqual({ attackDamage: 12 });
    expect(candidate.provenance.status).toBe('candidate');
  });

  it('excludes legacy CommunityDragon and Jade assets', () => {
    const [candidate] = extractLegacyItemCandidates([{
      id: '7.2e-jade', name: 'Legacy Item', cost: 1000,
      stats: [], image: 'https://raw.communitydragon.org/item.project.jade.png',
    }], '2026-09-27T00:00:00Z');
    expect(candidate.provenance.status).toBe('excluded');
  });
});
