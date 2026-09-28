import { createHash } from 'node:crypto';
import { parse } from 'yaml';
import { itemCandidateSchema, type ItemCandidate } from './candidate-schemas';

export const ITEMS_7_3_SOURCE_URL = 'https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/main/_data/items_7_3.yml';
const SOURCE_ID = 'changchiyou-wildrift-gold-efficiency-items-7.3';
const ADAPTER_VERSION = '1.0.0';

type RawStat = { type?: unknown; value?: unknown; passive?: unknown };
type RawItem = {
  name?: unknown;
  cost?: unknown;
  amount?: unknown;
  category?: unknown;
  formula?: unknown;
  image?: unknown;
  stats?: unknown;
  builds_from?: unknown;
  buildsFrom?: unknown;
};

export type Items73ImportMetadata = {
  capturedAt: string;
  sourceUrl?: string;
  sourceId?: string;
  artifactHash?: string;
  patchId?: string;
};

const statKeys: Record<string, string> = {
  'Attack Damage': 'attackDamage',
  'Ability Power': 'abilityPower',
  Armor: 'armor',
  'Magic Resistance': 'magicResist',
  'Max Health': 'maxHealth',
  'Max Mana': 'maxMana',
  'Attack Speed': 'attackSpeedPercent',
  '% Attack Speed': 'attackSpeedPercent',
  '% Critical Rate': 'criticalChancePercent',
  '% Move Speed': 'moveSpeedPercent',
  'Move Speed': 'moveSpeed',
  'Ability Haste': 'abilityHaste',
  'Armor Penetration': 'armorPenetration',
  'Magic Penetration': 'magicPenetration',
  '% Magic Penetration': 'magicPenetrationPercent',
  '% Armor Penetration': 'armorPenetrationPercent',
  '% Lifesteal': 'lifestealPercent',
  '% Omnivamp': 'omnivampPercent',
  '% Magic Vamp': 'magicVampPercent',
  '% Mana Regeneration': 'manaRegenerationPercent',
  '% Health Regen': 'healthRegenerationPercent',
  '% Heal and shield strength': 'healAndShieldStrengthPercent',
  '% Tenacity': 'tenacityPercent',
};

function slugify(value: string): string {
  return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function categoryTag(category: string | undefined): string[] {
  if (!category) return [];
  const tag = slugify(category);
  return tag ? [tag] : [];
}

function normalizeRecipeReferences(value: unknown, idsByName: Map<string, string>): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry !== 'string' || !entry.trim()) return [];
    const trimmed = entry.trim();
    return [idsByName.get(trimmed.toLowerCase()) ?? (trimmed.startsWith('item.') ? trimmed : `item.${slugify(trimmed)}`)];
  });
}

function normalizeStats(value: unknown): Record<string, number> {
  if (!Array.isArray(value)) return {};
  const stats: Record<string, number> = {};
  for (const entry of value as RawStat[]) {
    if (entry.passive !== undefined || entry.type === "Unstable Passives' Stats") continue;
    if (typeof entry.type !== 'string' || typeof entry.value !== 'number' || !Number.isFinite(entry.value)) continue;
    const key = statKeys[entry.type];
    if (key) stats[key] = (stats[key] ?? 0) + entry.value;
  }
  return stats;
}

function normalizeReferenceAmount(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return undefined;
  const parsed = Number.parseFloat(value.replace('%', '').trim());
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function importItems73Candidates(rawYaml: string, metadata: Items73ImportMetadata): ItemCandidate[] {
  const parsed = parse(rawYaml) as unknown;
  if (!Array.isArray(parsed)) throw new Error('7.3 item artifact must contain a YAML list.');
  const items = parsed as RawItem[];
  const idsByName = new Map<string, string>();
  for (const item of items) {
    if (typeof item.name === 'string' && item.name.trim()) idsByName.set(item.name.trim().toLowerCase(), `item.${slugify(item.name)}`);
  }
  const artifactHash = metadata.artifactHash ?? createHash('sha256').update(rawYaml).digest('hex');
  const provenance = {
    sourceId: metadata.sourceId ?? SOURCE_ID,
    sourceUrl: metadata.sourceUrl ?? ITEMS_7_3_SOURCE_URL,
    capturedAt: metadata.capturedAt,
    patchId: metadata.patchId ?? '7.3',
    artifactHash,
    status: 'candidate' as const,
    reason: 'Requires independent item and recipe verification.',
  };
  return items.map((item) => {
    if (typeof item.name !== 'string' || !item.name.trim()) throw new Error('7.3 item is missing a name.');
    if (typeof item.cost !== 'number' || !Number.isInteger(item.cost) || item.cost < 0) throw new Error(`Invalid cost for ${item.name}.`);
    const category = typeof item.category === 'string' && item.category.trim() ? item.category.trim() : undefined;
    return itemCandidateSchema.parse({
      id: `item.${slugify(item.name)}`,
      name: item.name.trim(),
      cost: item.cost,
      stats: normalizeStats(item.stats),
      category,
      buildsFrom: normalizeRecipeReferences(item.builds_from ?? item.buildsFrom, idsByName),
      tags: categoryTag(category),
      assetUrl: typeof item.image === 'string' ? item.image : undefined,
      referenceAmountPercent: normalizeReferenceAmount(item.amount),
      referenceFormula: typeof item.formula === 'string' && item.formula.trim() ? item.formula.trim() : undefined,
      provenance,
    });
  });
}

export { ADAPTER_VERSION };
