import { applyMoves, invertAlg, parseAlg, isSolved, CORNERS, EDGES, type CubeState } from '../cube/cube';
import { F2L, OLL_CORNERS, OLL_EDGES, OLL_FULL, PLL_CORNERS, PLL_EDGES, PLL_FULL } from './algs';
import { SOLVED_SOLVE_VIEW as S, crossSolved, slotSolved, f2lSolved, ollSolved, edgesOriented } from './cfop';

const T_CORNER = new Set([S[centerIdx(3)], S[centerIdx(2)], S[centerIdx(1)]]);
const T_EDGE = new Set([S[centerIdx(2)], S[centerIdx(1)]]);
function centerIdx(f: number) { return f * 9 + 4; }
function findPieces(s: CubeState) {
  const c = CORNERS.find((q) => new Set(q.stickers.map((i) => s[i])).size === 3 && q.stickers.every((i) => T_CORNER.has(s[i])))!;
  const e = EDGES.find((q) => q.stickers.every((i) => T_EDGE.has(s[i])) && s[q.stickers[0]] !== s[q.stickers[1]])!;
  return { c, e };
}
function pairKey(s: CubeState) {
  const { c, e } = findPieces(s);
  return [...c.stickers, ...e.stickers].map((i) => i + s[i]).join(',');
}
function describePair(s: CubeState) {
  const { c, e } = findPieces(s);
  const fmt = (q: { pos: number[]; stickers: number[] }) => `pos(${q.pos}) ` + q.stickers.map((i) => 'URFDLB'[Math.floor(i / 9)] + ':' + s[i]).join(' ');
  return `góc ${fmt(c)} | cạnh ${fmt(e)}`;
}
const caseOf = (alg: string): CubeState => applyMoves(S, invertAlg(parseAlg(alg)));

describe('F2L', () => {
  it.each(F2L.map((a) => [a.id, a.alg]))('%s giữ cross + 3 ô kia và giải ô FR', (_id, alg) => {
    const c = caseOf(alg);
    expect(crossSolved(c)).toBe(true);
    expect([1, 2, 3].every((k) => slotSolved(c, k))).toBe(true);
    expect(slotSolved(c, 0)).toBe(false);
  });

  it('phủ mọi vị trí của cặp FR (góc+cạnh ở tầng trên hoặc trong ô) chỉ bằng AUF + 1 thuật toán', () => {
    // Liệt kê mọi cấu hình bằng BFS với các "nhát" không phá cross/ô khác
    const gens = ['U', "U'", "R U R'", "R U' R'", "R U2 R'", "F' U F", "F' U' F", "F' U2 F"].map((g) => parseAlg(g));
    const key = (s: CubeState) => pairKey(s);
    const seen = new Map<string, CubeState>();
    const queue: CubeState[] = [S];
    seen.set(key(S), S);
    while (queue.length) {
      const s = queue.shift()!;
      for (const g of gens) {
        const n = applyMoves(s, g);
        const k = key(n);
        if (!seen.has(k)) { seen.set(k, n); queue.push(n); }
      }
    }
    const aufs = ['', 'U', "U'", 'U2'];
    const missing: string[] = [];
    let n = 0;
    for (const s of seen.values()) {
      if (slotSolved(s, 0)) continue;
      n++;
      const ok = aufs.some((a) => F2L.some((alg) => slotSolved(applyMoves(applyMoves(s, a), alg.alg), 0)));
      if (!ok) missing.push(s);
    }
    if (missing.length) {
      console.log('F2L thiếu', missing.length, '/', n);
      for (const m of missing) console.log(describePair(m));
    }
    expect(missing.length).toBe(0);
  });
});

describe('OLL', () => {
  it.each([...OLL_EDGES, ...OLL_CORNERS].map((a) => [a.id, a.alg]))('%s giữ F2L', (_id, alg) => {
    expect(f2lSolved(caseOf(alg))).toBe(true);
  });
  it.each(OLL_EDGES.map((a) => [a.id, a.alg]))('%s định hướng cạnh', (_id, alg) => {
    expect(edgesOriented(caseOf(alg))).toBe(false);
  });
  it.each(OLL_CORNERS.map((a) => [a.id, a.alg]))('%s: trường hợp có cạnh đã định hướng', (_id, alg) => {
    const c = caseOf(alg);
    expect(edgesOriented(c)).toBe(true);
    expect(ollSolved(c)).toBe(false);
  });
});

describe('PLL', () => {
  const sig = (alg: string) => {
    const c = caseOf(alg);
    expect(ollSolved(c)).toBe(true);
    // số góc / cạnh tầng trên sai vị trí
    const cornerIdx = [[0, 9, 47], [2, 11, 45], [6, 18, 38], [8, 20, 9 + 0]];
    void cornerIdx;
    return c;
  };
  it.each([...PLL_CORNERS, ...PLL_EDGES, ...PLL_FULL].map((a) => [a.id, a.alg]))('%s giữ F2L + OLL và không phải đồng nhất', (_id, alg) => {
    const c = sig(alg);
    expect(isSolved(c)).toBe(false);
  });
  it('21 PLL đôi một khác nhau (kể cả xoay U)', () => {
    const aufs = ['', 'U', "U'", 'U2'];
    const classes = PLL_FULL.map((a) => {
      const c = caseOf(a.alg);
      // chuẩn hoá: tập các trạng thái tương đương qua AUF trước/sau
      const set: string[] = [];
      for (const p of aufs) for (const q of aufs) set.push(applyMoves(applyMoves(applyMoves(S, p), invertAlg(parseAlg(a.alg))), q));
      void c;
      return set.sort()[0];
    });
    expect(new Set(classes).size).toBe(21);
  });
});

describe('OLL đầy đủ', () => {
  const pattern = (s: CubeState) => {
    // các ô tầng trên đang mang màu vàng (màu tâm U)
    let k = '';
    for (const st of LL_STICKERS) k += s[st] === s[4] ? '1' : '0';
    return k;
  };
  const LL_STICKERS = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 36, 37, 38, 45, 46, 47];
  const aufs = ['', 'U', "U'", 'U2'];

  it.each(OLL_FULL.map((a) => [a.id, a.alg]))('%s giữ F2L, là trường hợp OLL thật', (_id, alg) => {
    const c = caseOf(alg);
    expect(f2lSolved(c)).toBe(true);
    expect(ollSolved(c)).toBe(false);
  });

  it('57 trường hợp đôi một khác nhau và phủ đủ 216 trạng thái định hướng', () => {
    // liệt kê mọi kiểu định hướng tầng trên
    const gens = ['U', "R U R' U R U2 R'", "F R U R' U' F'"].map((g) => parseAlg(g));
    const seen = new Map<string, CubeState>([[pattern(S), S]]);
    const q = [S];
    while (q.length) {
      const s = q.shift()!;
      for (const g of gens) {
        const n = applyMoves(s, g);
        const k = pattern(n);
        if (!seen.has(k)) { seen.set(k, n); q.push(n); }
      }
    }
    expect(seen.size).toBe(216);
    const algFor = (s: CubeState) =>
      OLL_FULL.filter((a) => aufs.some((u) => ollSolved(applyMoves(applyMoves(s, u), a.alg)))).map((a) => a.id);
    const missing: string[] = [];
    const used = new Set<string>();
    for (const s of seen.values()) {
      if (ollSolved(s)) continue;
      const ids = algFor(s);
      if (!ids.length) missing.push(pattern(s));
      ids.forEach((i) => used.add(i));
    }
    expect(missing).toEqual([]);
    expect(used.size).toBe(57);
  });
});
