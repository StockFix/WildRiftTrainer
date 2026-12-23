import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';
import { describe, expect, it } from 'vitest';
import itemEnvelope from '../src/data/demo-items-7-3b-candidates.json';
import championEnvelope from '../operator/candidates/champion-wiki-candidates.json';
import artIndex from '../src/data/demo-item-art-index.json';
import statIconIndex from '../src/data/demo-stat-icon-index.json';
import { STAT_ICON_SOURCES } from '../src/data/stat-icon-sources';
import { championCandidateSchema } from '../src/import/candidate-schemas';
import { addSourceBuildItem, candidateItemsFromEnvelope, championTotals, isSourceBoot, moveSourceBuildItem, removeSourceBuildItem, searchSourceItems, selectableCompletedCandidates, sourceBuildEfficiency, sourceBuildReadiness, sourceEfficiencyEvidence, sourceEfficiencyPercent, sourceRecordStats } from '../src/source-build-model';

const rawItemBytes = readFileSync('operator/raw/items_7_3b.yml');
const rawChampionBytes = readFileSync('operator/raw/champion-data-wr.lua');
const itemSource = parseYaml(rawItemBytes.toString('utf8')) as Array<Record<string, unknown>>;
const previousItemSource = parseYaml(readFileSync('operator/raw/items_7_3.yml', 'utf8')) as Array<Record<string, unknown>>;
const items = candidateItemsFromEnvelope(itemEnvelope);
const champions = championEnvelope.records.map((record) => championCandidateSchema.parse(record));

