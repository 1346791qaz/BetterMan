// @ts-nocheck -- dev-only harness (node APIs)
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { KNOBS, tune } from './battle';
import { clearRate, PARTIES } from './sim';

// Grid search. TUNE=1 npx vitest run balance.tune
it.runIf(process.env.TUNE)('tune', () => {
  const out: string[] = [];
  const base = { ...KNOBS };
  const subs: [number, number][] = [[0, 1], [0, 4], [1, 2], [2, 2], [2, 4], [3, 2], [4, 2], [4, 4]];
  for (const hp of (process.env.HP ?? '1,1.5,2').split(',').map(Number)) for (const atk of (process.env.ATK ?? '1,1.3,1.6').split(',').map(Number)) {
    tune({ hp: base.hp * hp, atk: base.atk * atk });
    const r = subs.map(([z, s]) => Math.round(clearRate(PARTIES['T/H/D'], 0, 0.5, z, s, 20) * 100));
    out.push(`hp×${hp} atk×${atk}: ${r.join(' ')}  avg ${Math.round(r.reduce((a, b) => a + b) / r.length)}`);
  }
  tune(base);
  writeFileSync(process.env.BAL_OUT ?? '/tmp/tune.txt', out.join('\n'));
}, 600000);
