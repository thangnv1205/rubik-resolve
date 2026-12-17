/**
 * Dữ liệu OLL reference từ oll.json — 57 cases. Score tính lazy.
 */

import OLL_RAW from '../data/oll.json';
import { scoreAndSort } from './scores';

export interface OLLCase {
  id: string;
  name: string;
  subset: string;
  algs: { alg: string; score: number }[];
}

const _raw = OLL_RAW.map((c) => ({ id: c.id, name: c.name, subset: c.subset, algs: c.algs.map((a) => a.alg) }));
let _computed: OLLCase[] | null = null;

export function getOLLCases(): OLLCase[] {
  if (!_computed) {
    _computed = _raw.map((c) => ({ ...c, algs: scoreAndSort(c.algs) }));
  }
  return _computed;
}
