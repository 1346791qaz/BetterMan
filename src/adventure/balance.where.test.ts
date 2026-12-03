// @ts-nocheck -- dev-only harness
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { PARTIES, simRun } from './sim';
import { ZONES } from './data';
it.runIf(process.env.WHERE)('where runs end', () => {
  const out = [];
  for (const p of ['T/H/D', 'D/D/H', 'T/D/D']) {
    const hist = [0, 0, 0, 0, 0, 0, 0];
    for (let zi = 0; zi < 5; zi++) for (let si = 0; si < 5; si++) for (let seed = 1; seed <= 20; seed++) hist[simRun(PARTIES[p], ZONES[zi].subs[si].hi, 0.5, zi, si, seed * 7 + zi * 1000 + si * 100)]++;
    out.push(`${p}: lost at fight 1-5: ${hist.slice(0, 5).join(' ')} | boss: ${hist[5]} | cleared: ${hist[6]}`);
  }
  writeFileSync(process.env.BAL_OUT, out.join('\n'));
}, 600000);
