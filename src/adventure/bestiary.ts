import type { Creature, Move } from './data';
import { setWorldOf } from './elements';

/**
 * The full bestiary: 5 worlds, each with 12 regular creatures, 4 sub-area bosses and a world boss.
 * Creatures without their own sprite yet borrow one (`art`) with a CSS tint until the art pack lands.
 *
 * Roles drive random fights: each fight spends a budget on creatures (swarm 1, skirmisher/support 2,
 * tank/brute 3), so a fight is a few small things or one or two big ones.
 */
export type Role = 'swarm' | 'skirmisher' | 'support' | 'tank' | 'brute';
export const ROLE_COST: Record<Role, number> = { swarm: 1, skirmisher: 2, support: 2, tank: 3, brute: 3 };

type Sp = Move & { every: number };
const hit = (name: string, fx: Move['fx'] = 'swoosh1', more: Partial<Move> = {}): Move => ({ name, power: 1, target: 'one', fx, ...more });
const sp = (name: string, every: number, telegraph: string | undefined, more: Partial<Move>): Sp =>
  ({ name, power: 1, target: 'one', fx: 'puff', every, telegraph, ...more }) as Sp;

// Base stats by role (before level scaling). Per-creature tweaks are applied on top.
const BASE: Record<Role, { hp: number; atk: number; def: number; spd: number }> = {
  swarm: { hp: 78, atk: 14, def: 2, spd: 15 },
  skirmisher: { hp: 108, atk: 19, def: 4, spd: 14 },
  support: { hp: 98, atk: 14, def: 4, spd: 11 },
  tank: { hp: 165, atk: 17, def: 10, spd: 7 },
  brute: { hp: 160, atk: 22, def: 6, spd: 9 },
};

function C(key: string, name: string, role: Role, basic: Move, special?: Sp, more: Partial<Creature> = {}): Creature {
  return { key, name, role, ...BASE[role], basic, special, ...more };
}
function SUB(key: string, name: string, hp: number, atk: number, basic: Move, special: Sp, more: Partial<Creature> = {}): Creature {
  return { key, name, role: 'brute', rank: 'sub', hp, atk, def: 9, spd: 9, scale: 1.1, basic, special, ...more };
}
function BOSS(key: string, name: string, hp: number, atk: number, basic: Move, special: Sp, more: Partial<Creature> = {}): Creature {
  return { key, name, role: 'brute', rank: 'boss', hp, atk, def: 10, spd: 8, scale: 1.25, basic, special, ...more };
}
const tint = (art: string, filter: string) => ({ art, tint: filter });

