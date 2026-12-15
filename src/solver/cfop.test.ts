import { SOLVED, applyMoves, isSolved } from '../cube/cube';
import { validateState } from '../cube/validate';
import { mulberry32, randomScramble } from '../cube/scramble';
import { solveCFOP } from './cfop';

describe('solveCFOP', () => {
  it('khối đã giải', () => {
    expect(solveCFOP(SOLVED).moveCount).toBe(0);
  });
  for (const level of ['beginner', 'intermediate', 'full'] as const) {
    it(`giải 300 khối ngẫu nhiên (${level})`, () => {
      const rand = mulberry32(level.length * 7);
      let total = 0;
      let max = 0;
      for (let i = 0; i < 300; i++) {
        const s = applyMoves(SOLVED, randomScramble(25, rand));
        expect(validateState(s).ok).toBe(true);
        const sol = solveCFOP(s, { level });
        expect(isSolved(applyMoves(s, sol.moves))).toBe(true);
        total += sol.moveCount;
        max = Math.max(max, sol.moveCount);
      }
      console.log(`${level}: trung bình ${(total / 300).toFixed(1)} bước, tối đa ${max}`);
    }, 120_000);
  }
});

describe('validateState', () => {
  it('phát hiện góc xoay / cạnh lật / chẵn lẻ', () => {
    const s = SOLVED.split('');
    // xoay góc UFR: ô U8, R0(9), F2(20)
    const tw = s.slice(); [tw[8], tw[9], tw[20]] = [tw[20], tw[8], tw[9]];
    expect(validateState(tw.join('')).errors.join()).toMatch(/góc bị xoay/);
    const fl = s.slice(); [fl[7], fl[19]] = [fl[19], fl[7]];
    expect(validateState(fl.join('')).errors.join()).toMatch(/cạnh bị lật/);
    expect(validateState(applyMoves(SOLVED, "x y R U' M2")).ok).toBe(true);
  });
});
