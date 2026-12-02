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
  burn?: boolean; // same effect as poison, shown as "Burning"
  heal?: boolean; // heals the most wounded monster instead of attacking
  drain?: boolean; // attacker recovers half the damage dealt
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
  art?: string; // sprite to draw (defaults to key); new zones borrow tinted sprites until their art exists
  tint?: string; // CSS filter for borrowed sprites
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
  // ---- Saltglass Shore (Lv 10-20): healers ----
  glasscrab: { key: 'glasscrab', name: 'Glasscrab', hp: 150, atk: 18, def: 9, spd: 7, art: 'mossback_toad', tint: 'hue-rotate(170deg) saturate(1.3)',
    basic: { name: 'Pinch', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Shell Clamp', power: 2, target: 'one', telegraph: 'draws its claws in', fx: 'puff', every: 3 } },
  brine_wisp: { key: 'brine_wisp', name: 'Brine Wisp', hp: 90, atk: 14, def: 3, spd: 14, art: 'puffcap', tint: 'hue-rotate(190deg) saturate(1.4)',
    basic: { name: 'Spray', power: 0.9, target: 'one', fx: 'Ice3' },
    special: { name: 'Tidal Mend', power: 1, target: 'one', heal: true, fx: 'Cure2', every: 2 } },
  tidecaller_gull: { key: 'tidecaller_gull', name: 'Tidecaller Gull', hp: 100, atk: 20, def: 3, spd: 17, scale: 0.9, art: 'thistle_wasp', tint: 'hue-rotate(160deg) saturate(.7) brightness(1.2)',
    basic: { name: 'Dive', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Squall', power: 0.7, target: 'all', telegraph: 'beats its wings', fx: 'puff', every: 4 } },
  kelp_strangler: { key: 'kelp_strangler', name: 'Kelp Strangler', hp: 130, atk: 17, def: 5, spd: 9, art: 'thistle_sprite', tint: 'hue-rotate(120deg)',
    basic: { name: 'Lash', power: 1, target: 'one', poison: true, fx: 'swoosh1' } },
  barnacle_golem: { key: 'barnacle_golem', name: 'Barnacle Golem', hp: 400, atk: 25, def: 12, spd: 6, scale: 1.1, art: 'burrow_brute', tint: 'hue-rotate(160deg) saturate(.8)',
    basic: { name: 'Slam', power: 1.1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Tidal Crash', power: 1.25, target: 'all', telegraph: 'fills with seawater', fx: 'Ice3', every: 3 } },
  drowned_bellringer: { key: 'drowned_bellringer', name: 'The Drowned Bellringer', hp: 700, atk: 27, def: 10, spd: 8, scale: 1.25, art: 'thornmaw_treant', tint: 'hue-rotate(170deg) saturate(1.2)',
    basic: { name: 'Toll', power: 1.1, target: 'one', fx: 'bolt1_6' },
    special: { name: 'Drowning Knell', power: 1.3, target: 'all', poison: true, telegraph: 'raises its sunken bell', fx: 'Ice3', every: 3 } },
  // ---- Ashen Quarry (Lv 20-30): burns ----
  cinderling: { key: 'cinderling', name: 'Cinderling', hp: 95, atk: 19, def: 4, spd: 13, art: 'lantern_eater', tint: 'hue-rotate(-70deg) saturate(1.6)',
    basic: { name: 'Ember Spit', power: 1, target: 'one', burn: true, fx: 'fire1' } },
  rockjaw_mole: { key: 'rockjaw_mole', name: 'Rockjaw Mole', hp: 160, atk: 19, def: 10, spd: 7, art: 'bramble_cub', tint: 'sepia(.6) hue-rotate(-20deg) brightness(.8)',
    basic: { name: 'Gnaw', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Cave-in', power: 1, target: 'all', telegraph: 'burrows beneath you', fx: 'puff', every: 3 } },
  slagback_lizard: { key: 'slagback_lizard', name: 'Slagback Lizard', hp: 140, atk: 20, def: 8, spd: 10, art: 'briar_coyote', tint: 'hue-rotate(-40deg) saturate(1.5) brightness(.85)',
    basic: { name: 'Tail Whip', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Slag Spray', power: 0.8, target: 'all', burn: true, telegraph: 'glows red-hot', fx: 'fire1', every: 4 } },
  ash_wraith: { key: 'ash_wraith', name: 'Ash Wraith', hp: 105, atk: 21, def: 3, spd: 15, art: 'puffcap', tint: 'grayscale(1) brightness(.75) contrast(1.2)',
    basic: { name: 'Smother', power: 1, target: 'one', drain: true, fx: 'puff' } },
  foreman_golem: { key: 'foreman_golem', name: 'Foreman Golem', hp: 420, atk: 26, def: 13, spd: 6, scale: 1.1, art: 'burrow_brute', tint: 'sepia(1) hue-rotate(-30deg) saturate(2) brightness(.8)',
    basic: { name: 'Hammerfist', power: 1.15, target: 'one', fx: 'swoosh1' },
    special: { name: 'Quarry Quake', power: 1.25, target: 'all', telegraph: 'pounds the ground', fx: 'puff', every: 3 } },
  magmaw: { key: 'magmaw', name: 'Magmaw, the Hollow Furnace', hp: 720, atk: 28, def: 10, spd: 8, scale: 1.25, art: 'thornmaw_treant', tint: 'hue-rotate(-40deg) saturate(1.8)',
    basic: { name: 'Molten Bite', power: 1.15, target: 'one', fx: 'fire1' },
    special: { name: 'Furnace Breath', power: 1.35, target: 'all', burn: true, telegraph: 'inhales a roaring breath', fx: 'fire1', every: 3 } },
  // ---- Gloamwood (Lv 30-40): poison and drain ----
  gloam_moth: { key: 'gloam_moth', name: 'Gloam Moth', hp: 85, atk: 18, def: 3, spd: 17, art: 'thistle_wasp', tint: 'hue-rotate(60deg) brightness(.85)',
    basic: { name: 'Dust Wing', power: 1, target: 'one', poison: true, fx: 'puff' } },
  hollow_stag: { key: 'hollow_stag', name: 'Hollow Stag', hp: 150, atk: 22, def: 7, spd: 12, art: 'briar_coyote', tint: 'grayscale(.6) brightness(.7) hue-rotate(200deg)',
    basic: { name: 'Antler Charge', power: 1.1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Stampede', power: 0.9, target: 'all', telegraph: 'lowers its antlers', fx: 'puff', every: 3 } },
  mirewood_spider: { key: 'mirewood_spider', name: 'Mirewood Spider', hp: 120, atk: 20, def: 5, spd: 13, art: 'thistle_sprite', tint: 'hue-rotate(220deg) brightness(.7)',
    basic: { name: 'Fang', power: 1, target: 'one', drain: true, poison: true, fx: 'swoosh1' } },
  wisp_lantern: { key: 'wisp_lantern', name: 'Wisp Lantern', hp: 80, atk: 15, def: 3, spd: 14, art: 'lantern_eater', tint: 'hue-rotate(200deg) brightness(.9)',
    basic: { name: 'Flicker', power: 1, target: 'one', fx: 'bolt1_6' },
    special: { name: "Will-o'-Mend", power: 1, target: 'one', heal: true, fx: 'Cure2', every: 2 } },
  sleepless_knight: { key: 'sleepless_knight', name: 'The Sleepless Knight', hp: 440, atk: 28, def: 14, spd: 9, scale: 1.1, art: 'burrow_brute', tint: 'grayscale(1) brightness(.55) contrast(1.3)',
    basic: { name: 'Cursed Blade', power: 1.15, target: 'one', fx: 'swoosh1' },
    special: { name: 'Grave Sweep', power: 1.2, target: 'all', telegraph: 'raises a blackened sword', fx: 'swoosh1', every: 3 } },
  night_gardener: { key: 'night_gardener', name: 'The Night Gardener', hp: 760, atk: 29, def: 11, spd: 9, scale: 1.25, art: 'thornmaw_treant', tint: 'hue-rotate(220deg) brightness(.6) saturate(1.4)',
    basic: { name: 'Thorned Shears', power: 1.15, target: 'one', poison: true, fx: 'swoosh1' },
    special: { name: 'Night Bloom', power: 1.35, target: 'all', poison: true, telegraph: 'spreads its branches over the moon', fx: 'puff', every: 3 } },
  // ---- Shattered Spire (Lv 40-50): hard hitters ----
  voidglass_sentinel: { key: 'voidglass_sentinel', name: 'Voidglass Sentinel', hp: 170, atk: 21, def: 12, spd: 7, art: 'mossback_toad', tint: 'hue-rotate(240deg) brightness(.7) saturate(2)',
    basic: { name: 'Shard Lance', power: 1.05, target: 'one', fx: 'Ice3' },
    special: { name: 'Prism Beam', power: 2.1, target: 'one', telegraph: 'gathers light in its core', fx: 'bolt1_6', every: 3 } },
  shardwing: { key: 'shardwing', name: 'Shardwing', hp: 100, atk: 22, def: 4, spd: 18, art: 'thistle_wasp', tint: 'hue-rotate(200deg) saturate(2)',
    basic: { name: 'Glass Talon', power: 1, target: 'one', fx: 'swoosh1' },
    special: { name: 'Shard Rain', power: 0.8, target: 'all', telegraph: 'spirals upward', fx: 'Ice3', every: 4 } },
  echo_of_regret: { key: 'echo_of_regret', name: 'Echo of Regret', hp: 110, atk: 21, def: 3, spd: 13, art: 'puffcap', tint: 'grayscale(1) hue-rotate(250deg) brightness(.6) contrast(1.3)',
    basic: { name: 'Whisper', power: 1, target: 'one', drain: true, fx: 'puff' } },
  prism_hound: { key: 'prism_hound', name: 'Prism Hound', hp: 140, atk: 23, def: 6, spd: 15, art: 'briar_coyote', tint: 'hue-rotate(220deg) saturate(2)',
    basic: { name: 'Refracting Bite', power: 1.05, target: 'one', fx: 'swoosh1' } },
  unmade_archivist: { key: 'unmade_archivist', name: 'The Unmade Archivist', hp: 460, atk: 29, def: 13, spd: 10, scale: 1.1, art: 'lantern_eater', tint: 'grayscale(1) brightness(.8) contrast(1.4)',
    basic: { name: 'Erase', power: 1.15, target: 'one', fx: 'bolt1_6' },
    special: { name: 'Unwriting', power: 1.25, target: 'all', telegraph: 'opens a blank book', fx: 'bolt1_6', every: 3 } },
  fractured_sovereign: { key: 'fractured_sovereign', name: 'The Fractured Sovereign', hp: 800, atk: 31, def: 12, spd: 10, scale: 1.25, art: 'thornmaw_treant', tint: 'hue-rotate(250deg) saturate(2) brightness(.8)',
    basic: { name: 'Crystal Scepter', power: 1.2, target: 'one', fx: 'Ice3' },
    special: { name: 'Shattering Decree', power: 1.4, target: 'all', telegraph: 'cracks the sky with its scepter', fx: 'bolt1_6', every: 3 } },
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
  { key: 'saltglass', name: 'Saltglass Shore', band: [10, 20], bg: 'saltglass_shore', sky: ['#5fb0e8', '#fbe6c0'], hills: ['#9ab8c8', '#c8a878'],  open: true,
    blurb: 'Glittering dunes and tidepools. Brine Wisps mend their friends, so strike them first.',
    encounters: [['glasscrab', 'brine_wisp'], ['tidecaller_gull', 'kelp_strangler'], ['glasscrab', 'tidecaller_gull', 'brine_wisp'], ['kelp_strangler', 'glasscrab'], ['barnacle_golem', 'brine_wisp'], ['drowned_bellringer']],
    materials: ['seasalt', 'driftwood', 'crabshell', 'pearl', 'brine', 'bellmetal'] },
  { key: 'ashen', name: 'Ashen Quarry', band: [20, 30], bg: 'ashen_quarry', sky: ['#3a1a1a', '#a2462a'], hills: ['#4a2420', '#2a1210'],  open: true,
    blurb: 'Smoldering pits and slag heaps. Fire spreads and burns linger.',
    encounters: [['cinderling', 'ash_wraith'], ['rockjaw_mole', 'slagback_lizard'], ['cinderling', 'slagback_lizard', 'ash_wraith'], ['rockjaw_mole', 'ash_wraith'], ['foreman_golem', 'cinderling'], ['magmaw']],
    materials: ['glimmer', 'quarrystone', 'cinder', 'emberstone', 'slagscale', 'furnacecore'] },
  { key: 'gloamwood', name: 'Gloamwood', band: [30, 40], bg: 'gloamwood', sky: ['#0d1a2e', '#2e4a3a'], hills: ['#1a2a3a', '#14261c'],  open: true,
    blurb: 'A forest that never quite wakes. Poison in the air and things that feed on you.',
    encounters: [['gloam_moth', 'mirewood_spider'], ['hollow_stag', 'wisp_lantern'], ['gloam_moth', 'gloam_moth', 'mirewood_spider'], ['hollow_stag', 'mirewood_spider'], ['sleepless_knight', 'wisp_lantern'], ['night_gardener']],
    materials: ['gloamcap', 'ironwood', 'mothdust', 'moonsilk', 'antler', 'lanternheart'] },
  { key: 'spire', name: 'Shattered Spire', band: [40, 50], bg: 'shattered_spire', sky: ['#05030f', '#3a2a6a'], hills: ['#2a2050', '#1a1438'],  open: true,
    blurb: 'Where the crystal broke. Every blow lands hard, and every warning matters.',
    encounters: [['voidglass_sentinel', 'shardwing'], ['prism_hound', 'echo_of_regret'], ['shardwing', 'shardwing', 'echo_of_regret'], ['voidglass_sentinel', 'prism_hound'], ['unmade_archivist', 'echo_of_regret'], ['fractured_sovereign']],
    materials: ['skyglass', 'prismsand', 'voidglass', 'starcrystal', 'echo', 'sovtear'] },
];
