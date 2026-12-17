/**
 * MCC (Movecount Coefficient) scores — tính lazy, chỉ khi cần.
 * AlgSpeed mô phỏng ngón tay — score càng thấp càng nhanh.
 */

import { algSpeed } from './algSpeed';

const _cache = new Map<string, number>();

/** Lấy MCC score cho một alg string (làm tròn 1 chữ số thập phân). */
export function mccScore(alg: string): number {
  let s = _cache.get(alg);
  if (s === undefined) {
    s = Math.round(algSpeed(alg) * 10) / 10;
    _cache.set(alg, s);
  }
  return s;
}

/** Score và sort một danh sách alg strings theo score tăng dần. */
export function scoreAndSort(algs: string[]): { alg: string; score: number }[] {
  return algs
    .map((alg) => ({ alg, score: mccScore(alg) }))
    .sort((a, b) => a.score - b.score);
}