describe('frozen 7.3b source build maker', () => {
  it('pins exact fetched item and champion captures and conserves every YAML source record', () => {
    expect(rawItemBytes.byteLength).toBe(95255);
    expect(createHash('sha256').update(rawItemBytes).digest('hex')).toBe('de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6');
    expect(createHash('sha256').update(rawChampionBytes).digest('hex')).toBe('97efb0b0bd10fb9367ecb65fba234805ebd401f94c6989bbd962628844aa0c6c');
    expect(itemEnvelope.patchId).toBe('7.3b');
    expect(itemEnvelope.records).toHaveLength(itemSource.length);
    expect(items.map((record) => record.sourceRecord)).toEqual(itemSource);
    expect(items.every((record) => record.provenance.artifactHash === 'de2e37f400b4f5db3f0232901f0a286d43604b40db3359c71c7fc6e95ce237a6')).toBe(true);
  });

  it('uses only unconditional source stat values in champion totals and keeps exact source amount/formula evidence', () => {
    const champion = champions[0];
    const item = items.find((entry) => sourceRecordStats(entry).some((stat) => !stat.excluded));
    expect(champion).toBeDefined();
    expect(item).toBeDefined();
    const base = championTotals(champion, []);
    const equipped = championTotals(champion, [item!]);
    const includedRows = sourceRecordStats(item!).filter((stat) => !stat.excluded);
    expect(includedRows.length).toBeGreaterThan(0);
    for (const row of includedRows) {
      const mapped = row.type === 'Attack Damage' ? 'attackDamage' : row.type === 'Ability Power' ? 'abilityPower' : row.type === 'Armor' ? 'armor' : row.type === 'Magic Resistance' ? 'magicResist' : row.type === 'Max Health' ? 'maxHealth' : row.type === 'Max Mana' ? 'maxMana' : row.type === 'Attack Speed' || row.type === '% Attack Speed' ? 'attackSpeedPercent' : undefined;
      if (mapped) expect(equipped[mapped] - (base[mapped] ?? 0)).toBe(row.value);
    }
    expect(sourceEfficiencyEvidence(item!)).toEqual({ amount: item!.sourceRecord?.amount, formula: item!.sourceRecord?.formula, mode: 'source-reference-only' });
  });

  it('keeps the 7.3b migration distinct from 7.3 when source rows diverge', () => {
    const currentLocket = items.find((item) => item.name === 'Locket of the Iron Solari');
    const oldLocket = previousItemSource.find((item) => item.name === 'Locket of the Iron Solari');
    expect(currentLocket?.cost).toBe(2500);
    expect((currentLocket?.sourceRecord?.stats as Array<{ type: string; value: number }>).find((row) => row.type === 'Max Health')?.value).toBe(300);
    expect(oldLocket?.cost).toBe(2600);
    expect((oldLocket?.stats as Array<{ type: string; value: number }>).find((row) => row.type === 'Max Health')?.value).toBe(200);
    expect(currentLocket?.provenance.patchId).toBe('7.3b');
  });

  it('exercises champion selection, search, add, remove, reorder, live totals and source formula evidence', () => {
    const locket = searchSourceItems(items, 'Locket of the Iron Solari').find((item) => item.name === 'Locket of the Iron Solari')!;
    const youmuu = searchSourceItems(items, "Youmuu's Ghostblade").find((item) => item.name === "Youmuu's Ghostblade")!;
    const championA = champions.find((entry) => entry.id === 'champion.aatrox')!;
    const championB = champions.find((entry) => entry.id === 'champion.ahri')!;
    expect(searchSourceItems(items, 'no item matches this query')).toEqual([]);
    let build = addSourceBuildItem([], locket);
    expect(championTotals(championA, build).health).toBe(championA.baseStats!.health + 300);
    expect(championTotals(championB, build).health).toBe(championB.baseStats!.health + 300);
    build = addSourceBuildItem(build, youmuu);
    expect(build.map((item) => item.name)).toEqual(['Locket of the Iron Solari', "Youmuu's Ghostblade"]);
    build = moveSourceBuildItem(build, 0, 1);
    expect(build.map((item) => item.name)).toEqual(["Youmuu's Ghostblade", 'Locket of the Iron Solari']);
    const sourceFormula = sourceEfficiencyEvidence(youmuu);
    expect(sourceFormula).toMatchObject({ mode: 'source-reference-only', amount: youmuu.sourceRecord?.amount, formula: youmuu.sourceRecord?.formula });
    expect(removeSourceBuildItem(build, 1).map((item) => item.name)).toEqual(["Youmuu's Ghostblade"]);
  });

  it('filters a category across the full candidate set before limiting displayed results', () => {
    const boots = items.filter(isSourceBoot);
    expect(boots).toHaveLength(25);
    expect(items.findIndex(isSourceBoot)).toBeGreaterThanOrEqual(80);
    expect(searchSourceItems(items, '').filter(isSourceBoot).slice(0, 40)).toEqual(boots);
  });

  it('excludes passive/formula/reference/unstable and unmapped rows rather than fabricating totals', () => {
    const excluded = items.flatMap((item) => sourceRecordStats(item).filter((stat) => stat.excluded));
    expect(excluded.length).toBeGreaterThan(0);
    expect(excluded.every((stat) => Boolean(stat.reason))).toBe(true);
    const formulaRows = items.flatMap((item) => Array.isArray(item.sourceRecord?.stats) ? item.sourceRecord.stats : []).filter((row) => row && typeof row === 'object' && ('formula' in row || 'ratio' in row || 'ref' in row || 'ref_type' in row));
    expect(formulaRows.length).toBeGreaterThan(0);
  });

  it('retains champion source names, roles, base/growth fields and candidate hash with no borrowed art', () => {
    expect(champions.length).toBeGreaterThan(0);
    for (const champion of champions) {
      expect(champion.name).toBeTruthy();
      expect(champion.roles.length).toBeGreaterThan(0);
      expect(Object.keys(champion.baseStats ?? {}).length).toBeGreaterThan(0);
      expect(champion.provenance).toMatchObject({ capturedAt: '2026-10-18T22:42:16Z', patchId: null, artifactHash: '97efb0b0bd10fb9367ecb65fba234805ebd401f94c6989bbd962628844aa0c6c' });
      expect(champion.iconUrl).toBeUndefined();
    }
  });

  it('exposes an accessible local build workflow without remote image sinks or 7.3/7.3b relabelling', () => {
    const app = readFileSync('src/SourceBuildMaker.tsx', 'utf8');
    expect(app).toContain('id="champion-select"');
    expect(app).toContain('id="item-search"');
    expect(app).toContain('Add ${item.name}');
    expect(app).toContain('Remove ${item.name}');
    expect(app).toContain('Move ${item.name} up');
    expect(app).toContain('Move ${item.name} down');
    expect(app).toContain('Source amount and formula (formula not executed)');
    expect(app).toContain('Patch 7.3b');
    expect(app).toContain("import.meta.glob('./data/item-art/*'");
    expect(app).toContain("event.currentTarget.src = '/assets/item-placeholder.svg'");
    expect(app).toContain('localArtRecords[sourceUrl]');
    expect(app).not.toContain('fetch(');
    const manifest = JSON.parse(readFileSync('public/data/publication-manifest.json', 'utf8')) as { status: string; activePatchId: string | null };
    expect(manifest).toMatchObject({ status: 'blocked', activePatchId: null });
  });

  it('keeps cached item artwork local-only and verifies each cached image hash', () => {
    const index = (artIndex as unknown as { items: Record<string, { file: string; sha256: string; bytes: number; contentType?: string; finalUrl?: string; retrievalAt?: string; retrievalHeaders?: string } | { unavailable: string }> }).items;
    const entries = Object.entries(index);
    const cached = entries.filter((entry): entry is [string, { file: string; sha256: string; bytes: number }] => 'file' in entry[1]);
    const unavailable = entries.filter((entry) => 'unavailable' in entry[1]);
    expect(entries).toHaveLength(177);
    expect(cached.length).toBeGreaterThan(0);
    expect(unavailable).toHaveLength(0);
    for (const [, record] of cached) {
      const bytes = readFileSync(`src/data/${record.file.replace('./', '')}`);
      expect(bytes.byteLength).toBe(record.bytes);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(record.sha256);
    }
    const bloodthirsterUrl = 'https://static.wikia.nocookie.net/leagueoflegends/images/d/df/Bloodthirster_item_Unused.png';
    const bloodthirster = index[bloodthirsterUrl];
    expect(bloodthirster).toMatchObject({ bytes: 3078, contentType: 'image/webp', retrievalHeaders: 'browser user-agent + wiki referer' });
    if ('file' in bloodthirster) {
      const bytes = readFileSync(`src/data/${bloodthirster.file.replace('./', '')}`);
      expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
      expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
      expect(bloodthirster.sha256).toBe('989537c7ce76ba599233f958d82ee01a0bc732a93bb0b3caeab122d06da33bfa');
      expect(bloodthirster.finalUrl).toBe(bloodthirsterUrl);
      expect(bloodthirster.retrievalAt).toMatch(/^2026-10-19T/u);
    }
    expect((artIndex as { localOnly: boolean; noRuntimeFetch: boolean })).toMatchObject({ localOnly: true, noRuntimeFetch: true });
  });

  it('rejects duplicate IDs and requires exactly one source-category boots record in six slots', () => {
    const selectable = selectableCompletedCandidates(items);
    const boot = selectable.find(isSourceBoot)!;
    const nonBoots = selectable.filter((item) => !isSourceBoot(item));
    expect(boot).toBeDefined();
    expect(isSourceBoot({ ...boot, name: 'not boots by name', sourceRecord: { ...boot.sourceRecord, category: 'BOOTS' } })).toBe(true);
    expect(sourceBuildReadiness([]).status).toBe('incomplete');
    expect(sourceBuildReadiness(nonBoots.slice(0, 5)).status).toBe('incomplete');
    expect(sourceBuildReadiness(nonBoots.slice(0, 6), selectable).status).toBe('missing-boot');
        expect(sourceBuildReadiness([boot, ...nonBoots.slice(0, 5)], selectable).status).toBe('ready');
        expect(sourceBuildReadiness([boot, ...nonBoots.slice(0, 4), { ...nonBoots[4], id: boot.id }], selectable).status).toBe('multiple-boots');
        expect(sourceBuildReadiness([boot, ...selectable.filter(isSourceBoot).slice(1, 2), ...nonBoots.slice(0, 4)], selectable).status).toBe('multiple-boots');
    expect(addSourceBuildItem([boot], boot)).toEqual([boot]);
  });

  it('uses only valid source amounts for standalone and cost-weighted cumulative percentages', () => {
    const bloodthirster = items.find((item) => item.name === 'Bloodthirster')!;
    const second = items.find((item) => item.name === 'Locket of the Iron Solari')!;
    expect(sourceEfficiencyPercent(bloodthirster)).toBe(119.14);
    expect(sourceEfficiencyPercent({ ...bloodthirster, cost: 0 })).toBeNull();
    expect(sourceEfficiencyPercent({ ...bloodthirster, sourceRecord: { ...bloodthirster.sourceRecord, amount: 'n/a' } })).toBeNull();
    expect(sourceBuildEfficiency([bloodthirster, second])).toBeCloseTo((3200 * 119.14 + second.cost * Number.parseFloat(String(second.sourceRecord?.amount))) / (3200 + second.cost), 8);
    expect(sourceBuildEfficiency([bloodthirster, { ...second, sourceRecord: { ...second.sourceRecord, amount: undefined } }])).toBeNull();
    expect(sourceBuildEfficiency([second, bloodthirster])).toBe(sourceBuildEfficiency([bloodthirster, second]));
    const firstOrder = [bloodthirster, second];
    const reverseOrder = [...firstOrder].reverse();
    expect(sourceBuildEfficiency(firstOrder.slice(0, 1))).not.toBe(sourceBuildEfficiency(reverseOrder.slice(0, 1)));
    expect(sourceBuildEfficiency(firstOrder)).toBe(sourceBuildEfficiency(reverseOrder));
  });

  it('keeps percentage stats separate from champion base fields and preserves icon provenance', () => {
    const attackSpeedItem = items.find((item) => sourceRecordStats(item).some((row) => row.type === '% Attack Speed' && !row.excluded));
    const champion = champions[0];
    expect(attackSpeedItem).toBeDefined();
    const totals = championTotals(champion, [attackSpeedItem!]);
    expect(totals.attackSpeedPercent).toBeGreaterThan(0);
    expect(totals.attackSpeed).toBe(champion.baseStats?.attackSpeed);
    const icons = (statIconIndex as { localOnly: boolean; noRuntimeFetch: boolean; icons: Record<string, { file: string; mimeType: string; bytes: number; sha256: string } | { unavailable: string }> });
    expect(icons).toMatchObject({ localOnly: true, noRuntimeFetch: true });
    for (const [type, url] of Object.entries(STAT_ICON_SOURCES)) {
      expect(icons.icons[url], `missing local icon for ${type}`).toHaveProperty('file');
      const record = icons.icons[url] as { file: string; mimeType: string; bytes: number; sha256: string };
      const bytes = readFileSync(`src/data/${record.file.replace('./', '')}`);
      expect(bytes.byteLength).toBe(record.bytes);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(record.sha256);
      expect(record.mimeType).toBe('image/png');
    }
  });

  it('exposes responsive, keyboard-operable, live and local-only build controls', () => {
    const app = readFileSync('src/SourceBuildMaker.tsx', 'utf8');
    const css = readFileSync('src/app.css', 'utf8');
    expect(app).toContain('aria-live="polite"');
    expect(app).toContain('aria-describedby={selected ? `duplicate-${index}` : undefined}');
    expect(app).toContain('disabled={selected || build.length >= 6}');
    expect(app).toContain('Purchase path');
    expect(app).toContain('<StatLabel type={stat.type} />');
    expect(app).toContain('STAT_ICON_SOURCES');
    expect(app).toContain('Combined source-reported stat efficiency · cost-weighted');
    expect(app).toContain('order changes prefix sequence, not the final set\'s ratio');
    expect(app).toContain('aria-hidden="true"');
    expect(css).toContain('.stat-icon');
    expect(css).toContain('min-width: 44px');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(app).not.toContain('fetch(');
  });

  it('puts a keyboard skip link first, reveals it on focus, and targets focusable main content', () => {
    const app = readFileSync('src/SourceBuildMaker.tsx', 'utf8');
    const css = readFileSync('src/app.css', 'utf8');
    const skipLink = '<a className="skip-link" href="#builder">Skip to main content</a>';
    const header = '<header className="topbar">';
    expect(app.indexOf(skipLink)).toBeGreaterThanOrEqual(0);
    expect(app.indexOf(skipLink)).toBeLessThan(app.indexOf(header));
    expect(app).toContain('<main className="shell" id="builder" tabIndex={-1}>');
    expect(css).toMatch(/\.skip-link\s*\{[^}]*transform:\s*translateY\(/u);
    expect(css).toMatch(/\.skip-link:focus\s*\{[^}]*transform:\s*translateY\(0\)/u);
    expect(css).toMatch(/\.skip-link:focus\s*\{[^}]*outline:\s*3px/u);
    expect(css).toMatch(/#builder\s*\{[^}]*scroll-margin-top:\s*84px/u);
    expect(css).toMatch(/#builder:focus\s*\{[^}]*outline:\s*3px/u);
  });
});
