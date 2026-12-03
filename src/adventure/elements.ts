/**
 * Elements. Every job theme has one (an Ember job is fire whether it tanks, heals or fights), every creature
 * has one it attacks with, one it is weak to and usually one it resists. Gear can carry an element too:
 * an elemental weapon turns plain attacks into that element; elemental armor resists it.
 */
export type Element = 'fire' | 'water' | 'earth' | 'storm' | 'light' | 'arcane';
export const ELEMENTS: Element[] = ['fire', 'water', 'earth', 'storm', 'light', 'arcane'];

export const ELEMENT_INFO: Record<Element, { name: string; word: string; color: string; rider: string }> = {
  fire: { name: 'Fire', word: 'Flame', color: '#ff8a4c', rider: 'burns' },
  water: { name: 'Water', word: 'Tide', color: '#5ab8ff', rider: 'soaks (target deals less damage)' },
  earth: { name: 'Earth', word: 'Stone', color: '#c9a36a', rider: 'may stun' },
  storm: { name: 'Storm', word: 'Gale', color: '#e6e15a', rider: 'exposes (target takes more damage)' },
  light: { name: 'Light', word: 'Radiant', color: '#fff2b0', rider: 'heals you a little' },
  arcane: { name: 'Arcane', word: 'Rune', color: '#b78cff', rider: 'curses (damage over time)' },
};

export const WEAK = 1.75;
export const RESIST = 0.5;
/** Damage multiplier for an element hitting a target with these affinities. */
export function elementMult(el: Element | undefined, weak?: Element, resist?: Element): number {
  if (!el) return 1;
  if (el === weak) return WEAK;
  if (el === resist) return RESIST;
  return 1;
}

export const THEME_ELEMENT: Record<string, Element> = {
  ember: 'fire', tinker: 'fire',
  tidewarden: 'water', wellspring: 'water',
  guardian: 'earth', woodwright: 'earth', verdant: 'earth',
  pilgrim: 'storm', bard: 'storm', shepherd: 'storm',
  vowkeeper: 'light', purifier: 'light', sage: 'light',
  scholar: 'arcane', steward: 'arcane',
};
export const themeElement = (theme?: string): Element => (theme && THEME_ELEMENT[theme]) || 'earth';

type Aff = { el: Element; weak: Element; resist?: Element };
/** World defaults: what most of a world's creatures are. World 1 resists nothing so starter parties are never walled. */
const WORLD: Aff[] = [
  { el: 'earth', weak: 'fire' },
  { el: 'water', weak: 'storm', resist: 'water' },
  { el: 'fire', weak: 'water', resist: 'fire' },
  { el: 'arcane', weak: 'light', resist: 'arcane' },
  { el: 'light', weak: 'earth', resist: 'light' },
];
const a = (el: Element, weak: Element, resist?: Element): Aff => ({ el, weak, resist });
const OVERRIDE: Record<string, Aff> = {
  // World 1
  thistle_wasp: a('storm', 'fire'), thistle_sprite: a('storm', 'fire'), bramble_crow: a('storm', 'earth'), thistle_queen: a('storm', 'fire'),
  dewdrop_slime: a('water', 'storm'), lantern_eater: a('fire', 'water'), old_mossback: a('water', 'storm'),
  // World 2
  glasscrab: a('earth', 'storm', 'water'), salt_sprite: a('light', 'arcane', 'light'), tidecaller_gull: a('storm', 'earth', 'storm'),
  stormbeak: a('storm', 'earth', 'storm'), pearl_oyster: a('light', 'arcane', 'water'), driftwood_mimic: a('earth', 'fire', 'water'),
  anchor_wraith: a('arcane', 'light', 'water'), drowned_bellringer: a('arcane', 'light', 'water'), barnacle_golem: a('earth', 'storm', 'water'),
  // World 3
  pebble_golem: a('earth', 'water', 'fire'), rockjaw_mole: a('earth', 'water', 'storm'), foreman_golem: a('earth', 'water', 'fire'),
  clinker_turtle: a('earth', 'water', 'fire'), pickaxe_ghoul: a('arcane', 'light', 'fire'), overseer: a('arcane', 'light', 'fire'),
  soot_bat: a('storm', 'earth', 'fire'), runaway_minecart: a('earth', 'storm', 'fire'), bellows_imp: a('fire', 'storm', 'fire'), ash_wraith: a('arcane', 'water', 'fire'),
  // World 4
  dreamcap: a('earth', 'fire', 'arcane'), mirewood_spider: a('earth', 'fire', 'water'), widow_vine: a('earth', 'fire', 'water'), bog_lurker: a('water', 'fire', 'water'),
  granny_bogwort: a('water', 'fire', 'arcane'), mossguard: a('earth', 'fire', 'earth'), gloam_moth: a('storm', 'fire', 'arcane'), mother_of_moths: a('storm', 'fire', 'arcane'),
  wisp_lantern: a('fire', 'water', 'arcane'), candle_wraith: a('fire', 'water', 'arcane'), night_gardener: a('arcane', 'fire', 'earth'),
  // World 5
  null_wisp: a('arcane', 'light', 'arcane'), star_eater: a('arcane', 'light', 'arcane'), rift_stalker: a('arcane', 'light', 'arcane'), doubt_shade: a('arcane', 'light', 'arcane'),
  echo_of_regret: a('arcane', 'light', 'arcane'), unmade_archivist: a('arcane', 'light', 'arcane'), last_herald: a('arcane', 'light', 'storm'),
  voidglass_sentinel: a('earth', 'storm', 'light'), gate_warden: a('earth', 'storm', 'light'), fractured_sovereign: a('arcane', 'earth', 'light'),
};

const affinity: Record<string, Aff> = {};
/** Called by the bestiary once it knows each creature's world. */
export function setWorldOf(key: string, world: number) {
  affinity[key] = OVERRIDE[key] ?? WORLD[world];
}
export const creatureElement = (key: string): Aff => affinity[key] ?? WORLD[0];

export const shardOf = (el: Element) => `shard_${el}`;
/** Resistance one armor piece of this rarity gives against its element. */
export const PIECE_RESIST = [0.06, 0.08, 0.1, 0.12, 0.15];
export const RESIST_CAP = 0.5;
/** Chance a freshly generated item comes with an element, by rarity. */
export const ELEMENT_DROP = [0.1, 0.15, 0.2, 0.3, 0.4];
