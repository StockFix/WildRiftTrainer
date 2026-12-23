import type { DemoChampion } from './data/demo-snapshot';
import { formatVisibleNumber, getStatDisplay } from './demo-formatting';

export function ChampionStatProfile({ champion, level }: { champion: DemoChampion; level: number }) {
  const stats = new Set([...Object.keys(champion.baseStats), ...Object.keys(champion.growthStats)]);
  return <div className="champion-stat-profile" aria-label={`Estadísticas base y crecimiento de ${champion.name}`}>
    <strong>Base y crecimiento observado</strong>
    <p className="muted">Nivel efectivo {level}. Se aplica la fórmula candidata revisada de crecimiento; los valores observados y su patch siguen siendo candidatos/no verificados.</p>
    <div className="stat-list">{[...stats].map((stat) => <div key={stat}>
      <span>{getStatDisplay(stat).label}</span>
      <b>{formatVisibleNumber(champion.baseStats[stat] ?? 0)} + {formatVisibleNumber(champion.growthStats[stat] ?? 0)} / nivel</b>
    </div>)}</div>
  </div>;
}
