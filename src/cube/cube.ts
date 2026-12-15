/**
 * Mô hình khối Rubik 3x3 dạng 54 ô màu (facelet).
 *
 * Thứ tự mặt: U R F D L B, mỗi mặt 9 ô theo hàng (như sơ đồ trải phẳng chuẩn).
 * Trạng thái là chuỗi 54 ký tự, mỗi ký tự là "màu" ghi bằng tên mặt của nó ở trạng thái
 * giải xong theo hướng WCA: U=trắng, R=đỏ, F=xanh lá, D=vàng, L=cam, B=xanh dương.
 *
 * Mọi bảng hoán vị đều được sinh từ hình học (toạ độ + pháp tuyến của từng ô),
 * nên không có bảng gõ tay dễ sai.
 */

export type Vec = [number, number, number];
export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
export type FaceName = (typeof FACES)[number];
export type CubeState = string;

export const SOLVED: CubeState = FACES.map((f) => f.repeat(9)).join('');

export const FACE_NORMALS: Vec[] = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
  [-1, 0, 0],
  [0, 0, -1],
];

/** Toạ độ ô (hàng r, cột c) của mặt `face`; x sang phải (R), y lên (U), z ra trước (F). */
function facePos(face: number, r: number, c: number): Vec {
  switch (face) {
    case 0: return [c - 1, 1, r - 1];
    case 1: return [1, 1 - r, 1 - c];
    case 2: return [c - 1, 1 - r, 1];
    case 3: return [c - 1, -1, 1 - r];
    case 4: return [-1, 1 - r, c - 1];
    default: return [1 - c, 1 - r, -1];
  }
}

export interface Sticker {
  index: number;
  face: number;
  pos: Vec;
  normal: Vec;
}

export const STICKERS: Sticker[] = [];
for (let f = 0; f < 6; f++) {
  for (let i = 0; i < 9; i++) {
    STICKERS.push({ index: f * 9 + i, face: f, pos: facePos(f, Math.floor(i / 3), i % 3), normal: FACE_NORMALS[f] });
  }
}

const key = (p: Vec, n: Vec) => `${p.join(',')}|${n.join(',')}`;
const STICKER_BY_KEY = new Map(STICKERS.map((s) => [key(s.pos, s.normal), s.index]));

export function stickerAt(pos: Vec, normal: Vec): number {
  const idx = STICKER_BY_KEY.get(key(pos, normal));
  if (idx === undefined) throw new Error(`Không có ô tại ${key(pos, normal)}`);
  return idx;
}

/** Quay vector 90° quanh trục (0=x,1=y,2=z); dir=+1 là ngược chiều kim đồng hồ theo quy tắc bàn tay phải. */
export function rotateVec(v: Vec, axis: number, dir: number): Vec {
  const [x, y, z] = v;
  if (axis === 0) return [x, -dir * z, dir * y];
  if (axis === 1) return [dir * z, y, -dir * x];
  return [-dir * y, dir * x, z];
}

export interface MoveDef {
  axis: number;
  /** Hướng quay của một lượt "thuận" (theo chiều kim đồng hồ khi nhìn vào mặt tương ứng). */
  dir: number;
  layers: number[];
}

const ALL = [-1, 0, 1];
export const MOVE_DEFS: Record<string, MoveDef> = {
  R: { axis: 0, dir: -1, layers: [1] },
  L: { axis: 0, dir: 1, layers: [-1] },
  M: { axis: 0, dir: 1, layers: [0] },
  r: { axis: 0, dir: -1, layers: [0, 1] },
  l: { axis: 0, dir: 1, layers: [-1, 0] },
  x: { axis: 0, dir: -1, layers: ALL },
  U: { axis: 1, dir: -1, layers: [1] },
  D: { axis: 1, dir: 1, layers: [-1] },
  E: { axis: 1, dir: 1, layers: [0] },
  u: { axis: 1, dir: -1, layers: [0, 1] },
  d: { axis: 1, dir: 1, layers: [-1, 0] },
  y: { axis: 1, dir: -1, layers: ALL },
  F: { axis: 2, dir: -1, layers: [1] },
  B: { axis: 2, dir: 1, layers: [-1] },
  S: { axis: 2, dir: -1, layers: [0] },
  f: { axis: 2, dir: -1, layers: [0, 1] },
  b: { axis: 2, dir: 1, layers: [-1, 0] },
  z: { axis: 2, dir: -1, layers: ALL },
};

