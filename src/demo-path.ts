import type { DemoChampion, DemoItem } from './data/demo-snapshot';
import { calculateItemEfficiency, type EfficiencyResult } from './domain/calculations';
import { calculateBardChimes, calculateSennaSouls, calculateThreshSouls, levelAtStep, passiveCheckpointAt, validatePassiveStateSemantics, type PassiveTimelineState } from './demo-mechanics';

export type EfficiencyComparison = {
  status: EfficiencyResult['status'];
  value: number | null;
  explanation: string;
};
export type DemoPathStep = {
  index: number;
  itemId: string;
  item: DemoItem;
  level: number;
  spend: number;
  cumulativeSpend: number;
  cumulativeStats: Record<string, number>;
  passiveStats: Record<string, number>;
  passiveStatus: 'supported' | 'unavailable' | 'missing-input';
  standalone: EfficiencyComparison;
  marginal: EfficiencyComparison;
  cumulative: EfficiencyComparison;
};
export type DemoPath = { steps: DemoPathStep[]; orderExplanation: string };

function itemStats(itemIds: readonly string[], items: readonly DemoItem[]): Record<string, number> {
  return itemIds.reduce<Record<string, number>>((stats, itemId) => {
    const item = items.find((candidate) => candidate.id === itemId);
    for (const [key, value] of Object.entries(item?.stats ?? {})) stats[key] = (stats[key] ?? 0) + value;
    return stats;
  }, {});
}

function championStats(champion: DemoChampion, level: number, itemTotals: Record<string, number>): Record<string, number> {
  const stats = { ...champion.baseStats };
  for (const [stat, growth] of Object.entries(champion.growthStats)) stats[stat] = (stats[stat] ?? 0) + growth * (level - 1);
  for (const [stat, value] of Object.entries(itemTotals)) stats[stat] = (stats[stat] ?? 0) + value;
  return stats;
}

function comparison(result: EfficiencyResult, label: string): EfficiencyComparison {
  return {
    status: result.status,
    value: result.value,
    explanation: result.status === 'complete'
      ? `${label}: valor de estadísticas disponible con la tabla verificada.`
      : `${label}: parcial/no disponible; no hay una tabla de valor de oro verificada para todos los atributos.`,
  };
}

function passiveAtStep(champion: DemoChampion, step: number, itemTotals: Record<string, number>, state: PassiveTimelineState | undefined): Pick<DemoPathStep, 'passiveStats' | 'passiveStatus'> {
  if (!state || !validatePassiveStateSemantics(state, champion.id)) return { passiveStats: {}, passiveStatus: 'unavailable' };
  if (state.availability === 'unavailable') return { passiveStats: {}, passiveStatus: 'unavailable' };
  const checkpoint = passiveCheckpointAt(state, step);
  if (!checkpoint) return { passiveStats: {}, passiveStatus: 'missing-input' };
  if (state.championId === 'champion.senna') {
    const stats = calculateSennaSouls(checkpoint.counterValue, itemTotals.criticalChancePercent ?? 0);
    return { passiveStats: { attackDamage: stats.attackDamage, attackRange: stats.attackRange, criticalChancePercent: stats.passiveCriticalChancePercent, physicalVampPercent: stats.physicalVampPercent }, passiveStatus: 'supported' };
  }
  if (state.championId === 'champion.thresh') {
    const stats = calculateThreshSouls(checkpoint.counterValue);
    return { passiveStats: { armor: stats.bonusArmor, abilityPower: stats.bonusAbilityPower }, passiveStatus: 'supported' };
  }
  const bard = calculateBardChimes();
  return { passiveStats: {}, passiveStatus: bard.availability };
}

export function evaluateDemoPath(champion: DemoChampion, itemIds: readonly string[], items: readonly DemoItem[], passiveState?: PassiveTimelineState, goldValues: Record<string, number> = {}): DemoPath {
  let cumulativeSpend = 0;
  const steps: DemoPathStep[] = [];
  const totals: Record<string, number> = {};
  for (const [zeroIndex, itemId] of itemIds.entries()) {
    const item = items.find((candidate) => candidate.id === itemId);
    if (!item) continue;
    for (const [stat, value] of Object.entries(item.stats)) totals[stat] = (totals[stat] ?? 0) + value;
    cumulativeSpend += item.cost;
    const index = zeroIndex + 1;
    const level = levelAtStep(index) ?? 1;
    const standalone = comparison(calculateItemEfficiency(item, goldValues), 'Valor independiente');
    const marginal = comparison(calculateItemEfficiency({ ...item, cost: Math.max(0, item.cost) }, goldValues), 'Valor marginal del paso');
    const aggregate = { ...item, id: `path:${index}`, name: `Acumulado hasta ${index}`, cost: cumulativeSpend, stats: totals };
    const cumulative = comparison(calculateItemEfficiency(aggregate, goldValues), 'Valor acumulado');
    steps.push({ index, itemId, item, level, spend: item.cost, cumulativeSpend, cumulativeStats: championStats(champion, level, totals), ...passiveAtStep(champion, index, totals, passiveState), standalone, marginal, cumulative });
  }
  return {
    steps,
    orderExplanation: 'El nivel aproximado depende de la posición (1/6/9/12/15; desde la sexta compra se mantiene en 15). Al reordenar se reproducen las compras y se recalculan todos los prefijos; los pasivos siguen los checkpoints explícitos de cada posición.',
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

export { itemStats };
