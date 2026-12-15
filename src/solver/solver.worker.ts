import { solveCFOP, type SolveOptions } from './cfop';

self.onmessage = (e: MessageEvent<{ id: number; state: string; opts: SolveOptions }>) => {
  const { id, state, opts } = e.data;
  try {
    self.postMessage({ id, ok: true, sol: solveCFOP(state, opts) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: (err as Error).message });
  }
};
