import { writeFileSync } from 'fs';
import { algSpeed } from '../src/solver/algSpeed';
import { F2L, OLL_FULL, PLL_FULL, OLL_EDGES, OLL_CORNERS } from '../src/solver/algs';
it('mcc', () => {
  const out: string[] = [];
  for (const a of ["R U R' U'", "R U R'", "F' U' F", "R' F R F'", "M2 U M2 U2 M2 U M2", "y R U R'"]) out.push(`${a} => ${algSpeed(a)}`);
  for (const a of [...F2L, ...OLL_EDGES, ...OLL_CORNERS, ...OLL_FULL, ...PLL_FULL]) {
    try { algSpeed(a.alg); } catch (e) { out.push(`LỖI ${a.id} ${a.alg}: ${(e as Error).message}`); }
  }
  writeFileSync('/private/tmp/claude-501/s/104258809454/scratchpad/mcc.txt', out.join('\n'));
});
