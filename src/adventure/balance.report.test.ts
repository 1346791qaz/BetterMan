// @ts-nocheck -- dev-only harness (node APIs)
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { ZONES } from './data';
import { clearRate, PARTIES } from './sim';

// Run with: BAL=1 npx vitest run balance.report
it.runIf(process.env.BAL)('balance report', () => {
  const rows: string[] = [];
  const cases: [string, number, number][] = process.env.QUICK ? [['T/H/D', 0, 0.5], ['D/D/H', 0, 0.5], ['T/D/D', 0, 0.5], ['T/T/H', 0, 0.5], ['D/D/D', 0, 0.5]] : [['T/H/D', 0, 0.5], ['D/D/H', 0, 0.5], ['T/D/D', 0, 0.5], ['D/D/D', 0, 0.5], ['T/T/H', 0, 0.5], ['T/H/D', -2, 0.5], ['T/H/D', 3, 0.5], ['T/H/D', 0, 0.2], ['T/H/D', 0, 0.85]];
  rows.push(['case'.padEnd(16), ...ZONES.flatMap((z, zi) => z.subs.map((s) => `${zi + 1}.${s.index + 1}`))].join(' '));
  for (const [p, off, f] of cases) {
    const line = [`${p} ${off >= 0 ? '+' : ''}${off} g${f}`.padEnd(16)];
    for (let zi = 0; zi < ZONES.length; zi++) for (let si = 0; si < 5; si++) line.push(String(Math.round(clearRate(PARTIES[p], off, f, zi, si, Number(process.env.RUNS ?? 30)) * 100)).padStart(3));
    rows.push(line.join(' '));
  }
  writeFileSync(process.env.BAL_OUT ?? '/tmp/bal.txt', rows.join('\n'));
}, 600000);
