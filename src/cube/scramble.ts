import { formatAlg, type Move } from './cube';

const AXIS: Record<string, number> = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 };

/** Xáo trộn ngẫu nhiên kiểu WCA: không lặp mặt, không 3 bước cùng trục liên tiếp. */
export function randomScramble(length = 20, rand: () => number = Math.random): Move[] {
  const out: Move[] = [];
  const faces = Object.keys(AXIS);
  while (out.length < length) {
    const f = faces[Math.floor(rand() * 6)];
    const a = out[out.length - 1];
    const b = out[out.length - 2];
    if (a && a.base === f) continue;
    if (a && b && AXIS[a.base] === AXIS[f] && AXIS[b.base] === AXIS[f]) continue;
    out.push({ base: f, amount: (1 + Math.floor(rand() * 3)) as 1 | 2 | 3 });
  }
  return out;
}

export const randomScrambleText = (length = 20) => formatAlg(randomScramble(length));

/** PRNG có seed (cho test lặp lại được). */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