/** Hoán vị P: trạng thái mới new[j] = old[P[j]]. */
export type Perm = Int8Array;

function quarterPerm(def: MoveDef): Perm {
  const p = new Int8Array(54);
  for (let i = 0; i < 54; i++) p[i] = i;
  for (const s of STICKERS) {
    if (!def.layers.includes(s.pos[def.axis])) continue;
    const j = stickerAt(rotateVec(s.pos, def.axis, def.dir), rotateVec(s.normal, def.axis, def.dir));
    p[j] = s.index;
  }
  return p;
}

function composePerm(a: Perm, b: Perm): Perm {
  // áp a rồi b: new[j] = afterA[b[j]] = old[a[b[j]]]
  const p = new Int8Array(54);
  for (let j = 0; j < 54; j++) p[j] = a[b[j]];
  return p;
}

export interface Move {
  base: string;
  /** 1 = thuận, 2 = hai lượt, 3 = ngược (') */
  amount: 1 | 2 | 3;
}

const PERMS = new Map<string, Perm>();
for (const [base, def] of Object.entries(MOVE_DEFS)) {
  const q = quarterPerm(def);
  const h = composePerm(q, q);
  PERMS.set(base + '1', q);
  PERMS.set(base + '2', h);
  PERMS.set(base + '3', composePerm(h, q));
}

export function movePerm(m: Move): Perm {
  return PERMS.get(m.base + m.amount)!;
}

export function applyMove(state: CubeState, m: Move): CubeState {
  const p = movePerm(m);
  let out = '';
  for (let j = 0; j < 54; j++) out += state[p[j]];
  return out;
}

const IDENTITY: Perm = Int8Array.from({ length: 54 }, (_, i) => i);

/** Gộp cả chuỗi bước thành một hoán vị (để mô phỏng nhanh khi thử hàng nghìn ứng viên). */
export function algPerm(moves: Move[] | string): Perm {
  const list = typeof moves === 'string' ? parseAlg(moves) : moves;
  let p = IDENTITY;
  for (const m of list) p = composePerm(p, movePerm(m));
  return p;
}

export function applyPerm(state: CubeState, p: Perm): CubeState {
  const out = new Array<string>(54);
  for (let j = 0; j < 54; j++) out[j] = state[p[j]];
  return out.join('');
}

export function applyMoves(state: CubeState, moves: Move[] | string): CubeState {
  const list = typeof moves === 'string' ? parseAlg(moves) : moves;
  for (const m of list) state = applyMove(state, m);
  return state;
}

// ---------- Ký hiệu ----------

