import type { DemoCategory, DemoItem } from './data/demo-snapshot';
import { DEMO_CATEGORIES } from './data/demo-snapshot';

export const MAX_SOULS = 10000;
export const PASSIVE_RULESET_ID = 'candidate-passives:patch-7.3:v1';

/**
 * Deterministic candidate-demo level checkpoints. The first two purchases are
 * deliberately close to the requested early-game comparison (levels 1 and 3),
 * then follow the existing sensible milestones and clamp at level 15.
 */
export const APPROXIMATE_LEVELS = [1, 3, 6, 9, 12, 15] as const;

/** Empty timelines have no level; positions six and later clamp to level 15. */
export function levelAtStep(stepNumber: number): number | null {
  if (!Number.isInteger(stepNumber) || stepNumber < 1) return null;
  return APPROXIMATE_LEVELS[Math.min(stepNumber, APPROXIMATE_LEVELS.length) - 1];
}

export type PassiveAvailability = 'supported' | 'unavailable';
export type PassiveChampionId = string;
export type PassiveCheckpoint = { afterEventCount: number; counterValue: number };
export const SENNA_CHECKPOINT_INCREMENT = 20;

/** Candidate-only, position-indexed Senna checkpoints used by the local demo. */
export function defaultSennaCheckpointAt(position: number): PassiveCheckpoint | null {
  if (!Number.isInteger(position) || position < 1) return null;
  return { afterEventCount: position, counterValue: (position - 1) * SENNA_CHECKPOINT_INCREMENT };
}

/**
 * Fill only missing positions. Explicit user/restored checkpoints always win;
 * this prevents a final counter from being copied into every prefix while still
 * making the Senna demo useful on first load.
 */
export function materializeSennaCheckpoints(itemCount: number, existing: readonly PassiveCheckpoint[] = []): PassiveCheckpoint[] {
  if (!Number.isInteger(itemCount) || itemCount < 1) return [];
  const byPosition = new Map(existing.map((checkpoint) => [checkpoint.afterEventCount, checkpoint]));
  return Array.from({ length: itemCount }, (_, index) => byPosition.get(index + 1) ?? defaultSennaCheckpointAt(index + 1)!)
    .map((checkpoint) => ({ ...checkpoint }));
}

export type PassiveCheckpointEditResult =
  | { ok: true; checkpoints: PassiveCheckpoint[] }
  | { ok: false; checkpoints: PassiveCheckpoint[]; reason: string };

/**
 * Apply a position-indexed counter edit only when the resulting sequence is
 * valid. Senna's omitted positions are filled from the deterministic demo
 * defaults before checking adjacent bounds; a rejected edit returns an exact
 * copy of the previous valid input and never leaks a partial sequence.
 */
export function updatePassiveCheckpoint(
  checkpoints: readonly PassiveCheckpoint[],
  position: number,
  counterValue: number,
  itemCount: number,
  fillSennaDefaults = false,
): PassiveCheckpointEditResult {
  const previous = checkpoints.map((checkpoint) => ({ ...checkpoint }));
  if (!Number.isInteger(position) || position < 1 || position > itemCount) return { ok: false, checkpoints: previous, reason: 'La posición del checkpoint no existe.' };
  if (!Number.isInteger(counterValue) || counterValue < 0 || counterValue > MAX_SOULS) return { ok: false, checkpoints: previous, reason: `El contador debe ser un entero entre 0 y ${MAX_SOULS}.` };

  const baseline = fillSennaDefaults ? materializeSennaCheckpoints(itemCount, checkpoints) : previous;
  const candidate = [...baseline.filter((checkpoint) => checkpoint.afterEventCount !== position), { afterEventCount: position, counterValue }]
    .sort((left, right) => left.afterEventCount - right.afterEventCount);
  const previousCheckpoint = candidate.find((checkpoint) => checkpoint.afterEventCount === position - 1);
  const nextCheckpoint = candidate.find((checkpoint) => checkpoint.afterEventCount === position + 1);
  if (previousCheckpoint && counterValue < previousCheckpoint.counterValue) return { ok: false, checkpoints: previous, reason: `El checkpoint debe ser igual o mayor que ${previousCheckpoint.counterValue}, el valor de la posición anterior.` };
  if (nextCheckpoint && counterValue > nextCheckpoint.counterValue) return { ok: false, checkpoints: previous, reason: `El checkpoint debe ser igual o menor que ${nextCheckpoint.counterValue}, el valor de la posición siguiente.` };
  if (!validatePassiveCheckpoints(candidate)) return { ok: false, checkpoints: previous, reason: 'La secuencia de checkpoints resultante no es válida.' };
  return { ok: true, checkpoints: candidate.map((checkpoint) => ({ ...checkpoint })) };
}

