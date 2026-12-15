import {
  type CubeState,
  type Move,
  type Vec,
  SOLVED,
  STICKERS,
  EDGES,
  algPerm,
  formatAlg,
  applyMoves,
  applyPerm,
  centerOf,
  cubieAt,
  cubieSolved,
  isSolved,
  moveCount,
  movePerm,
  parseAlg,
  simplify,
  stickerAt,
  translateUnderRotation,
  stickerSolved,
} from '../cube/cube';
import { COLOR_NAMES } from '../cube/validate';
import { F2L, OLL_CORNERS, OLL_EDGES, OLL_FULL, PLL_CORNERS, PLL_EDGES, PLL_FULL, type Alg } from './algs';

/** Khối giải xong ở hướng cầm khi giải: vàng trên, trắng dưới, xanh lá trước. */
export const SOLVED_SOLVE_VIEW = applyMoves(SOLVED, 'z2');

// ---------------- Truy vấn trạng thái ----------------

const D_EDGE_POS: Vec[] = [[0, -1, 1], [1, -1, 0], [0, -1, -1], [-1, -1, 0]];
export const SLOTS: { name: string; corner: Vec; edge: Vec }[] = [
  { name: 'FR', corner: [1, -1, 1], edge: [1, 0, 1] },
  { name: 'FL', corner: [-1, -1, 1], edge: [-1, 0, 1] },
  { name: 'BL', corner: [-1, -1, -1], edge: [-1, 0, -1] },
  { name: 'BR', corner: [1, -1, -1], edge: [1, 0, -1] },
];

const D_EDGES = D_EDGE_POS.map(cubieAt);
const SLOT_CUBIES = SLOTS.map((s) => [cubieAt(s.corner), cubieAt(s.edge)]);
const U_STICKERS = Array.from({ length: 9 }, (_, i) => i);
/** Các ô của tầng trên (U + hàng trên 4 mặt bên). */
const LL_CORNER_STICKERS = STICKERS.filter(
  (s) => s.pos[1] === 1 && s.pos[0] !== 0 && s.pos[2] !== 0,
).map((s) => s.index);

export const crossSolved = (s: CubeState) => D_EDGES.every((c) => cubieSolved(s, c));
export const slotSolved = (s: CubeState, k: number) => SLOT_CUBIES[k].every((c) => cubieSolved(s, c));
export const solvedSlotCount = (s: CubeState) => [0, 1, 2, 3].filter((k) => slotSolved(s, k)).length;
export const f2lSolved = (s: CubeState) => crossSolved(s) && solvedSlotCount(s) === 4;
const uColor = (s: CubeState) => centerOf(s, 0);
export const edgesOriented = (s: CubeState) => f2lSolved(s) && [1, 3, 5, 7].every((i) => s[i] === uColor(s));
export const ollSolved = (s: CubeState) => f2lSolved(s) && U_STICKERS.every((i) => s[i] === uColor(s));

const AUFS = ['', 'U', "U'", 'U2'].map((a) => parseAlg(a));
const solvedUpToAUF = (s: CubeState) => AUFS.some((a) => isSolved(applyMoves(s, a)));
const cornersSolvedUpToAUF = (s: CubeState) =>
  ollSolved(s) && AUFS.some((a) => {
    const t = applyMoves(s, a);
    return LL_CORNER_STICKERS.every((i) => stickerSolved(t, i));
  });

// ---------------- Kết quả ----------------

export type Stage = 'inspect' | 'cross' | 'f2l' | 'oll' | 'pll' | 'auf';

export interface SolveStep {
  stage: Stage;
  title: string;
  detail: string;
  moves: Move[];
  /** Thuật toán đã dùng (nếu có). */
  alg?: Alg;
  /** Phần xoay U trước thuật toán (AUF) — để giải thích. */
  preAuf?: string;
  /** Trạng thái trước bước này. */
  before: CubeState;
  skipped?: boolean;
}

export interface Solution {
  steps: SolveStep[];
  moves: Move[];
  moveCount: number;
}

/**
 * - beginner: OLL 2-look + PLL 2-look (16 thuật toán)
 * - intermediate: OLL 2-look + PLL đầy đủ (10 + 21)
 * - full: OLL đầy đủ + PLL đầy đủ (57 + 21) — CFOP hoàn chỉnh
 */
