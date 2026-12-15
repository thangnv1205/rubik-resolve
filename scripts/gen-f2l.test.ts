// Công cụ sinh thuật toán F2L cho các trường hợp còn thiếu (chạy tay, không nằm trong test thường).
import { writeFileSync } from 'fs';
import { applyMoves, applyPerm, algPerm, CUBIES, formatAlg, invertAlg, parseAlg, simplify, type CubeState, type Move } from '../src/cube/cube';
import { F2L } from '../src/solver/algs';
import { SOLVED_SOLVE_VIEW as S, slotSolved, crossSolved, solvedSlotCount } from '../src/solver/cfop';

const YELLOW = S[4];
const project = (s: CubeState) => {
  const a = s.split('');
  for (const c of CUBIES) if (c.stickers.some((i) => s[i] === YELLOW)) for (const i of c.stickers) a[i] = '.';
  return a.join('');
};
const MOVES: Move[] = 'R U F'.split(' ').flatMap((b) => [1, 2, 3].map((a) => ({ base: b, amount: a as 1 | 2 | 3 })));
const PERMS = MOVES.map((m) => algPerm([m]));

function expand(start: string, depth: number): Map<string, Move[]> {
  const seen = new Map<string, Move[]>([[start, []]]);
  let frontier = [start];
  for (let d = 0; d < depth; d++) {
    const next: string[] = [];
    for (const s of frontier) {
      const path = seen.get(s)!;
      const last = path[path.length - 1];
      MOVES.forEach((m, k) => {
        if (last && last.base === m.base) return;
        const n = applyPerm(s, PERMS[k]);
        if (!seen.has(n)) { seen.set(n, [...path, m]); next.push(n); }
      });
    }
    frontier = next;
  }
  return seen;
}

const goalSide = expand(project(S), 6);

function search(c: CubeState): Move[] | null {
  const fwd = expand(project(c), 6);
  let best: Move[] | null = null;
  for (const [st, p] of fwd) {
    const q = goalSide.get(st);
    if (!q) continue;
    const sol = simplify([...p, ...invertAlg(q)]);
    // ưu tiên ít bước, rồi ít F
    const score = (m: Move[]) => m.length * 10 + m.filter((x) => x.base === 'F').length;
    if (!best || score(sol) < score(best)) best = sol;
  }
  return best;
}

it('gen', () => {
  const gens = ['U', "U'", "R U R'", "R U' R'", "R U2 R'", "F' U F", "F' U' F", "F' U2 F"].map((g) => parseAlg(g));
  const T = new Set([S[31], S[22], S[13]]);
  const key = (s: CubeState) => CUBIES.filter((q) => q.stickers.length > 1 && q.stickers.every((i) => T.has(s[i])) && new Set(q.stickers.map((i) => s[i])).size === q.stickers.length).map((q) => q.stickers.map((i) => i + s[i]).join()).join('|');
  const seen = new Map<string, CubeState>([[key(S), S]]);
  const queue = [S];
  while (queue.length) {
    const s = queue.shift()!;
    for (const g of gens) { const n = applyMoves(s, g); const k = key(n); if (!seen.has(k)) { seen.set(k, n); queue.push(n); } }
  }
  const algs = F2L.map((a) => algPerm(a.alg));
  const aufs = ['', 'U', "U'", 'U2'].map((a) => algPerm(a));
  const covered = (s: CubeState) => slotSolved(s, 0) || aufs.some((a) => algs.some((p) => slotSolved(applyPerm(applyPerm(s, a), p), 0)));
  const out: string[] = [];
  const auf4 = ['', 'U', "U'", 'U2'];
  const currentBest = (s: CubeState) => {
    let b = Infinity;
    for (const a of auf4) for (const alg of F2L) {
      if (slotSolved(applyMoves(applyMoves(s, a), alg.alg), 0)) b = Math.min(b, parseAlg(`${a} ${alg.alg}`).length);
    }
    return b;
  };
  if (process.env.F2L_OPTIMIZE) {
    const better: string[] = [];
    for (const s of seen.values()) {
      if (slotSolved(s, 0)) continue;
      const sol = search(s);
      if (!sol) continue;
      // bỏ AUF ở đầu: bộ giải tự thử AUF
      let k = 0;
      while (k < sol.length && sol[k].base === 'U') k++;
      const core = sol.slice(k);
      if (core.length + (k ? 1 : 0) < currentBest(s)) better.push(formatAlg(core));
    }
    const uniq = [...new Set(better)];
    writeFileSync('scripts/f2l-optimal.txt', uniq.join('\n') + '\n');
    console.log(`Tìm được ${uniq.length} thuật toán ngắn hơn`);
    return;
  }
  for (const s of seen.values()) {
    if (covered(s)) continue;
    const sol = search(s);
    if (!sol) { out.push('KHÔNG TÌM ĐƯỢC'); continue; }
    const res = applyMoves(s, sol);
    if (!crossSolved(res) || solvedSlotCount(res) !== 4) throw new Error('sai');
    algs.push(algPerm(sol));
    out.push(formatAlg(sol));
  }
  writeFileSync('scripts/f2l-missing.txt', out.join('\n') + '\n');
  console.log(out.length ? `Đã ghi ${out.length} thuật toán vào scripts/f2l-missing.txt` : 'Bộ F2L đã phủ đủ mọi trường hợp.');
}, 600_000);
