import type { CubeState } from '../cube/cube';
import type { Solution, SolveOptions } from './cfop';

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, { resolve: (s: Solution) => void; reject: (e: Error) => void }>();

/** Giải trong Web Worker để giao diện không bị đơ (bộ lập kế hoạch F2L có thể mất vài trăm ms). */
export function solveAsync(state: CubeState, opts: SolveOptions): Promise<Solution> {
  if (!worker) {
    worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.ok) p.resolve(e.data.sol);
      else p.reject(new Error(e.data.error));
    };
  }
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ id, state, opts });
  });
}
