import type { DemoChampion, DemoItem } from './data/demo-snapshot';
import { calculateItemEfficiency, type EfficiencyResult } from './domain/calculations';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, levelAtStep, passiveCheckpointAt, validatePassiveStateSemantics, type PassiveTimelineState } from './demo-mechanics';
import { calculateChampionInnateStats, mergeStatMaps, subtractStatMaps, sumItemStats, type StatMap } from './demo-stats';

export type EfficiencyComparison = {
  status: EfficiencyResult['status'];
  value: number | null;
  statValue: number;
  knownMinimumPercentage: number | null;
  coverage: EfficiencyResult['coverage'];
  breakdown: EfficiencyResult['breakdown'];
  explanation: string;
  provenance: 'candidate';
};

export type PassiveEvaluation = {
  passiveStats: StatMap;
  passiveStatus: 'supported' | 'unavailable' | 'missing-input';
  conditionalEffects: string[];
};

export type DemoPathStep = {
  index: number;
  itemId: string;
  item: DemoItem;
  level: number;
  spend: number;
  cumulativeSpend: number;
  championInnateStats: StatMap;
  cumulativeItemStats: StatMap;
  passiveStats: StatMap;
  /** Backwards-compatible alias for the pre-channel champion + item total. */
  cumulativeStats: StatMap;
  totalEffectiveStats: StatMap;
  passiveStatus: PassiveEvaluation['passiveStatus'];
  conditionalEffects: string[];
  standalone: EfficiencyComparison;
  marginal: EfficiencyComparison;
  cumulative: EfficiencyComparison;
};
export type DemoPath = { steps: DemoPathStep[]; orderExplanation: string };

function comparison(result: EfficiencyResult, label: string): EfficiencyComparison {
  const statusText = result.status === 'complete' ? 'valor candidato calculado; no verificado para publicación.' : 'parcial/no disponible; falta precio candidato para uno o más atributos.';
  return {
    status: result.status,
    value: result.value,
    statValue: result.statValue,
    knownMinimumPercentage: result.knownMinimumPercentage,
    coverage: result.coverage,
    breakdown: result.breakdown,
    provenance: 'candidate',
    explanation: `${label}: ${statusText}`,
  };
}

function passiveAtStep(champion: DemoChampion, step: number, itemTotals: StatMap, state: PassiveTimelineState | undefined): PassiveEvaluation {
  if (!state || !validatePassiveStateSemantics(state, champion.id)) return { passiveStats: {}, passiveStatus: 'unavailable', conditionalEffects: ['Contrato de pasiva no compatible; no se emiten deltas.'] };
  if (state.availability === 'unavailable') {
    const bard = calculateBardChimes();
    return { passiveStats: {}, passiveStatus: 'unavailable', conditionalEffects: [bard.reason] };
  }
  const checkpoint = passiveCheckpointAt(state, step);
  if (!checkpoint) return { passiveStats: {}, passiveStatus: 'missing-input', conditionalEffects: ['Falta un checkpoint explícito para esta posición.'] };
  if (state.championId === 'champion.senna') {
    const stats = calculateSennaSouls(checkpoint.counterValue, itemTotals.criticalChancePercent ?? 0);
    return {
      passiveStats: { attackDamage: stats.attackDamage, attackRange: stats.attackRange, criticalChancePercent: stats.passiveCriticalChancePercent, physicalVampPercent: stats.physicalVampPercent },
      passiveStatus: 'supported',
      conditionalEffects: ['La conversión por exceso de crítico se mantiene como salida de pasiva; no entra en eficiencia de oro.'],
    };
  }
  if (state.championId === 'champion.thresh') {
    const stats = calculateThreshSouls(checkpoint.counterValue);
    return { passiveStats: { armor: stats.bonusArmor, abilityPower: stats.bonusAbilityPower }, passiveStatus: 'supported', conditionalEffects: ['Escudo y daño de Damnation: no disponible sin entradas de combate explícitas.'] };
  }
  return { passiveStats: {}, passiveStatus: 'unavailable', conditionalEffects: ['La mecánica acumulativa no tiene contrato numérico revisado.'] };
}

export function evaluateDemoPath(champion: DemoChampion, itemIds: readonly string[], items: readonly DemoItem[], passiveState?: PassiveTimelineState, goldValues: Record<string, number> = {}, goldValueStatuses: Record<string, 'priced' | 'unpriced' | 'excluded'> = {}): DemoPath {
  let cumulativeSpend = 0;
  const steps: DemoPathStep[] = [];
  for (const [zeroIndex, itemId] of itemIds.entries()) {
    const item = items.find((candidate) => candidate.id === itemId);
    if (!item) continue;
    const previousItemStats = sumItemStats(itemIds.slice(0, zeroIndex), items);
    const cumulativeItemStats = sumItemStats(itemIds.slice(0, zeroIndex + 1), items);
    const marginalItemStats = subtractStatMaps(cumulativeItemStats, previousItemStats);
    cumulativeSpend += item.cost;
    const index = zeroIndex + 1;
    const level = levelAtStep(index) ?? 1;
    const standalone = comparison(calculateItemEfficiency(item, goldValues, goldValueStatuses), 'Valor independiente');
    const marginal = comparison(calculateItemEfficiency({ ...item, id: `marginal:${index}`, stats: marginalItemStats }, goldValues, goldValueStatuses), 'Valor marginal del paso');
    const aggregate = { ...item, id: `path:${index}`, name: `Acumulado hasta ${index}`, cost: cumulativeSpend, stats: cumulativeItemStats };
    const cumulative = comparison(calculateItemEfficiency(aggregate, goldValues, goldValueStatuses), 'Valor acumulado');
    const championInnateStats = calculateChampionInnateStats(champion, level);
    const passive = passiveAtStep(champion, index, cumulativeItemStats, passiveState);
    const cumulativeStats = mergeStatMaps(championInnateStats, cumulativeItemStats);
    steps.push({
      index,
      itemId,
      item,
      level,
      spend: item.cost,
      cumulativeSpend,
      championInnateStats,
      cumulativeItemStats,
      passiveStats: passive.passiveStats,
      cumulativeStats,
      totalEffectiveStats: mergeStatMaps(cumulativeStats, passive.passiveStats),
      passiveStatus: passive.passiveStatus,
      conditionalEffects: passive.conditionalEffects,
      standalone,
      marginal,
      cumulative,
    });
  }
  return {
    steps,
    orderExplanation: 'El nivel aproximado depende de la posición (1/6/9/12/15; desde la sexta compra se mantiene en 15). Es una aproximación lineal candidata, no una progresión observada. Al reordenar se reproducen las compras y se recalculan todos los prefijos; los pasivos siguen los checkpoints explícitos de cada posición.',
  };
}

export function comparePathOrders(first: DemoPath, second: DemoPath): string[] {
  const count = Math.max(first.steps.length, second.steps.length);
  return Array.from({ length: count }, (_, index) => {
    const left = first.steps[index];
    const right = second.steps[index];
    if (!left || !right) return `Paso ${index + 1}: una ruta termina antes.`;
    return left.itemId === right.itemId
      ? `Paso ${index + 1}: misma compra; el prefijo conserva sus valores.`
      : `Paso ${index + 1}: ${left.item.name} frente a ${right.item.name}; compara el gasto, estadísticas acumuladas y estados de eficiencia.`;
  });
}

export { sumItemStats as itemStats };
