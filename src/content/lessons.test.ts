import { LESSONS } from './lessons';
import { getAlg } from '../solver/catalog';
import { SOLVED, applyMoves, parseAlg } from '../cube/cube';

it('mọi thuật toán và bước demo trong bài học đều hợp lệ', () => {
  for (const l of LESSONS) for (const b of l.blocks) {
    if (b.type === 'algs') for (const id of b.ids) expect(getAlg(id), id).toBeTruthy();
    if (b.type === 'moves') for (const m of b.moves) expect(parseAlg(m).length).toBe(1);
    if (b.type === 'demo') expect(() => applyMoves(applyMoves(SOLVED, b.setup), b.alg)).not.toThrow();
  }
});