export type Level = 'beginner' | 'intermediate' | 'full';

export interface SolveOptions {
  level: Level;
}

// ---------------- Định hướng ----------------

const ROTATION_CANDIDATES = (() => {
  const a = ['', 'x', 'x2', "x'", 'z', "z'"];
  const b = ['', 'y', "y'", 'y2'];
  const out: string[] = [];
  for (const p of a) for (const q of b) out.push(`${p} ${q}`.trim());
  out.push('z2');
  return out.sort((m, n) => parseAlg(m).length - parseAlg(n).length);
})();

function chooseOrientation(state: CubeState): Move[] {
  // Trắng xuống dưới, ưu tiên xanh lá ra trước (như sơ đồ thuật toán)
  let fallback: Move[] | null = null;
  for (const r of ROTATION_CANDIDATES) {
    const t = applyMoves(state, r);
    if (centerOf(t, 3) !== 'U') continue;
    if (centerOf(t, 2) === 'F') return parseAlg(r);
    fallback ??= parseAlg(r);
  }
  return fallback ?? [];
}

// ---------------- Cross (bảng khoảng cách chính xác) ----------------

const FACE_MOVES = 'R U F L D B'.split(' ').flatMap((b) => [1, 3, 2].map((a) => ({ base: b, amount: a as 1 | 2 | 3 })));
const EDGE_STICKERS = EDGES.flatMap((e) => e.stickers);
const EDGE_STICKER_ID = new Map(EDGE_STICKERS.map((s, i) => [s, i]));
/** dest[m][i]: ô i đi tới đâu sau bước m (chỉ cho ô cạnh, đánh số 0..23). */
const CROSS_DEST = FACE_MOVES.map((m) => {
  const p = movePerm(m);
  const d = new Int8Array(24);
  for (let j = 0; j < 54; j++) {
    const id = EDGE_STICKER_ID.get(p[j]);
    if (id !== undefined) d[id] = EDGE_STICKER_ID.get(j)!;
  }
  return d;
});
const CROSS_GOAL = D_EDGE_POS.map((p) => EDGE_STICKER_ID.get(stickerAt(p, [0, -1, 0]))!);
const encode = (e: number[]) => ((e[0] * 24 + e[1]) * 24 + e[2]) * 24 + e[3];

let crossTable: Uint8Array | null = null;
function getCrossTable(): Uint8Array {
  if (crossTable) return crossTable;
  const t = new Uint8Array(24 ** 4).fill(255);
  const queue = new Int32Array(24 ** 4);
  let head = 0;
  let tail = 0;
  const g = encode(CROSS_GOAL);
  t[g] = 0;
  queue[tail++] = g;
  const e = [0, 0, 0, 0];
  while (head < tail) {
    const code = queue[head++];
    e[3] = code % 24; e[2] = Math.floor(code / 24) % 24; e[1] = Math.floor(code / 576) % 24; e[0] = Math.floor(code / 13824);
    const d = t[code];
    for (const dest of CROSS_DEST) {
      const n = encode([dest[e[0]], dest[e[1]], dest[e[2]], dest[e[3]]]);
      if (t[n] === 255) {
        t[n] = d + 1;
        queue[tail++] = n;
      }
    }
  }
  crossTable = t;
  return t;
}

/** Vị trí (0..23) ô màu-đáy của 4 cạnh cross, theo thứ tự đích D-F, D-R, D-B, D-L. */
function crossTrack(state: CubeState): number[] {
  const down = centerOf(state, 3);
  const targets = D_EDGE_POS.map((p) => {
    const side = STICKERS[cubieAt(p).stickers.find((i) => STICKERS[i].normal[1] === 0)!];
    return centerOf(state, side.face);
  });
  return targets.map((color) => {
    for (const e of EDGES) {
      const [a, b] = e.stickers;
      if (state[a] === down && state[b] === color) return EDGE_STICKER_ID.get(a)!;
      if (state[b] === down && state[a] === color) return EDGE_STICKER_ID.get(b)!;
    }
    throw new Error('Không tìm thấy cạnh cross');
  });
}

