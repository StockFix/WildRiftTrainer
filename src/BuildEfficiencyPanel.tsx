import { formatVisibleNumber, getStatDisplay } from './demo-formatting';
import type { WholeBuildOrderComparison, WholeBuildSummary } from './demo-path';

export function BuildEfficiencyPanel({ current, alternative, comparison }: { current: WholeBuildSummary; alternative: WholeBuildSummary; comparison: WholeBuildOrderComparison }) {
  const efficiency = current.cumulative?.percentage ?? null;
  return <section className="panel build-efficiency-panel" aria-labelledby="whole-build-heading">
    <div className="panel-heading"><span className="step">05</span><div><p className="eyebrow">Resultado de build completa</p><h2 id="whole-build-heading">Eficiencia del prefijo seleccionado</h2></div><span className="provenance-chip">Candidato · provisional</span></div>
    <p className="muted">{current.label}. Es el acumulado de campeón + objetos en ese punto, no una suma de insignias aisladas.</p>
    <div className="build-metric-grid">
      <div><span>Gasto total</span><b>{formatVisibleNumber(current.totalSpend)} oro</b></div>
      <div><span>Eficiencia acumulada</span><b>{efficiency === null ? 'Parcial / no disponible' : `${formatVisibleNumber(efficiency)}%`}</b></div>
      <div><span>Objetos del prefijo</span><b>{current.itemNames.length || 'ninguno'}</b></div>
    </div>
    <div className="build-order-comparison">
      <div><span>Orden actual</span><strong>{current.itemNames.join(' → ') || 'vacío'}</strong></div>
      <div><span>Orden alternativo reproducido</span><strong>{alternative.itemNames.join(' → ') || 'vacío'}</strong></div>
      <div><span>Diferencia descriptiva</span><strong>{comparison.status === 'notComparable' ? 'No comparable' : comparison.efficiencyDelta === null ? 'Eficiencia parcial: sin delta' : `${comparison.efficiencyDelta >= 0 ? '+' : ''}${formatVisibleNumber(comparison.efficiencyDelta)}%`}</strong></div>
    </div>
    <div className="stat-group"><span className="stat-group-label">Totales efectivos · nivel y pasiva del prefijo</span><div className="stat-list">{Object.entries(current.totalEffectiveStats).slice(0, 10).map(([stat, value]) => <div key={stat}><span>{getStatDisplay(stat).label}</span><b>{formatVisibleNumber(value)}{getStatDisplay(stat).unit}</b></div>)}</div></div>
    <details className="formula-detail"><summary>Fórmula, cobertura y procedencia</summary><p>{current.formula}</p><p>{current.cumulative?.explanation ?? 'Sin compras: no hay eficiencia acumulada.'}</p><p className="muted">Estado: candidate/provisional. Las pasivas, efectos y estadísticas sin precio no se convierten en oro ni se presentan como cero. {comparison.caveat}</p></details>
  </section>;
}
