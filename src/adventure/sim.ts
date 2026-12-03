import type { Group } from '../game/types';
import { autoChoice, enemyAct, heroAct, makeEnemy, makeHero, newBattle, nextTurn, recover, unit, type Battle, type Unit } from './battle';
import { ZONES } from './data';
import { planRun } from './run';

/**
 * Balance harness: plays whole runs on auto so difficulty can be measured and tuned.
 * "Gear" f is the share of a full gear budget for the level: 0.5 is what normal play tends to give.
 */
let THEMES: Record<Group, string[]> = { hearth: ['guardian', 'vowkeeper', 'guardian'], upkeep: ['wellspring', 'purifier', 'wellspring'], craft: ['verdant', 'woodwright', 'verdant'] };
const STATS: Record<Group, [string, string]> = { hearth: ['Vitality', 'Resolve'], upkeep: ['Mind', 'Spirit'], craft: ['Might', 'Precision'] };

export function gearFor(group: Group, L: number, f: number) {
  const bud = 13.2 * (4 + 1.2 * L) * f;
  const [a, b] = STATS[group];
  return { [a]: bud * 0.6, [b]: bud * 0.3 };
}

/** Swap the themes (and so elements) the simulated parties use. Returns the previous set. */
export function simThemes(t: Record<Group, string[]>) { const old = THEMES; THEMES = t; return old; }

export function simParty(groups: Group[], L: number, f: number): Unit[] {
  const n: Record<string, number> = {};
  return groups.map((g, i) => {
    const theme = THEMES[g][(n[g] = (n[g] ?? -1) + 1)];
    return makeHero({ jobId: `j${i}`, name: `${g}${i}`, group: g, theme, level: L, stats: gearFor(g, L, f) }, i);
  });
}

export function autoplay(b: Battle) {
  let steps = 0;
  while (!b.outcome && steps++ < 3000) {
    const { uid } = nextTurn(b);
    if (!uid) break;
    const u = unit(b, uid);
    if (u.side === 'party') {
      const c = autoChoice(b, uid);
      heroAct(b, uid, c.abilityId, c.target);
    } else enemyAct(b, uid);
  }
}

/** Play one full run (5 fights + boss). Returns how far the party got (6 = cleared). */
export function simRun(groups: Group[], L: number, f: number, zi: number, si: number, seed: number): number {
  const z = ZONES[zi];
  const fights = planRun(z, si, seed);
  const party = simParty(groups, L, f);
  for (let i = 0; i < fights.length; i++) {
    const fi = fights[i];
    const b = newBattle(party, fi.keys.map((k, j) => makeEnemy(k, fi.level, j, !!fi.boss && j === 0, fi.elite === j, fi.diff)), seed * 131 + i);
    autoplay(b);
    if (b.outcome !== 'win') return i;
    party.forEach(recover);
  }
  return fights.length;
}

export function clearRate(groups: Group[], levelOffset: number, f: number, zi: number, si: number, runs = 40): number {
  const sub = ZONES[zi].subs[si];
  const L = Math.max(1, Math.min(50, sub.hi + levelOffset));
  let wins = 0;
  for (let seed = 1; seed <= runs; seed++) if (simRun(groups, L, f, zi, si, seed * 7 + zi * 1000 + si * 100) === 6) wins++;
  return wins / runs;
}

export const PARTIES: Record<string, Group[]> = {
  'T/H/D': ['hearth', 'upkeep', 'craft'],
  'D/D/H': ['craft', 'craft', 'upkeep'],
  'T/D/D': ['hearth', 'craft', 'craft'],
  'D/D/D': ['craft', 'craft', 'craft'],
  'T/T/H': ['hearth', 'hearth', 'upkeep'],
  'T/H': ['hearth', 'upkeep'],
};