export function solveCross(state: CubeState): Move[] {
  const t = getCrossTable();
  let e = crossTrack(state);
  const out: Move[] = [];
  let dist = t[encode(e)];
  while (dist > 0) {
    let advanced = false;
    for (let k = 0; k < FACE_MOVES.length; k++) {
      if (out.length && out[out.length - 1].base === FACE_MOVES[k].base) continue;
      const n = e.map((x) => CROSS_DEST[k][x]);
      if (t[encode(n)] === dist - 1) {
        out.push(FACE_MOVES[k]);
        e = n;
        dist--;
        advanced = true;
        break;
      }
    }
    if (!advanced) throw new Error('Cross: không tìm được bước');
  }
  return out;
}

// ---------------- F2L (thử mọi trường hợp bằng mô phỏng) ----------------

const Y_ROTS = ['', 'y', "y'", 'y2'];
/** Xoay cả khối tốn thời gian nhìn lại — tính như ~1,5 bước để bộ giải ưu tiên không xoay. */
const ROTATION_COST = 1.5;
const AUF_NAMES = ['', 'U', "U'", 'U2'];
/** Phạt nhẹ các bước khó bấm nhanh (B, D) khi chèn ô phía sau mà không xoay khối. */
const awkward = (moves: Move[]) => moves.filter((m) => m.base === 'B').length * 0.6 + moves.filter((m) => m.base === 'D').length * 0.4;

/** Mọi ứng viên (xoay y + AUF + thuật toán, hoặc bản dịch không xoay) gộp sẵn thành một hoán vị. */
const F2L_CANDIDATES = Y_ROTS.flatMap((rot) =>
  AUF_NAMES.flatMap((auf) =>
    F2L.flatMap((alg) => {
      const base = parseAlg(`${auf} ${alg.alg}`);
      const withRot = simplify([...parseAlg(rot), ...base]);
      const out = [{ rot, auf, alg, moves: withRot, perm: algPerm(withRot), cost: moveCount(withRot) + (rot ? ROTATION_COST : 0), translated: false }];
      if (rot) {
        // cùng thao tác nhưng thực hiện ở ô khác, không xoay khối (kết thúc ở hướng cầm hiện tại)
        const tr = simplify(translateUnderRotation(base, rot));
        out.push({ rot: '', auf, alg, moves: tr, perm: algPerm(tr), cost: moveCount(tr) + awkward(tr), translated: true });
      }
      return out;
    }),
  ),
);
const EXTRACTIONS = ["R U R'", "R U' R'", "R U2 R'"];

interface Candidate {
  translated?: boolean;
  moves: Move[];
  rot: string;
  auf: string;
  alg: Alg;
  cost: number;
  result: CubeState;
}

function bestInsertion(state: CubeState, prefixCost = 0): Candidate | null {
  const before = solvedSlotCount(state);
  let best: Candidate | null = null;
  for (const c of F2L_CANDIDATES) {
    const cost = prefixCost + c.cost;
    if (best && cost >= best.cost) continue;
    const res = applyPerm(state, c.perm);
    if (!crossSolved(res) || solvedSlotCount(res) <= before) continue;
    best = { moves: c.moves, rot: c.rot, auf: c.auf, alg: c.alg, cost, result: res, translated: c.translated };
  }
  return best;
}

// ---------- Lập kế hoạch F2L: thử mọi thứ tự ghép cặp ----------

const centerIdx = (i: number) => Math.floor(i / 9) * 9 + 4;
const CROSS_IDX = D_EDGES.flatMap((c) => c.stickers);
const SLOT_IDX = SLOT_CUBIES.map((cs) => cs.flatMap((c) => c.stickers));
const SLOT_EDGE_IDX = SLOT_CUBIES.map((cs) => cs[1].stickers);

/** Mã các cặp đã xong sau khi áp hoán vị p (null nếu phá cross). Không dựng cả trạng thái. */
function solvedPairsAfter(state: CubeState, p: ArrayLike<number>): string | null {
  for (const i of CROSS_IDX) if (state[p[i]] !== state[p[centerIdx(i)]]) return null;
  const ids: string[] = [];
  for (let k = 0; k < 4; k++) {
    if (SLOT_IDX[k].every((i) => state[p[i]] === state[p[centerIdx(i)]])) {
      ids.push(SLOT_EDGE_IDX[k].map((i) => state[p[i]]).sort().join(''));
    }
  }
  return ids.sort().join(',');
}

