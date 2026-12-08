import { jobLevel, rng } from '../game/core';
import { bonuses, fortuneUpgradeChance, today } from '../game/engine';
import { markOrder } from '../game/habits';
import type { GameState } from '../game/types';
import { ZONES } from './data';

/**
 * Gathering: spend a token, pick Mining or Harvesting in a world, then three rounds. Each round shows three
 * nodes that look different but give no hint of what's inside (like the chest game: the pick is a gamble).
 * Pick one, then time the swing. Node quality sets the haul; the swing multiplies it.
 * Charms help: a Prospector's Charm marks the worst node each round, a Diviner's Charm the best.
 */
export type Quality = 'perfect' | 'good' | 'miss';
export type Discipline = 'mine' | 'harvest';
export type Charm = 'prospectorCharm' | 'divinerCharm';
export const SWINGS = 3;
export const NODE_LOOKS = 3;
/** Node quality: 0 poor, 1 fair, 2 rich, 3 bountiful. */
export type NodeQ = 0 | 1 | 2 | 3;
export const NODE_NAMES = ['Poor', 'Fair', 'Rich', 'Bountiful'];

type Table = { common: [string, string]; uncommon: string; rare: string };
/** What each world gives by discipline: two commons, an uncommon and a rare. */
export const GATHER: Record<Discipline, Table>[] = [
  { harvest: { common: ['dewcap', 'briar'], uncommon: 'honeyamber', rare: 'heartseed' }, mine: { common: ['copperore', 'mossstone'], uncommon: 'quartz', rare: 'shard_earth' } },
  { harvest: { common: ['driftwood', 'kelp'], uncommon: 'pearl', rare: 'shard_water' }, mine: { common: ['seasalt', 'tideglass'], uncommon: 'brine', rare: 'bellmetal' } },
  { harvest: { common: ['ashbloom', 'cinder'], uncommon: 'emberroot', rare: 'shard_fire' }, mine: { common: ['glimmer', 'quarrystone'], uncommon: 'emberstone', rare: 'furnacecore' } },
  { harvest: { common: ['gloamcap', 'ironwood'], uncommon: 'moonsilk', rare: 'lanternheart' }, mine: { common: ['bogiron', 'duskstone'], uncommon: 'moonquartz', rare: 'shard_arcane' } },
  { harvest: { common: ['starbloom', 'voidmoss'], uncommon: 'riftpetal', rare: 'shard_light' }, mine: { common: ['skyglass', 'prismsand'], uncommon: 'starcrystal', rare: 'sovtear' } },
];

export function gatherTable(zoneKey: string, kind: Discipline = 'harvest'): Table {
  const zi = Math.max(0, ZONES.findIndex((z) => z.key === zoneKey));
  return GATHER[zi][kind];
}

export const topLevel = (s: GameState) => Math.max(1, ...s.jobs.map((j) => jobLevel(j.exp).level));
export const zoneOpenForGathering = (s: GameState, zoneKey: string) => {
  const z = ZONES.find((x) => x.key === zoneKey);
  return !!z && topLevel(s) >= z.band[0];
};

/** Spend a Gathering Token (and optionally a charm) and begin. */
export function startGather(s: GameState, zoneKey: string, kind: Discipline = 'harvest', charm?: Charm) {
  if (s.gathering || s.hero.tokens.gather < 1 || !zoneOpenForGathering(s, zoneKey)) return false;
  if (charm && !s.consumables[charm]) return false;
  s.hero.tokens.gather--;
  if (charm) {
    s.consumables[charm]--;
    if (!s.consumables[charm]) delete s.consumables[charm];
  }
  s.gathering = { zone: zoneKey, kind, charm, swings: SWINGS, found: {} };
  return true;
}

/** Lay out this round's three nodes (kept in the save so a restart can't reroll them). */
export function dealNodes(s: GameState, seed: number) {
  const g = s.gathering;
  if (!g || g.nodes) return;
  const r = rng(seed);
  g.nodes = [0, 1, 2].map(() => r.weighted<NodeQ>([[0, 35], [1, 40], [2, 20], [3, 5]]));
  const looks = [0, 1, 2];
  for (let i = looks.length - 1; i > 0; i--) { const j = r.int(0, i); [looks[i], looks[j]] = [looks[j], looks[i]]; }
  g.looks = looks;
  g.picked = undefined;
}

/** What the charm shows: 'dull' on the worst node (Prospector), 'best' on the best (Diviner). */
export function charmMarks(g: NonNullable<GameState['gathering']>): ('dull' | 'best' | undefined)[] {
  const n = g.nodes ?? [];
  if (!g.charm || !n.length) return n.map(() => undefined);
  const worst = n.indexOf(Math.min(...n) as NodeQ);
  const best = n.indexOf(Math.max(...n) as NodeQ);
  return n.map((_, i) => (g.charm === 'divinerCharm' ? (i === best ? 'best' : undefined) : i === worst ? 'dull' : undefined));
}

export function pickNode(s: GameState, i: number) {
  const g = s.gathering;
  if (!g?.nodes || g.picked !== undefined || i < 0 || i > 2) return false;
  g.picked = i;
  return true;
}

const COMMONS = [1, 2, 2, 3];
const UNC = [0, 0.15, 0.6, 1];
const RARE = [0, 0.02, 0.08, 0.35];

/** Resolve one swing at the picked node; materials are banked immediately so nothing is lost if the app closes. */
export function swing(s: GameState, quality: Quality, seed: number): Record<string, number> {
  const g = s.gathering;
  if (!g || g.swings <= 0) return {};
  const r = rng(seed);
  const t = gatherTable(g.zone, g.kind ?? 'harvest');
  const q: NodeQ = g.nodes && g.picked !== undefined ? g.nodes[g.picked] : 1;
  const luck = fortuneUpgradeChance(bonuses(s).fortune);
  const got: Record<string, number> = {};
  const add = (k: string, n: number) => { if (n > 0) got[k] = (got[k] ?? 0) + n; };
  if (quality === 'miss') {
    if (r.chance(0.5)) add(r.pick(t.common), 1);
  } else {
    const perfect = quality === 'perfect';
    const n = COMMONS[q] * (perfect ? 2 : 1);
    for (let i = 0; i < n; i++) add(r.pick(t.common), 1);
    if (r.chance(Math.min(1, UNC[q] + (perfect ? 0.2 : 0) + luck))) add(t.uncommon, 1);
    if (r.chance(RARE[q] + (perfect ? 0.04 : 0) + luck / 2)) add(t.rare, 1);
  }
  for (const [k, n] of Object.entries(got)) {
    s.materials[k] = (s.materials[k] ?? 0) + n;
    g.found[k] = (g.found[k] ?? 0) + n;
  }
  g.swings--;
  g.nodes = undefined;
  g.looks = undefined;
  g.picked = undefined;
  return got;
}

/** Close the session; returns everything found for the summary. */
export function endGather(s: GameState) {
  const found = s.gathering?.found ?? {};
  const zone = ZONES.find((z) => z.key === s.gathering?.zone);
  if (s.gathering) {
    const n = Object.values(found).reduce((a, b) => a + b, 0);
    const verb = s.gathering.kind === 'mine' ? 'Mined' : 'Gathered';
    s.journal.unshift({ at: Date.now(), kind: 'gather', text: `${verb} ${n} material${n === 1 ? '' : 's'} in ${zone?.name ?? 'the wilds'}.` });
    markOrder(s, 'venture', today(s));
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
