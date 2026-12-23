import { createHash } from 'node:crypto';
import { championCandidateSchema, type ChampionCandidate, type CanonicalRole } from './candidate-schemas';
import type { OfficialChampion } from './official-roster';

export const WILD_RIFT_CHAMPION_DATA_SOURCE_URL = 'https://wiki.leagueoflegends.com/en-us/Module:ChampionDataWR/data?action=raw';
const SOURCE_ID = 'league-wiki-wild-rift-champion-data';
const ADAPTER_VERSION = '1.0.0';

type ImportMetadata = {
  capturedAt: string;
  sourceUrl?: string;
  sourceId?: string;
  artifactHash?: string;
  patchId?: string;
  sourceRevision?: string;
  includeRosterIcon?: boolean;
};

export type ChampionImportResult = {
  candidates: ChampionCandidate[];
  unmatched: string[];
  missing: string[];
};

type RawChampion = { name: string; body: string };

const statNames: Record<string, { name: string; growth: boolean }> = {
  hp_base: { name: 'health', growth: false }, hp_lvl: { name: 'health', growth: true },
  mp_base: { name: 'mana', growth: false }, mp_lvl: { name: 'mana', growth: true },
  arm_base: { name: 'armor', growth: false }, arm_lvl: { name: 'armor', growth: true },
  mr_base: { name: 'magicResist', growth: false }, mr_lvl: { name: 'magicResist', growth: true },
  hp5_base: { name: 'healthRegen', growth: false }, hp5_lvl: { name: 'healthRegen', growth: true },
  mp5_base: { name: 'manaRegen', growth: false }, mp5_lvl: { name: 'manaRegen', growth: true },
  dam_base: { name: 'attackDamage', growth: false }, dam_lvl: { name: 'attackDamage', growth: true },
  as_base: { name: 'attackSpeed', growth: false }, as_lvl: { name: 'attackSpeed', growth: true },
  as_ratio: { name: 'attackSpeedRatio', growth: false }, range: { name: 'attackRange', growth: false },
  ms: { name: 'moveSpeed', growth: false },
};

const roleMap: Record<string, CanonicalRole> = {
  'baron lane': 'baron', jungle: 'jungle', mid: 'mid', 'dragon lane': 'dragon', dragon: 'dragon', support: 'support',
};

function slugify(value: string): string {
  return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[\u0027\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function parseChampions(raw: string): RawChampion[] {
  const records: RawChampion[] = [];
  const pattern = /^  \["([^"\n]+)"\]\s*=\s*\{([\s\S]*?)^  \},?\s*$/gm;
  for (const match of raw.matchAll(pattern)) records.push({ name: match[1], body: match[2] });
  if (records.length === 0) throw new Error('Champion artifact contains no champion records.');
  return records;
}

function fieldString(body: string, field: string): string | undefined {
  return body.match(new RegExp(`\\["${field}"\\]\\s*=\\s*"([^"]*)"`))?.[1];
}

function fieldArray(body: string, field: string): string[] {
  const value = body.match(new RegExp(`\\["${field}"\\]\\s*=\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  return [...value.matchAll(/"([^"\n]*)"/g)].map((match) => match[1]);
}

function extractStats(body: string): { baseStats: Record<string, number>; growthStats: Record<string, number>; growthRules: Record<string, string> } {
  const baseStats: Record<string, number> = {};
  const growthStats: Record<string, number> = {};
  const growthRules: Record<string, string> = {};
  for (const match of body.matchAll(/\["([^"\n]+)"\]\s*=\s*(-?(?:\d+\.?\d*|\.\d+))/g)) {
    const mapping = statNames[match[1]];
    if (!mapping) continue;
    const value = Number(match[2]);
    (mapping.growth ? growthStats : baseStats)[mapping.name] = value;
    if (mapping.growth) growthRules[mapping.name] = 'unknown';
  }
  return { baseStats, growthStats, growthRules };
}

export function importWildRiftChampionCandidates(
  raw: string,
  officialRoster: readonly OfficialChampion[],
  metadata: ImportMetadata,
): ChampionImportResult {
  const rawRecords = parseChampions(raw);
  const rosterBySlug = new Map(officialRoster.map((champion) => [slugify(champion.slug), champion]));
  const unmatched: string[] = [];
  const seen = new Set<string>();
  const artifactHash = metadata.artifactHash ?? createHash('sha256').update(raw).digest('hex');
  const provenance = {
    sourceId: metadata.sourceId ?? SOURCE_ID,
    sourceUrl: metadata.sourceUrl ?? WILD_RIFT_CHAMPION_DATA_SOURCE_URL,
    capturedAt: metadata.capturedAt,
    patchId: metadata.patchId ?? null,
    sourceRevision: metadata.sourceRevision ?? `artifact-sha256:${artifactHash}`,
    artifactHash,
    status: 'candidate' as const,
    reason: 'Captured League Wiki data requires independent verification.',
  };
  const candidates: ChampionCandidate[] = [];

  for (const rawRecord of rawRecords) {
    const official = rosterBySlug.get(slugify(rawRecord.name));
    if (!official) { unmatched.push(rawRecord.name); continue; }
    seen.add(slugify(official.slug));
    const positions = fieldArray(rawRecord.body, 'position');
    const roles = [...new Set(positions.map((position) => roleMap[position.trim().toLowerCase()]).filter((role): role is CanonicalRole => Boolean(role)))];
    const stats = extractStats(rawRecord.body);
    candidates.push(championCandidateSchema.parse({
      id: official.id,
      name: rawRecord.name,
      slug: official.slug,
      roles,
      resourceType: fieldString(rawRecord.body, 'resource'),
      ...stats,
      ...(metadata.includeRosterIcon === false ? {} : { iconUrl: official.iconUrl }),
      provenance,
    }));
  }

  return {
    candidates,
    unmatched,
    missing: officialRoster.filter((champion) => !seen.has(slugify(champion.slug))).map((champion) => champion.slug),
  };
}

export { ADAPTER_VERSION };
