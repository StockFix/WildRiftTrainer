import { itemCandidateSchema, type ItemCandidate, type ChampionCandidate } from './import/candidate-schemas';

type RawItemRecord = { patchId: string; status: string; records: unknown[] };
export type SourceBuildItem = ItemCandidate;
export type SourceBuildChampion = ChampionCandidate;

export const statMappings: Readonly<Record<string, string>> = {
  'Attack Damage': 'attackDamage', 'Ability Power': 'abilityPower', Armor: 'armor', 'Magic Resistance': 'magicResist',
  'Max Health': 'health', 'Max Mana': 'mana', 'Attack Speed': 'attackSpeedPercent', '% Attack Speed': 'attackSpeedPercent',
  '% Critical Rate': 'criticalChancePercent', '% Move Speed': 'moveSpeedPercent', 'Move Speed': 'moveSpeed', 'Ability Haste': 'abilityHaste',
  'Armor Penetration': 'armorPenetration', 'Magic Penetration': 'magicPenetration', '% Magic Penetration': 'magicPenetrationPercent',
  '% Armor Penetration': 'armorPenetrationPercent', '% Lifesteal': 'lifestealPercent', '% Omnivamp': 'omnivampPercent',
  '% Magic Vamp': 'magicVampPercent', '% Mana Regeneration': 'manaRegenerationPercent', '% Health Regen': 'healthRegenerationPercent',
  '% Heal and shield strength': 'healAndShieldStrengthPercent', '% Tenacity': 'tenacityPercent',
};

export function sourceRecordStats(item: SourceBuildItem): Array<{ type: string; value: number; excluded: boolean; reason?: string }> {
  const rawStats = item.sourceRecord?.stats;
  if (!Array.isArray(rawStats)) return [];
  return rawStats.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const row = entry as Record<string, unknown>;
    if (typeof row.type !== 'string' || typeof row.value !== 'number' || !Number.isFinite(row.value)) return [];
    const excluded = typeof row.passive === 'string' || row.formula !== undefined || row.ratio !== undefined || row.ref !== undefined || row.ref_type !== undefined || row.type === "Unstable Passives' Stats" || !statMappings[row.type];
    const reason = excluded ? (typeof row.passive === 'string' ? `Conditional/passive: ${row.passive}` : !statMappings[row.type] ? 'Unmapped source stat; unavailable for numeric totals.' : 'Formula/reference/unstable source channel; not included in unconditional totals.') : undefined;
    return [{ type: row.type, value: row.value, excluded, ...(reason ? { reason } : {}) }];
  });
}

export function sourceStatCoverage(item: SourceBuildItem): { totalRows: number; parsedRows: number; excludedRows: number; malformedRows: number } {
  const rows = item.sourceRecord?.stats;
  if (!Array.isArray(rows)) return { totalRows: 0, parsedRows: 0, excludedRows: 0, malformedRows: 0 };
  const parsedRows = rows.filter((entry) => entry !== null && typeof entry === 'object' && typeof (entry as Record<string, unknown>).type === 'string' && typeof (entry as Record<string, unknown>).value === 'number' && Number.isFinite((entry as Record<string, unknown>).value)).length;
  const excludedRows = sourceRecordStats(item).filter((row) => row.excluded).length;
  return { totalRows: rows.length, parsedRows, excludedRows, malformedRows: rows.length - parsedRows };
}

export function unconditionalItemStats(items: readonly SourceBuildItem[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const item of items) {
    for (const row of sourceRecordStats(item)) {
      const key = statMappings[row.type];
      if (!row.excluded && key) totals[key] = (totals[key] ?? 0) + row.value;
    }
  }
  return totals;
}

export function championTotals(champion: SourceBuildChampion, items: readonly SourceBuildItem[]): Record<string, number> {
  const totals = { ...(champion.baseStats ?? {}) };
  for (const [stat, value] of Object.entries(unconditionalItemStats(items))) totals[stat] = (totals[stat] ?? 0) + value;
  return totals;
}

export type StatProgressionStep = {
  prefix: number;
  itemId: string;
  itemName: string;
  itemDelta: number;
  cumulativeDelta: number;
  base: number | null;
  nominalTotal: number | null;
  composition: 'flat-additive' | 'base-unavailable' | 'percentage-unavailable';
};

export type StatProgression = {
  key: string;
  label: string;
  sourceType: string;
  sourceTypes: string[];
  unit: 'flat' | 'percent';
  steps: StatProgressionStep[];
};

const percentSourceTypes = new Set([
  'Attack Speed', '% Attack Speed', '% Critical Rate', '% Move Speed', '% Magic Penetration',
  '% Armor Penetration', '% Lifesteal', '% Omnivamp', '% Magic Vamp', '% Mana Regeneration',
  '% Health Regen', '% Heal and shield strength', '% Tenacity',
]);

