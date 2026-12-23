import { z } from 'zod';
import championCandidates from '../../operator/candidates/champion-wiki-candidates.json';
import itemCandidates from './demo-items-candidates.json';
import { canonicalRoleSchema, championCandidateSchema, itemCandidateSchema, type ChampionCandidate, type ItemCandidate } from '../import/candidate-schemas';
import { ITEMS_7_3A_SOURCE_PAGE_URL } from './items-7-3-source';
import type { Item } from '../domain/schemas';

const candidateEnvelopeSchema = z.object({
  schemaVersion: z.literal(1),
  status: z.literal('candidate'),
  sourceId: z.string().min(1),
  sourceUrl: z.string().url(),
  capturedAt: z.string().datetime({ offset: true }),
  records: z.array(championCandidateSchema).min(1),
});
const itemEnvelopeSchema = z.object({
  patchId: z.literal('7.3'),
  status: z.literal('candidate'),
  records: z.array(itemCandidateSchema).min(1),
});

const championsEnvelope = candidateEnvelopeSchema.parse(championCandidates);
const itemsEnvelope = itemEnvelopeSchema.parse(itemCandidates);

export type DemoChampion = {
  id: string;
  name: string;
  roles: z.infer<typeof canonicalRoleSchema>[];
  resourceType: string;
  baseStats: Record<string, number>;
  growthStats: Record<string, number>;
  growthRules: Record<string, string>;
};

export type DemoCategory = 'Botas' | 'Daño mágico' | 'Daño físico' | 'Defensa';
export const DEMO_CATEGORIES: readonly DemoCategory[] = ['Botas', 'Daño mágico', 'Daño físico', 'Defensa'];

/** Map source labels to the deliberately small, Spanish-first demo taxonomy. */
export function mapSourceCategories(sourceCategories: readonly string[] | undefined): DemoCategory {
  const normalized = new Set((sourceCategories ?? []).map((category) => category.trim().replace(/\s+/g, ' ').toUpperCase()).filter(Boolean));
  if (normalized.has('BOOTS')) return 'Botas';
  if (normalized.has('PHYSICAL DAMAGE ITEMS')) return 'Daño físico';
  if (normalized.has('MAGIC DAMAGE ITEMS')) return 'Daño mágico';
  return 'Defensa';
}

export function mapSourceCategory(sourceCategory: string | undefined): DemoCategory {
  return mapSourceCategories(sourceCategory?.split(','));
}

export type DemoItem = Item & {
  category: DemoCategory;
  sourceCategory: string;
  sourceCategories: string[];
  image?: string;
  candidateProvenance: ItemCandidate['provenance'];
};

export type CandidateDemoDataset = {
  mode: 'candidate-demo';
  datasetId: 'candidate-demo:patch-7.3:v2';
  patchId: '7.3';
  displayName: 'Patch 7.3 · Demo local';
  rulesVersion: 'candidate-completed-items-only-v2';
  champions: DemoChampion[];
  items: DemoItem[];
  itemSource: {
    patchId: '7.3a';
    sourceUrl: typeof ITEMS_7_3A_SOURCE_PAGE_URL;
    status: 'candidate';
    localArtifact: 'operator/raw/items_7_3.yml';
    caveat: string;
  };
  provenance: [ChampionCandidate['provenance'], ItemCandidate['provenance']];
  limitations: readonly string[];
};

export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#x([\da-f]+);?/giu, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);?/gu, (_, decimal: string) => String.fromCodePoint(Number.parseInt(decimal, 10)))
    .replace(/&apos;|&#39;/giu, "'")
    .replace(/&quot;/giu, '"')
    .replace(/&amp;/giu, '&')
    .replace(/&lt;/giu, '<')
    .replace(/&gt;/giu, '>');
}

