import { useCallback, useEffect, useRef, useState } from 'react';
import { SOLVED, applyMoves, FACES } from '../cube/cube';
import { randomScrambleText } from '../cube/scramble';
import { COLORS } from './CubeRenderer';
import { useStored } from './storage';
import { avgOf, value, fmt, dailyStats, trainerStats, dayKey } from './progress';

interface Result {
  ms: number;
  scramble: string;
  at: number;
  penalty?: '+2' | 'DNF';
}

type Phase = 'idle' | 'inspect' | 'hold' | 'ready' | 'run';

const HOLD_MS = 300;
const SCRAMBLE_LEN: Record<string, number> = { easy: 12, medium: 20, hard: 25 };

const NET_POS: Record<string, [number, number]> = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };

function MiniNet({ scramble }: { scramble: string }) {
  let s = SOLVED;
  try { s = applyMoves(SOLVED, scramble); } catch { /* bỏ qua */ }
  const c = 9;
  return (
    <svg className="mini-net" viewBox={`0 0 ${12 * c + 6} ${9 * c + 4}`} aria-hidden>
      {FACES.map((f, fi) => {
        const [gx, gy] = NET_POS[f];
        return Array.from({ length: 9 }, (_, k) => (
          <rect key={f + k} x={gx * (3 * c + 2) + (k % 3) * c} y={gy * (3 * c + 2) + Math.floor(k / 3) * c}
            width={c - 1} height={c - 1} rx={1.2} fill={COLORS[s[fi * 9 + k]]} />
        ));
      })}
    </svg>
  );
}

