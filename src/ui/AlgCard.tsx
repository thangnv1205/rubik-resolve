import { useMemo } from 'react';
import type { AlgEntry } from '../solver/catalog';
import { caseState } from '../solver/catalog';
import { LLDiagram } from './LLDiagram';
import { cubeSnapshot } from './snapshots';

interface Props {
  alg: AlgEntry;
  learned?: boolean;
  onToggleLearned?: () => void;
  onShow: (a: AlgEntry) => void;
  active?: boolean;
}

export function AlgCard({ alg, learned, onToggleLearned, onShow, active }: Props) {
  const state = useMemo(() => caseState(alg.alg), [alg.alg]);
  return (
    <div className={`alg-card ${active ? 'active' : ''} ${learned ? 'learned' : ''}`}>
      <button className="alg-pic" onClick={() => onShow(alg)} title="Xem hoạt ảnh 3D">
        {alg.group === 'f2l' ? (
          <img src={cubeSnapshot(state, 96)} width={96} height={96} alt="" />
        ) : (
          <LLDiagram state={state} mode={alg.group === 'oll' ? 'oll' : 'pll'} size={96} />
        )}
      </button>
      <div className="alg-body">
        <div className="alg-name-row">
          <div className="alg-name">{alg.name}</div>
          <span className="mcc-score" title="MCC finger-trick score (càng thấp càng nhanh)">{alg.score.toFixed(1)}</span>
        </div>
        <code className="alg-text" onClick={() => onShow(alg)}>{alg.alg}</code>
        {alg.hint && <div className="alg-hint">{alg.hint}</div>}
      </div>
      {onToggleLearned && (
        <label className="learned-toggle" title="Đánh dấu đã thuộc">
          <input type="checkbox" checked={!!learned} onChange={onToggleLearned} /> Đã thuộc
        </label>
      )}
    </div>
  );
}
