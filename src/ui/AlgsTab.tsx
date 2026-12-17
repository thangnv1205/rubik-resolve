import { useState, useMemo } from 'react';
import { F2L, OLL_CORNERS, OLL_EDGES, OLL_FULL, PLL_FULL } from '../solver/algs';
import { caseState, getAlg, type AlgEntry } from '../solver/catalog';
import { getF2LCases } from '../solver/f2l-ref';
import { getOLLCases } from '../solver/oll-ref';
import { getPLLCases } from '../solver/pll-ref';
import { AlgCard } from './AlgCard';
import { DemoPanel, type Demo } from './DemoPanel';
import { useLearned } from './storage';
import { cubeSnapshot } from './snapshots';
import { LLDiagram } from './LLDiagram';

const REF_GROUPS = new Set(['f2lref', 'ollref', 'pllref']);

/** Case card cho nhóm reference — expandable, hiện nhiều algs theo slot (F2L) hoặc list (OLL/PLL). */
function RefCaseCard({
  caseId,
  group,
  onShow,
  learned,
  setLearned,
}: {
  caseId: string;
  group: string;
  onShow: (d: Demo) => void;
  learned: boolean;
  setLearned: () => void;
}) {
  const [open, setOpen] = useState(false);
  const f2l = group === 'f2lref' ? getF2LCases() : null;
  const oll = group === 'ollref' ? getOLLCases() : null;
  const pll = group === 'pllref' ? getPLLCases() : null;

  if (group === 'f2lref' && f2l) {
    const c = f2l.find((x) => x.id === caseId)!;
    return (
      <div className={`ref-case-card ${learned ? 'learned' : ''}`}>
        <div className="ref-case-head" onClick={() => setOpen(!open)}>
          <div className="ref-case-pic">
            <img src={cubeSnapshot(caseState(c.bestAlg), 96)} width={96} height={96} alt="" />
          </div>
          <div className="ref-case-body">
            <div className="alg-name-row">
              <span className="alg-name">{c.name}</span>
              <span className="mcc-score" title="Alg tốt nhất (MCC)">{c.bestScore.toFixed(1)}</span>
            </div>
            <code className="alg-text" onClick={(e) => { e.stopPropagation(); onShow({ title: c.name, initial: caseState(c.bestAlg), alg: c.bestAlg }); }}>
              {c.bestAlg}
            </code>
            <span className="ref-case-hint">
              {c.subset} · {c.slots.length} slot · {c.slots.reduce((n, s) => n + s.algs.length, 0)} algs
            </span>
          </div>
        </div>
        {open && (
          <div className="ref-case-slots">
            {c.slots.map((slot) => (
              <div key={slot.slot} className="ref-slot">
                <div className="ref-slot-label">{slot.slot}</div>
                {slot.algs.map((a, i) => (
                  <div key={a.alg} className={`ref-alg-row ${i === 0 ? 'best' : ''}`} onClick={() => onShow({ title: `${c.name} ${slot.slot}`, initial: caseState(a.alg), alg: a.alg })}>
                    <code>{a.alg}</code>
                    <span className="mcc-score">{a.score.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        <label className="learned-toggle" title="Đánh dấu đã thuộc">
          <input type="checkbox" checked={!!learned} onChange={setLearned} /> Đã thuộc
        </label>
      </div>
    );
  }

  // OLL/PLL reference
  const cases = oll ?? pll!;
  const c = cases.find((x) => x.id === caseId)!;
  const g: 'oll' | 'pll' = oll ? 'oll' : 'pll';
  return (
    <div className={`ref-case-card ${learned ? 'learned' : ''}`}>
      <div className="ref-case-head" onClick={() => setOpen(!open)}>
        <div className="ref-case-pic">
          <LLDiagram state={caseState(c.algs[0].alg)} mode={g} size={96} />
        </div>
        <div className="ref-case-body">
          <div className="alg-name-row">
            <span className="alg-name">{c.name}</span>
            <span className="mcc-score" title="Alg tốt nhất (MCC)">{c.algs[0].score.toFixed(1)}</span>
          </div>
          <code className="alg-text" onClick={(e) => { e.stopPropagation(); onShow({ title: c.name, initial: caseState(c.algs[0].alg), alg: c.algs[0].alg }); }}>
            {c.algs[0].alg}
          </code>
          <span className="ref-case-hint">
            {c.subset} · {c.algs.length} algs
          </span>
        </div>
      </div>
      {open && (
        <div className="ref-case-algs">
          {c.algs.map((a, i) => (
            <div key={a.alg} className={`ref-alg-row ${i === 0 ? 'best' : ''}`} onClick={() => onShow({ title: `${c.name}`, initial: caseState(a.alg), alg: a.alg })}>
              <code>{a.alg}</code>
              <span className="mcc-score">{a.score.toFixed(1)}</span>
            </div>
          ))}
        </div>
      )}
      <label className="learned-toggle" title="Đánh dấu đã thuộc">
        <input type="checkbox" checked={!!learned} onChange={setLearned} /> Đã thuộc
      </label>
    </div>
  );
}

function getGroupIds(group: string): string[] {
  switch (group) {
    case 'f2l': return F2L.filter((a) => !a.hidden).map((a) => a.id);
    case 'f2lref': return getF2LCases().map((c) => c.id);
    case 'oll': return [...OLL_EDGES, ...OLL_CORNERS].filter((a) => !a.hidden).map((a) => a.id);
    case 'ollfull': return OLL_FULL.map((a) => a.id);
    case 'ollref': return getOLLCases().map((c) => c.id);
    case 'pll': return PLL_FULL.map((a) => a.id);
    case 'pllref': return getPLLCases().map((c) => c.id);
    default: return [];
  }
}

export function AlgsTab() {
  const [group, setGroup] = useState('oll');
  const [demo, setDemo] = useState<Demo | null>(null);
  const [learned, setLearned] = useLearned();
  const ids = useMemo(() => getGroupIds(group), [group]);
  const done = ids.filter((id) => learned[id]).length;
  const isRef = REF_GROUPS.has(group);
  const show = (a: AlgEntry) => setDemo({ title: a.name, initial: caseState(a.alg), alg: a.alg, note: a.hint });
  const showDemo = (d: Demo) => setDemo(d);

  const groups = [
    { id: 'f2l', title: 'F2L' },
    { id: 'f2lref', title: 'F2L (41)' },
    { id: 'oll', title: 'OLL 2-look' },
    { id: 'ollfull', title: 'OLL (57)' },
    { id: 'ollref', title: 'OLL Ref (57)' },
    { id: 'pll', title: 'PLL (21)' },
    { id: 'pllref', title: 'PLL Ref (21)' },
  ];

  return (
    <div className="learn-layout algs-layout">
      <section className="card lesson">
        <div className="seg-control">
          {groups.map((x) => {
            const active = x.id === group;
            const xids = active ? ids : [];
            const len = active ? xids.length : (x.id === 'f2l' ? F2L.filter((a) => !a.hidden).length : x.id === 'oll' ? [...OLL_EDGES, ...OLL_CORNERS].filter((a) => !a.hidden).length : x.id === 'ollfull' ? OLL_FULL.length : x.id === 'pll' ? PLL_FULL.length : 0);
            const doneCount = active ? xids.filter((id) => learned[id]).length : 0;
            return (
              <button key={x.id} className={group === x.id ? 'on' : ''} onClick={() => setGroup(x.id)}>
                {x.title} {active && <small>({doneCount}/{len})</small>}
              </button>
            );
          })}
        </div>
        <div className="progress"><div style={{ width: `${(done / ids.length) * 100}%` }} /></div>
        <p className="muted small">
          {isRef
            ? 'Bấm vào case để mở rộng xem tất cả thuật toán. Thuật toán đầu tiên (tô đậm) có MCC score thấp nhất — nhanh nhất theo mô phỏng ngón tay.'
            : 'Bấm vào hình để xem hoạt ảnh. Hình F2L: nhìn từ góc trước-phải, cặp cần chèn vào ô trước-phải. Hình OLL/PLL: nhìn từ trên xuống, mặt trước ở dưới; mũi tên chỉ nơi miếng cần đến.'}
        </p>
        <div className="alg-grid">
          {ids.map((id) => {
            if (isRef) {
              return (
                <RefCaseCard
                  key={id}
                  caseId={id}
                  group={group}
                  onShow={showDemo}
                  learned={!!learned[id]}
                  setLearned={() => setLearned((p) => ({ ...p, [id]: !p[id] }))}
                />
              );
            }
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
