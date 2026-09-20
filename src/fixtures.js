export const patch = {
  id: '7.2e',
  label: '7.2e',
  capturedAt: '2026-09-20',
  source: 'Wild Rift Trainer fixture dataset',
};

export const valueTable = {
  attackDamage: 35,
  abilityPower: 20,
  armor: 20,
  magicResistance: 18,
  attackSpeed: 25,
  abilityHaste: 30,
  health: 2.5,
  criticalChance: 40,
};

export const items = [
  { id: 'long-sword', name: 'Long Sword', cost: 500, stats: { attackDamage: 12 }, tags: ['damage'] },
  { id: 'serrated-dirks', name: 'Serrated Dirks', cost: 1000, stats: { attackDamage: 20 }, tags: ['damage', 'penetration'] },
  { id: 'infinity-edge', name: 'Infinity Edge', cost: 3300, stats: { attackDamage: 55, criticalChance: 25 }, tags: ['damage', 'critical'] },
  { id: 'black-cleaver', name: 'Black Cleaver', cost: 3000, stats: { attackDamage: 40, health: 400, abilityHaste: 20 }, tags: ['damage', 'health'] },
  { id: 'spirit-visage', name: 'Spirit Visage', cost: 2800, stats: { health: 350, magicResistance: 50, abilityHaste: 10 }, tags: ['resistance', 'healing'] },
  { id: 'stasis', name: 'Stasis Enchant', cost: 1000, stats: {}, tags: ['active'] },
];

export const builds = [
  { id: 'darius-standard', champion: 'Darius', role: 'Baron Lane', items: ['black-cleaver', 'infinity-edge'], games: 1240, wins: 682, winRate: 55.0, source: 'Fixture / manual review' },
  { id: 'darius-frontline', champion: 'Darius', role: 'Baron Lane', items: ['black-cleaver', 'spirit-visage'], games: 860, wins: 447, winRate: 52.0, source: 'Fixture / manual review' },
  { id: 'darius-popular', champion: 'Darius', role: 'Baron Lane', items: ['serrated-dirks', 'black-cleaver'], games: 2200, wins: 1100, winRate: 50.0, source: 'Fixture / manual review' },
];