export type PassiveEvaluator = 'senna-absolution:v1' | 'thresh-damnation:v1' | 'bard-chimes:unavailable:v1' | 'unsupported:v1';
export type PassiveTimelineState = {
  schemaVersion: 1;
  rulesetId: typeof PASSIVE_RULESET_ID;
  championId: PassiveChampionId;
  mechanicId: 'senna-absolution' | 'thresh-damnation' | 'bard-chimes' | 'unknown';
  availability: PassiveAvailability;
  evaluator: PassiveEvaluator;
  checkpoints: PassiveCheckpoint[];
};

export function passiveContractFor(championId: string): Pick<PassiveTimelineState, 'mechanicId' | 'availability' | 'evaluator'> {
  if (championId === 'champion.senna') return { mechanicId: 'senna-absolution', availability: 'supported', evaluator: 'senna-absolution:v1' };
  if (championId === 'champion.thresh') return { mechanicId: 'thresh-damnation', availability: 'supported', evaluator: 'thresh-damnation:v1' };
  if (championId === 'champion.bard') return { mechanicId: 'bard-chimes', availability: 'unavailable', evaluator: 'bard-chimes:unavailable:v1' };
  return { mechanicId: 'unknown', availability: 'unavailable', evaluator: 'unsupported:v1' };
}

export type SennaSoulStats = {
  souls: number;
  perSoulAttackDamage: number;
  attackDamage: number;
  thresholdCount: number;
  attackRange: number;
  passiveCriticalChancePercent: number;
  criticalChancePercent: number;
  rawCriticalChancePercent: number;
  physicalVampPercent: number;
  nextThreshold: number | null;
  provenance: {
    status: 'candidate';
    patchId: '7.3';
    sourceUrl: string;
    sourceTitle: string;
    sourceContext: string;
    capturedAt: string;
    formula: string;
    caveat: string;
    redistribution: string;
  };
};

function boundedSouls(rawSouls: number): number {
  return Math.max(0, Math.min(MAX_SOULS, Math.trunc(Number.isFinite(rawSouls) ? rawSouls : 0)));
}

/** Candidate-only Patch 7.3 contract. Crit is 10% per 20 Mist, not the stale 15%. */
export function calculateSennaSouls(rawSouls: number, cumulativeItemCritPercent = 0): SennaSoulStats {
  const souls = boundedSouls(rawSouls);
  const thresholdCount = Math.floor(souls / 20);
  const passiveCrit = thresholdCount * 10;
  const rawCriticalChancePercent = Math.max(0, cumulativeItemCritPercent) + passiveCrit;
  const criticalChancePercent = Math.min(100, rawCriticalChancePercent);
  const rawExcessCritical = Math.max(0, rawCriticalChancePercent - 100);
  return {
    souls,
    perSoulAttackDamage: 1.25,
    attackDamage: souls * 1.25,
    thresholdCount,
    attackRange: Math.min(thresholdCount * 15, 400),
    passiveCriticalChancePercent: passiveCrit,
    criticalChancePercent,
    rawCriticalChancePercent,
    physicalVampPercent: rawExcessCritical * 0.35,
    nextThreshold: souls >= MAX_SOULS ? null : (thresholdCount + 1) * 20,
    provenance: {
      status: 'candidate',
      patchId: '7.3',
      sourceUrl: 'https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/',
      sourceTitle: 'Wild Rift Patch Notes 7.3',
      sourceContext: 'Official Patch 7.3 delta combined with a separately captured community baseline; complete gameplay verification is unavailable.',
      capturedAt: '2026-09-28T10:01:31+00:00',
      formula: 'Cada Mist otorga +1.25 AD; cada 20 Mist otorga +15 alcance y +10% crítico en Patch 7.3; el exceso sobre 100% convierte 35% en robo de vida físico.',
      caveat: 'Mecánica candidata: no tratar como dato oficial completamente verificado.',
      redistribution: 'Solo proveniencia candidata local; no se redistribuye contenido de las fuentes.',
    },
  };
}