export function normalizeChampionName(value: string): string {
  const decoded = decodeHtmlEntities(value).trim();
  const canonical: Record<string, string> = {
    "cho'gath": "Cho'Gath",
    "kai'sa": "Kai'Sa",
    "k'sante": "K'Sante",
    "kha'zix": "Kha'Zix",
    "kog'maw": "Kog'Maw",
    "rek'sai": "Rek'Sai",
    "vel'koz": "Vel'Koz",
  };
  return canonical[decoded.toLocaleLowerCase()] ?? decoded.toLocaleLowerCase().replace(/(^|[\s'\-])\p{L}/gu, (letter) => letter.toUpperCase());
}

export function normalizeItemName(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/\s+\(Adaptive\s*[-:]\s*(?:AD|AP)(?:,\s*Soulcast)?\)$/u, '')
    .trim();
}

/**
 * Reviewed local allowlist: source categories other than BASIC/MID TIER are
 * treated as completed candidates, while parenthesized evaluated states and
 * records without explicit stats are excluded. No recipe is inferred here.
 */
export function classifyCompletedCandidate(item: ItemCandidate): boolean {
  const category = item.category?.toUpperCase() ?? '';
  if (!category || category.startsWith('BASIC ITEMS') || category.startsWith('MID TIER ITEMS')) return false;
  // Support starters can legitimately expose no priced stats (for example
  // Spectral Sickle). Their passive value remains explicitly unavailable.
  const isSupport = category === 'SUPPORT ITEMS';
  const isReviewedSupportVariant = isSupport && /^(?:Black Mist Scythe|Spectral Sickle) \(Adaptive\s*[-:]\s*(?:AD|AP)(?:, Soulcast)?\)$/u.test(decodeHtmlEntities(item.name));
  if (/[()]/u.test(item.name) && !isReviewedSupportVariant) return false;
  if (!isSupport && Object.keys(item.stats).length === 0) return false;
  return true;
}

function toDemoItem(candidate: ItemCandidate): DemoItem {
  return {
    id: candidate.id,
    name: normalizeItemName(candidate.name),
    cost: candidate.cost,
    stats: candidate.stats,
    passives: [],
    actives: [],
    buildsFrom: [],
    buildsInto: [],
    tags: [
      ...candidate.tags,
      ...(candidate.sourceCategories.includes('BOOTS') ? ['boots'] : []),
    ],
    patchId: '7.3',
    iconUrl: '/assets/item-placeholder.svg',
    image: '/assets/item-placeholder.svg',
    category: mapSourceCategories(candidate.sourceCategories),
    sourceCategory: candidate.category ?? 'UNKNOWN',
    sourceCategories: candidate.sourceCategories,
    candidateProvenance: candidate.provenance,
  };
}

export function createCandidateDemoDataset(): CandidateDemoDataset {
  const champions = championsEnvelope.records
    .filter((candidate) => candidate.roles.length > 0)
    .map((candidate) => ({
      id: candidate.id,
      name: normalizeChampionName(candidate.name),
      roles: candidate.roles,
      resourceType: candidate.resourceType ?? 'No especificado',
      baseStats: candidate.baseStats ?? {},
      growthStats: candidate.growthStats ?? {},
      growthRules: candidate.growthRules ?? {},
    }));
  const items = itemsEnvelope.records.filter(classifyCompletedCandidate).map(toDemoItem).filter((item, index, all) => all.findIndex((candidate) => candidate.name === item.name) === index);
  const championProvenance = {
    sourceId: championsEnvelope.sourceId,
    sourceUrl: championsEnvelope.sourceUrl,
    capturedAt: championsEnvelope.capturedAt,
    patchId: null,
    sourceRevision: championsEnvelope.records[0]?.provenance.sourceRevision ?? `artifact-sha256:${championsEnvelope.records[0]?.provenance.artifactHash ?? 'unknown'}`,
    artifactHash: championsEnvelope.records[0]?.provenance.artifactHash,
    status: 'candidate' as const,
    reason: 'Candidato de campeón; requiere verificación independiente.',
  };
  const itemProvenance = items[0]?.candidateProvenance ?? {
    sourceId: 'changchiyou-wild-rift-gold-efficiency-items-7.3',
    sourceUrl: 'https://raw.githubusercontent.com/changchiyou/wildrift-gold-efficiency/afe82ba7168ae2d049a1ac6e8b60a2f6fae2524d/_data/items_7_3.yml',
    capturedAt: '2026-09-27T17:52:32.226Z',
    patchId: '7.3',
    status: 'candidate' as const,
    reason: 'Candidato de objetos; no contiene árboles de recetas revisados.',
  };
  return {
    mode: 'candidate-demo',
    datasetId: 'candidate-demo:patch-7.3:v2',
    patchId: '7.3',
    displayName: 'Patch 7.3 · Demo local',
    rulesVersion: 'candidate-completed-items-only-v2',
    champions,
    items,
    itemSource: {
      patchId: '7.3a',
      sourceUrl: ITEMS_7_3A_SOURCE_PAGE_URL,
      status: 'candidate',
      localArtifact: 'operator/raw/items_7_3.yml',
      caveat: 'La página de auditoría declara Patch 7.3a; el artefacto local congelado conserva etiqueta 7.3 y no demuestra por sí solo un delta 7.3a. No se inventa ese delta: cualquier campo no substanciado queda parcial, desconocido o en conflicto; no se hace scraping.',
    },
    provenance: [championProvenance, itemProvenance],
    limitations: [
      'Datos candidatos: no constituyen una verificación oficial.',
      'El crecimiento por nivel del campeón usa una fórmula candidata revisada y documentada; los deltas y el patch de los campeones siguen sin verificación oficial.',
      'Solo se muestran objetos completos clasificados por categoría; no se infieren recetas.',
      'La eficiencia se muestra por paso: los estados parcial/no disponible indican qué valor de oro verificado falta.',
    ],
  };
}

export const candidateDemoDataset = createCandidateDemoDataset();
export const demoCandidateCounts = {
  champions: candidateDemoDataset.champions.length,
  sourceItems: itemsEnvelope.records.length,
  completedItems: candidateDemoDataset.items.length,
};