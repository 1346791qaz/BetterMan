import type { Group } from '../game/types';

// ---------- Abilities ----------
export type AbilityKind = 'attack' | 'taunt' | 'guard' | 'laststand' | 'heal' | 'regen' | 'restore' | 'bleed' | 'burst' | 'finisher';
export type Anim = 'slash' | 'cast' | 'thrust';
export type Fx = 'swoosh1' | 'Cure2' | 'fire1' | 'puff' | 'Ice3' | 'bolt1_6';

export interface Ability {
  id: string;
  kind: AbilityKind;
  slot: 'basic' | 'signature' | 'utility' | 'limit';
  mp: number;
  cooldown: number;
  power: number;
  target: 'enemy' | 'ally' | 'self' | 'party' | 'enemies';
  anim: Anim;
  fx: Fx;
  text: string;
}

const KITS: Record<Group, Omit<Ability, 'text'>[]> = {
  hearth: [
    { id: 'strike', kind: 'attack', slot: 'basic', mp: 0, cooldown: 0, power: 1, target: 'enemy', anim: 'slash', fx: 'swoosh1' },
    { id: 'taunt', kind: 'taunt', slot: 'signature', mp: 6, cooldown: 0, power: 0, target: 'self', anim: 'cast', fx: 'puff' },
    { id: 'guard', kind: 'guard', slot: 'utility', mp: 0, cooldown: 3, power: 0, target: 'party', anim: 'cast', fx: 'Ice3' },
    { id: 'limit', kind: 'laststand', slot: 'limit', mp: 0, cooldown: 0, power: 0, target: 'party', anim: 'cast', fx: 'bolt1_6' },
  ],
  upkeep: [
    { id: 'strike', kind: 'attack', slot: 'basic', mp: 0, cooldown: 0, power: 0.8, target: 'enemy', anim: 'thrust', fx: 'swoosh1' },
    { id: 'heal', kind: 'heal', slot: 'signature', mp: 8, cooldown: 0, power: 1, target: 'ally', anim: 'cast', fx: 'Cure2' },
    { id: 'regen', kind: 'regen', slot: 'utility', mp: 6, cooldown: 3, power: 0.08, target: 'party', anim: 'cast', fx: 'Cure2' },
    { id: 'limit', kind: 'restore', slot: 'limit', mp: 0, cooldown: 0, power: 1, target: 'party', anim: 'cast', fx: 'Cure2' },
  ],
  craft: [
    { id: 'strike', kind: 'attack', slot: 'basic', mp: 0, cooldown: 0, power: 1, target: 'enemy', anim: 'slash', fx: 'swoosh1' },
    { id: 'bleed', kind: 'bleed', slot: 'signature', mp: 5, cooldown: 0, power: 0.6, target: 'enemy', anim: 'slash', fx: 'swoosh1' },
    { id: 'burst', kind: 'burst', slot: 'utility', mp: 0, cooldown: 2, power: 2.2, target: 'enemy', anim: 'slash', fx: 'fire1' },
    { id: 'limit', kind: 'finisher', slot: 'limit', mp: 0, cooldown: 0, power: 4.5, target: 'enemy', anim: 'slash', fx: 'bolt1_6' },
  ],
};

const GENERIC_NAMES: Record<Group, string[]> = {
  hearth: ['Strike', 'Challenge', 'Shield Wall', 'Last Stand'],
  upkeep: ['Smite', 'Mend', 'Renewal', 'Restoration'],
  craft: ['Strike', 'Rend', 'Burst', 'Finisher'],
};

/** Flavor names for the starting themes; other themes use their group's names. */
const THEME_NAMES: Record<string, string[]> = {
  vowkeeper: ['Oath Strike', 'Steadfast Vow', 'Shield of Devotion', 'Undying Love'],
  guardian: ['Dad Swing', 'Dad Voice', 'Protective Stance', 'Last Stand'],
  purifier: ['Mop Smack', 'Fresh Start', 'Deep Clean', 'Spotless'],
  wellspring: ['Rinse', 'Healing Spring', 'Morning Mist', 'Font of Life'],
  woodwright: ['Measure Twice', 'Splinter', 'Cut Once', 'Master Joinery'],
  verdant: ['Prune', 'Overgrowth', 'Thorn Lash', 'Full Bloom'],
};

const TEXT: Record<AbilityKind, string> = {
  attack: 'A basic attack.',
  taunt: 'Enemies must target you for 2 turns, and you take 25% less damage.',
  guard: 'The whole party takes 40% less damage until your next turn.',
  laststand: 'For 2 turns no ally can fall below 1 HP.',
  heal: 'Restore HP to the most wounded ally.',
  regen: 'The party regains 8% HP at the start of each of their next 3 turns.',
  restore: 'Fully heal the party and clear harmful effects.',
  bleed: 'A light hit that makes the target bleed for 3 turns.',
  burst: 'A heavy blow.',
  finisher: 'A devastating strike.',
};

export function abilitiesFor(group: Group, theme: string): Ability[] {
  const names = THEME_NAMES[theme] ?? GENERIC_NAMES[group];
  return KITS[group].map((a, i) => ({ ...a, id: a.id, text: `${names[i]}: ${TEXT[a.kind]}` }));
}
export function abilityName(group: Group, theme: string, i: number) {
  return (THEME_NAMES[theme] ?? GENERIC_NAMES[group])[i];
}

/** Which composited battle sprite a job wears. */
const THEME_HERO: Record<string, string> = {
  vowkeeper: 'husband', guardian: 'father', purifier: 'janitor', wellspring: 'hygienist', woodwright: 'carpenter', verdant: 'gardener',
};
export function outfitFor(theme: string, group: Group) {
  return THEME_HERO[theme] ?? group; // other themes use their group's hero (hearth / upkeep / craft)
}

