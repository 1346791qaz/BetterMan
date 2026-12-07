// @ts-nocheck -- dev-only harness (node APIs)
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { ZONES } from './data';
import { SIZE_DIFF, SUB_DIFF } from './difficulty';
import { clearRate, PARTIES } from './sim';

/**
 * Finds each sub-area's difficulty so a balanced party of 4 at the sub-area's top level, with typical gear,
 * clears about TARGET of runs on auto. Then finds how much weaker enemies get for parties of 1-3 so they clear
 * about as often. Writes src/adventure/difficulty.ts.
 * CAL=1 npx vitest run balance.calibrate
 */
const TARGET = Number(process.env.TARGET ?? 0.75);
// The first sub-areas are gentler: new players arrive there with no gear and whatever jobs they picked.
const targetFor = (zi: number, si: number) => (zi === 0 && si === 0 ? 0.92 : zi === 0 && si === 1 ? 0.85 : TARGET);
const FULL: [string, number][] = [['T/H/D/D', 0.4], ['T/T/H/D', 0.3], ['D/D/D/H', 0.3]];
const SMALL: Record<number, [string, number][]> = { 3: [['T/H/D', 0.5], ['D/D/H', 0.25], ['T/D/D', 0.25]], 2: [['T/H', 0.5], ['D/H', 0.5]], 1: [['T', 0.5], ['D', 0.5]] };
const mix = (ps: [string, number][], zi: number, si: number, runs: number) => ps.reduce((a, [p, w]) => a + w * clearRate(PARTIES[p], 0, 0.5, zi, si, runs), 0);
const SAMPLE: [number, number][] = [[0, 2], [1, 1], [2, 3], [3, 2], [4, 1], [4, 4]];

it.runIf(process.env.CAL)('calibrate', () => {
  const out: Record<string, number> = {};
  if (!process.env.SIZE_ONLY) for (let zi = 0; zi < ZONES.length; zi++) for (let si = 0; si < 5; si++) {
    const key = ZONES[zi].subs[si].key;
    let lo = 0.3, hi = 4;
    for (let it = 0; it < 9; it++) {
      const mid = (lo + hi) / 2;
      SUB_DIFF[key] = mid;
      if (mix(FULL, zi, si, 40) > targetFor(zi, si)) lo = mid; else hi = mid;
    }
    out[key] = Math.round(((lo + hi) / 2) * 100) / 100;
    SUB_DIFF[key] = out[key];
  } else Object.assign(out, SUB_DIFF);
  // Party size: one factor per size, matched on a spread of sub-areas.
  const size: Record<number, number> = { 4: 1 };
  for (const n of [3, 2, 1]) {
    let lo = 0.05, hi = 1.2;
    for (let it = 0; it < 9; it++) {
      const mid = (lo + hi) / 2;
      SIZE_DIFF[n] = mid;
      const r = SAMPLE.reduce((a, [zi, si]) => a + mix(SMALL[n], zi, si, 30) - targetFor(zi, si), 0) / SAMPLE.length;
      if (r > 0) lo = mid; else hi = mid;
    }
    size[n] = Math.round(((lo + hi) / 2) * 100) / 100;
    SIZE_DIFF[n] = size[n];
  }
  const body = Object.entries(out).map(([k, v]) => `  '${k}': ${v},`).join('\n');
  writeFileSync('src/adventure/difficulty.ts', `/** Per-sub-area difficulty, calibrated by simulation (see balance.calibrate.test.ts). Multiplies enemy HP (and ATK by its square root). */\nexport const SUB_DIFF: Record<string, number> = {\n${body}\n};\n\n/** Enemy strength by party size (1-4), calibrated so smaller parties clear about as often as a full one. */\nexport const SIZE_DIFF: Record<number, number> = { 1: ${size[1]}, 2: ${size[2]}, 3: ${size[3]}, 4: 1 };\n`);
  console.log(JSON.stringify({ size }));
}, 3600000);