const progressionLabels: Readonly<Record<string, string>> = {
  attackDamage: 'Attack damage', abilityPower: 'Ability power', armor: 'Armor', magicResist: 'Magic resistance',
  health: 'Max health', mana: 'Max mana', moveSpeed: 'Movement speed', abilityHaste: 'Ability haste',
  armorPenetration: 'Armor penetration', magicPenetration: 'Magic penetration', attackSpeedPercent: 'Attack speed',
  criticalChancePercent: 'Critical rate', moveSpeedPercent: 'Move speed', magicPenetrationPercent: 'Magic penetration',
  armorPenetrationPercent: 'Armor penetration', lifestealPercent: 'Lifesteal', omnivampPercent: 'Omnivamp',
  magicVampPercent: 'Magic vamp', manaRegenerationPercent: 'Mana regeneration', healthRegenerationPercent: 'Health regeneration',
  healAndShieldStrengthPercent: 'Heal and shield strength', tenacityPercent: 'Tenacity',
};

/** Direct source declarations by ordered prefix; percentage composition is intentionally unavailable. */
export function sourceStatProgressions(champion: SourceBuildChampion, items: readonly SourceBuildItem[]): StatProgression[] {
  const grouped = new Map<string, { sourceType: string; sourceTypes: string[]; unit: 'flat' | 'percent'; perItem: number[] }>();
  items.forEach((item, index) => {
    for (const row of sourceRecordStats(item)) {
      const key = statMappings[row.type];
      if (row.excluded || !key) continue;
      const unit = percentSourceTypes.has(row.type) ? 'percent' : 'flat';
      const channelKey = `${key}:${unit}`;
      const channel = grouped.get(channelKey) ?? { sourceType: row.type, sourceTypes: [] as string[], unit, perItem: Array(items.length).fill(0) };
      if (!channel.sourceTypes.includes(row.type)) channel.sourceTypes.push(row.type);
      channel.perItem[index] += row.value;
      grouped.set(channelKey, channel);
    }
  });
  return [...grouped.entries()].map(([channelKey, channel]) => {
    const key = channelKey.slice(0, channelKey.lastIndexOf(':'));
    let cumulativeDelta = 0;
    const baseValue = channel.unit === 'flat' ? champion.baseStats?.[key] : undefined;
    const base = typeof baseValue === 'number' && Number.isFinite(baseValue) ? baseValue : null;
    return {
      key, label: progressionLabels[key] ?? key, sourceType: channel.sourceType, sourceTypes: channel.sourceTypes, unit: channel.unit,
      steps: channel.perItem.flatMap((itemDelta, index) => {
        cumulativeDelta += itemDelta;
        if (itemDelta === 0) return [];
        return [{
          prefix: index + 1, itemId: items[index].id, itemName: items[index].name,
          itemDelta, cumulativeDelta, base,
          nominalTotal: channel.unit === 'flat' && base !== null ? base + cumulativeDelta : null,
          composition: channel.unit === 'percent' ? 'percentage-unavailable' as const : base === null ? 'base-unavailable' as const : 'flat-additive' as const,
        }];
      }),
    };
  });
}

export function sourceEfficiencyEvidence(item: SourceBuildItem): { amount: unknown; formula: unknown; mode: 'source-reference-only' } {
  const record = item.sourceRecord ?? {};
  return { amount: record.amount, formula: record.formula, mode: 'source-reference-only' };
}

export function sourceEfficiencyPercent(item: SourceBuildItem): number | null {
  if (!Number.isFinite(item.cost) || item.cost <= 0) return null;
  const amount = item.sourceRecord?.amount;
  if (typeof amount !== 'string' || !/^\s*\d+(?:\.\d+)?%\s*$/u.test(amount)) return null;
  const percentage = Number.parseFloat(amount);
  return Number.isFinite(percentage) ? percentage : null;
}

export function sourceBuildEfficiency(items: readonly SourceBuildItem[]): number | null {
  if (items.length === 0 || items.some((item) => sourceEfficiencyPercent(item) === null)) return null;
  const totalCost = items.reduce((sum, item) => sum + item.cost, 0);
  if (!Number.isFinite(totalCost) || totalCost <= 0) return null;
  return items.reduce((sum, item) => sum + item.cost * sourceEfficiencyPercent(item)!, 0) / totalCost;
}

export function isSourceBoot(item: SourceBuildItem): boolean {
  const category = item.sourceRecord?.category;
  return typeof category === 'string' && category.split(/[\s,|/]+/u).includes('BOOTS');
}

const selectableSourceCategories = new Set(['BOOTS', 'PHYSICAL DAMAGE ITEMS', 'MAGIC DAMAGE ITEMS', 'SUPPORT ITEMS', 'DEFENSE ITEMS', 'ACTIVE ITEMS']);