// ---------- Creatures ----------
export interface Move {
  name: string;
  power: number;
  target: 'one' | 'all';
  telegraph?: string; // announced a turn ahead
  poison?: boolean;
  fx: Fx;
}

export interface Creature {
  key: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  basic: Move;
  special?: Move & { every: number };
  scale?: number; // on-screen size multiplier
}

export const CREATURES: Record<string, Creature> = {
  mossback_toad: { key: 'mossback_toad', name: 'Mossback Toad', hp: 120, atk: 16, def: 4, spd: 8,
    basic: { name: 'Tongue Lash', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Belly Slam', power: 2.1, target: 'one', telegraph: 'puffs itself up', fx: 'puff', every: 3 } },
  bramble_cub: { key: 'bramble_cub', name: 'Bramble Cub', hp: 140, atk: 18, def: 6, spd: 9,
    basic: { name: 'Swipe', power: 1, target: 'one', fx: 'swoosh1' } },
  briar_coyote: { key: 'briar_coyote', name: 'Briar Coyote', hp: 110, atk: 20, def: 3, spd: 14,
    basic: { name: 'Bite', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Pack Howl', power: 0.7, target: 'all', telegraph: 'throws back its head', fx: 'puff', every: 4 } },
  thistle_wasp: { key: 'thistle_wasp', name: 'Thistle Wasp', hp: 80, atk: 15, def: 2, spd: 16, scale: 0.9,
    basic: { name: 'Sting', power: 1, target: 'one', poison: true, fx: 'swoosh1' } },
  puffcap: { key: 'puffcap', name: 'Puffcap', hp: 100, atk: 13, def: 4, spd: 6,
    basic: { name: 'Bonk', power: 1, target: 'one', fx: 'puff' },
    special: { name: 'Spore Cloud', power: 0.6, target: 'all', poison: true, telegraph: 'begins to tremble', fx: 'puff', every: 3 } },
  thistle_sprite: { key: 'thistle_sprite', name: 'Thistle Sprite', hp: 90, atk: 17, def: 3, spd: 12,
    basic: { name: 'Thorn Dart', power: 1, target: 'one', fx: 'swoosh1' } },
  lantern_eater: { key: 'lantern_eater', name: 'Lantern Eater', hp: 170, atk: 21, def: 5, spd: 10,
    basic: { name: 'Chomp', power: 1.1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Devour', power: 2.4, target: 'one', telegraph: 'opens its jaws wide', fx: 'fire1', every: 3 } },
  burrow_brute: { key: 'burrow_brute', name: 'Burrow Brute', hp: 380, atk: 24, def: 8, spd: 9, scale: 1.1,
    basic: { name: 'Maul', power: 1.1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Ground Pound', power: 1.2, target: 'all', telegraph: 'rears up on its hind legs', fx: 'puff', every: 3 } },
  thornmaw_treant: { key: 'thornmaw_treant', name: 'Thornmaw Treant', hp: 640, atk: 26, def: 9, spd: 8, scale: 1.25,
    basic: { name: 'Bramble Crush', power: 1.15, target: 'one', fx: 'swoosh1' },
    special: { name: 'Thorn Storm', power: 1.3, target: 'all', poison: true, telegraph: 'coils its thorny limbs', fx: 'fire1', every: 3 } },
};

// ---------- Zones ----------
export interface Zone {
  key: string;
  name: string;
  band: [number, number];
  bg: string;
  sky: [string, string];
  hills: [string, string]; // far and near silhouettes on the horizon
  blurb: string;
  encounters: string[][]; // the run's fights; the last is the boss
  materials: string[];
  open: boolean;
}

export const ZONES: Zone[] = [
  { key: 'briarhollow', name: 'Briarhollow Thicket', band: [1, 10], bg: 'briarhollow', sky: ['#3f7fd8', '#bfe2ff'], hills: ['#6f9fb8', '#3f7a5a'],  open: true,
    blurb: 'Bramble-choked woods at the edge of home. Beasts, bugs and something old in the roots.',
    encounters: [
      ['mossback_toad', 'thistle_wasp'],
      ['bramble_cub', 'briar_coyote'],
      ['puffcap', 'thistle_sprite', 'thistle_wasp'],
      ['briar_coyote', 'lantern_eater'],
      ['burrow_brute', 'thistle_sprite'],
      ['thornmaw_treant'],
    ],
    materials: ['dewcap', 'briar', 'bristle', 'honeyamber', 'thornhide', 'heartseed'] },
  { key: 'saltglass', name: 'Saltglass Shore', band: [10, 20], bg: 'saltglass_shore', sky: ['#5fb0e8', '#fbe6c0'], hills: ['#9ab8c8', '#c8a878'],  open: false,
    blurb: 'Glittering dunes and tidepools. Coming soon.', encounters: [], materials: [] },
  { key: 'ashen', name: 'Ashen Quarry', band: [20, 30], bg: 'ashen_quarry', sky: ['#3a1a1a', '#a2462a'], hills: ['#4a2420', '#2a1210'],  open: false,
    blurb: 'Smoldering pits and slag. Coming soon.', encounters: [], materials: [] },
  { key: 'gloamwood', name: 'Gloamwood', band: [30, 40], bg: 'gloamwood', sky: ['#0d1a2e', '#2e4a3a'], hills: ['#1a2a3a', '#14261c'],  open: false,
    blurb: 'A forest that never quite wakes. Coming soon.', encounters: [], materials: [] },
  { key: 'spire', name: 'Shattered Spire', band: [40, 50], bg: 'shattered_spire', sky: ['#05030f', '#3a2a6a'], hills: ['#2a2050', '#1a1438'],  open: false,
    blurb: 'Where the crystal broke. Coming soon.', encounters: [], materials: [] },
];
