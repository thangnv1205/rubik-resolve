/**
 * Dữ liệu PLL reference từ pll.json — 21 cases. Score tính lazy.
 */

import PLL_RAW from '../data/pll.json';
import { scoreAndSort } from './scores';

export interface PLLCase {
  id: string;
  name: string;
  subset: string;
  algs: { alg: string; score: number }[];
}

const _raw = PLL_RAW.map((c) => ({ id: c.id, name: c.name, subset: c.subset, algs: c.algs.map((a) => a.alg) }));
let _computed: PLLCase[] | null = null;

export function getPLLCases(): PLLCase[] {
  if (!_computed) {
    _computed = _raw.map((c) => ({ ...c, algs: scoreAndSort(c.algs) }));
  }
  return _computed;
}