const TOKEN = /^([URFDLBMESxyzurfdlb])(w?)(\d?)('?)$/;

export function parseAlg(text: string): Move[] {
  const cleaned = text.replace(/[’`]/g, "'").replace(/[()[\]]/g, ' ').trim();
  if (!cleaned) return [];
  const out: Move[] = [];
  for (const tok of cleaned.split(/\s+/)) {
    const m = TOKEN.exec(tok);
    if (!m) throw new Error(`Ký hiệu không hợp lệ: "${tok}"`);
    let base = m[1];
    if (m[2]) {
      if (!'URFDLB'.includes(base)) throw new Error(`Ký hiệu không hợp lệ: "${tok}"`);
      base = base.toLowerCase();
    }
    let amount = (m[3] ? parseInt(m[3], 10) : 1) % 4;
    if (m[4]) amount = (4 - amount) % 4;
    if (amount !== 0) out.push({ base, amount: amount as 1 | 2 | 3 });
  }
  return out;
}

export function formatMove(m: Move): string {
  return m.base + (m.amount === 1 ? '' : m.amount === 2 ? '2' : "'");
}

export function formatAlg(moves: Move[]): string {
  return moves.map(formatMove).join(' ');
}

export function invertAlg(moves: Move[]): Move[] {
  return moves.slice().reverse().map((m) => ({ base: m.base, amount: (4 - m.amount) as 1 | 2 | 3 }));
}

/** Gộp các bước liền kề cùng loại: "U U" -> "U2", "R R'" -> (bỏ). */
export function simplify(moves: Move[]): Move[] {
  const out: Move[] = [];
  for (const m of moves) {
    const last = out[out.length - 1];
    if (last && last.base === m.base) {
      const a = (last.amount + m.amount) % 4;
      out.pop();
      if (a !== 0) out.push({ base: m.base, amount: a as 1 | 2 | 3 });
    } else {
      out.push({ ...m });
    }
  }
  return out;
}

export function isRotation(m: Move): boolean {
  return m.base === 'x' || m.base === 'y' || m.base === 'z';
}

/** Số bước tính theo HTM (xoay cả khối không tính, bước tầng giữa tính 1). */
export function moveCount(moves: Move[]): number {
  return moves.filter((m) => !isRotation(m)).length;
}

// ---------- Truy vấn trạng thái (tương đối theo tâm) ----------

export const centerOf = (state: CubeState, face: number) => state[face * 9 + 4];

/** Ô `i` có đúng màu tâm của mặt chứa nó không. */
export function stickerSolved(state: CubeState, i: number): boolean {
  return state[i] === state[Math.floor(i / 9) * 9 + 4];
}

export function isSolved(state: CubeState): boolean {
  for (let i = 0; i < 54; i++) if (!stickerSolved(state, i)) return false;
  return true;
}

/** Các khối nhỏ (cubie): góc/cạnh/tâm, mỗi cái gồm danh sách chỉ số ô. */
export interface Cubie {
  pos: Vec;
  stickers: number[];
}

export const CUBIES: Cubie[] = (() => {
  const map = new Map<string, Cubie>();
  for (const s of STICKERS) {
    const k = s.pos.join(',');
    if (!map.has(k)) map.set(k, { pos: s.pos, stickers: [] });
    map.get(k)!.stickers.push(s.index);
  }
  return [...map.values()];
})();

export function cubieAt(pos: Vec): Cubie {
  const c = CUBIES.find((q) => q.pos[0] === pos[0] && q.pos[1] === pos[1] && q.pos[2] === pos[2]);
  if (!c) throw new Error('cubie?');
  return c;
}

export const CORNERS = CUBIES.filter((c) => c.stickers.length === 3);
export const EDGES = CUBIES.filter((c) => c.stickers.length === 2);

export function cubieSolved(state: CubeState, c: Cubie): boolean {
  return c.stickers.every((i) => stickerSolved(state, i));
}

/**
 * Viết lại `moves` (thực hiện sau khi xoay khối `rot`) thành các bước KHÔNG cần xoay khối.
 * Vd. translateUnderRotation("R U R'", "y") = "B U B'".
 */
export function translateUnderRotation(moves: Move[], rot: string): Move[] {
  const r = parseAlg(rot);
  const rInv = invertAlg(r);
  const map = new Map<string, string>();
  for (const base of Object.keys(MOVE_DEFS)) {
    const target = applyMoves(applyMoves(applyMoves(SOLVED, r), [{ base, amount: 1 }]), rInv);
    for (const other of Object.keys(MOVE_DEFS)) {
      if (applyMoves(SOLVED, [{ base: other, amount: 1 }]) === target) { map.set(base, other); break; }
    }
  }
  return moves.map((m) => ({ base: map.get(m.base) ?? m.base, amount: m.amount }));
}
