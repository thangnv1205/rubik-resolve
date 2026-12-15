import { useMemo } from 'react';
import { parseAlg, type CubeState } from '../cube/cube';
import { SOLVED_SOLVE_VIEW } from '../solver/cfop';
import { CubePlayer } from './CubePlayer';

export interface Demo {
  title: string;
  initial: CubeState;
  alg: string;
  note?: string;
}

/** Khung 3D bên cạnh để xem hoạt ảnh thuật toán. */
export function DemoPanel({ demo }: { demo: Demo | null }) {
  const moves = useMemo(() => (demo ? parseAlg(demo.alg) : []), [demo]);
  return (
    <aside className="demo-panel card">
      <div className="demo-title">{demo ? demo.title : 'Chọn một thuật toán để xem'}</div>
      {demo && <code className="demo-alg">{demo.alg}</code>}
      <CubePlayer initial={demo?.initial ?? SOLVED_SOLVE_VIEW} moves={moves} autoPlay compact />
      {demo?.note && <p className="muted small">{demo.note}</p>}
      <p className="muted small">Kéo để xoay góc nhìn. Khi giải: vàng ở trên, trắng ở dưới.</p>
    </aside>
  );
}