export function TimerTab({ onSolveScramble }: { onSolveScramble: (s: string) => void }) {
  const [results, setResults] = useStored<Result[]>('rubik.results', []);
  const [useInspection, setUseInspection] = useStored('rubik.inspection', true);
  const [showProgress, setShowProgress] = useState(false);
  const [difficulty, setDifficulty] = useStored<'easy' | 'medium' | 'hard'>('rubik.difficulty', 'medium');
  const trainerOk = useStored<Record<string, number>>('rubik.trainer.ok', {})[0];
  const trainerFail = useStored<Record<string, number>>('rubik.trainer.fail', {})[0];
  const [scramble, setScramble] = useState(() => randomScrambleText(SCRAMBLE_LEN[difficulty]));
  const [phase, setPhase] = useState<Phase>('idle');
  const [display, setDisplay] = useState(0);
  const [inspectLeft, setInspectLeft] = useState(15);
  const start = useRef(0);
  const holdTimer = useRef<number>(0);
  const raf = useRef(0);
  const inspectStart = useRef(0);
  const pending = useRef<Result['penalty']>(undefined);
  const phaseRef = useRef<Phase>('idle');
  phaseRef.current = phase;

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const ms = Math.round(performance.now() - start.current);
    setDisplay(ms);
    const penalty = pending.current;
    setResults((r) => [{ ms, scramble, at: Date.now(), ...(penalty ? { penalty } : {}) }, ...r].slice(0, 1000));
    setScramble(randomScrambleText(SCRAMBLE_LEN[difficulty]));
    setPhase('idle');
  }, [scramble, setResults]);

  // Đồng hồ chạy
  useEffect(() => {
    if (phase !== 'run') return;
    const loop = () => {
      setDisplay(performance.now() - start.current);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  // Đếm ngược quan sát
  useEffect(() => {
    if (phase !== 'inspect' && !(useInspection && (phase === 'hold' || phase === 'ready') && inspectStart.current)) return;
    const id = setInterval(() => setInspectLeft(15 - Math.floor((performance.now() - inspectStart.current) / 1000)), 100);
    return () => clearInterval(id);
  }, [phase, useInspection]);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p === 'run') { stop(); return; }
    if (p === 'idle' && useInspection) {
      inspectStart.current = performance.now();
      setInspectLeft(15);
      setPhase('inspect');
      return;
    }
    if (p === 'idle' || p === 'inspect') {
      setPhase('hold');
      holdTimer.current = window.setTimeout(() => setPhase('ready'), HOLD_MS);
    }
  }, [stop, useInspection]);

  const release = useCallback(() => {
    const p = phaseRef.current;
    clearTimeout(holdTimer.current);
    if (p === 'ready') {
      const el = inspectStart.current ? (performance.now() - inspectStart.current) / 1000 : 0;
      pending.current = el > 17 ? 'DNF' : el > 15 ? '+2' : undefined;
      start.current = performance.now();
      inspectStart.current = 0;
      setPhase('run');
    } else if (p === 'hold') {
      setPhase(inspectStart.current ? 'inspect' : 'idle');
    }
  }, []);

  useEffect(() => {
    const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement).closest('textarea, select, input:not([type=checkbox])');
    const down = (e: KeyboardEvent) => {
      if (typing(e)) return;
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (phaseRef.current === 'run') { e.preventDefault(); press(); return; }
      if (e.key === ' ' && !e.repeat) { e.preventDefault(); press(); }
      if (e.key === 'Escape') { inspectStart.current = 0; setPhase('idle'); }
    };
    const up = (e: KeyboardEvent) => { if (e.key === ' ' && !typing(e)) { e.preventDefault(); release(); } };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [press, release]);

  const setPenalty = (i: number, p?: Result['penalty']) =>
    setResults((r) => r.map((x, k) => (k === i ? { ...x, penalty: x.penalty === p ? undefined : p } : x)));

  const best = results.length ? Math.min(...results.map(value)) : null;
  const ao5 = avgOf(results, 5);
  const ao12 = avgOf(results, 12);
  const big =
    phase === 'inspect' || (inspectStart.current && (phase === 'hold' || phase === 'ready'))
      ? inspectLeft > 0 ? String(inspectLeft) : inspectLeft > -2 ? '+2' : 'DNF'
      : fmt(display);

  return (
    <div className="timer-layout">
      <section className="card scramble-card">
        <div className="scramble-text">{scramble}</div>
        <MiniNet scramble={scramble} />
        <div className="row">
          <button onClick={() => setScramble(randomScrambleText(SCRAMBLE_LEN[difficulty]))} disabled={phase !== 'idle'}>Xáo trộn khác</button>
          <button onClick={() => onSolveScramble(scramble)} disabled={phase !== 'idle'}>Xem lời giải</button>
          <label className="small"><input type="checkbox" checked={useInspection} onChange={(e) => setUseInspection(e.target.checked)} /> 15 giây quan sát</label>
        </div>
        <div className="row">
          <span className="muted small">Độ khó:</span>
          <div className="seg-control diff-control">
            {(['easy', 'medium', 'hard'] as const).map((d) => (
              <button key={d} className={difficulty === d ? 'on' : ''} onClick={() => { setDifficulty(d); setScramble(randomScrambleText(SCRAMBLE_LEN[d])); }}>
                {d === 'easy' ? '🟢 Dễ' : d === 'medium' ? '🟡 Trung bình' : '🔴 Khó'} <small>({SCRAMBLE_LEN[d]} bước)</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`card timer-pad phase-${phase}`}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); press(); }}
        onPointerUp={release}
      >
        <div className="timer-display">{big}</div>
        <div className="muted small">
          {phase === 'idle' && (useInspection ? 'Nhấn Space / chạm để bắt đầu quan sát' : 'Giữ Space / chạm và giữ, thả ra để bắt đầu')}
          {phase === 'inspect' && 'Quan sát: lên kế hoạch cross. Giữ Space để sẵn sàng'}
          {phase === 'hold' && 'Giữ tiếp…'}
          {phase === 'ready' && 'Thả ra để bắt đầu!'}
          {phase === 'run' && 'Nhấn phím bất kỳ / chạm để dừng'}
        </div>
      </section>

      <section className="card stats-card">
        <div className="stats">
          <div><small>Tốt nhất</small><b>{best !== null ? fmt(best) : '–'}</b></div>
          <div><small>ao5</small><b>{ao5 !== null ? fmt(ao5) : '–'}</b></div>
          <div><small>ao12</small><b>{ao12 !== null ? fmt(ao12) : '–'}</b></div>
          <div><small>Số lần</small><b>{results.length}</b></div>
        </div>

        <button className="small-btn progress-toggle" onClick={() => setShowProgress(!showProgress)}>
          {showProgress ? 'Ẩn tiến trình' : '📊 Xem tiến trình'}
        </button>

        {showProgress && <ProgressPanel results={results} ok={trainerOk} fail={trainerFail} />}

        <ol className="results">
          {results.slice(0, 50).map((r, i) => (
            <li key={r.at}>
              <span className="res-n">{results.length - i}.</span>
              <b className={r.penalty ? 'pen' : ''}>{fmt(value(r))}</b>
              <button className={`tiny ${r.penalty === '+2' ? 'on' : ''}`} onClick={() => setPenalty(i, '+2')}>+2</button>
              <button className={`tiny ${r.penalty === 'DNF' ? 'on' : ''}`} onClick={() => setPenalty(i, 'DNF')}>DNF</button>
              <button className="tiny" title="Xem lời giải của xáo trộn này" onClick={() => onSolveScramble(r.scramble)}>🔍</button>
              <button className="tiny" title="Xoá" onClick={() => setResults((x) => x.filter((_, k) => k !== i))}>✕</button>
            </li>
          ))}
        </ol>
        {results.length > 0 && (
          <button className="small-btn" onClick={() => confirm('Xoá toàn bộ kết quả?') && setResults([])}>Xoá tất cả</button>
        )}
      </section>
    </div>
  );
}

function ProgressPanel({ results, ok, fail }: { results: Result[]; ok: Record<string, number>; fail: Record<string, number> }) {
  const days = dailyStats(results);
  const ts = trainerStats(ok, fail);
  const maxCount = Math.max(...days.map((d) => d.count), 1);
  const today = results.length ? dayKey(results[0].at) : '';

  return (
    <div className="progress-panel">
      <h4>7 ngày gần nhất</h4>
      <div className="bar-chart">
        {days.map((d) => (
          <div key={d.day} className="bar-col">
            <div className="bar-wrap">
              <div className="bar" style={{ height: `${(d.count / maxCount) * 100}%` }} title={`${d.count} solves`}>
                {d.count > 0 && <span className="bar-label">{d.count}</span>}
              </div>
            </div>
            <span className="bar-day">{d.day.slice(5)}</span>
          </div>
        ))}
      </div>

      <div className="progress-summary">
        <div className="ps-row"><span>Hôm nay</span><b>{results.filter((r) => dayKey(r.at) === today).length} solves</b></div>
        {ts.total > 0 && (
          <div className="ps-row"><span>Trainer</span><b className="t-ok">✓ {ts.totalOk} / {ts.total} ({ts.pct}%)</b></div>
        )}
        {results.length > 0 && (
          <div className="ps-row"><span>Tổng</span><b>{results.length} solves</b></div>
        )}
      </div>
    </div>
  );
}