const IDENTITY_IDX = Array.from({ length: 54 }, (_, i) => i);
/** Mỗi cặp giữ bao nhiêu cách chèn tốt nhất để duyệt tiếp (2 = cân bằng tốc độ / chất lượng). */
const PLAN_KEEP = 2;

interface Plan { cost: number; seq: Candidate[] }

function planF2L(state: CubeState, memo = new Map<string, Plan | null>()): Plan | null {
  const hit = memo.get(state);
  if (hit !== undefined) return hit;
  const cur = solvedPairsAfter(state, IDENTITY_IDX);
  const curIds = cur ? cur.split(',').filter(Boolean) : [];
  if (cur === null) return null;
  if (curIds.length === 4) return { cost: 0, seq: [] };
  // ứng viên tốt nhất theo từng "tập cặp đã xong" mới
  const groups = new Map<string, (typeof F2L_CANDIDATES)[number][]>();
  for (const c of F2L_CANDIDATES) {
    const sig = solvedPairsAfter(state, c.perm);
    if (sig === null) continue;
    const ids = sig.split(',').filter(Boolean);
    if (ids.length <= curIds.length || !curIds.every((x) => ids.includes(x))) continue;
    const g = groups.get(sig) ?? [];
    g.push(c);
    g.sort((a, b) => a.cost - b.cost);
    if (g.length > PLAN_KEEP) g.pop();
    groups.set(sig, g);
  }
  let best: Plan | null = null;
  for (const g of groups.values()) {
    for (const c of g) {
      const res = applyPerm(state, c.perm);
      const sub = planF2L(res, memo);
      if (!sub) continue;
      const total = c.cost + sub.cost;
      if (!best || total < best.cost) {
        best = {
          cost: total,
          seq: [{ moves: c.moves, rot: c.rot, auf: c.auf, alg: c.alg, cost: c.cost, result: res, translated: c.translated }, ...sub.seq],
        };
      }
    }
  }
  memo.set(state, best);
  return best;
}

const pairName = (s: CubeState, slot: number) => {
  const edge = cubieAt(SLOTS[slot].edge);
  return edge.stickers.map((i) => COLOR_NAMES[centerOf(s, STICKERS[i].face)]).join('–');
};

function newlySolvedSlot(before: CubeState, after: CubeState, rot: string): number {
  // so sánh trong cùng hướng cầm (sau khi đã xoay rot)
  const b = applyMoves(before, rot);
  for (let k = 0; k < 4; k++) if (slotSolved(after, k) && !slotSolved(b, k)) return k;
  return 0;
}

