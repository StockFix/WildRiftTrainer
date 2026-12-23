import type { PassiveCheckpoint } from './demo-mechanics';

export function SennaCheckpointTable({ checkpoints, selectedPosition }: { checkpoints: readonly PassiveCheckpoint[]; selectedPosition: number }) {
  return <div className="checkpoint-table" aria-label="Checkpoints de Mist indexados por posición">
    <strong>Checkpoints por posición</strong>
    <p className="muted">Candidato/no verificado · cada posición conserva su propio contador al reordenar.</p>
    <ol>
      {checkpoints.map((checkpoint) => <li className={checkpoint.afterEventCount === selectedPosition ? 'selected' : ''} key={checkpoint.afterEventCount}>
        <span>Objeto {checkpoint.afterEventCount}</span>
        <b>{checkpoint.counterValue} stacks</b>
      </li>)}
    </ol>
  </div>;
}
