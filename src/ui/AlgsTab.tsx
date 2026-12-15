import { useState } from 'react';
import { F2L, OLL_CORNERS, OLL_EDGES, OLL_FULL, PLL_FULL } from '../solver/algs';
import { caseState, getAlg, type AlgEntry } from '../solver/catalog';
import { AlgCard } from './AlgCard';
import { DemoPanel, type Demo } from './DemoPanel';
import { useLearned } from './storage';

const GROUPS = [
  { id: 'f2l', title: 'F2L', ids: F2L.filter((a) => !a.hidden).map((a) => a.id) },
  { id: 'oll', title: 'OLL 2-look', ids: [...OLL_EDGES, ...OLL_CORNERS].filter((a) => !a.hidden).map((a) => a.id) },
  { id: 'pll', title: 'PLL (21)', ids: PLL_FULL.map((a) => a.id) },
  { id: 'ollfull', title: 'OLL (57)', ids: OLL_FULL.map((a) => a.id) },
];

export function AlgsTab() {
  const [group, setGroup] = useState('oll');
  const [demo, setDemo] = useState<Demo | null>(null);
  const [learned, setLearned] = useLearned();
  const g = GROUPS.find((x) => x.id === group)!;
  const done = g.ids.filter((id) => learned[id]).length;
  const show = (a: AlgEntry) => setDemo({ title: a.name, initial: caseState(a.alg), alg: a.alg, note: a.hint });

  return (
    <div className="learn-layout algs-layout">
      <section className="card lesson">
        <div className="seg-control">
          {GROUPS.map((x) => (
            <button key={x.id} className={group === x.id ? 'on' : ''} onClick={() => setGroup(x.id)}>
              {x.title} <small>({x.ids.filter((id) => learned[id]).length}/{x.ids.length})</small>
            </button>
          ))}
        </div>
        <div className="progress"><div style={{ width: `${(done / g.ids.length) * 100}%` }} /></div>
        <p className="muted small">
          Bấm vào hình để xem hoạt ảnh. Hình F2L: nhìn từ góc trước-phải, cặp cần chèn vào ô trước-phải. Hình OLL/PLL: nhìn từ trên xuống, mặt trước ở dưới; mũi tên chỉ nơi miếng cần đến.
        </p>
        <div className="alg-grid">
          {g.ids.map((id) => {
            const a = getAlg(id)!;
            return (
              <AlgCard key={id} alg={a} onShow={show} active={demo?.alg === a.alg}
                learned={learned[id]} onToggleLearned={() => setLearned((p) => ({ ...p, [id]: !p[id] }))} />
            );
          })}
        </div>
      </section>
      <DemoPanel demo={demo} />
    </div>
  );
}
