import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import championEnvelope from '../operator/candidates/champion-wiki-candidates.json';
import { STAT_ICON_SOURCES } from '../src/data/stat-icon-sources';
import { championCandidateSchema } from '../src/import/candidate-schemas';
import { candidateItemsFromEnvelope, isSourceBoot, prioritizedChampionBaseStats, selectableCompletedCandidates, sourceBuildEfficiency, sourceBuildReadiness, sourceEfficiencyPercent, sourceRecordStats, sourceStatCoverage, sourceStatProgressions } from '../src/source-build-model';
import itemEnvelope from '../src/data/demo-items-7-3b-candidates.json';

const component = readFileSync('src/SourceBuildMakerRedesign.tsx', 'utf8');
const css = readFileSync('src/app.css', 'utf8');
const entry = readFileSync('src/demo-main.tsx', 'utf8');
const items = candidateItemsFromEnvelope(itemEnvelope);
const champions = championEnvelope.records.map((record) => championCandidateSchema.parse(record));

describe('progressive source build-maker view contract', () => {
  it('renders the new champion/build workbench and keeps picker results unmounted until a slot opens', () => {
    expect(entry).toContain('SourceBuildMakerRedesign');
    expect(component).toContain('champion-identity');
    expect(component).toContain('build-slots');
    expect(component).toContain('FINAL SET EFFICIENCY');
    expect(component).toContain('<summary>How this is calculated</summary>');
    expect(component).toContain('Σ(cost × source amount) / Σ(cost)');
    expect(component).toContain('source-reported candidate values');
    expect(component).toContain('final-set score is order-independent; purchase-prefix values follow the order above');
    expect(component).toContain('not a gameplay-performance score or recommendation');
    expect(component).toContain('Six slots total · slots 4–6 continue below');
    expect(component).toContain('pickerSlot !== null &&');
    expect(component).not.toContain('source-item-list');
    expect(component).toContain('{filteredResults.length} matches · {results.length} shown (40-result limit)');
    expect(component).toContain('.slice(0, 40)');
    expect(component).toContain('No matching items. Try another name or clear filters.');
    expect(component).toContain('Clear</button>');
    expect(component).toContain("'build-slot empty-build-slot'");
    expect(component).toContain("searchSourceItems(items, search).filter((item) => category === 'All categories' || item.category === category), [search, category]");
  });

  it('preserves picker keyboard focus, escape, return, live feedback, named build controls, and touch targets', () => {
    expect(component).toContain('searchInput.current?.focus()');
    expect(component).toContain('requestAnimationFrame(() => (restoreTo ?? openButton.current)?.focus())');
    expect(component).toContain('event.key === \'Escape\'');
    expect(component).toContain('event.key === \'Tab\'');
    expect(component).toContain('aria-modal="true"');
    expect(component).toContain('aria-live="polite"');
    expect(component).toContain('Move ${item.name} up');
    expect(component).toContain('Move ${item.name} down');
    expect(component).toContain('Remove ${item.name}');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('font-size: 16px');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('@media (max-width: 760px)');
    expect(css).toContain('.empty-build-slot { grid-template-columns: 32px minmax(0, 1fr) auto; }');
    expect(css).toContain('.empty-slot-copy { grid-column: 2; min-width: 0; }');
    expect(css).toContain('.empty-build-slot { grid-template-columns: 24px minmax(0, 1fr) auto; }');
  });

  it('filters selectable completed candidates by exact source category and requires six selectable unique slots', () => {
    const selectable = selectableCompletedCandidates(items);
    expect(items).toHaveLength(243);
    expect(selectable.every((item) => item.evaluatedVariants.length === 0)).toBe(true);
    expect(selectable.every((item) => !item.sourceCategories.includes('BASIC ITEMS') && !item.sourceCategories.includes('MID TIER ITEMS'))).toBe(true);
    expect(selectable.some((item) => item.sourceCategories.includes('SUPPORT ITEMS'))).toBe(true);
    expect(selectable.some(isSourceBoot)).toBe(true);
    const build = [selectable.find(isSourceBoot)!, ...selectable.filter((item) => !isSourceBoot(item)).slice(0, 5)];
    expect(sourceBuildReadiness(build, selectable).status).toBe('ready');
    const supportItem = selectable.find((item) => item.sourceCategories.includes('SUPPORT ITEMS'))!;
    const supportBuild = [build[0], supportItem, ...selectable.filter((item) => item.id !== build[0].id && item.id !== supportItem.id && !isSourceBoot(item)).slice(0, 4)];
    expect(sourceBuildReadiness(supportBuild, selectable).status).toBe('ready');
    const completedItem = selectable.find((item) => item.sourceCategories.includes('PHYSICAL DAMAGE ITEMS'))!;
    const completedBuild = [build[0], completedItem, ...selectable.filter((item) => item.id !== build[0].id && item.id !== completedItem.id && !isSourceBoot(item)).slice(0, 4)];
    expect(sourceBuildReadiness(completedBuild, selectable).status).toBe('ready');
    expect(sourceBuildReadiness([...build.slice(0, 5), items.find((item) => item.sourceCategories.includes('BASIC ITEMS'))!], selectable).status).toBe('not-selectable');
    expect(sourceBuildReadiness([...build.slice(0, 5), items.find((item) => item.evaluatedVariants.length > 0)!], selectable).status).toBe('not-selectable');
    const canonical = build[5];
    const excludedCategorySpoof = { ...canonical, sourceCategories: ['BASIC ITEMS'] };
    const variantSpoof = { ...canonical, evaluatedVariants: [items.find((item) => item.evaluatedVariants.length > 0)!.evaluatedVariants[0]] };
    expect(sourceBuildReadiness([...build.slice(0, 5), excludedCategorySpoof], selectable).status).toBe('not-selectable');
    expect(sourceBuildReadiness([...build.slice(0, 5), variantSpoof], selectable).status).toBe('not-selectable');
    expect(sourceBuildReadiness([build[0], ...build.slice(1, 5), build[1]], selectable).status).not.toBe('ready');
    expect(component).toContain('Locally complete · 1 boots + 5 unique completed candidates');
    expect(component).toContain('not-selectable');
    expect(component).toContain('Invalid · contains non-selectable candidate');
    expect(component).toContain('does not validate recipes, game-time purchase legality, or gameplay optimality');
  });

  it('prioritizes captured Aatrox attack damage and omits absent ability power without fabricating it', () => {
    const aatrox = champions.find((entry) => entry.id === 'champion.aatrox')!;
    const stats = prioritizedChampionBaseStats(aatrox.baseStats);
    expect(stats[0]).toEqual(['attackDamage', aatrox.baseStats!.attackDamage]);
    expect(stats.slice(0, 6).some(([key]) => key === 'attackDamage')).toBe(true);
    const apAbsent = Object.fromEntries(Object.entries(aatrox.baseStats!).filter(([key]) => key !== 'abilityPower'));
    expect(prioritizedChampionBaseStats(apAbsent).some(([key]) => key === 'abilityPower')).toBe(false);
    expect(component).toContain('All captured champion fields');
  });

  it('reports full filtered matches independently from the 40 rendered-result cap', () => {
    const all = selectableCompletedCandidates(items);
    const full = all.filter((item) => !item.name.includes('nonexistent'));
    const rendered = full.slice(0, 40);
    expect(full.length).toBeGreaterThan(40);
    expect(rendered).toHaveLength(40);
    const narrow = all.filter((item) => item.category === all[0].category);
    expect(narrow.length).toBeLessThan(40);
    expect(narrow.slice(0, 40)).toHaveLength(narrow.length);
    expect(all.filter((item) => item.name.includes('no item matches this query'))).toHaveLength(0);
    expect(component).toContain('{filteredResults.length} matches · {results.length} shown (40-result limit)');
    expect(component).toContain('searchSourceItems(items, search).filter');
  });

  it('maps only explicit champion stat aliases and keeps visible labels if no icon mapping exists', () => {
    const aliases = component.match(/const statAliases: Record<string, string> = \{([^}]+)\}/u)?.[1] ?? '';
    for (const [key, label] of Object.entries({ health: 'Max Health', mana: 'Max Mana', magicResist: 'Magic Resistance', attackDamage: 'Attack Damage' })) {
      expect(aliases).toContain(`${key}: '${label}'`);
      expect(STAT_ICON_SOURCES[label]).toBeTruthy();
    }
    expect(component).toContain("const icon = iconFor(type)");
    expect(component).toContain('<span className="redesign-stat-label">{label}</span><b>{String(value)}</b>');
    expect(champions.length).toBeGreaterThan(100);
    expect(Object.keys(champions[0].baseStats ?? {}).length).toBeGreaterThan(0);
  });

  it('maps canonical regeneration fields to exact cached source icons and reserves aligned icon/value columns', () => {
    const aliases = component.match(/const statAliases: Record<string, string> = \{([^}]+)\}/u)?.[1] ?? '';
    const iconIndex = JSON.parse(readFileSync('src/data/demo-stat-icon-index.json', 'utf8')) as { icons: Record<string, { file?: string }> };
    for (const [key, sourceType, label] of [['healthRegen', '% Health Regen', 'Health regeneration'], ['manaRegen', '% Mana Regeneration', 'Mana regeneration']]) {
      expect(aliases).toContain(`${key}: '${sourceType}'`);
      expect(STAT_ICON_SOURCES[sourceType]).toBeTruthy();
      expect(iconIndex.icons[STAT_ICON_SOURCES[sourceType]]?.file).toBeTruthy();
      expect(component).toContain(`${key}: '${label}'`);
    }
    expect(component).toContain('className="redesign-stat-icon"');
    expect(component).toContain('className="progression-stat-name"');
    expect(component).toContain('className="progression-total"');
    expect(component).toContain('aria-hidden="true"');
    expect(css).toContain('grid-template-columns: 22px minmax(0, 1fr) minmax(3.5ch, auto)');
    expect(css).toContain('grid-template-columns: repeat(4, minmax(0, 1fr))');
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(css).toContain('overflow-wrap: anywhere');
  });

  it('retains source-only legal build and order-independent final-set efficiency contracts', () => {
    const selectableItems = selectableCompletedCandidates(items);
    const boot = selectableItems.find(isSourceBoot)!;
    const nonBoots = selectableItems.filter((item) => !isSourceBoot(item));
    const build = [boot, ...nonBoots.slice(0, 5)];
    expect(sourceBuildReadiness([]).status).toBe('incomplete');
    expect(sourceBuildReadiness(nonBoots.slice(0, 6), selectableItems).status).toBe('missing-boot');
    expect(sourceBuildReadiness(build, selectableItems).status).toBe('ready');
    expect(sourceBuildReadiness([...build.slice(0, 1), ...build.slice(0, 1), ...build.slice(2)], selectableItems).status).toBe('multiple-boots');
    expect(sourceBuildEfficiency(build)).toBe(sourceBuildEfficiency([...build].reverse()));
    expect(sourceEfficiencyPercent(items.find((item) => item.name === 'Bloodthirster')!)).toBe(119.14);
    expect(component).toContain('Prefix values follow the order above');
    expect(component).toContain('no growth scaling, conversion, synergy, combat optimum, or recommendation');
    expect(component).not.toContain('Choose an item for this position');
    expect(component).not.toContain('Wild Rift · Build lab</p>');
    expect(component).not.toContain('LOCAL · PATCH 7.3b');
    expect(component).toContain('PATCH 7.3b');
    expect(component).toContain('Not an official Riot Games product');
    expect(css).toContain('.slot-continuation-cue { display: none; }');
    expect(css).toContain('@media (max-width: 360px)');
    expect(css).toContain('@media (max-width: 420px)');
    expect(css).toContain('min-height: 60px');
  });

  it('projects each ordered flat-stat prefix as base + item delta = nominal total, invariant at final set', () => {
    const champion = champions.find((entry) => typeof entry.baseStats?.attackDamage === 'number')!;
    const candidates = items.filter((item) => sourceRecordStats(item).some((row) => row.type === 'Attack Damage' && !row.excluded));
    const pair = candidates.find((first) => candidates.some((second) => second.id !== first.id && sourceRecordStats(second).some((row) => row.type === 'Attack Damage' && !row.excluded && row.value !== sourceRecordStats(first).find((entry) => entry.type === 'Attack Damage' && !entry.excluded)?.value)));
    expect(pair).toBeTruthy();
    const firstRow = sourceRecordStats(pair!).find((row) => row.type === 'Attack Damage' && !row.excluded)!;
    const second = candidates.find((item) => item.id !== pair!.id && sourceRecordStats(item).some((row) => row.type === 'Attack Damage' && !row.excluded && row.value !== firstRow.value))!;
    const progression = sourceStatProgressions(champion, [pair!, second]).find((entry) => entry.key === 'attackDamage' && entry.unit === 'flat')!;
    expect(progression.steps).toHaveLength(2);
    expect(progression.steps[0]).toMatchObject({ prefix: 1, itemDelta: firstRow.value, cumulativeDelta: firstRow.value, base: champion.baseStats!.attackDamage, nominalTotal: champion.baseStats!.attackDamage! + firstRow.value, composition: 'flat-additive' });
    const secondDelta = sourceRecordStats(second).find((row) => row.type === 'Attack Damage' && !row.excluded)!.value;
    expect(progression.steps[1]).toMatchObject({ prefix: 2, itemDelta: secondDelta, cumulativeDelta: firstRow.value + secondDelta, nominalTotal: champion.baseStats!.attackDamage! + firstRow.value + secondDelta });
    const reordered = sourceStatProgressions(champion, [second, pair!]).find((entry) => entry.key === 'attackDamage')!;
    expect(reordered.steps[0].nominalTotal).not.toBe(progression.steps[0].nominalTotal);
    expect(reordered.steps.at(-1)?.nominalTotal).toBe(progression.steps.at(-1)?.nominalTotal);
    expect(Object.keys(progression)).not.toContain('efficiency');
  });

  it('keeps percentage declarations out of effective totals and never coerces a missing champion base to zero', () => {
    const sourcePercentItems = items.filter((item) => sourceRecordStats(item).some((row) => !row.excluded && (row.type.startsWith('%') || row.type === 'Attack Speed')));
    const percent = sourceStatProgressions(champions[0], sourcePercentItems).find((entry) => entry.unit === 'percent');
    expect(percent).toBeTruthy();
    expect(percent!.steps.every((step) => step.nominalTotal === null && step.composition === 'percentage-unavailable')).toBe(true);
    const missingBaseChampion = { ...champions[0], baseStats: {} };
    const flatItems = items.filter((item) => sourceRecordStats(item).some((row) => row.type === 'Attack Damage' && !row.excluded)).slice(0, 1);
    const missingBase = sourceStatProgressions(missingBaseChampion, flatItems).find((entry) => entry.key === 'attackDamage')!;
    expect(missingBase.steps[0]).toMatchObject({ base: null, nominalTotal: null, composition: 'base-unavailable' });
    expect(component).toContain('Declared sum');
    expect(component).toContain('Effective total');
  });

  it('reports malformed source rows as excluded coverage instead of silently treating them as zero', () => {
    const malformed = { ...items[0], sourceRecord: { ...items[0].sourceRecord, stats: [{ type: 'Attack Damage' }, { type: 'Armor', value: Number.NaN }, null] } } as typeof items[number];
    expect(sourceStatCoverage(malformed)).toMatchObject({ totalRows: 3, parsedRows: 0, malformedRows: 3 });
    expect(component).toContain('Unparsed source-stat rows · excluded');
  });

  it('uses a decorative recognizable item-plus icon with visible text, named control and touch target', () => {
    expect(component).toContain('className="add-item-icon"');
    expect(component).toContain('aria-hidden="true" focusable="false"');
    expect(component).toContain('<span>Add item</span>');
    expect(component).toContain('aria-label={`Add item to slot ${index + 1}`}');
    expect(css).toContain('.add-slot { min-width: 104px; min-height: 44px;');
  });
});
