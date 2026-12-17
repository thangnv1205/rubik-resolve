import { useState, useCallback } from 'react';
import { F2L, OLL_CORNERS, OLL_EDGES, PLL_CORNERS, PLL_EDGES } from '../solver/algs';
import { caseState, type AlgEntry } from '../solver/catalog';
import { cubeSnapshot } from './snapshots';
import { LLDiagram } from './LLDiagram';
import { DemoPanel, type Demo } from './DemoPanel';
import { useLearned, useStored } from './storage';

type Stage = 'f2l' | 'oll' | 'pll';

const STAGES: { id: Stage; label: string }[] = [
  { id: 'f2l', label: 'F2L' },
  { id: 'oll', label: 'OLL' },
  { id: 'pll', label: 'PLL' },
];

function getCases(stage: Stage): AlgEntry[] {
  switch (stage) {
    case 'f2l': return F2L.filter((a) => !a.hidden).map((a) => ({ ...a, group: 'f2l', score: 0 }));
    case 'oll': return [...OLL_EDGES, ...OLL_CORNERS].filter((a) => !a.hidden).map((a) => ({ ...a, group: 'oll', score: 0 }));
    case 'pll': return [...PLL_CORNERS, ...PLL_EDGES].map((a) => ({ ...a, group: 'pll', score: 0 }));
  }
}

export function TrainerTab() {
  const [stage, setStage] = useState<Stage>('f2l');
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useStored<Record<string, number>>('rubik.trainer.ok', {});
  const [wrong, setWrong] = useStored<Record<string, number>>('rubik.trainer.fail', {});
  const [notes, setNotes] = useStored<Record<string, string>>('rubik.notes', {});
  const [demo, setDemo] = useState<Demo | null>(null);
  const [, setLearned] = useLearned();

  const cases = getCases(stage);
  const c = cases[idx % cases.length];
  const ok = correct[c.id] ?? 0;
  const fail = wrong[c.id] ?? 0;
  const total = ok + fail;
  const pct = total > 0 ? Math.round((ok / total) * 100) : null;

  const next = useCallback(() => {
    setIdx((i) => (i + 1) % cases.length);
    setRevealed(false);
  }, [cases.length]);

  const prev = useCallback(() => {
    setIdx((i) => (i - 1 + cases.length) % cases.length);
    setRevealed(false);
  }, [cases.length]);

  const markOk = () => {
    setCorrect((p) => ({ ...p, [c.id]: (p[c.id] ?? 0) + 1 }));
    setLearned((p) => ({ ...p, [c.id]: true }));
    next();
  };
  const markFail = () => {
    setWrong((p) => ({ ...p, [c.id]: (p[c.id] ?? 0) + 1 }));
    setLearned((p) => ({ ...p, [c.id]: false }));
    next();
  };

  const state = caseState(c.alg);

  return (
    <div className="learn-layout algs-layout">
      <section className="card lesson">
        <div className="seg-control">
          {STAGES.map((s) => (
            <button key={s.id} className={stage === s.id ? 'on' : ''} onClick={() => { setStage(s.id); setIdx(0); setRevealed(false); }}>
              {s.label}
            </button>
          ))}
        </div>

        <div className="trainer-case">
          <div className="trainer-pic">
            {stage === 'f2l' ? (
              <img src={cubeSnapshot(state, 128)} width={128} height={128} alt="" />
            ) : (
              <LLDiagram state={state} mode={stage} size={128} />
            )}
          </div>

          <div className="trainer-info">
            <div className="trainer-name">{c.name}</div>
            {revealed && <code className="trainer-alg">{c.alg}</code>}
            {c.hint && revealed && <div className="trainer-hint">{c.hint}</div>}
            <textarea
              className="trainer-notes"
              placeholder="Ghi chú / alg phụ của bạn cho case này…"
              value={notes[c.id] ?? ''}
              onChange={(e) => setNotes((p) => ({ ...p, [c.id]: e.target.value }))}
              rows={2}
            />

            <div className="trainer-stats">
              {pct !== null ? (
                <>
                  <span className="t-ok">✓ {ok}</span>
                  <span className="t-fail">✗ {fail}</span>
                  <span className="t-pct">{pct}%</span>
                </>
              ) : (
                <span className="muted small">Chưa luyện lần nào</span>
              )}
            </div>

            <div className="trainer-actions">
              {!revealed ? (
                <button className="primary" onClick={() => setRevealed(true)}>Xem đáp án</button>
              ) : (
                <>
                  <button className="t-btn-ok" onClick={markOk}>✓ Thuộc</button>
                  <button className="t-btn-fail" onClick={markFail}>✗ Sai</button>
                  <button onClick={() => setDemo({ title: c.name, initial: state, alg: c.alg, note: c.hint })}>▶ Xem hoạt ảnh</button>
                </>
              )}
            </div>

            <div className="trainer-nav">
              <button onClick={prev}>← Trước</button>
              <span className="trainer-counter">{(idx % cases.length) + 1}/{cases.length}</span>
              <button onClick={next}>Tiếp →</button>
            </div>
          </div>
        </div>
      </section>
      <DemoPanel demo={demo} />
    </div>
  );
}
