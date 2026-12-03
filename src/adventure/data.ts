import type { Group } from '../game/types';

// ---------- Shared types ----------
export type Anim = 'slash' | 'cast' | 'thrust';
export type Fx = 'swoosh1' | 'Cure2' | 'fire1' | 'puff' | 'Ice3' | 'bolt1_6';
export type { Ability } from './battle';

/** Which composited battle sprite a job wears. */
const THEME_HERO: Record<string, string> = {
  vowkeeper: 'husband', guardian: 'father', purifier: 'janitor', wellspring: 'hygienist', woodwright: 'carpenter', verdant: 'gardener',
};
export function outfitFor(theme: string, group: Group, look?: number) {
  const base = THEME_HERO[theme] ?? group; // other themes use their group's hero (hearth / upkeep / craft)
  // Look 3 is the original sprite; other looks are <hero>_t<n> and fall back to it until their art exists.
  return look && look !== 3 ? `${base}_t${look}` : base;
}

// ---------- Creatures ----------
export interface Move {
  name: string;
  power: number;
  target: 'one' | 'all';
  telegraph?: string; // announced a turn ahead
  poison?: boolean;
  burn?: boolean; // same effect as poison, shown as "Burning"
  heal?: boolean; // heals the most wounded monster instead of attacking
  drain?: boolean; // attacker recovers half the damage dealt
  stun?: number; // chance the target loses its next turn
  weaken?: boolean; // target deals 25% less damage for 2 turns
  harden?: boolean; // the user (or all monsters, with target 'all') takes 40% less damage for 2 turns
  rally?: boolean; // the user (or all monsters) deal 20% more damage for 2 turns
  hits?: number; // several hits on random heroes
  fx: Fx;
}

export interface Creature {
  key: string;
  name: string;
  role: import('./bestiary').Role;
  rank?: 'sub' | 'boss';
  boss?: boolean;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  basic: Move;
  special?: Move & { every: number };
  scale?: number; // on-screen size multiplier
  art?: string; // sprite to draw (defaults to key); new creatures borrow tinted sprites until their art exists
  tint?: string; // CSS filter for borrowed sprites
}

export { CREATURES } from './bestiary';
import { WORLDS } from './bestiary';

// ---------- Zones ----------
export interface SubArea {
  key: string; // `${zone}:${index}`
  index: number;
  name: string;
  lo: number; // enemy level for the first fights
  hi: number; // enemy level for the last fights and the boss
  pool: string[]; // regular creatures
  boss: string;
}

export interface Zone {
  key: string;
  name: string;
  band: [number, number];
  bg: string;
  sky: [string, string];
  hills: [string, string]; // far and near silhouettes on the horizon
  blurb: string;
  subs: SubArea[];
  materials: string[];
  open: boolean;
}

const SUB_NAMES = [
  ['Thicket Edge', 'Toad Hollow', 'Coyote Run', 'Brute Burrows', "Thornmaw's Heart"],
  ['Glittering Dunes', 'Tidepool Steps', 'Wreck Cove', 'Barnacle Reef', 'The Sunken Belfry'],
  ['Slag Heaps', 'Cinder Pits', 'Smelter Row', 'The Deep Shaft', 'Furnace Heart'],
  ['Mothlight Path', 'Mirewood Bog', 'Moonlit Glade', "Knight's Barrow", 'The Night Garden'],
  ['Glass Stair', 'Prism Hall', 'The Rift', 'Hall of Echoes', 'The Broken Throne'],
];

function subsFor(zone: string, w: number): SubArea[] {
  const W = WORLDS[w];
  return [0, 1, 2, 3, 4].map((i) => ({
    key: `${zone}:${i}`, index: i, name: SUB_NAMES[w][i], lo: w * 10 + i * 2 + 1, hi: w * 10 + i * 2 + 2,
    pool: W.regulars.slice(i * 2, i * 2 + 4), boss: i < 4 ? W.subBosses[i] : W.boss,
  }));
}

export const ZONES: Zone[] = [
  { key: 'briarhollow', name: 'Briarhollow Thicket', band: [1, 10], bg: 'briarhollow', sky: ['#3f7fd8', '#bfe2ff'], hills: ['#6f9fb8', '#3f7a5a'], open: true,
    blurb: 'Bramble-choked woods at the edge of home. Beasts, bugs and something old in the roots.',
    subs: subsFor('briarhollow', 0), materials: ['dewcap', 'briar', 'bristle', 'honeyamber', 'thornhide', 'heartseed'] },
  { key: 'saltglass', name: 'Saltglass Shore', band: [11, 20], bg: 'saltglass_shore', sky: ['#5fb0e8', '#fbe6c0'], hills: ['#9ab8c8', '#c8a878'], open: true,
    blurb: 'Glittering dunes and tidepools. Things here mend each other, so strike the healers first.',
    subs: subsFor('saltglass', 1), materials: ['seasalt', 'driftwood', 'crabshell', 'pearl', 'brine', 'bellmetal'] },
  { key: 'ashen', name: 'Ashen Quarry', band: [21, 30], bg: 'ashen_quarry', sky: ['#3a1a1a', '#a2462a'], hills: ['#4a2420', '#2a1210'], open: true,
    blurb: 'Smoldering pits and slag heaps. Fire spreads, burns linger, and the machines work in shifts.',
    subs: subsFor('ashen', 2), materials: ['glimmer', 'quarrystone', 'cinder', 'emberstone', 'slagscale', 'furnacecore'] },
  { key: 'gloamwood', name: 'Gloamwood', band: [31, 40], bg: 'gloamwood', sky: ['#0d1a2e', '#2e4a3a'], hills: ['#1a2a3a', '#14261c'], open: true,
    blurb: 'A forest that never quite wakes. Poison in the air and things that feed on you.',
    subs: subsFor('gloamwood', 3), materials: ['gloamcap', 'ironwood', 'mothdust', 'moonsilk', 'antler', 'lanternheart'] },
  { key: 'spire', name: 'Shattered Spire', band: [41, 50], bg: 'shattered_spire', sky: ['#05030f', '#3a2a6a'], hills: ['#2a2050', '#1a1438'], open: true,
    blurb: 'Where the crystal broke. Every blow lands hard, and every warning matters.',
    subs: subsFor('spire', 4), materials: ['skyglass', 'prismsand', 'voidglass', 'starcrystal', 'echo', 'sovtear'] },
];
