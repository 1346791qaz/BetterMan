import { jobLevel, rng } from '../game/core';
import { MATERIALS } from '../game/data';
import { bonuses, fortuneUpgradeChance } from '../game/engine';
import type { GameState } from '../game/types';
import { ZONES } from './data';

export type Quality = 'perfect' | 'good' | 'miss';
export const SWINGS = 3;

/** Materials gatherable in a zone: two commons, one uncommon, and that band's rare. */
export function gatherTable(zoneKey: string) {
  const band = ZONES.findIndex((z) => z.key === zoneKey) + 1;
  const mats = MATERIALS.filter((m) => m.band === band);
  return { common: [mats[0].key, mats[1].key], uncommon: mats[2].key, rare: mats[5].key };
}

export const topLevel = (s: GameState) => Math.max(1, ...s.jobs.map((j) => jobLevel(j.exp).level));
export const zoneOpenForGathering = (s: GameState, zoneKey: string) => {
  const z = ZONES.find((x) => x.key === zoneKey);
  return !!z && topLevel(s) >= z.band[0];
};

/** Spend a Gathering Token and begin three swings. */
export function startGather(s: GameState, zoneKey: string) {
  if (s.gathering || s.hero.tokens.gather < 1 || !zoneOpenForGathering(s, zoneKey)) return false;
  s.hero.tokens.gather--;
  s.gathering = { zone: zoneKey, swings: SWINGS, found: {} };
  return true;
}

/** Resolve one swing; materials are banked immediately so nothing is lost if the app closes. */
export function swing(s: GameState, quality: Quality, seed: number): Record<string, number> {
  const g = s.gathering;
  if (!g || g.swings <= 0) return {};
  const r = rng(seed);
  const t = gatherTable(g.zone);
  const luck = fortuneUpgradeChance(bonuses(s).fortune);
  const got: Record<string, number> = {};
  const add = (k: string, n: number) => { got[k] = (got[k] ?? 0) + n; };
  if (quality === 'perfect') {
    add(r.pick(t.common), 2);
    if (r.chance(0.3 + luck)) add(t.uncommon, 1);
    if (r.chance(0.04 + luck / 2)) add(t.rare, 1);
  } else if (quality === 'good') {
    add(r.pick(t.common), 1);
    if (r.chance(0.12 + luck)) add(t.uncommon, 1);
    if (r.chance(0.01 + luck / 4)) add(t.rare, 1);
  } else if (r.chance(0.5)) add(r.pick(t.common), 1);
  for (const [k, n] of Object.entries(got)) {
    s.materials[k] = (s.materials[k] ?? 0) + n;
    g.found[k] = (g.found[k] ?? 0) + n;
  }
  g.swings--;
  return got;
}

/** Close the session; returns everything found for the summary. */
export function endGather(s: GameState) {
  const found = s.gathering?.found ?? {};
  const zone = ZONES.find((z) => z.key === s.gathering?.zone);
  if (s.gathering) {
    const n = Object.values(found).reduce((a, b) => a + b, 0);
    s.journal.unshift({ at: Date.now(), kind: 'gather', text: `Gathered ${n} material${n === 1 ? '' : 's'} in ${zone?.name ?? 'the wilds'}.` });
  }
  s.gathering = undefined;
  return found;
}

/** Timing: how close the shrinking ring was to the target ring (1 = exact). */
export function judge(ringScale: number): Quality {
  const d = Math.abs(ringScale - 1);
  if (d <= 0.1) return 'perfect';
  if (d <= 0.25) return 'good';
  return 'miss';
}