const LIST: Creature[] = [
  // =============== World 1: Briarhollow Thicket (Lv 1-10) — beasts and bugs ===============
  C('thistle_wasp', 'Thistle Wasp', 'swarm', hit('Sting', 'swoosh1', { poison: true }), undefined, { scale: 0.9 }),
  C('mossback_toad', 'Mossback Toad', 'tank', hit('Tongue Lash'), sp('Belly Slam', 3, 'puffs itself up', { power: 2.1 }), { hp: 140, atk: 16, def: 6, spd: 8 }),
  C('puffcap', 'Puffcap', 'support', hit('Bonk', 'puff'), sp('Spore Cloud', 3, 'begins to tremble', { power: 0.6, target: 'all', poison: true })),
  C('acorn_imp', 'Acorn Imp', 'swarm', hit('Acorn Toss', 'swoosh1', { hits: 2, power: 0.6 }), undefined, tint('thistle_sprite', 'sepia(.7) hue-rotate(-20deg) saturate(1.3)')),
  C('bramble_cub', 'Bramble Cub', 'brute', hit('Swipe'), undefined, { hp: 140, atk: 19 }),
  C('dewdrop_slime', 'Dewdrop Slime', 'support', hit('Splash', 'Ice3'), sp('Dew Mend', 2, undefined, { heal: true, fx: 'Cure2' }), tint('puffcap', 'hue-rotate(160deg) saturate(1.6) brightness(1.1)')),
  C('briar_coyote', 'Briar Coyote', 'skirmisher', hit('Bite'), sp('Pack Howl', 4, 'throws back its head', { power: 0.7, target: 'all' }), { spd: 15 }),
  C('bramble_crow', 'Bramble Crow', 'skirmisher', hit('Peck', 'swoosh1', { weaken: true, power: 0.9 }), undefined, tint('thistle_wasp', 'grayscale(1) brightness(.6) contrast(1.3)')),
  C('thistle_sprite', 'Thistle Sprite', 'skirmisher', hit('Thorn Dart'), sp('Prickle Burst', 3, undefined, { power: 0.6, target: 'all' })),
  C('hedge_boar', 'Hedge Boar', 'brute', hit('Gore'), sp('Bramble Charge', 3, 'paws the ground', { power: 1.8, stun: 0.5 }), tint('bramble_cub', 'sepia(.5) hue-rotate(-30deg) brightness(.85)')),
  C('root_snapper', 'Root Snapper', 'tank', hit('Snap'), sp('Bark Up', 3, undefined, { power: 0, harden: true }), tint('mossback_toad', 'sepia(.8) hue-rotate(-10deg) brightness(.8)')),
  C('lantern_eater', 'Lantern Eater', 'brute', hit('Chomp', 'swoosh1', { power: 1.1 }), sp('Devour', 3, 'opens its jaws wide', { power: 2.4, fx: 'fire1' }), { hp: 170, atk: 21 }),
  SUB('thistle_queen', 'The Thistle Queen', 340, 23, hit('Royal Sting', 'swoosh1', { poison: true }), sp('Swarm Call', 3, 'buzzes a shrill command', { power: 0.8, target: 'all', poison: true }), tint('thistle_wasp', 'hue-rotate(40deg) saturate(1.8)')),
  SUB('old_mossback', 'Old Mossback', 380, 24, hit('Tongue Whip'), sp('Bog Slam', 3, 'swells to twice its size', { power: 1.15, target: 'all', stun: 0.25 }), tint('mossback_toad', 'saturate(.6) brightness(.75)')),
  SUB('briar_alpha', 'The Briar Alpha', 360, 26, hit('Rending Bite', 'swoosh1', { hits: 2, power: 0.65 }), sp('Alpha Howl', 3, 'howls to the pack', { power: 0, rally: true, target: 'all' }), tint('briar_coyote', 'brightness(.7) contrast(1.3) saturate(1.4)')),
  SUB('burrow_brute', 'Burrow Brute', 380, 24, hit('Maul', 'swoosh1', { power: 1.1 }), sp('Ground Pound', 3, 'rears up on its hind legs', { power: 1.2, target: 'all' })),
  BOSS('thornmaw_treant', 'Thornmaw Treant', 640, 26, hit('Bramble Crush', 'swoosh1', { power: 1.15 }), sp('Thorn Storm', 3, 'coils its thorny limbs', { power: 1.3, target: 'all', poison: true, fx: 'fire1' }), { def: 9 }),

  // =============== World 2: Saltglass Shore (Lv 11-20) — healers and tides ===============
  C('sand_skitter', 'Sand Skitter', 'swarm', hit('Nip'), undefined, tint('thistle_wasp', 'sepia(1) saturate(.8) brightness(1.15)')),
  C('glasscrab', 'Glasscrab', 'tank', hit('Pinch'), sp('Shell Clamp', 3, 'draws its claws in', { power: 2 }), { hp: 150, atk: 18, def: 9 }),
  C('brine_wisp', 'Brine Wisp', 'support', hit('Spray', 'Ice3', { power: 0.9 }), sp('Tidal Mend', 2, undefined, { heal: true, fx: 'Cure2' })),
  C('tidecaller_gull', 'Tidecaller Gull', 'skirmisher', hit('Dive'), sp('Squall', 4, 'beats its wings', { power: 0.7, target: 'all' }), { spd: 17, atk: 20, scale: 0.9 }),
  C('urchin_roller', 'Urchin Roller', 'tank', hit('Spine Roll'), sp('Curl Up', 3, undefined, { power: 0, harden: true }), tint('puffcap', 'hue-rotate(250deg) saturate(1.5) brightness(.7)')),
  C('kelp_strangler', 'Kelp Strangler', 'skirmisher', hit('Lash', 'swoosh1', { poison: true })),
  C('salt_sprite', 'Salt Sprite', 'skirmisher', hit('Salt Sting', 'Ice3', { weaken: true, power: 0.9 }), undefined, tint('thistle_sprite', 'grayscale(.8) brightness(1.4)')),
  C('tidepool_eel', 'Tidepool Eel', 'skirmisher', hit('Jolt', 'bolt1_6', { stun: 0.25 }), undefined, tint('kelp_strangler', 'hue-rotate(60deg) saturate(1.4)')),
  C('pearl_oyster', 'Pearl Oyster', 'support', hit('Clap'), sp('Nacre Shield', 3, undefined, { power: 0, harden: true, target: 'all', fx: 'Ice3' }), tint('glasscrab', 'grayscale(.6) brightness(1.3)')),
  C('hermit_knight', 'Hermit Knight', 'tank', hit('Claw Lance', 'swoosh1', { power: 1.1 }), sp('Shell Charge', 3, 'retreats into its shell', { power: 1.9, stun: 0.4 }), tint('glasscrab', 'hue-rotate(-30deg) saturate(1.4) brightness(.85)')),
  C('driftwood_mimic', 'Driftwood Mimic', 'brute', hit('Splinter Bite', 'swoosh1', { power: 1.1 }), sp('Ambush', 3, 'creaks ominously', { power: 2.3 }), tint('lantern_eater', 'sepia(.9) hue-rotate(-15deg) brightness(.8)')),
  C('reef_siren', 'Reef Siren', 'support', hit('Lullaby', 'Ice3', { weaken: true, power: 0.8 }), sp('Sea Song', 2, undefined, { heal: true, fx: 'Cure2' }), tint('brine_wisp', 'hue-rotate(-60deg) saturate(1.5)')),
  SUB('saltshell_matriarch', 'The Saltshell Matriarch', 400, 25, hit('Crushing Claw', 'swoosh1', { power: 1.1 }), sp('Brood Guard', 3, undefined, { power: 0, harden: true, target: 'all', fx: 'Ice3' }), tint('glasscrab', 'hue-rotate(-40deg) saturate(1.6) brightness(.8)')),
  SUB('stormbeak', 'Stormbeak', 370, 27, hit('Talon Rake', 'swoosh1', { hits: 2, power: 0.6 }), sp('Thunderhead', 3, 'climbs into the clouds', { power: 1.2, target: 'all', fx: 'bolt1_6', stun: 0.2 }), tint('tidecaller_gull', 'grayscale(.7) brightness(.7) contrast(1.3)')),
  SUB('barnacle_golem', 'Barnacle Golem', 400, 25, hit('Slam', 'swoosh1', { power: 1.1 }), sp('Tidal Crash', 3, 'fills with seawater', { power: 1.25, target: 'all', fx: 'Ice3' }), { def: 12, spd: 6 }),
  SUB('anchor_wraith', 'The Anchor Wraith', 390, 27, hit('Chain Drag', 'swoosh1', { drain: true }), sp('Undertow', 3, 'drops its anchor', { power: 1.2, target: 'all', weaken: true, fx: 'Ice3' }), tint('brine_wisp', 'grayscale(1) brightness(.6) contrast(1.4)')),
  BOSS('drowned_bellringer', 'The Drowned Bellringer', 700, 27, hit('Toll', 'bolt1_6', { power: 1.1 }), sp('Drowning Knell', 3, 'raises its sunken bell', { power: 1.3, target: 'all', poison: true, fx: 'Ice3' })),

  // =============== World 3: Ashen Quarry (Lv 21-30) — burns and constructs ===============
  C('ember_beetle', 'Ember Beetle', 'swarm', hit('Hot Nip', 'fire1', { burn: true, power: 0.8 }), undefined, tint('thistle_wasp', 'hue-rotate(-60deg) saturate(2) brightness(.8)')),
  C('pebble_golem', 'Pebble Golem', 'swarm', hit('Pebble Punch'), undefined, { def: 6, ...tint('burrow_brute', 'grayscale(1) brightness(1.1)'), scale: 0.6 }),
  C('cinderling', 'Cinderling', 'skirmisher', hit('Ember Spit', 'fire1', { burn: true }), undefined, { hp: 95 }),
  C('soot_bat', 'Soot Bat', 'skirmisher', hit('Soot Cloud', 'puff', { weaken: true, power: 0.9 }), undefined, tint('thistle_wasp', 'grayscale(1) brightness(.45) contrast(1.4)')),
  C('rockjaw_mole', 'Rockjaw Mole', 'tank', hit('Gnaw'), sp('Cave-in', 3, 'burrows beneath you', { power: 1, target: 'all' }), { hp: 160, def: 10 }),
  C('ash_wraith', 'Ash Wraith', 'skirmisher', hit('Smother', 'puff', { drain: true }), undefined, { spd: 15, atk: 21 }),
  C('clinker_turtle', 'Clinker Turtle', 'tank', hit('Shell Bash'), sp('Cool Down', 3, undefined, { power: 0, harden: true }), tint('mossback_toad', 'grayscale(.8) sepia(.4) brightness(.7)')),
  C('slagback_lizard', 'Slagback Lizard', 'brute', hit('Tail Whip'), sp('Slag Spray', 4, 'glows red-hot', { power: 0.8, target: 'all', burn: true, fx: 'fire1' }), { hp: 150, atk: 21 }),
  C('magma_slug', 'Magma Slug', 'support', hit('Ooze', 'fire1', { burn: true, power: 0.7 }), sp('Smelt', 2, undefined, { heal: true, fx: 'Cure2' }), tint('puffcap', 'hue-rotate(-50deg) saturate(2.2) brightness(.85)')),
  C('pickaxe_ghoul', 'Pickaxe Ghoul', 'skirmisher', hit('Pick Strike', 'swoosh1', { hits: 2, power: 0.6 }), undefined, tint('ash_wraith', 'sepia(.6) brightness(.8)')),
  C('bellows_imp', 'Bellows Imp', 'support', hit('Puff', 'fire1'), sp('Stoke the Fire', 3, undefined, { power: 0, rally: true, target: 'all', fx: 'fire1' }), tint('cinderling', 'hue-rotate(30deg) saturate(1.3)')),
  C('runaway_minecart', 'Runaway Minecart', 'brute', hit('Rattle'), sp('Full Speed', 3, 'rolls back for a run-up', { power: 2.1, stun: 0.4 }), tint('burrow_brute', 'sepia(1) hue-rotate(-20deg) brightness(.7)')),
  SUB('crucible_hound', 'The Crucible Hound', 380, 27, hit('Molten Fang', 'fire1', { burn: true }), sp('Firestorm', 3, 'opens its glowing maw', { power: 1.15, target: 'all', burn: true, fx: 'fire1' }), tint('briar_coyote', 'hue-rotate(-40deg) saturate(2.2) brightness(.8)')),
  SUB('foreman_golem', 'Foreman Golem', 420, 26, hit('Hammerfist', 'swoosh1', { power: 1.15 }), sp('Quarry Quake', 3, 'pounds the ground', { power: 1.25, target: 'all', stun: 0.2 }), { def: 13, spd: 6 }),
  SUB('slagmother', 'The Slagmother', 420, 27, hit('Slag Lash', 'fire1', { burn: true }), sp('Molten Brood', 3, undefined, { heal: true, power: 1.4, fx: 'Cure2' }), tint('slagback_lizard', 'hue-rotate(-20deg) saturate(1.8) brightness(.75)')),
  SUB('overseer', 'The Overseer', 430, 28, hit('Whip Crack', 'swoosh1', { weaken: true }), sp('Double Shift', 3, 'rings the shift bell', { power: 0, rally: true, target: 'all', fx: 'bolt1_6' }), tint('foreman_golem', 'grayscale(.5) brightness(.65) contrast(1.4)')),
  BOSS('magmaw', 'Magmaw, the Hollow Furnace', 720, 28, hit('Molten Bite', 'fire1', { power: 1.15 }), sp('Furnace Breath', 3, 'inhales a roaring breath', { power: 1.35, target: 'all', burn: true, fx: 'fire1' })),

  // =============== World 4: Gloamwood (Lv 31-40) — poison, drain, sleep ===============
  C('dreamcap', 'Dreamcap', 'swarm', hit('Drowsy Puff', 'puff', { poison: true, power: 0.8 }), undefined, tint('puffcap', 'hue-rotate(220deg) brightness(.8)')),
  C('gloam_moth', 'Gloam Moth', 'swarm', hit('Dust Wing', 'puff', { poison: true }), undefined, { spd: 17, atk: 17 }),
  C('wisp_lantern', 'Wisp Lantern', 'support', hit('Flicker', 'bolt1_6'), sp("Will-o'-Mend", 2, undefined, { heal: true, fx: 'Cure2' })),
  C('hush_owl', 'Hush Owl', 'skirmisher', hit('Silent Talon', 'swoosh1', { stun: 0.25 }), undefined, tint('tidecaller_gull', 'hue-rotate(200deg) brightness(.55)')),
  C('mirewood_spider', 'Mirewood Spider', 'skirmisher', hit('Fang', 'swoosh1', { drain: true, poison: true })),
  C('gloam_wolf', 'Gloam Wolf', 'skirmisher', hit('Shadow Bite', 'swoosh1', { hits: 2, power: 0.6 }), sp('Moon Howl', 4, 'howls at the moon', { power: 0, rally: true, target: 'all' }), tint('briar_coyote', 'hue-rotate(210deg) brightness(.55) saturate(1.3)')),
  C('hollow_stag', 'Hollow Stag', 'brute', hit('Antler Charge', 'swoosh1', { power: 1.1 }), sp('Stampede', 3, 'lowers its antlers', { power: 0.9, target: 'all' })),
  C('mossguard', 'Mossguard', 'tank', hit('Root Slam'), sp('Overgrow', 3, undefined, { power: 0, harden: true, target: 'all' }), tint('root_snapper', 'hue-rotate(60deg) brightness(.7)')),
  C('bog_lurker', 'Bog Lurker', 'brute', hit('Drag Under', 'Ice3', { drain: true, power: 1.1 }), sp('Mire Grab', 3, 'sinks into the mud', { power: 2, stun: 0.4 }), tint('mossback_toad', 'hue-rotate(80deg) brightness(.5) saturate(.8)')),
  C('widow_vine', 'Widow Vine', 'support', hit('Thorn Kiss', 'swoosh1', { poison: true, power: 0.8 }), sp('Toxic Bloom', 3, 'unfurls black petals', { power: 0.6, target: 'all', poison: true }), tint('kelp_strangler', 'hue-rotate(200deg) brightness(.6)')),
  C('candle_wraith', 'Candle Wraith', 'skirmisher', hit('Wick Drain', 'fire1', { drain: true }), undefined, tint('wisp_lantern', 'hue-rotate(160deg) brightness(.9)')),
  C('lullaby_shade', 'Lullaby Shade', 'support', hit('Hush', 'puff', { weaken: true, power: 0.8 }), sp('Dream Mend', 2, undefined, { heal: true, fx: 'Cure2' }), tint('echo_of_regret', 'hue-rotate(80deg) brightness(.9)')),
  SUB('mother_of_moths', 'The Mother of Moths', 400, 28, hit('Choking Dust', 'puff', { poison: true }), sp('Blot the Moon', 3, 'spreads her vast wings', { power: 1.1, target: 'all', poison: true, weaken: true }), tint('gloam_moth', 'saturate(1.5) brightness(.75)')),
  SUB('hollow_king', 'The Hollow King', 420, 29, hit('Crown of Antlers', 'swoosh1', { power: 1.15 }), sp('Royal Stampede', 3, 'stamps a hoof three times', { power: 1.2, target: 'all', stun: 0.2 }), tint('hollow_stag', 'brightness(.6) contrast(1.4) saturate(1.3)')),
  SUB('sleepless_knight', 'The Sleepless Knight', 440, 28, hit('Cursed Blade', 'swoosh1', { power: 1.15 }), sp('Grave Sweep', 3, 'raises a blackened sword', { power: 1.2, target: 'all' }), { def: 14 }),
  SUB('granny_bogwort', 'Granny Bogwort', 410, 28, hit('Ladle Whack', 'swoosh1', { weaken: true }), sp('Bubbling Brew', 3, 'stirs a bubbling pot', { power: 1, target: 'all', poison: true, fx: 'puff' }), tint('lantern_eater', 'hue-rotate(90deg) brightness(.6)')),
  BOSS('night_gardener', 'The Night Gardener', 760, 29, hit('Thorned Shears', 'swoosh1', { power: 1.15, poison: true }), sp('Night Bloom', 3, 'spreads its branches over the moon', { power: 1.35, target: 'all', poison: true }), { def: 11, spd: 9 }),

  // =============== World 5: Shattered Spire (Lv 41-50) — hard hitters ===============
  C('glass_mite', 'Glass Mite', 'swarm', hit('Shard Bite', 'Ice3'), undefined, tint('thistle_wasp', 'hue-rotate(180deg) saturate(.5) brightness(1.4)')),
  C('shardwing', 'Shardwing', 'skirmisher', hit('Glass Talon'), sp('Shard Rain', 4, 'spirals upward', { power: 0.8, target: 'all', fx: 'Ice3' }), { spd: 18, atk: 22 }),
  C('crown_shard', 'Crown Shard', 'swarm', hit('Splinter', 'Ice3', { hits: 2, power: 0.55 }), undefined, tint('voidglass_sentinel', 'hue-rotate(60deg) saturate(1.4)')),
  C('echo_of_regret', 'Echo of Regret', 'skirmisher', hit('Whisper', 'puff', { drain: true }), undefined, { atk: 21 }),
  C('prism_hound', 'Prism Hound', 'skirmisher', hit('Refracting Bite', 'swoosh1', { power: 1.05 }), undefined, { atk: 23, spd: 15 }),
  C('null_wisp', 'Null Wisp', 'support', hit('Unlight', 'bolt1_6'), sp('Mend the Void', 2, undefined, { heal: true, fx: 'Cure2' }), tint('wisp_lantern', 'grayscale(1) brightness(.7) contrast(1.5)')),
  C('voidglass_sentinel', 'Voidglass Sentinel', 'tank', hit('Shard Lance', 'Ice3', { power: 1.05 }), sp('Prism Beam', 3, 'gathers light in its core', { power: 2.1, fx: 'bolt1_6' }), { def: 12 }),
  C('doubt_shade', 'Doubt Shade', 'skirmisher', hit('Second Guess', 'puff', { weaken: true, drain: true }), undefined, tint('echo_of_regret', 'hue-rotate(120deg) brightness(.7)')),
  C('rift_stalker', 'Rift Stalker', 'skirmisher', hit('Blink Strike', 'bolt1_6', { stun: 0.25, power: 1.05 }), undefined, tint('prism_hound', 'hue-rotate(80deg) brightness(.6)')),
  C('mirror_knight', 'Mirror Knight', 'tank', hit('Reflected Blade', 'swoosh1', { power: 1.05 }), sp('Polish', 3, undefined, { power: 0, harden: true, target: 'all', fx: 'Ice3' }), tint('sleepless_knight', 'grayscale(.4) brightness(1.3) hue-rotate(180deg)')),
  C('shard_seraph', 'Shard Seraph', 'support', hit('Halo Cut', 'Ice3'), sp('Judgment Light', 3, 'spreads glass wings', { power: 0.9, target: 'all', weaken: true, fx: 'bolt1_6' }), tint('shardwing', 'hue-rotate(40deg) brightness(1.3)')),
  C('star_eater', 'Star Eater', 'brute', hit('Swallow Light', 'bolt1_6', { power: 1.15, drain: true }), sp('Collapse', 3, 'goes completely dark', { power: 2.4, fx: 'bolt1_6' }), tint('lantern_eater', 'hue-rotate(240deg) brightness(.5) saturate(2)')),
  SUB('prism_colossus', 'The Prism Colossus', 440, 29, hit('Prism Fist', 'Ice3', { power: 1.15 }), sp('Refraction', 3, 'splits into blinding light', { power: 1.2, target: 'all', stun: 0.25, fx: 'bolt1_6' }), tint('voidglass_sentinel', 'saturate(2) brightness(1.1)')),
  SUB('gate_warden', 'The Gate Warden', 460, 29, hit('Keyblade', 'swoosh1', { power: 1.1 }), sp('Seal the Gate', 3, undefined, { power: 0, harden: true, target: 'all', fx: 'Ice3' }), tint('mirror_knight', 'sepia(.8) hue-rotate(-10deg) saturate(1.5)')),
  SUB('unmade_archivist', 'The Unmade Archivist', 460, 29, hit('Erase', 'bolt1_6', { power: 1.15 }), sp('Unwriting', 3, 'opens a blank book', { power: 1.25, target: 'all', weaken: true, fx: 'bolt1_6' }), { def: 13, spd: 10 }),
  SUB('last_herald', 'The Last Herald', 450, 30, hit('Doom Trumpet', 'bolt1_6', { stun: 0.2 }), sp('Final Fanfare', 3, 'raises a cracked horn', { power: 1.3, target: 'all', fx: 'bolt1_6' }), tint('shard_seraph', 'grayscale(.6) brightness(.6) contrast(1.4)')),
  BOSS('fractured_sovereign', 'The Fractured Sovereign', 800, 31, hit('Crystal Scepter', 'Ice3', { power: 1.2 }), sp('Shattering Decree', 3, 'cracks the sky with its scepter', { power: 1.4, target: 'all', fx: 'bolt1_6' }), { def: 12, spd: 10 }),
];