export type ThreshSoulStats = { souls: number; bonusArmor: number; bonusAbilityPower: number; conditionalEffects: 'unavailable' };
export function calculateThreshSouls(rawSouls: number): ThreshSoulStats {
  const souls = boundedSouls(rawSouls);
  return { souls, bonusArmor: souls * 2, bonusAbilityPower: souls * 2, conditionalEffects: 'unavailable' };
}

export type BardPassiveStats = { availability: 'unavailable'; reason: string };
export function calculateBardChimes(): BardPassiveStats {
  return { availability: 'unavailable', reason: 'La evaluación numérica de Chimes de Bard no está disponible para Patch 7.3: las fuentes candidatas tienen umbrales y coeficientes contradictorios.' };
}

export function validatePassiveCheckpoints(checkpoints: readonly PassiveCheckpoint[]): boolean {
  let previous = -1;
  let previousCounter = -1;
  return checkpoints.every((checkpoint) => {
    const valid = Number.isInteger(checkpoint.afterEventCount) && checkpoint.afterEventCount >= 1
      && Number.isInteger(checkpoint.counterValue) && checkpoint.counterValue >= 0
      && checkpoint.afterEventCount > previous
      && checkpoint.counterValue >= previousCounter;
    if (valid) {
      previous = checkpoint.afterEventCount;
      previousCounter = checkpoint.counterValue;
    }
    return valid;
  });
}

/** Passive data is usable only when every semantic field selects the same reviewed evaluator. */
export function validatePassiveStateSemantics(state: Pick<PassiveTimelineState, 'schemaVersion' | 'rulesetId' | 'championId' | 'mechanicId' | 'availability' | 'evaluator' | 'checkpoints'>, expectedChampionId?: string): boolean {
  const contract = passiveContractFor(state.championId);
  return state.schemaVersion === 1
    && state.rulesetId === PASSIVE_RULESET_ID
    && (!expectedChampionId || state.championId === expectedChampionId)
    && state.mechanicId === contract.mechanicId
    && state.availability === contract.availability
    && state.evaluator === contract.evaluator
    && validatePassiveCheckpoints(state.checkpoints)
    && (state.availability === 'supported' || state.checkpoints.length === 0);
}

export function passiveCheckpointAt(state: PassiveTimelineState | undefined, eventCount: number): PassiveCheckpoint | null {
  if (!state || state.availability !== 'supported') return null;
  return state.checkpoints.find((checkpoint) => checkpoint.afterEventCount === eventCount) ?? null;
}

export function filterDemoItems(items: readonly DemoItem[], query: string, categories: readonly (DemoCategory | string)[], expanded: boolean): DemoItem[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const categorySet = new Set(categories);
  const matches = items.filter((item) => {
    const matchesQuery = !normalizedQuery || item.name.toLocaleLowerCase().includes(normalizedQuery) || item.id.toLocaleLowerCase().includes(normalizedQuery);
    const matchesCategory = categorySet.size === 0 || categorySet.has(item.category);
    return matchesQuery && matchesCategory;
  });
  return expanded ? matches : matches.slice(0, 6);
}

export function getItemCategories(items: readonly DemoItem[]): DemoCategory[] {
  const present = new Set(items.map((item) => item.category));
  return DEMO_CATEGORIES.filter((category) => present.has(category));
}
