import { writeFileSync } from 'fs';
import { applyMoves, invertAlg, parseAlg } from '../src/cube/cube';
import { SOLVED_SOLVE_VIEW as S } from '../src/solver/cfop';
import { OLL_FULL, PLL_FULL } from '../src/solver/algs';
import oll from '../src/data/oll.json';
import pll from '../src/data/pll.json';
const aufs = ['', 'U', "U'", 'U2'];
const LL = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 36, 37, 38, 45, 46, 47];
const caseOf = (a: string) => applyMoves(S, invertAlg(parseAlg(a)));
const ollKey = (a: string) => aufs.map((u) => { const s = applyMoves(caseOf(a), u); return LL.map((i) => (s[i] === s[4] ? 1 : 0)).join(''); }).sort()[0];
const pllKey = (a: string) => { const r: string[] = []; for (const p of aufs) for (const q of aufs) r.push(applyMoves(applyMoves(applyMoves(S, p), invertAlg(parseAlg(a))), q)); return r.sort()[0]; };
it('names', () => {
  const out: string[] = [];
  const ok = new Map(oll.map((c) => [ollKey(c.algs[0].alg), c.name]));
  for (const a of OLL_FULL) { const t = ok.get(ollKey(a.alg)); if (t !== a.id.replace('-', ' ')) out.push(`OLL lệch: mình ${a.id} = nguồn ${t}`); }
  const pk = new Map(pll.map((c) => [pllKey(c.algs[0].alg), c.name]));
  for (const a of PLL_FULL) { const t = pk.get(pllKey(a.alg)); if (!t || !t.startsWith(a.id.slice(4) + ' ')) out.push(`PLL lệch: mình ${a.id} = nguồn ${t}`); }
  writeFileSync('/private/tmp/claude-501/s/104258809454/scratchpad/names.txt', out.join('\n') || 'KHỚP HẾT');
});
