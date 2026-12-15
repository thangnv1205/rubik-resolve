import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { applyMoves, formatMove, invertAlg, type CubeState, type Move } from '../cube/cube';
import { CubeRenderer } from './CubeRenderer';

export interface PlayerHandle {
  /** Nhảy tới vị trí `start` rồi phát tới `end`. */
  playRange(start: number, end: number): void;
  seek(index: number): void;
}

interface Props {
  initial: CubeState;
  moves: Move[];
  /** Ranh giới các đoạn (để tô màu danh sách bước). */
  marks?: { start: number; end: number; label: string }[];
  onIndexChange?: (i: number) => void;
  compact?: boolean;
  autoPlay?: boolean;
  /** Bật phím tắt ← → Space. */
  keyboard?: boolean;
}

const SPEEDS = [
  { label: '0.5×', ms: 600 },
  { label: '1×', ms: 320 },
  { label: '2×', ms: 160 },
  { label: '4×', ms: 80 },
];

export const CubePlayer = forwardRef<PlayerHandle, Props>(function CubePlayer(
  { initial, moves, marks, onIndexChange, compact, autoPlay, keyboard },
  ref,
) {
  const holder = useRef<HTMLDivElement>(null);
  const r = useRef<CubeRenderer | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const idx = useRef(0);
  const stopAt = useRef<number>(moves.length);
  const runId = useRef(0);

  const setIdx = useCallback(
    (i: number) => {
      idx.current = i;
      setIndex(i);
      onIndexChange?.(i);
    },
    [onIndexChange],
  );

  useEffect(() => {
    const cr = new CubeRenderer(holder.current!);
    r.current = cr;
    return () => cr.dispose();
  }, []);

  // Đổi đề / lời giải -> về đầu
  useEffect(() => {
    runId.current++;
    setPlaying(false);
    r.current?.setState(initial);
    stopAt.current = moves.length;
    setIdx(0);
    if (autoPlay && moves.length) {
      const t = setTimeout(() => setPlaying(true), 500);
      return () => clearTimeout(t);
    }
  }, [initial, moves, autoPlay, setIdx]);

  const seek = useCallback(
    (i: number) => {
      runId.current++;
      setPlaying(false);
      const k = Math.max(0, Math.min(moves.length, i));
      r.current?.setState(applyMoves(initial, moves.slice(0, k)));
      setIdx(k);
    },
    [initial, moves, setIdx],
  );

  const step = useCallback(
    async (dir: 1 | -1) => {
      const cr = r.current;
      if (!cr) return;
      const i = idx.current;
      if (dir === 1 && i < moves.length) {
        setIdx(i + 1);
        await cr.animateMove(moves[i], SPEEDS[speed].ms);
      } else if (dir === -1 && i > 0) {
        setIdx(i - 1);
        await cr.animateMove(invertAlg([moves[i - 1]])[0], SPEEDS[speed].ms);
      }
    },
    [moves, speed, setIdx],
  );

  // Vòng phát
  useEffect(() => {
    if (!playing) return;
    const my = ++runId.current;
    (async () => {
      while (runId.current === my && idx.current < Math.min(stopAt.current, moves.length)) {
        await step(1);
        await new Promise((res) => setTimeout(res, SPEEDS[speed].ms * 0.15));
      }
      if (runId.current === my) {
        setPlaying(false);
        stopAt.current = moves.length;
      }
    })();
  }, [playing, step, moves.length, speed]);

  useImperativeHandle(ref, () => ({
    seek,
    playRange(start, end) {
      seek(start);
      stopAt.current = end;
      setTimeout(() => setPlaying(true), 120);
    },
  }), [seek]);

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return;
      if (e.key === 'ArrowRight') { runId.current++; setPlaying(false); step(1); }
      else if (e.key === 'ArrowLeft') { runId.current++; setPlaying(false); step(-1); }
      else if (e.key === ' ') { e.preventDefault(); stopAt.current = moves.length; setPlaying((p) => !p); }
      else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard, step, moves.length]);

  const togglePlay = () => {
    if (playing) { runId.current++; setPlaying(false); return; }
    if (idx.current >= moves.length) seek(0);
    stopAt.current = moves.length;
    setTimeout(() => setPlaying(true), idx.current >= moves.length ? 150 : 0);
  };

  const markOf = (i: number) => marks?.findIndex((m) => i >= m.start && i < m.end) ?? -1;

  return (
    <div className={`player ${compact ? 'compact' : ''}`}>
      <div className="cube-holder" ref={holder}>
        <button className="icon-btn view-reset" title="Đặt lại góc nhìn" onClick={() => r.current?.resetView()}>⟲</button>
      </div>
      <div className="controls">
        <button onClick={() => seek(0)} title="Về đầu" disabled={!moves.length}>⏮</button>
        <button onClick={() => { runId.current++; setPlaying(false); step(-1); }} title="Lùi 1 bước (←)" disabled={index === 0}>◀</button>
        <button className="primary play" onClick={togglePlay} disabled={!moves.length} title="Phát / dừng (Space)">
          {playing ? '⏸' : '▶'}
        </button>
        <button onClick={() => { runId.current++; setPlaying(false); step(1); }} title="Tiến 1 bước (→)" disabled={index >= moves.length}>▶▶</button>
        <button onClick={() => seek(moves.length)} title="Về cuối" disabled={!moves.length}>⏭</button>
        <select value={speed} onChange={(e) => setSpeed(+e.target.value)} title="Tốc độ">
          {SPEEDS.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
        </select>
        <span className="counter">{index}/{moves.length}</span>
      </div>
      {!compact && moves.length > 0 && (
        <div className="move-strip">
          {moves.map((m, i) => (
            <button
              key={i}
              className={`mv ${i < index ? 'done' : ''} ${i === index ? 'cur' : ''} seg${markOf(i) % 6}`}
              onClick={() => seek(i + 1)}
            >
              {formatMove(m)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
