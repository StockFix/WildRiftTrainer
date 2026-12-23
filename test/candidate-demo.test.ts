import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { calculateDemoStats } from '../src/DemoApp';
import { candidateDemoDataset, classifyCompletedCandidate, decodeHtmlEntities, mapSourceCategory, normalizeChampionName } from '../src/data/demo-snapshot';
import { candidateGoldValueCoverage, candidateGoldValueTable } from '../src/data/demo-gold-values';
import { calculateSennaSouls, filterDemoItems } from '../src/demo-mechanics';
import { createEmptyTimeline, purchaseItem } from '../src/domain/timeline';
import { demoStatDisplay, formatStatEntry, formatVisibleNumber, getSaveFeedback, getStatDisplay } from '../src/demo-formatting';
import type { ItemCandidate } from '../src/import/candidate-schemas';

const provenance = {
  sourceId: 'test-source',
  capturedAt: '2026-09-27T00:00:00.000Z',
  status: 'candidate' as const,
};
const candidate = (overrides: Partial<ItemCandidate> = {}): ItemCandidate => ({
  id: 'item.test', name: 'Test item', cost: 1000, stats: { attackDamage: 10 },
  category: 'PHYSICAL DAMAGE ITEMS', sourceCategories: ['PHYSICAL DAMAGE ITEMS'],
  baseStats: [{ sourceType: 'Attack Damage', value: 10, mappedStat: 'attackDamage', status: 'recognized' }],
  permanentPassives: [], conditionalPassives: [], evaluatedVariants: [], buildsFrom: [], tags: [], provenance, ...overrides,
});

