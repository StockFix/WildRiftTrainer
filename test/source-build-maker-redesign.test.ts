import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import championEnvelope from '../operator/candidates/champion-wiki-candidates-7-3i.json';
import { STAT_ICON_SOURCES } from '../src/data/stat-icon-sources';
import { championCandidateSchema } from '../src/import/candidate-schemas';
import { currentCandidateItemsFromEnvelope, isSourceBoot, prioritizedChampionBaseStats, searchSourceItems, selectableCompletedCandidates, sourceBuildEfficiency, sourceBuildReadiness, sourceEfficiencyPercent, sourceRecordStats, sourceStatCoverage, sourceStatProgressions } from '../src/source-build-model';
import itemEnvelope from '../src/data/demo-items-7-3i-candidates.json';
import { parse } from '@babel/parser';
import { displayCategory, displayItemAdded, displayItemRemoved, displayReason, displayResource, displayResultCount, displayRole, displayStatLabel, displayStatState, unavailable } from '../src/source-build-copy-es';

const component = readFileSync('src/SourceBuildMakerRedesign.tsx', 'utf8');
const css = readFileSync('src/app.css', 'utf8');
const entry = readFileSync('src/demo-main.tsx', 'utf8');
const items = currentCandidateItemsFromEnvelope(itemEnvelope);
const champions = championEnvelope.records.map((record) => championCandidateSchema.parse(record));