function solveF2L(state: CubeState, steps: SolveStep[]): CubeState {
  let pairNo = solvedSlotCount(state);
  for (let guard = 0; guard < 16 && solvedSlotCount(state) < 4; guard++) {
    // Ưu tiên: kế hoạch tối ưu trên mọi thứ tự cặp. Nếu có miếng kẹt (không chèn thẳng được) thì làm 1 bước tham lam rồi lập lại kế hoạch.
    const plan = planF2L(state);
    if (plan) {
      for (const c of plan.seq) {
        const slot = newlySolvedSlot(state, c.result, c.rot);
        pairNo++;
        steps.push({
          stage: 'f2l',
          title: `F2L cặp ${pairNo}: ${pairName(c.result, slot)}`,
          detail: describeF2L(c),
          moves: c.moves,
          alg: c.alg,
          preAuf: c.auf,
          before: state,
        });
        state = c.result;
      }
      break;
    }
    const direct = bestInsertion(state);
    let viaExtract: { ex: Move[]; ins: Candidate; cost: number } | null = null;
    // Nếu không chèn trực tiếp được, hoặc để so sánh: thử đưa miếng ra khỏi ô sai trước
    if (!direct || direct.cost > 9) {
      const n = solvedSlotCount(state);
      for (const rot of Y_ROTS) {
        for (const ex of EXTRACTIONS) {
          const exMoves = parseAlg(`${rot} ${ex}`);
          const s2 = applyMoves(state, exMoves);
          if (!crossSolved(s2) || solvedSlotCount(s2) < n) continue;
          const ins = bestInsertion(s2, moveCount(exMoves) + (rot ? ROTATION_COST : 0));
          if (ins && (!viaExtract || ins.cost < viaExtract.cost)) viaExtract = { ex: exMoves, ins, cost: ins.cost };
        }
      }
    }
    if (direct && (!viaExtract || direct.cost <= viaExtract.cost)) {
      const slot = newlySolvedSlot(state, direct.result, direct.rot);
      pairNo++;
      steps.push({
        stage: 'f2l',
        title: `F2L cặp ${pairNo}: ${pairName(direct.result, slot)}`,
        detail: describeF2L(direct),
        moves: direct.moves,
        alg: direct.alg,
        preAuf: direct.auf,
        before: state,
      });
      state = direct.result;
    } else if (viaExtract) {
      steps.push({
        stage: 'f2l',
        title: `F2L: lấy miếng ra khỏi ô sai`,
        detail:
          'Góc hoặc cạnh của cặp đang kẹt trong một ô khác. Kéo nó lên tầng trên bằng một nhát R U R\' (không phá các cặp đã xong).',
        moves: viaExtract.ex,
        before: state,
      });
      state = applyMoves(state, viaExtract.ex);
      const ins = bestInsertion(state)!;
      const slot = newlySolvedSlot(state, ins.result, ins.rot);
      pairNo++;
      steps.push({
        stage: 'f2l',
        title: `F2L cặp ${pairNo}: ${pairName(ins.result, slot)}`,
        detail: describeF2L(ins),
        moves: ins.moves,
        alg: ins.alg,
        preAuf: ins.auf,
        before: state,
      });
      state = ins.result;
    } else {
      // Cả góc và cạnh đều kẹt ở hai ô sai: kéo một miếng ra trước, vòng sau sẽ xử lý tiếp
      const rot = Y_ROTS.find((r) => {
        const t = applyMoves(state, r);
        return !slotSolved(t, 0) && SLOT_CUBIES[0].some((c) => c.stickers.every((i) => t[i] !== uColor(t)));
      });
      if (rot === undefined) throw new Error('F2L: không tìm được cách chèn');
      const ex = parseAlg(`${rot} R U R'`);
      steps.push({
        stage: 'f2l',
        title: 'F2L: lấy miếng ra khỏi ô sai',
        detail: 'Cả góc và cạnh của cặp đều kẹt ở ô khác. Kéo một miếng lên tầng trên trước.',
        moves: ex,
        before: state,
      });
      state = applyMoves(state, ex);
    }
  }
  if (!f2lSolved(state)) throw new Error('F2L chưa xong');
  return state;
}

function describeF2L(c: Candidate): string {
  const parts: string[] = [];
  if (c.rot) parts.push(`Xoay cả khối ${c.rot} để đưa ô cần chèn về phía trước-phải.`);
  if (c.auf) parts.push(`Xoay U (${c.auf}) để đặt hai miếng vào đúng vị trí của trường hợp.`);
  if (c.translated) {
    parts.push(`Trường hợp "${c.alg.name}" (${c.alg.alg}) nhưng thực hiện ngay ở ô này, không xoay khối — các bước được viết lại cho ô đó: ${formatAlg(c.moves)}.`);
  } else {
    parts.push(`Trường hợp "${c.alg.name}": ${c.alg.alg}.`);
  }
  if (c.alg.hint) parts.push(c.alg.hint);
  return parts.join(' ');
}

// ---------------- Tầng cuối ----------------

const PERM_CACHE = new Map<string, ReturnType<typeof algPerm>>();
function cachedPerm(moves: Move[]) {
  const k = moves.map((m) => m.base + m.amount).join(' ');
  let p = PERM_CACHE.get(k);
  if (!p) PERM_CACHE.set(k, (p = algPerm(moves)));
  return p;
}