describe('candidate demo adapter', () => {
  it('keeps timeline cards compact while retaining selection and reorder controls', () => {
    const source = readFileSync(new URL('../src/DemoApp.tsx', import.meta.url), 'utf8');
    expect(source).toContain('aria-label={`Seleccionar ${step.item.name}`}');
    expect(source).toContain('aria-label={`Subir ${step.item.name}`}');
    expect(source).toContain('aria-label={`Bajar ${step.item.name}`}');
    expect(source).toContain('aria-label={`Quitar ${step.item.name}`}');
    expect(source).toContain('aria-label={`Reemplazar ${step.item.name}`}');
    expect(source).toContain('disabled={used && !currentReplacement}');
    expect(source).toContain('setReplacementPosition');
    expect(source).toContain('<small>{money(step.spend)}</small>');
    expect(source).not.toContain('<div className="timeline-stats">');
  });

  it('keeps checkpoint edits transactional and save failures user-visible', () => {
    const source = readFileSync(new URL('../src/DemoApp.tsx', import.meta.url), 'utf8');
    expect(source).toContain('updatePassiveCheckpoint');
    expect(source).toContain('Checkpoint rechazado');
    expect(source).toContain('try { encoded = encodeTimeline(payload); } catch');
    expect(source).toContain('se conserva el último valor');
  });

  it('retains candidate gold-value coverage without presenting it as verified', () => {
    const coverage = candidateGoldValueCoverage(candidateDemoDataset.items);
    expect(candidateGoldValueTable.status).toBe('candidate');
    expect(candidateGoldValueTable.patchId).toBe('7.3');
    expect(coverage.priced.length).toBeGreaterThan(0);
    expect(coverage.unknown).toEqual(expect.arrayContaining(['healthRegenerationPercent', 'magicPenetration']));
    expect(coverage.unpriced).toEqual([]);
    expect(candidateGoldValueTable.unknownStats).toEqual(['healthRegenerationPercent', 'magicPenetration']);
    expect(candidateGoldValueTable.unpricedStats).toEqual([]);
    const bucketNames = ['priced', 'derivedCandidate', 'partial', 'excluded', 'unpriced', 'unknown', 'conflict'] as const;
    for (const left of bucketNames) {
      for (const right of bucketNames) {
        if (left >= right) continue;
        expect(coverage[left].filter((stat) => coverage[right].includes(stat))).toEqual([]);
      }
    }
    for (const stat of ['healthRegenerationPercent', 'magicPenetration']) {
      expect(coverage.byStat[stat]).toBe('unknown');
      expect(coverage.unknown).toContain(stat);
      for (const bucket of bucketNames.filter((name) => name !== 'unknown')) expect(coverage[bucket]).not.toContain(stat);
    }
    expect(candidateGoldValueTable.sourceUrl).toContain('stats_7_3.yml');
    const values = candidateGoldValueTable.values as Record<string, number>;
    for (const [stat, entry] of Object.entries(candidateGoldValueTable.entries)) {
      if (entry.status === 'excluded') expect(values[stat]).toBeUndefined();
    }
    expect(candidateGoldValueTable.entries.armorPenetration.status).toBe('derived-candidate');
    expect(candidateGoldValueTable.entries.moveSpeedPercent.status).toBe('derived-candidate');
    expect(candidateGoldValueTable.entries.healAndShieldStrengthPercent.status).toBe('partial');
    expect(candidateGoldValueTable.entries.healAndShieldStrengthPercent.goldPerPoint).toBeNull();
    expect(values.healAndShieldStrengthPercent).toBeUndefined();
    expect(candidateGoldValueTable.entries.tenacityPercent.status).toBe('conflict');
    expect(candidateGoldValueTable.entries.maxMana.status).toBe('conflict');
    expect(candidateGoldValueTable.entries.maxMana.goldPerPoint).toBeNull();
    expect(values.maxMana).toBeUndefined();
    expect(values.tenacityPercent).toBeUndefined();
    expect(candidateGoldValueCoverage(candidateDemoDataset.items).conflict).toContain('tenacityPercent');
    expect(candidateGoldValueCoverage(candidateDemoDataset.items).partial).toContain('healAndShieldStrengthPercent');
  });

  it('renders partial efficiency detail instead of only a status badge', () => {
    const source = readFileSync(new URL('../src/DemoApp.tsx', import.meta.url), 'utf8');
    expect(source).toContain('Subtotal conocido:');
    expect(source).toContain('Mínimo conocido:');
    expect(source).toContain('Cobertura:');
    expect(source).toContain('Aporte por estadística');
    expect(source).toContain('conflicto de derivación');
    expect(source).toContain('intervalo parcial');
    expect(source).toContain('dependencias sin resolver');
    expect(source).toContain('fórmula:');
    expect(source).toContain('confianza:');
    expect(source).toContain('excluido de eficiencia');
    expect(source).toContain('sin precio');
    expect(source).toContain('desconocidos');
    expect(source).toContain('candidateGoldCoverage.unknown.length');
    expect(source).toContain('EfficiencyBreakdown label="Independiente"');
    expect(source).toContain('EfficiencyBreakdown label="Marginal"');
    expect(source).toContain('EfficiencyBreakdown label="Acumulada"');
  });

  it('uses an explicit completed-item classification instead of empty recipes', () => {
    expect(classifyCompletedCandidate(candidate())).toBe(true);
    expect(classifyCompletedCandidate(candidate({ category: 'BASIC ITEMS' }))).toBe(false);
    expect(classifyCompletedCandidate(candidate({ category: 'MID TIER ITEMS' }))).toBe(false);
    expect(classifyCompletedCandidate(candidate({ name: 'Test item (charged)' }))).toBe(false);
    expect(classifyCompletedCandidate(candidate({ stats: {} }))).toBe(false);
    expect(classifyCompletedCandidate(candidate({ name: 'Black Mist Scythe (Adaptive: AD)', category: 'SUPPORT ITEMS', cost: 500 }))).toBe(true);
  });

  it('normalizes HTML entities and canonical champion punctuation without changing IDs', () => {
    expect(decodeHtmlEntities('K&#x27;Sante')).toBe("K'Sante");
    expect(normalizeChampionName('Cho&#x27;Gath')).toBe("Cho'Gath");
    expect(normalizeChampionName('Kai&#x27;Sa')).toBe("Kai'Sa");
    expect(normalizeChampionName('K&#x27;Sante')).toBe("K'Sante");
    expect(candidateDemoDataset.champions.find((champion) => champion.name === "K'Sante")?.id).toBe('champion.ksante');
  });

  it('validates candidate envelopes and preserves a non-published dataset identity', () => {
    expect(candidateDemoDataset.mode).toBe('candidate-demo');
    expect(candidateDemoDataset.datasetId).toBe('candidate-demo:patch-7.3:v2');
    expect(candidateDemoDataset.patchId).toBe('7.3');
    expect(candidateDemoDataset.champions.length).toBeGreaterThan(0);
    expect(candidateDemoDataset.items.length).toBeGreaterThan(0);
    expect(candidateDemoDataset.items.every((item) => item.buildsFrom.length === 0)).toBe(true);
    expect(candidateDemoDataset.items.every((item) => !/\(|\)/u.test(item.name))).toBe(true);
    expect(candidateDemoDataset.provenance.every((source) => source.status === 'candidate')).toBe(true);
    expect(candidateDemoDataset.provenance.find((source) => source.sourceId === 'league-wiki-wild-rift-champion-data')).toMatchObject({ patchId: null, sourceRevision: expect.stringContaining('artifact-sha256:'), artifactHash: expect.stringMatching(/^[a-f0-9]{64}$/u) });
    expect(candidateDemoDataset.provenance.find((source) => source.sourceId === 'changchiyou-wildrift-gold-efficiency-items-7.3')).toMatchObject({ patchId: '7.3', sourceRevision: 'afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d', artifactHash: expect.stringMatching(/^[a-f0-9]{64}$/u) });
    const blackMist = candidateDemoDataset.items.find((item) => item.name === 'Black Mist Scythe');
    expect(blackMist?.cost).toBe(500);
    expect(blackMist?.buildsFrom).toEqual([]);
    expect(blackMist?.image).toBe('/assets/item-placeholder.svg');
  });

  it('keeps the Patch 7.3a item source contextual and local-only', () => {
    expect(candidateDemoDataset.itemSource).toMatchObject({
      patchId: '7.3a',
      sourceUrl: 'https://changchiyou.github.io/wildrift-gold-efficiency/en-US/7.3a/',
      status: 'candidate',
      localArtifact: 'operator/raw/items_7_3.yml',
    });
    const source = readFileSync(new URL('../src/DemoApp.tsx', import.meta.url), 'utf8');
    expect(source).toContain('candidateDemoDataset.itemSource.sourceUrl');
    expect(source).toContain('No se hace scraping');
  });

  it('maps every source category into exactly four user-facing groups and keeps Spectral Sickle searchable', () => {
    expect(['BOOTS', 'MAGIC DAMAGE ITEMS', 'PHYSICAL DAMAGE ITEMS', 'DEFENSE ITEMS', 'SUPPORT ITEMS'].map(mapSourceCategory)).toEqual(['Botas', 'Daño mágico', 'Daño físico', 'Defensa', 'Defensa']);
    expect(mapSourceCategory('MAGIC DAMAGE ITEMS, SUPPORT ITEMS')).toBe('Daño mágico');
    expect(mapSourceCategory('PHYSICAL DAMAGE ITEMS, ACTIVE ITEMS')).toBe('Daño físico');
    expect(new Set(candidateDemoDataset.items.map((item) => item.category))).toEqual(new Set(['Botas', 'Daño mágico', 'Daño físico', 'Defensa']));
    const sickle = candidateDemoDataset.items.find((item) => item.name === 'Spectral Sickle');
    expect(sickle).toMatchObject({ category: 'Defensa', cost: 500, image: '/assets/item-placeholder.svg', sourceCategories: ['SUPPORT ITEMS'] });
    expect(filterDemoItems(candidateDemoDataset.items, 'Spectral Sickle', [], true)).toContainEqual(sickle);
    const purchase = sickle && purchaseItem(createEmptyTimeline(), candidateDemoDataset.items, sickle.id);
    expect(purchase?.ok).toBe(true);
  });

  it('keeps candidate assets out of runtime markup and preserves observation channels', () => {
    expect(candidateDemoDataset.items.every((item) => item.image === '/assets/item-placeholder.svg' && item.iconUrl === '/assets/item-placeholder.svg')).toBe(true);
    expect(candidateDemoDataset.items.some((item) => item.sourceCategories.length > 1)).toBe(true);
    const source = readFileSync(new URL('../src/DemoApp.tsx', import.meta.url), 'utf8');
    expect(source).not.toContain('src={item.image}');
    expect(source).toContain("item.image?.startsWith('/')");
    const sourceItems = JSON.parse(readFileSync(new URL('../operator/candidates/items_7_3.json', import.meta.url), 'utf8')).records as ItemCandidate[];
    expect(sourceItems).toHaveLength(243);
    expect(sourceItems.reduce((count: number, item: ItemCandidate) => count + item.permanentPassives.length + item.conditionalPassives.length, 0)).toBe(152);
    const ultimate = sourceItems.flatMap((item: ItemCandidate) => [...item.permanentPassives, ...item.conditionalPassives]).filter((entry) => entry.sourceType === 'Ultimate Ability Haste');
    expect(ultimate).toHaveLength(4);
    expect(ultimate.every((entry) => entry.status === 'unknown' && entry.mappedStat === undefined)).toBe(true);
  });

  it('keeps Senna souls deterministic and candidate-only at threshold boundaries', () => {
    expect(calculateSennaSouls(0)).toMatchObject({ souls: 0, attackDamage: 0, attackRange: 0, criticalChancePercent: 0, nextThreshold: 20 });
    expect(calculateSennaSouls(20)).toMatchObject({ souls: 20, attackDamage: 25, attackRange: 15, criticalChancePercent: 10, nextThreshold: 40 });
    expect(calculateSennaSouls(40)).toMatchObject({ souls: 40, attackDamage: 50, attackRange: 30, criticalChancePercent: 20, nextThreshold: 60 });
    expect(calculateSennaSouls(37)).toMatchObject({ souls: 37, attackDamage: 46.25, attackRange: 15, criticalChancePercent: 10 });
    expect(calculateSennaSouls(120)).toMatchObject({ criticalChancePercent: 60, physicalVampPercent: 0, attackRange: 90 });
    expect(calculateSennaSouls(200)).toMatchObject({ criticalChancePercent: 100, physicalVampPercent: 0, attackRange: 150 });
    expect(calculateSennaSouls(220)).toMatchObject({ criticalChancePercent: 100, physicalVampPercent: 3.5, attackRange: 165 });
    expect(calculateSennaSouls(520)).toMatchObject({ attackRange: 390, physicalVampPercent: 56 });
    expect(calculateSennaSouls(540).physicalVampPercent).toBeCloseTo(59.5, 10);
    expect(calculateSennaSouls(10000)).toMatchObject({ attackRange: 400, physicalVampPercent: 1715 });
    expect(calculateSennaSouls(-2).souls).toBe(0);
    expect(calculateSennaSouls(20000).souls).toBe(10000);
    expect(calculateSennaSouls(20).provenance).toMatchObject({
      status: 'candidate',
      patchId: '7.3',
      sourceUrl: 'https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/',
      sourceTitle: 'Wild Rift Patch Notes 7.3',
      capturedAt: '2026-09-28T10:01:31+00:00',
    });
    expect(calculateSennaSouls(20).provenance.caveat).toContain('no tratar como dato oficial');
    expect(calculateSennaSouls(20).provenance.redistribution).toContain('proveniencia candidata local');
  });

  it('conserves the same timeline and inventory while champion and level changes recalculate derived values', () => {
    const longSword = candidateDemoDataset.items.find((item) => item.name === 'Long Sword') ?? candidateDemoDataset.items.find((item) => item.stats.attackDamage !== undefined);
    const firstChampion = candidateDemoDataset.champions.find((champion) => champion.id === 'champion.ahri')!;
    const secondChampion = candidateDemoDataset.champions.find((champion) => champion.id === 'champion.senna')!;
    expect(longSword).toBeDefined();
    const purchase = purchaseItem(createEmptyTimeline(), candidateDemoDataset.items, longSword!.id);
    expect(purchase.ok).toBe(true);
    if (!purchase.ok) return;
    const before = structuredClone(purchase.state);
    const firstDerived = calculateDemoStats(firstChampion, 1, purchase.state, candidateDemoDataset.items);
    const switchedDerived = calculateDemoStats(secondChampion, 7, purchase.state, candidateDemoDataset.items);
    const switchedAtLevelOne = calculateDemoStats(secondChampion, 1, purchase.state, candidateDemoDataset.items);
    expect(purchase.state).toEqual(before);
    expect(switchedDerived).not.toEqual(firstDerived);
    expect(switchedDerived).not.toEqual(switchedAtLevelOne);
    expect(switchedDerived.health).toBeGreaterThan(switchedAtLevelOne.health);
    expect(switchedDerived.health % 1).not.toBe(0);
    expect(purchase.state.inventory.map((entry) => entry.itemId)).toEqual([longSword!.id]);
    expect(purchase.state.events).toHaveLength(1);
  });

  it('limits item browsing to six until expanded and filters categories deterministically', () => {
    const physical = candidateDemoDataset.items.filter((item) => item.category === 'Daño físico');
    expect(filterDemoItems(candidateDemoDataset.items, '', [], false)).toHaveLength(6);
    expect(filterDemoItems(candidateDemoDataset.items, 'Black Mist', [], false).map((item) => item.name)).toEqual(['Black Mist Scythe']);
    expect(filterDemoItems(candidateDemoDataset.items, '', ['Defensa'], true).every((item) => item.category === 'Defensa')).toBe(true);
    expect(filterDemoItems(candidateDemoDataset.items, '', ['Daño físico'], true)).toEqual(physical);
  });

  it('renders Spanish-first labels and units for catalog, summary, and detail stats', () => {
    expect(formatStatEntry('attackDamage', 75)).toBe('Daño de ataque +75');
    expect(formatStatEntry('lifestealPercent', 15)).toBe('Robo de vida +15%');
    expect(getStatDisplay('health').label).toBe('Vida');
    expect(getStatDisplay('magicResist').label).toBe('Resistencia mágica');
    expect(getStatDisplay('magicResist').unit).toBe('');

    const candidateStatKeys = new Set<string>();
    for (const champion of candidateDemoDataset.champions) {
      Object.keys(champion.baseStats).forEach((key) => candidateStatKeys.add(key));
      Object.keys(champion.growthStats).forEach((key) => candidateStatKeys.add(key));
    }
    for (const item of candidateDemoDataset.items) Object.keys(item.stats).forEach((key) => candidateStatKeys.add(key));
    expect([...candidateStatKeys].every((key) => Object.hasOwn(demoStatDisplay, key))).toBe(true);
  });

  it('keeps unknown stat keys visibly unknown instead of inventing a translation', () => {
    expect(getStatDisplay('futureStat').label).toBe('Estadística no reconocida (futureStat)');
    expect(formatStatEntry('futureStat', 3)).toBe('Estadística no reconocida (futureStat) +3');
  });

  it('ceil-renders visible values without changing precise calculations', () => {
    expect(formatVisibleNumber(46.25)).toBe('47');
    expect(formatStatEntry('attackDamage', 46.25)).toBe('Daño de ataque +47');
    expect(formatStatEntry('lifestealPercent', 14.01)).toBe('Robo de vida +15%');
  });

  it('reports URL preparation separately from local persistence', () => {
    expect(getSaveFeedback(true)).toContain('URL preparada y build guardada localmente');
    expect(getSaveFeedback(false)).toContain('URL preparada, pero no se pudo guardar la build localmente');
    expect(getSaveFeedback(false)).not.toContain('build guardada localmente');
  });
});
