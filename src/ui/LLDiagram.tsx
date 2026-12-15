import { CUBIES, STICKERS, centerOf, type CubeState } from '../cube/cube';
import { COLORS } from './CubeRenderer';

/** Ô của tầng trên (y = 1). */
const TOP_STICKERS = STICKERS.filter((s) => s.pos[1] === 1);
const TOP_PIECES = CUBIES.filter((c) => c.pos[1] === 1 && c.stickers.length > 1);
const C = 24; // cỡ ô
const px = (v: number) => 50 + v * C;

/** Với mỗi miếng tầng trên: vị trí hiện tại -> vị trí đích (theo màu mặt bên). */
function arrows(state: CubeState): [number, number, number, number][] {
  const faceOfColor = new Map<string, number[]>();
  for (const f of [1, 2, 4, 5]) faceOfColor.set(centerOf(state, f), STICKERS[f * 9 + 4].normal);
  const out: [number, number, number, number][] = [];
  for (const p of TOP_PIECES) {
    const sides = p.stickers.filter((i) => STICKERS[i].normal[1] === 0);
    const home = [0, 0];
    let ok = true;
    for (const i of sides) {
      const n = faceOfColor.get(state[i]);
      if (!n) { ok = false; break; }
      home[0] += n[0];
      home[1] += n[2];
    }
    if (!ok) continue;
    const [x, z] = [p.pos[0], p.pos[2]];
    if (home[0] !== x || home[1] !== z) out.push([x, z, home[0], home[1]]);
  }
  return out;
}

interface Props {
  state: CubeState;
  mode: 'oll' | 'pll';
  size?: number;
}

export function LLDiagram({ state, mode, size = 96 }: Props) {
  const top = centerOf(state, 0);
  const color = (i: number) => {
    if (mode === 'oll') return state[i] === top ? COLORS[top] : '#3a3f46';
    return COLORS[state[i]] ?? COLORS['.'];
  };
  const arr = mode === 'pll' ? arrows(state) : [];
  return (
    <svg className="ll-diagram" width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <defs>
        <marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#111" />
        </marker>
      </defs>
      <rect x={13} y={13} width={74} height={74} rx={4} fill="#111" />
      {TOP_STICKERS.map((s) => {
        const [x, , z] = s.pos;
        const [nx, ny, nz] = s.normal;
        if (ny === 1) {
          return <rect key={s.index} x={px(x) - 11} y={px(z) - 11} width={22} height={22} rx={2.5} fill={color(s.index)} />;
        }
        const cx = px(x) + nx * 18;
        const cy = px(z) + nz * 18;
        const w = nx ? 7 : 22;
        const h = nz ? 7 : 22;
        return <rect key={s.index} x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={2} fill={color(s.index)} />;
      })}
      {arr.map(([x1, z1, x2, z2], k) => {
        const [a, b, c, d] = [px(x1), px(z1), px(x2), px(z2)];
        const len = Math.hypot(c - a, d - b);
        const sh = 7 / len;
        return (
          <line
            key={k}
            x1={a + (c - a) * sh} y1={b + (d - b) * sh} x2={c - (c - a) * sh} y2={d - (d - b) * sh}
            stroke="#111" strokeWidth={2.4} markerEnd="url(#ah)"
          />
        );
      })}
    </svg>
  );
}