// Borrowed sprites must point at a creature that has (or will have) its own file; resolve chains to the original 33.
const ORIGINAL = new Set(['mossback_toad', 'bramble_cub', 'briar_coyote', 'thistle_wasp', 'puffcap', 'thistle_sprite', 'lantern_eater', 'burrow_brute', 'thornmaw_treant',
  'glasscrab', 'brine_wisp', 'tidecaller_gull', 'kelp_strangler', 'barnacle_golem', 'drowned_bellringer', 'cinderling', 'rockjaw_mole', 'slagback_lizard', 'ash_wraith',
  'foreman_golem', 'magmaw', 'gloam_moth', 'hollow_stag', 'mirewood_spider', 'wisp_lantern', 'sleepless_knight', 'night_gardener', 'voidglass_sentinel', 'shardwing',
  'echo_of_regret', 'prism_hound', 'unmade_archivist', 'fractured_sovereign']);
export const CREATURES: Record<string, Creature> = Object.fromEntries(LIST.map((c) => [c.key, c]));
for (const c of LIST) {
  let a = c.art;
  while (a && !ORIGINAL.has(a) && CREATURES[a]?.art) a = CREATURES[a].art;
  if (a && !ORIGINAL.has(a)) a = undefined;
  c.art = a;
  c.boss = c.rank === 'boss' || c.rank === 'sub';
}

export interface World { key: string; regulars: string[]; subBosses: string[]; boss: string }
/** Creature keys per world, in the order they appear (sub-area pools slide along `regulars`). */
export const WORLDS: World[] = [0, 1, 2, 3, 4].map((w) => {
  const block = LIST.slice(w * 17, w * 17 + 17);
  return { key: String(w), regulars: block.slice(0, 12).map((c) => c.key), subBosses: block.slice(12, 16).map((c) => c.key), boss: block[16].key };
});
LIST.forEach((c, i) => setWorldOf(c.key, Math.floor(i / 17)));