function solveLLStage(
  state: CubeState,
  algs: Alg[],
  goal: (s: CubeState) => boolean,
): { moves: Move[]; alg: Alg; auf: string; result: CubeState } | null {
  let best: { moves: Move[]; alg: Alg; auf: string; result: CubeState; cost: number } | null = null;
  for (let ai = 0; ai < AUFS.length; ai++) {
    for (const alg of algs) {
      const moves = simplify([...AUFS[ai], ...parseAlg(alg.alg)]);
      const cost = moveCount(moves) + (alg.hidden ? 0.5 : 0);
      if (best && cost >= best.cost) continue;
      const res = applyPerm(state, cachedPerm(moves));
      if (!goal(res)) continue;
      best = { moves, alg, auf: AUF_NAMES[ai], result: res, cost };
    }
  }
  return best;
}

function llStep(
  state: CubeState,
  steps: SolveStep[],
  stage: Stage,
  title: string,
  algs: Alg[],
  goal: (s: CubeState) => boolean,
): CubeState {
  if (goal(state)) {
    steps.push({ stage, title, detail: 'Bỏ qua (skip) — đã đạt sẵn! 🎉', moves: [], before: state, skipped: true });
    return state;
  }
  const r = solveLLStage(state, algs, goal);
  if (!r) throw new Error(`${title}: không tìm được thuật toán`);
  const parts: string[] = [];
  if (r.auf) parts.push(`Xoay U (${r.auf}) để đặt đúng góc nhìn.`);
  parts.push(`Dùng "${r.alg.name}": ${r.alg.alg}.`);
  if (r.alg.hint) parts.push(r.alg.hint);
  steps.push({ stage, title, detail: parts.join(' '), moves: r.moves, alg: r.alg, preAuf: r.auf, before: state });
  return r.result;
}

// ---------------- Toàn bộ ----------------

export function solveCFOP(input: CubeState, opts: SolveOptions = { level: 'beginner' }): Solution {
  const steps: SolveStep[] = [];
  let state = input;

  const orient = chooseOrientation(state);
  if (orient.length) {
    steps.push({
      stage: 'inspect',
      title: 'Cầm khối',
      detail: 'Xoay cả khối để tâm trắng nằm dưới, tâm vàng nằm trên (và tâm xanh lá ra trước).',
      moves: orient,
      before: state,
    });
    state = applyMoves(state, orient);
  }

  const cross = solveCross(state);
  steps.push({
    stage: 'cross',
    title: 'Cross (dấu cộng trắng)',
    detail:
      cross.length === 0
        ? 'Cross đã có sẵn!'
        : `Đưa 4 cạnh trắng xuống mặt dưới, mỗi cạnh khớp màu với tâm bên cạnh. Lời giải ngắn nhất: ${cross.length} bước. Hãy lên kế hoạch toàn bộ cross trong 15 giây quan sát.`,
    moves: cross,
    before: state,
    skipped: cross.length === 0,
  });
  state = applyMoves(state, cross);

  state = solveF2L(state, steps);

  if (opts.level === 'full') {
    state = llStep(state, steps, 'oll', 'OLL', OLL_FULL, ollSolved);
  } else {
    state = llStep(state, steps, 'oll', 'OLL 1: định hướng cạnh vàng', OLL_EDGES, edgesOriented);
    state = llStep(state, steps, 'oll', 'OLL 2: định hướng góc vàng', OLL_CORNERS, ollSolved);
  }

  if (opts.level !== 'beginner') {
    state = llStep(state, steps, 'pll', 'PLL', PLL_FULL, solvedUpToAUF);
  } else {
    state = llStep(state, steps, 'pll', 'PLL 1: hoán vị góc', PLL_CORNERS, cornersSolvedUpToAUF);
    state = llStep(state, steps, 'pll', 'PLL 2: hoán vị cạnh', PLL_EDGES, solvedUpToAUF);
  }

  const auf = AUFS.find((a) => isSolved(applyMoves(state, a)));
  if (!auf) throw new Error('Không giải được tầng cuối');
  if (auf.length) {
    steps.push({ stage: 'auf', title: 'Căn tầng trên (AUF)', detail: 'Xoay mặt trên cho khớp màu — xong!', moves: auf, before: state });
    state = applyMoves(state, auf);
  }
  if (!isSolved(state)) throw new Error('Lời giải sai — vui lòng báo lỗi');

  const moves = steps.flatMap((s) => s.moves);
  return { steps, moves, moveCount: moveCount(moves) };
}
