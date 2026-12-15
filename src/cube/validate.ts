import { CORNERS, EDGES, STICKERS, FACES, centerOf, type CubeState, type Cubie } from './cube';

const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Sắp ô của góc: ô hướng U/D trước, hai ô còn lại theo chiều kim đồng hồ khi nhìn từ ngoài vào. */
function orderedCorner(c: Cubie): number[] {
  const ud = c.stickers.find((i) => STICKERS[i].normal[1] !== 0)!;
  const rest = c.stickers.filter((i) => i !== ud);
  const n = (i: number) => STICKERS[i].normal;
  // (n0 x n1) · n2 > 0 là ngược chiều kim đồng hồ nhìn từ ngoài; đổi chỗ để thống nhất
  return dot(cross(n(ud), n(rest[0])), n(rest[1])) > 0 ? [ud, rest[1], rest[0]] : [ud, rest[0], rest[1]];
}

/** Sắp ô của cạnh: ô "chính" (hướng U/D, hoặc F/B với cạnh tầng giữa) trước. */
function orderedEdge(c: Cubie): number[] {
  const primary =
    c.stickers.find((i) => STICKERS[i].normal[1] !== 0) ?? c.stickers.find((i) => STICKERS[i].normal[2] !== 0)!;
  return [primary, c.stickers.find((i) => i !== primary)!];
}

export const ORDERED_CORNERS = CORNERS.map(orderedCorner);
export const ORDERED_EDGES = EDGES.map(orderedEdge);

const faceOf = (i: number) => Math.floor(i / 9);

function parity(perm: number[]): number {
  let p = 0;
  const seen = new Array(perm.length).fill(false);
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue;
    let len = 0;
    for (let j = i; !seen[j]; j = perm[j]) {
      seen[j] = true;
      len++;
    }
    p += len - 1;
  }
  return p % 2;
}

export interface Validation {
  ok: boolean;
  errors: string[];
}

export function validateState(state: CubeState): Validation {
  const errors: string[] = [];
  if (state.length !== 54) return { ok: false, errors: ['Trạng thái phải có đúng 54 ô.'] };

  const counts = new Map<string, number>();
  for (const ch of state) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const f of FACES) {
    const n = counts.get(f) ?? 0;
    if (n !== 9) errors.push(`Màu ${COLOR_NAMES[f]} có ${n} ô (cần đúng 9).`);
  }
  const centers = [0, 1, 2, 3, 4, 5].map((f) => centerOf(state, f));
  if (new Set(centers).size !== 6) errors.push('6 ô tâm phải có 6 màu khác nhau.');
  if (errors.length) return { ok: false, errors };

  // Màu tham chiếu cho từng vị trí = màu tâm của mặt chứa ô đó
  const ref = (i: number) => centerOf(state, faceOf(i));

  const cornerPerm: number[] = [];
  let twist = 0;
  ORDERED_CORNERS.forEach((slot) => {
    const colors = slot.map((i) => state[i]).join('');
    let found = -1;
    let rot = 0;
    ORDERED_CORNERS.forEach((home, h) => {
      const want = home.map(ref).join('');
      for (let r = 0; r < 3; r++) {
        if (colors.slice(r) + colors.slice(0, r) === want) {
          found = h;
          rot = r;
        }
      }
    });
    if (found < 0) errors.push(`Góc có màu ${colorList(colors)} không tồn tại (có thể tô nhầm).`);
    cornerPerm.push(found);
    twist += rot;
  });

  const edgePerm: number[] = [];
  let flip = 0;
  ORDERED_EDGES.forEach((slot) => {
    const colors = slot.map((i) => state[i]).join('');
    let found = -1;
    let f = 0;
    ORDERED_EDGES.forEach((home, h) => {
      const want = home.map(ref).join('');
      if (colors === want) { found = h; f = 0; }
      else if (colors[1] + colors[0] === want) { found = h; f = 1; }
    });
    if (found < 0) errors.push(`Cạnh có màu ${colorList(colors)} không tồn tại (có thể tô nhầm).`);
    edgePerm.push(found);
    flip += f;
  });
  if (errors.length) return { ok: false, errors };

  if (new Set(cornerPerm).size !== 8) errors.push('Có góc bị lặp lại — kiểm tra lại màu các góc.');
  if (new Set(edgePerm).size !== 12) errors.push('Có cạnh bị lặp lại — kiểm tra lại màu các cạnh.');
  if (errors.length) return { ok: false, errors };

  if (twist % 3 !== 0) errors.push('Có một góc bị xoay lệch (khối đã bị tháo/xoay góc) — không thể giải.');
  if (flip % 2 !== 0) errors.push('Có một cạnh bị lật ngược (khối đã bị tháo ra lắp lại) — không thể giải.');
  if (parity(cornerPerm) !== parity(edgePerm)) errors.push('Lỗi chẵn lẻ: có hai miếng bị tráo chỗ — không thể giải.');
  return { ok: errors.length === 0, errors };
}

export const COLOR_NAMES: Record<string, string> = {
  U: 'trắng',
  R: 'đỏ',
  F: 'xanh lá',
  D: 'vàng',
  L: 'cam',
  B: 'xanh dương',
};

const colorList = (s: string) => [...s].map((c) => COLOR_NAMES[c] ?? c).join('-');
