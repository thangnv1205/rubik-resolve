/**
 * Dữ liệu F2L reference từ f2l.json — 41 cases, mỗi case 4 slot.
 * Score tính lazy khi UI render.
 */

import F2L_RAW from '../data/f2l.json';
import { scoreAndSort } from './scores';

export interface SlotAlgs {
  slot: string;
  algs: { alg: string; score: number }[];
}

export interface F2LCase {
  id: string;
  name: string;
  subset: string;
  slots: SlotAlgs[];
  bestAlg: string;
  bestScore: number;
}

const SLOT_LABELS: Record<string, string> = { fr: 'FR', fl: 'FL', bl: 'BL', br: 'BR' };

// Raw data — chưa sort, chưa tính score
const _rawCases = F2L_RAW.map((c) => ({
  id: c.id,
  name: c.name,
  subset: c.subset,
  algs: Object.entries(c.algs).map(([key, algs]) => ({ slot: SLOT_LABELS[key] ?? key, algs })),
}));

let _computed: F2LCase[] | null = null;

/** Getter lazy — chỉ tính lần đầu gọi. */
export function getF2LCases(): F2LCase[] {
  if (!_computed) {
    _computed = _rawCases.map((c) => {
      const slots = c.algs.map((s) => ({ slot: s.slot, algs: scoreAndSort(s.algs) }));
      const all = slots.flatMap((s) => s.algs);
      const best = all.reduce((a, b) => (a.score <= b.score ? a : b), all[0]);
      return { id: c.id, name: c.name, subset: c.subset, slots, bestAlg: best.alg, bestScore: best.score };
    });
  }
  return _computed;
}
