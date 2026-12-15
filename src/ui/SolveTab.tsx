import { useEffect, useMemo, useRef, useState } from 'react';
import { SOLVED, applyMoves, formatAlg, parseAlg, isSolved, type CubeState } from '../cube/cube';
import { randomScrambleText } from '../cube/scramble';
import { validateState } from '../cube/validate';
import { type Level, type Solution, type Stage } from '../solver/cfop';
import { solveAsync } from '../solver/solveAsync';
import { CubePlayer, type PlayerHandle } from './CubePlayer';
import { LLDiagram } from './LLDiagram';
import { NetEditor } from './NetEditor';
import { useStored } from './storage';

const STAGE_LABEL: Record<Stage, string> = {
  inspect: 'Cầm',
  cross: 'Cross',
  f2l: 'F2L',
  oll: 'OLL',
  pll: 'PLL',
  auf: 'AUF',
};

interface Props {
  /** Xáo trộn được gửi từ tab khác (vd. Luyện tập). */
  incoming: { scramble: string; nonce: number } | null;
  active: boolean;
}

export function SolveTab({ incoming, active }: Props) {
  const [mode, setMode] = useState<'scramble' | 'paint'>('scramble');
  const [scramble, setScramble] = useState(() => randomScrambleText());
  const [painted, setPainted] = useState<CubeState>(SOLVED);
  const [level, setLevel] = useStored<Level>('rubik.level', 'beginner');
  const [solution, setSolution] = useState<{ initial: CubeState; sol: Solution } | null>(null);
  const [error, setError] = useState<string[]>([]);
  const [cur, setCur] = useState(0);
  const [busy, setBusy] = useState(false);
  const reqId = useRef(0);
  const player = useRef<PlayerHandle>(null);

  const input = useMemo((): { state?: CubeState; errors: string[] } => {
    if (mode === 'paint') {
      const v = validateState(painted);
      return v.ok ? { state: painted, errors: [] } : { errors: v.errors };
    }
    try {
      return { state: applyMoves(SOLVED, parseAlg(scramble)), errors: [] };
    } catch (e) {
      return { errors: [(e as Error).message] };
    }
  }, [mode, painted, scramble]);

  const solve = (state = input.state, opt = level) => {
    if (!state) {
      setError(input.errors);
      return;
    }
    const my = ++reqId.current;
    setBusy(true);
    solveAsync(state, { level: opt })
      .then((sol) => {
        if (my !== reqId.current) return;
        setSolution({ initial: state, sol });
        setError([]);
      })
      .catch((e: Error) => {
        if (my !== reqId.current) return;
        setError([e.message]);
        setSolution(null);
      })
      .finally(() => my === reqId.current && setBusy(false));
  };

  useEffect(() => {
    if (!incoming) return;
    setMode('scramble');
    setScramble(incoming.scramble);
    solve(applyMoves(SOLVED, parseAlg(incoming.scramble)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  const marks = useMemo(() => {
    if (!solution) return [];
    let k = 0;
    return solution.sol.steps.map((s) => {
      const m = { start: k, end: k + s.moves.length, label: s.title };
      k += s.moves.length;
      return m;
    });
  }, [solution]);

  const preview = solution?.initial ?? input.state ?? SOLVED;
  const moves = useMemo(() => solution?.sol.moves ?? [], [solution]);

  return (
    <div className="solve-layout">
      <section className="card input-card">
        <div className="seg-control">
          <button className={mode === 'scramble' ? 'on' : ''} onClick={() => setMode('scramble')}>Xáo trộn</button>
          <button className={mode === 'paint' ? 'on' : ''} onClick={() => setMode('paint')}>Tô màu khối thật</button>
        </div>
        {mode === 'scramble' ? (
          <div className="scramble-input">
            <label className="muted small">Chuỗi xáo trộn (cầm trắng trên, xanh lá trước)</label>
            <textarea value={scramble} onChange={(e) => setScramble(e.target.value)} rows={3} spellCheck={false} />
            <div className="row">
              <button onClick={() => { setScramble(randomScrambleText()); setSolution(null); }}>🎲 Ngẫu nhiên</button>
              <button onClick={() => { setScramble(''); setSolution(null); }}>Xoá</button>
            </div>
          </div>
        ) : (
          <>
            <NetEditor value={painted} onChange={(s) => { setPainted(s); setSolution(null); }} />
            <div className="row">
              <button onClick={() => setPainted(SOLVED)}>Đặt lại</button>
              <button onClick={() => setPainted(SOLVED.replace(/./g, (c, i) => (i % 9 === 4 ? c : '.')))}>Xoá màu</button>
              <button
                onClick={() => {
                  try { setPainted(applyMoves(SOLVED, parseAlg(scramble))); } catch (e) { setError([(e as Error).message]); }
                }}
                title="Lấy trạng thái từ chuỗi xáo trộn ở tab bên">
                Từ xáo trộn
              </button>
            </div>
          </>
        )}
        <div className="row options">
          <label>
            Tầng cuối:&nbsp;
            <select value={level} onChange={(e) => { const v = e.target.value as Level; setLevel(v); if (solution) solve(solution.initial, v); }}>
              <option value="beginner">4-look — 16 thuật toán (người mới)</option>
              <option value="intermediate">OLL 2-look + PLL đầy đủ — 31 thuật toán</option>
              <option value="full">CFOP đầy đủ — OLL 57 + PLL 21 (dưới 15s)</option>
            </select>
          </label>
        </div>
        <button className="primary big" onClick={() => solve()} disabled={!input.state || busy}>
          {busy ? 'Đang tìm lời giải…' : 'Giải từng bước'}
        </button>
        {(error.length > 0 || (mode === 'paint' && input.errors.length > 0)) && (
          <ul className="errors">
            {(error.length ? error : input.errors).map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        {input.state && isSolved(input.state) && <p className="muted small">Khối đang ở trạng thái đã giải.</p>}
      </section>

      <section className="card player-card">
        <CubePlayer ref={player} initial={preview} moves={moves} marks={marks} onIndexChange={setCur} keyboard={active} />
        {solution && (
          <div className="summary">
            <b>{solution.sol.moveCount}</b> bước ·{' '}
            {solution.sol.steps.filter((s) => s.stage === 'f2l' && s.alg).length} cặp F2L · phím tắt: ← → Space
          </div>
        )}
      </section>

      <section className="card steps-card">
        <h3>Lời giải theo từng giai đoạn</h3>
        {!solution && <p className="muted">Nhập khối rồi bấm “Giải từng bước”. Mỗi bước có giải thích và hoạt ảnh riêng.</p>}
        {solution?.sol.steps.map((s, i) => {
          const m = marks[i];
          const active = cur > m.start && cur <= m.end;
          const done = cur >= m.end && m.end > m.start;
          return (
            <div key={i} className={`step ${active ? 'active' : ''} ${done ? 'done' : ''} stage-${s.stage}`}>
              <div className="step-head">
                <span className={`badge b-${s.stage}`}>{STAGE_LABEL[s.stage]}</span>
                <span className="step-title">{s.title}</span>
                {s.moves.length > 0 && (
                  <button className="small-btn" onClick={() => player.current?.playRange(m.start, m.end)}>▶ Xem</button>
                )}
              </div>
              {(s.stage === 'oll' || s.stage === 'pll') && !s.skipped && (
                <div className="step-diagram">
                  <LLDiagram state={s.before} mode={s.stage} size={84} />
                  {s.preAuf && <span className="muted small">trước khi xoay {s.preAuf}</span>}
                </div>
              )}
              {s.moves.length > 0 && <code className="step-moves">{formatAlg(s.moves)}</code>}
              <p className="step-detail">{s.detail}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