function hasSelectableCompletedCandidateSource(item: SourceBuildItem): boolean {
  return item.sourceCategories.length > 0
    && item.sourceCategories.every((category) => selectableSourceCategories.has(category))
    && item.evaluatedVariants.length === 0;
}

/** Frozen source categories allowed as direct completed candidates; tier items and evaluated variants are excluded. */
export function selectableCompletedCandidates(items: readonly SourceBuildItem[]): SourceBuildItem[] {
  return items.filter(hasSelectableCompletedCandidateSource);
}

export function sourceBuildReadiness(items: readonly SourceBuildItem[], selectableItems: readonly SourceBuildItem[] = selectableCompletedCandidates(items)): { status: 'incomplete' | 'missing-boot' | 'multiple-boots' | 'not-selectable' | 'ready'; boots: number; slots: number } {
  const boots = items.filter(isSourceBoot).length;
  const unique = new Set(items.map((item) => item.id)).size === items.length;
  if (!unique || boots > 1) return { status: 'multiple-boots', boots, slots: items.length };
  const selectableIds = new Set(selectableItems.map((item) => item.id));
  if (items.some((item) => !selectableIds.has(item.id) || !hasSelectableCompletedCandidateSource(item))) return { status: 'not-selectable', boots, slots: items.length };
  if (items.length < 6) return { status: 'incomplete', boots, slots: items.length };
  if (items.length !== 6 || boots !== 1) return { status: 'missing-boot', boots, slots: items.length };
  return { status: 'ready', boots, slots: items.length };
}

export function searchSourceItems(items: readonly SourceBuildItem[], query: string): SourceBuildItem[] {
  const normalized = query.trim().toLocaleLowerCase();
  return items.filter((item) => !normalized || `${item.name} ${item.category ?? ''}`.toLocaleLowerCase().includes(normalized));
}

/** Stable core-stat order for the initial champion panel; absent captured fields are omitted. */
export const championCoreStatOrder = ['attackDamage', 'abilityPower', 'health', 'armor', 'magicResist', 'mana', 'attackSpeed', 'attackRange', 'moveSpeed', 'healthRegen', 'manaRegen'] as const;

export function prioritizedChampionBaseStats(baseStats: Record<string, number> | undefined): Array<[string, number]> {
  if (!baseStats) return [];
  const known = new Set<string>(championCoreStatOrder);
  const ordered = championCoreStatOrder.flatMap((key) => Object.hasOwn(baseStats, key) ? [[key, baseStats[key]] as [string, number]] : []);
  return [...ordered, ...Object.entries(baseStats).filter(([key]) => !known.has(key))].slice(0, 6);
}

export function addSourceBuildItem(build: readonly SourceBuildItem[], item: SourceBuildItem): SourceBuildItem[] {
  return build.length < 6 && !build.some((selected) => selected.id === item.id) ? [...build, item] : [...build];
}

export function moveSourceBuildItem(build: readonly SourceBuildItem[], index: number, delta: number): SourceBuildItem[] {
  const target = index + delta;
  if (index < 0 || index >= build.length || target < 0 || target >= build.length) return [...build];
  const next = [...build];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function removeSourceBuildItem(build: readonly SourceBuildItem[], index: number): SourceBuildItem[] {
  return build.filter((_item, position) => position !== index);
}

export function candidateItemsFromEnvelope(envelope: RawItemRecord): SourceBuildItem[] {
  if (envelope.patchId !== '7.3b' || envelope.status !== 'candidate') throw new Error('Expected the frozen 7.3b candidate envelope.');
  return envelope.records.map((record) => itemCandidateSchema.parse(record));
}

type CurrentCandidateEnvelope = {
  patchId: string; status: string;
  source: { sourceId: string; sourceUrl: string; revision: string; capturedAt: string; artifactHash: string; artifactBytes: number };
  records: unknown[];
};

export function currentCandidateItemsFromEnvelope(envelope: CurrentCandidateEnvelope): SourceBuildItem[] {
  if (envelope.patchId !== '7.3i' || envelope.status !== 'candidate' || envelope.source.sourceId !== 'changchiyou-wildrift-gold-efficiency-items-7.3i') throw new Error('Expected the pinned 7.3i candidate envelope.');
  return envelope.records.map((raw) => {
    const item = itemCandidateSchema.parse(raw);
    if (item.provenance.patchId !== envelope.patchId || item.provenance.sourceId !== envelope.source.sourceId || item.provenance.capturedAt !== envelope.source.capturedAt || item.provenance.sourceRevision !== envelope.source.revision || item.provenance.artifactHash !== envelope.source.artifactHash || item.provenance.status !== 'candidate') throw new Error(`7.3i candidate provenance mismatch for ${item.id}.`);
    return item;
  });
}
