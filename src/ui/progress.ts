/**
 * Progress tracking — thống kê tiến trình luyện tập.
 * Dữ liệu lấy từ localStorage: rubik.results (timer), rubik.trainer.ok/fail (trainer).
 */

export interface Result {
  ms: number;
  scramble: string;
  at: number;
  penalty?: '+2' | 'DNF';
}

export const value = (r: Result) => (r.penalty === 'DNF' ? Infinity : r.ms + (r.penalty === '+2' ? 2000 : 0));

export function fmt(ms: number): string {
  if (!isFinite(ms)) return 'DNF';
  const s = ms / 1000;
  if (s < 60) return s.toFixed(2);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(2).padStart(5, '0')}`;
}

/** Ngày dạng YYYY-MM-DD (giờ local). */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Gom kết quả theo ngày, trả về 7 ngày gần nhất. */
export function dailyStats(results: Result[]): { day: string; count: number; best: number; ao5: number | null }[] {
  const byDay = new Map<string, Result[]>();
  for (const r of results) {
    const k = dayKey(r.at);
    const arr = byDay.get(k) ?? [];
    arr.push(r);
    byDay.set(k, arr);
  }
  const days = [...byDay.keys()].sort().slice(-7);
  return days.map((day) => {
    const rs = byDay.get(day)!.sort((a, b) => a.at - b.at);
    const valid = rs.map(value).filter((v) => isFinite(v));
    const best = valid.length ? Math.min(...valid) : Infinity;
    // ao5 của ngày
    let ao5: number | null = null;
    if (rs.length >= 5) {
      const v = rs.slice(0, 5).map(value).sort((a, b) => a - b);
      const mid = v.slice(1, -1);
      if (mid.every((x) => isFinite(x))) ao5 = mid.reduce((a, b) => a + b, 0) / mid.length;
    }
    return { day, count: rs.length, best, ao5 };
  });
}

/** Thống kê trainer: tổng đúng/sai theo stage. */
export function trainerStats(ok: Record<string, number>, fail: Record<string, number>) {
  const totalOk = Object.values(ok).reduce((a, b) => a + b, 0);
  const totalFail = Object.values(fail).reduce((a, b) => a + b, 0);
  const total = totalOk + totalFail;
  return {
    totalOk,
    totalFail,
    total,
    pct: total > 0 ? Math.round((totalOk / total) * 100) : null,
  };
}

/** Trung bình kiểu WCA: bỏ tốt nhất và tệ nhất. */
export function avgOf(results: Result[], n: number): number | null {
  if (results.length < n) return null;
  const v = results.map(value).sort((a, b) => a - b);
  const mid = v.slice(1, -1);
  if (mid.some((x) => !isFinite(x))) return Infinity;
  return mid.reduce((a, b) => a + b, 0) / mid.length;
}
