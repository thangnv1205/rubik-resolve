import { SOLVED, applyMoves, isSolved, parseAlg, invertAlg, formatAlg, simplify } from './cube';

describe('cube moves', () => {
  it('mỗi bước xoay 4 lần trở về ban đầu', () => {
    for (const b of 'URFDLBMESxyzurfdlb') {
      expect(applyMoves(SOLVED, `${b} ${b} ${b} ${b}`)).toBe(SOLVED);
      expect(applyMoves(SOLVED, `${b} ${b}'`)).toBe(SOLVED);
      expect(applyMoves(SOLVED, `${b}2 ${b}2`)).toBe(SOLVED);
    }
  });
  it('R đưa màu mặt F lên mặt U (cột phải)', () => {
    const s = applyMoves(SOLVED, 'R');
    expect([s[2], s[5], s[8]].join('')).toBe('FFF');
    expect([s[0], s[1], s[3]].join('')).toBe('UUU');
  });
  it('U đưa màu mặt F sang mặt L', () => {
    const s = applyMoves(SOLVED, 'U');
    expect(s.slice(36, 39)).toBe('FFF');
  });
  it('sexy move có bậc 6, Sune có bậc 6', () => {
    expect(applyMoves(SOLVED, "R U R' U' ".repeat(6))).toBe(SOLVED);
    expect(applyMoves(SOLVED, "R U R' U' ".repeat(3))).not.toBe(SOLVED);
    expect(applyMoves(SOLVED, "R U R' U R U2 R' ".repeat(6))).toBe(SOLVED);
  });
  it('bước wide và tầng giữa nhất quán', () => {
    expect(applyMoves(SOLVED, "r")).toBe(applyMoves(SOLVED, "R M'"));
    expect(applyMoves(SOLVED, "x")).toBe(applyMoves(SOLVED, "R M' L'"));
    expect(applyMoves(SOLVED, "y")).toBe(applyMoves(SOLVED, "U E' D'"));
    expect(applyMoves(SOLVED, "z")).toBe(applyMoves(SOLVED, "F S B'"));
    expect(applyMoves(SOLVED, "Rw")).toBe(applyMoves(SOLVED, "r"));
  });
  it('đảo thuật toán', () => {
    const a = parseAlg("R U R' F2 D' x M2 r'");
    expect(isSolved(applyMoves(applyMoves(SOLVED, a), invertAlg(a)))).toBe(true);
    expect(formatAlg(simplify(parseAlg("R R U U' F F F")))).toBe("R2 F'");
  });
});
