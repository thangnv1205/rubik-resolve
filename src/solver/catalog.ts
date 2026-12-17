import { applyMoves, invertAlg, parseAlg, type CubeState } from '../cube/cube';
import { F2L, OLL_CORNERS, OLL_EDGES, OLL_FULL, PLL_CORNERS, PLL_EDGES, PLL_FULL, type Alg } from './algs';
import { SOLVED_SOLVE_VIEW } from './cfop';
import { mccScore } from './scores';

export type AlgGroup = 'f2l' | 'oll' | 'pll';

export interface AlgEntry extends Alg {
  group: AlgGroup;
  /** MCC finger-trick score (càng thấp càng nhanh) — computed lazily. */
  score: number;
}

const byId = new Map<string, AlgEntry>();
const add = (list: Alg[], group: AlgGroup) =>
  list.forEach((a) => byId.has(a.id) || byId.set(a.id, { ...a, group, score: 0 }));
add(F2L, 'f2l');
add(OLL_EDGES, 'oll');
add(OLL_CORNERS, 'oll');
add(OLL_FULL, 'oll');
add(PLL_CORNERS, 'pll');
add(PLL_EDGES, 'pll');
add(PLL_FULL, 'pll');

function ensureScore(e: AlgEntry) {
  if (e.score === 0) e.score = mccScore(e.alg);
}

export function getAlg(id: string): AlgEntry | undefined {
  const e = byId.get(id);
  if (e) ensureScore(e);
  return e;
}

export function allAlgs(): AlgEntry[] {
  const arr = [...byId.values()];
  arr.forEach(ensureScore);
  return arr;
}

/** Trạng thái "trường hợp" mà thuật toán giải (đảo thuật toán trên khối đã giải). */
export const caseState = (alg: string): CubeState => applyMoves(SOLVED_SOLVE_VIEW, invertAlg(parseAlg(alg)));