describe('progressive source build-maker view contract', () => {
  it('[t_c213e376] S1 keeps Spanish display labels outside the model', () => {
    const copySource = readFileSync('src/source-build-copy-es.ts', 'utf8');
    const copyAst = parse(copySource, { sourceType: 'module', plugins: ['typescript'] });
    expect(copyAst.program.body.filter((node) => node.type === 'ImportDeclaration')).toHaveLength(0);
    expect(readFileSync('src/source-build-model.ts', 'utf8')).not.toContain('source-build-copy-es');
    expect(displayStatLabel('attackDamage')).toBe('Daño de ataque');
    expect(displayRole('support')).toBe('Apoyo');
    expect(displayResource('Mana')).toBe('Maná');
    expect(['baron', 'jungle', 'mid', 'support', 'dragon'].map(displayRole)).toEqual(['Barón', 'Jungla', 'Central', 'Apoyo', 'Dragón']);
    expect(['Blood Well', 'Mana', 'Energy', 'Fury', 'Flow', 'Ferocity', 'Rage', 'Heat', 'Health', 'Shield', 'Grit', 'Crimson Rush', 'Soul Unbound', 'None'].every((value) => displayResource(value) !== 'No disponible')).toBe(true);
    expect(displayStatLabel('armorPenetrationPercent')).toBe('Penetración de armadura');
    expect(displayStatLabel('criticalChancePercent')).toBe('Probabilidad de crítico');
    expect(['attackSpeedPercent', 'moveSpeedPercent', 'armorPenetration', 'magicPenetration', 'magicPenetrationPercent', 'lifestealPercent', 'omnivampPercent', 'magicVampPercent', 'manaRegenerationPercent', 'healthRegenerationPercent', 'healAndShieldStrengthPercent', 'tenacityPercent'].every((key) => displayStatLabel(key) !== 'No disponible')).toBe(true);
    expect(displayStatLabel('unknownStat')).toBe('No disponible');
    expect(displayCategory('UNRECOGNIZED')).toBe('No disponible');
  });

  it('[t_c213e376] S2 localizes category and feedback display without changing identifiers', () => {
    expect(displayCategory('PHYSICAL DAMAGE ITEMS')).toBe('Daño físico');
    expect(displayCategory('DEFENSE ITEMS, ACTIVE ITEMS')).toBe('Defensa · Activos');
    expect(displayCategory('MAGIC DAMAGE ITEMS')).toBe('Daño mágico');
    expect(displayCategory('UNKNOWN CATEGORY')).toBe('No disponible');
    expect(displayCategory()).toBe('No disponible');
    expect(displayStatLabel('unknownStat')).toBe('No disponible');
    expect(displayResultCount(1, 1)).toBe('1 resultado · se muestran 1 (límite de 40)');
    expect(displayResultCount(12, 12)).toBe('12 resultados · se muestran 12 (límite de 40)');
    expect(displayResultCount(51, 40)).toBe('51 resultados · se muestran 40 (límite de 40)');
    expect(displayItemAdded('Cañón', 2)).toBe('Cañón añadido a la posición 2.');
    expect(displayItemRemoved('Cañón')).toBe('Cañón eliminado.');
  });

  it('[t_c213e376] S3 describes excluded and unavailable evidence in Spanish', () => {
    expect(displayReason('conditional passive')).toContain('pasivo o condicional excluido');
    expect(displayReason('formula/reference')).toContain('fórmula o referencia');
    expect(displayReason('unstable')).toContain('inestable excluido');
    expect(displayReason('unmapped')).toContain('sin correspondencia');
    expect(displayReason()).toContain('no está disponible');
    expect(unavailable()).toBe('No disponible');
    expect(unavailable('PATCH 7.3i')).toBe('No disponible (PATCH 7.3i)');
    expect(displayStatState(null)).toBe('No disponible');
    expect(displayStatState(0)).toBe('0');
    const youmuu = selectableCompletedCandidates(items).find((item) => item.name === "Youmuu's Ghostblade");
    expect(youmuu).toBeTruthy();
    expect(sourceRecordStats(youmuu!).some((row) => row.type === 'Armor Penetration' && row.excluded)).toBe(true);
  });

  it('renders the new champion/build workbench and keeps picker results unmounted until a slot opens', () => {
    expect(entry).toContain('SourceBuildMakerRedesign');
    expect(component).toContain('champion-identity');
    expect(component).toContain('build-slots');
    expect(component).toContain('EFICIENCIA DEL CONJUNTO FINAL');
    expect(component).toContain('<summary>Cómo se calcula</summary>');
    expect(component).toContain('Σ(coste × cantidad de origen) / Σ(coste)');
    expect(component).toContain('valores candidatos declarados por la fuente');
    expect(component).toContain('no depende del orden');
    expect(component).toContain('no una puntuación de rendimiento ni una recomendación');
    expect(component).toContain('Seis posiciones · las posiciones 4–6 continúan abajo');
    expect(component).toContain('pickerSlot !== null &&');
    expect(component).not.toContain('source-item-list');
    expect(component).toContain('{displayResultCount(filteredResults.length, results.length)}');
    expect(component).toContain('.slice(0, 40)');
    expect(component).toContain('No hay objetos coincidentes. Prueba otro nombre o limpia los filtros.');
    expect(component).toContain('Limpiar</button>');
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
    expect(component).toContain('Subir ${item.name}');
    expect(component).toContain('Bajar ${item.name}');
    expect(component).toContain('Quitar ${item.name}');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('font-size: 16px');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('@media (max-width: 760px)');
    expect(css).toContain('.empty-build-slot { grid-template-columns: 32px minmax(0, 1fr) auto; }');
    expect(css).toContain('.empty-slot-copy { grid-column: 2; min-width: 0; }');
    expect(css).toContain('.empty-build-slot { grid-template-columns: 24px minmax(0, 1fr) auto; }');
    expect(css).not.toContain('nav { display: none; }');
    expect(css).toContain('.topbar nav { order: 3; flex-basis: 100%;');
    expect(component).toContain('{championPanel}');
    expect(css).toContain('.add-slot-next');
  });

  it('[t_ba79603d] S4 filters the current catalog before limiting results and excludes duplicates', () => {
    const selectable = selectableCompletedCandidates(items);
    expect(searchSourceItems(selectable, 'Stormsurge').map((item) => item.id)).toEqual(['item.stormsurge']);
    const firstBoot = selectable.find(isSourceBoot)!;
    const build = [firstBoot, ...selectable.filter((item) => item.id !== firstBoot.id && !isSourceBoot(item)).slice(0, 5)];
    expect(sourceBuildReadiness(build, selectable).status).toBe('ready');
    expect(sourceBuildReadiness([...build.slice(0, 5), build[1]], selectable).status).not.toBe('ready');
    expect(component).toContain("searchSourceItems(items, search).filter((item) => category === 'All categories' || item.category === category)");
    expect(component).toContain('const results = filteredResults.slice(0, 40)');
  });

  it('[t_ba79603d] S4 preserves eligibility, filtering and readiness with the current catalog', () => {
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
    expect(component).toContain('Completa localmente · 1 bota + 5 objetos completados y únicos');
    expect(component).toContain('not-selectable');
    expect(component).toContain('No válido · contiene un candidato no seleccionable');
    expect(component).toContain('no valida recetas, compras legales durante la partida ni la calidad de juego');
  });

  it('prioritizes captured Aatrox attack damage and omits absent ability power without fabricating it', () => {
    const aatrox = champions.find((entry) => entry.id === 'champion.aatrox')!;
    const stats = prioritizedChampionBaseStats(aatrox.baseStats);
    expect(stats[0]).toEqual(['attackDamage', aatrox.baseStats!.attackDamage]);
    expect(stats.slice(0, 6).some(([key]) => key === 'attackDamage')).toBe(true);
    const apAbsent = Object.fromEntries(Object.entries(aatrox.baseStats!).filter(([key]) => key !== 'abilityPower'));
    expect(prioritizedChampionBaseStats(apAbsent).some(([key]) => key === 'abilityPower')).toBe(false);
    expect(component).toContain('Todos los campos capturados del campeón');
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
    expect(component).toContain('{displayResultCount(filteredResults.length, results.length)}');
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
    for (const [key, sourceType, label] of [['healthRegen', '% Health Regen', 'Regeneración de salud'], ['manaRegen', '% Mana Regeneration', 'Regeneración de maná']]) {
      expect(aliases).toContain(`${key}: '${sourceType}'`);
      expect(STAT_ICON_SOURCES[sourceType]).toBeTruthy();
      expect(iconIndex.icons[STAT_ICON_SOURCES[sourceType]]?.file).toBeTruthy();
      expect(displayStatLabel(key)).toBe(label);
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
    expect(component).toContain('Los valores por tramo siguen el orden indicado');
    expect(component).toContain('no se modelan escalado por crecimiento, conversión, sinergias, rendimiento óptimo ni recomendaciones');
    expect(component).not.toContain('Choose an item for this position');
    expect(component).not.toContain('Wild Rift · Build lab</p>');
    expect(component).not.toContain('LOCAL · PATCH 7.3b');
    expect(component).toContain('PARCHE {patchId}');
    expect(component).toContain("const patchId = '7.3i'");
    expect(component).toContain('No es un producto oficial de Riot Games');
    expect(css).toContain('.slot-continuation-cue { display: none; }');
    expect(css).toContain('@media (max-width: 360px)');
    expect(css).toContain('@media (max-width: 420px)');
    expect(css).toContain('min-height: 60px');
  });

  it('[t_ba79603d] S4 preserves ordered stat totals and unavailable bases with current candidates', () => {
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
    expect(component).toContain('Suma declarada');
    expect(component).toContain('Total efectivo');
  });

  it('reports malformed source rows as excluded coverage instead of silently treating them as zero', () => {
    const malformed = { ...items[0], sourceRecord: { ...items[0].sourceRecord, stats: [{ type: 'Attack Damage' }, { type: 'Armor', value: Number.NaN }, null] } } as typeof items[number];
    expect(sourceStatCoverage(malformed)).toMatchObject({ totalRows: 3, parsedRows: 0, malformedRows: 3 });
    expect(component).toContain('Filas de estadísticas de origen no interpretadas · excluidas');
  });

  it('uses a decorative recognizable item-plus icon with visible text, named control and touch target', () => {
    expect(component).toContain('className="add-item-icon"');
    expect(component).toContain('aria-hidden="true" focusable="false"');
    expect(component).toContain("index === build.length ? 'Añadir siguiente' : 'Añadir objeto'");
    expect(component).toContain('se añadirá a la posición ${build.length + 1}');
    expect(css).toContain('.add-slot { min-width: 104px; min-height: 44px;');
  });

  it('[t_c213e376] S2 describes search and append behavior without duplicate result announcements', () => {
    expect(component).toContain('Buscar objetos por nombre');
    expect(component).toContain('usa el filtro de categoría');
    expect(component).toContain('se añadirá a la posición');
    expect(component).not.toContain('Añadir Berserker');
    expect(component.match(/displayResultCount\(filteredResults\.length, results\.length\)/gu)).toHaveLength(1);
    expect(component).toContain('aria-live="polite"');
  });
});
