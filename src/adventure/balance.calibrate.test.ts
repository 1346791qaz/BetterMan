// @ts-nocheck -- dev-only harness (node APIs)
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { ZONES } from './data';
import { SUB_DIFF } from './difficulty';
import { clearRate, PARTIES } from './sim';

/**
 * Finds each sub-area's difficulty so a balanced party at the sub-area's top level, with typical gear,
 * clears about TARGET of runs on auto. Writes src/adventure/difficulty.ts.
 * CAL=1 npx vitest run balance.calibrate
 */
const TARGET = Number(process.env.TARGET ?? 0.75);
// The first sub-areas are gentler: new players arrive there with no gear and whatever jobs they picked.
const targetFor = (zi: number, si: number) => (zi === 0 && si === 0 ? 0.92 : zi === 0 && si === 1 ? 0.85 : TARGET);
it.runIf(process.env.CAL)('calibrate', () => {
  const out: Record<string, number> = {};
  for (let zi = 0; zi < ZONES.length; zi++) for (let si = 0; si < 5; si++) {
    const key = ZONES[zi].subs[si].key;
    let lo = 0.3, hi = 3;
    for (let it = 0; it < 9; it++) {
      const mid = (lo + hi) / 2;
      SUB_DIFF[key] = mid;
      const r = 0.4 * clearRate(PARTIES['T/H/D'], 0, 0.5, zi, si, 40) + 0.3 * clearRate(PARTIES['D/D/H'], 0, 0.5, zi, si, 40) + 0.3 * clearRate(PARTIES['T/D/D'], 0, 0.5, zi, si, 40);
      if (r > targetFor(zi, si)) lo = mid; else hi = mid;
    }
    out[key] = Math.round(((lo + hi) / 2) * 100) / 100;
    SUB_DIFF[key] = out[key];
  }
  const body = Object.entries(out).map(([k, v]) => `  '${k}': ${v},`).join('\n');
  writeFileSync('src/adventure/difficulty.ts', `/** Per-sub-area difficulty, calibrated by simulation (see balance.calibrate.test.ts). Multiplies enemy HP (and ATK by its square root). */\nexport const SUB_DIFF: Record<string, number> = {\n${body}\n};\n`);
}, 1800000);
