import type { Group } from '../game/types';
import type { Anim, Fx } from './data';
import { ELEMENT_INFO, themeElement, type Element } from './elements';

/**
 * Job skills. Each role (group) has a list of skills that unlock automatically as a job levels up.
 * In battle a hero brings: the basic attack, up to 4 chosen actives (the loadout), and the limit break.
 * Passives always apply once unlocked.
 */
export type SkillType = 'basic' | 'active' | 'limit' | 'passive';
export type SkillTarget = 'enemy' | 'enemies' | 'ally' | 'party' | 'self' | 'fallen';

export interface FoeEffect {
  bleed?: number; // turns
  poison?: number;
  burn?: number; // turns
  stun?: number; // chance 0..1 to skip the target's next turn
  weaken?: number; // turns: deals 25% less damage
  expose?: number; // turns: takes 25% more damage
}
export interface AllyEffect {
  taunt?: number;
  guard?: number;
  laststand?: number;
  regen?: number;
  rally?: number; // turns: deal 20% more damage
  bulwark?: number; // turns: the user takes 50% less damage (self only)
  barrier?: number; // shield worth this × caster's MAG
  cleanse?: boolean;
}

export interface Skill {
  id: string;
  name: string;
  group: Group;
  type: SkillType;
  unlock: number; // job level
  mp: number;
  cooldown: number;
  target: SkillTarget;
  anim: Anim;
  fx: Fx;
  text: string;
  el?: Element; // elemental damage (plain attacks take the weapon's element instead)
  dmg?: { power: number; stat?: 'atk' | 'mag'; hits?: number; crit?: number; execute?: number };
  heal?: { power?: number; pct?: number; revive?: boolean };
  foe?: FoeEffect;
  ally?: AllyEffect; // applied to the skill's ally target(s): self, one ally or the party
  selfAlso?: AllyEffect; // extra effect on the user (e.g. Judgment taunts)
}

/** Passive effects, summed over a hero's unlocked passives. */
export interface Passives {
  hpPct: number; defPct: number; atkPct: number; magPct: number; mpPct: number;
  crit: number; critMult: number; healPct: number; takenPct: number;
  counter: number; // chance to strike back when hit
  secondWind: boolean; // once per fight: heal 25% when dropping below 30%
  vanguard: number; // damage bonus while taunting
  ironWill: boolean; // guard also heals the party 5%
  tickHalf: boolean; // poison/burn/bleed hurt half as much
  opportunist: number; // bonus vs targets under 40% HP
  bloodlust: number; // bonus vs bleeding targets
  momentum: boolean; // kills restore 10% MP and 20 limit
  burstCd: number; // cooldown reduction for every active
  meditate: number; // MP regained per turn (fraction of max)
  serenity: number; // party damage reduction while this hero stands
  angel: boolean; // once per fight: the first ally who would fall stays at 1 HP
  overflow: boolean; // overhealing becomes a barrier
  elBoost: number; // bonus damage with the job's own element
  elGuard: number; // less damage taken from the job's own element
}

export const NO_PASSIVES: Passives = {
  hpPct: 0, defPct: 0, atkPct: 0, magPct: 0, mpPct: 0, crit: 0, critMult: 0, healPct: 0, takenPct: 0,
  counter: 0, secondWind: false, vanguard: 0, ironWill: false, tickHalf: false, opportunist: 0, bloodlust: 0,
  momentum: false, burstCd: 0, meditate: 0, serenity: 0, angel: false, overflow: false, elBoost: 0, elGuard: 0,
};

type P = Partial<Passives>;
const PASSIVE_FX: Record<string, P> = {
  thick_skin: { hpPct: 0.1 }, counter: { counter: 0.25 }, iron_will: { ironWill: true }, second_wind: { secondWind: true },
  vanguard: { vanguard: 0.15 }, stalwart: { tickHalf: true }, unbreakable: { defPct: 0.15, hpPct: 0.1 },
  deep_well: { mpPct: 0.2 }, gentle_touch: { healPct: 0.15 }, meditate: { meditate: 0.04 }, guardian_angel: { angel: true },
  overflow: { overflow: true }, serenity: { serenity: 0.08 }, font: { magPct: 0.15 },
  keen_edge: { crit: 0.05 }, bloodlust: { bloodlust: 0.15 }, opportunist: { opportunist: 0.25 }, momentum: { momentum: true },
  precision: { critMult: 0.5 }, relentless: { burstCd: 1 }, berserker: { atkPct: 0.2, takenPct: 0.1 },
  el_heart: { elBoost: 0.2, elGuard: 0.2 },
};

const S = (s: Omit<Skill, 'mp' | 'cooldown' | 'anim' | 'fx' | 'target'> & Partial<Skill>): Skill =>
  ({ mp: 0, cooldown: 0, anim: 'cast', fx: 'puff', target: 'self', ...s }) as Skill;

export const SKILLS: Skill[] = [
  // ---------------- Hearth (Tank) ----------------
  S({ id: 'strike', group: 'hearth', type: 'basic', unlock: 1, name: 'Strike', target: 'enemy', anim: 'slash', fx: 'swoosh1', dmg: { power: 1 }, text: 'A basic attack.' }),
  S({ id: 'taunt', group: 'hearth', type: 'active', unlock: 1, name: 'Taunt', mp: 6, ally: { taunt: 3 }, text: 'Enemies must target you for 2 turns, and you take 15% less damage.' }),
  S({ id: 'guard', group: 'hearth', type: 'active', unlock: 1, name: 'Shield Wall', cooldown: 3, target: 'party', fx: 'Ice3', ally: { guard: 2 }, text: 'The whole party takes 30% less damage until your next turn.' }),
  S({ id: 'bash', group: 'hearth', type: 'active', unlock: 2, name: 'Shield Bash', mp: 6, cooldown: 2, target: 'enemy', anim: 'slash', fx: 'swoosh1', dmg: { power: 0.8 }, foe: { stun: 0.7 }, text: 'A light hit that usually stuns: the target loses its next turn (and any attack it was winding up).' }),
  S({ id: 'thick_skin', group: 'hearth', type: 'passive', unlock: 5, name: 'Thick Skin', text: '+10% max HP.' }),
  S({ id: 'rally', group: 'hearth', type: 'active', unlock: 6, name: 'Rally', mp: 8, cooldown: 3, target: 'party', fx: 'bolt1_6', ally: { rally: 3 }, text: 'The party deals 20% more damage for 2 turns.' }),
  S({ id: 'counter', group: 'hearth', type: 'passive', unlock: 9, name: 'Counter', text: '25% chance to strike back when hit.' }),
  S({ id: 'bulwark', group: 'hearth', type: 'active', unlock: 11, name: 'Bulwark', mp: 10, cooldown: 3, fx: 'Ice3', ally: { taunt: 3, bulwark: 3 }, text: 'Taunt, and take 50% less damage yourself for 2 turns.' }),
  S({ id: 'iron_will', group: 'hearth', type: 'passive', unlock: 14, name: 'Iron Will', text: 'Shield Wall also heals the party for 5% of max HP.' }),
  S({ id: 'cleave', group: 'hearth', type: 'active', unlock: 16, name: 'Cleave', mp: 8, target: 'enemies', anim: 'slash', fx: 'swoosh1', dmg: { power: 0.7 }, text: 'Hit every enemy.' }),
  S({ id: 'second_wind', group: 'hearth', type: 'passive', unlock: 19, name: 'Second Wind', text: 'Once per fight, heal 25% when you drop below 30% HP.' }),
  S({ id: 'intimidate', group: 'hearth', type: 'active', unlock: 22, name: 'Intimidate', mp: 10, cooldown: 3, target: 'enemies', fx: 'puff', foe: { weaken: 3 }, text: 'Every enemy deals 25% less damage for 2 turns.' }),
  S({ id: 'vanguard', group: 'hearth', type: 'passive', unlock: 25, name: 'Vanguard', text: '+15% damage while taunting.' }),
  S({ id: 'quake', group: 'hearth', type: 'active', unlock: 28, name: 'Earthshaker', mp: 14, cooldown: 4, target: 'enemies', anim: 'slash', fx: 'puff', dmg: { power: 1 }, foe: { stun: 0.3 }, text: 'Hit every enemy, with a 30% chance to stun each.' }),
  S({ id: 'stalwart', group: 'hearth', type: 'passive', unlock: 32, name: 'Stalwart', text: 'Poison, burns and bleeding hurt you half as much.' }),
  S({ id: 'aegis', group: 'hearth', type: 'active', unlock: 35, name: 'Aegis', mp: 16, cooldown: 5, target: 'party', fx: 'Ice3', ally: { guard: 2, barrier: 0 }, text: 'Shield Wall plus a barrier on everyone worth 15% of your max HP.' }),
  S({ id: 'unbreakable', group: 'hearth', type: 'passive', unlock: 40, name: 'Unbreakable', text: '+15% defense and +10% max HP.' }),
  S({ id: 'judgment', group: 'hearth', type: 'active', unlock: 45, name: 'Judgment', mp: 14, cooldown: 4, target: 'enemy', anim: 'slash', fx: 'bolt1_6', dmg: { power: 3 }, selfAlso: { taunt: 3 }, text: 'A crushing blow, and enemies turn to face you.' }),
  S({ id: 'limit', group: 'hearth', type: 'limit', unlock: 1, name: 'Last Stand', target: 'party', fx: 'bolt1_6', ally: { laststand: 3 }, text: 'For 2 turns no ally can fall below 1 HP.' }),

  // ---------------- Upkeep (Healer) ----------------
  S({ id: 'strike', group: 'upkeep', type: 'basic', unlock: 1, name: 'Smite', target: 'enemy', anim: 'thrust', fx: 'swoosh1', dmg: { power: 0.8 }, text: 'A basic attack.' }),
  S({ id: 'heal', group: 'upkeep', type: 'active', unlock: 1, name: 'Mend', mp: 8, target: 'ally', fx: 'Cure2', heal: { power: 2.2 }, text: 'Restore HP to the most wounded ally.' }),
  S({ id: 'regen', group: 'upkeep', type: 'active', unlock: 1, name: 'Renewal', mp: 6, cooldown: 3, target: 'party', fx: 'Cure2', ally: { regen: 3 }, text: 'The party regains 8% HP at the start of each of their next 3 turns.' }),
  S({ id: 'cleanse', group: 'upkeep', type: 'active', unlock: 2, name: 'Cleanse', mp: 6, cooldown: 2, target: 'party', fx: 'Cure2', heal: { pct: 0.1 }, ally: { cleanse: true }, text: 'Clear poison, burns, bleeding and weakness from the party, and heal 10%.' }),
  S({ id: 'deep_well', group: 'upkeep', type: 'passive', unlock: 5, name: 'Deep Well', text: '+20% max MP.' }),
  S({ id: 'ward', group: 'upkeep', type: 'active', unlock: 6, name: 'Ward', mp: 8, target: 'ally', fx: 'Ice3', ally: { barrier: 2.5 }, text: 'Shield the most wounded ally with a barrier that soaks damage.' }),
  S({ id: 'gentle_touch', group: 'upkeep', type: 'passive', unlock: 9, name: 'Gentle Touch', text: 'Your heals are 15% stronger.' }),
  S({ id: 'holy', group: 'upkeep', type: 'active', unlock: 11, name: 'Holy Light', mp: 6, target: 'enemy', fx: 'bolt1_6', el: 'light', dmg: { power: 1.6, stat: 'mag' }, text: 'Strike one enemy with light, powered by MAG.' }),
  S({ id: 'meditate', group: 'upkeep', type: 'passive', unlock: 14, name: 'Meditate', text: 'Regain 4% MP every turn.' }),
  S({ id: 'prayer', group: 'upkeep', type: 'active', unlock: 16, name: 'Prayer', mp: 14, cooldown: 2, target: 'party', fx: 'Cure2', heal: { power: 1.1 }, text: 'Heal the whole party.' }),
  S({ id: 'guardian_angel', group: 'upkeep', type: 'passive', unlock: 19, name: 'Guardian Angel', text: 'Once per fight, the first ally who would fall stays at 1 HP.' }),
  S({ id: 'sap', group: 'upkeep', type: 'active', unlock: 22, name: 'Sap Strength', mp: 10, cooldown: 3, target: 'enemies', fx: 'puff', foe: { weaken: 3 }, text: 'Every enemy deals 25% less damage for 2 turns.' }),
  S({ id: 'overflow', group: 'upkeep', type: 'passive', unlock: 25, name: 'Overflow', text: 'Healing past full HP becomes a barrier.' }),
  S({ id: 'revive', group: 'upkeep', type: 'active', unlock: 28, name: 'Raise', mp: 18, cooldown: 4, target: 'fallen', fx: 'Cure2', heal: { pct: 0.4, revive: true }, text: 'Bring a fallen ally back with 40% HP.' }),
  S({ id: 'serenity', group: 'upkeep', type: 'passive', unlock: 32, name: 'Serenity', text: 'While you stand, the party takes 8% less damage.' }),
  S({ id: 'sanctuary', group: 'upkeep', type: 'active', unlock: 35, name: 'Sanctuary', mp: 20, cooldown: 5, target: 'party', fx: 'Cure2', ally: { regen: 3, barrier: 1.2 }, text: 'Renewal plus a barrier on everyone.' }),
  S({ id: 'font', group: 'upkeep', type: 'passive', unlock: 40, name: 'Font of Power', text: '+15% MAG.' }),
  S({ id: 'miracle', group: 'upkeep', type: 'active', unlock: 45, name: 'Miracle', mp: 30, cooldown: 6, target: 'party', fx: 'Cure2', heal: { pct: 0.5, revive: true }, text: 'Revive every fallen ally and heal everyone for half their HP.' }),
  S({ id: 'limit', group: 'upkeep', type: 'limit', unlock: 1, name: 'Restoration', target: 'party', fx: 'Cure2', heal: { pct: 1 }, ally: { cleanse: true }, text: 'Fully heal the party and clear harmful effects.' }),

  // ---------------- Craft (DPS) ----------------
  S({ id: 'strike', group: 'craft', type: 'basic', unlock: 1, name: 'Strike', target: 'enemy', anim: 'slash', fx: 'swoosh1', dmg: { power: 1 }, text: 'A basic attack.' }),
  S({ id: 'bleed', group: 'craft', type: 'active', unlock: 1, name: 'Rend', mp: 5, target: 'enemy', anim: 'slash', fx: 'swoosh1', dmg: { power: 0.6 }, foe: { bleed: 3 }, text: 'A light hit that makes the target bleed for 3 turns.' }),
  S({ id: 'burst', group: 'craft', type: 'active', unlock: 1, name: 'Burst', cooldown: 2, target: 'enemy', anim: 'slash', fx: 'fire1', dmg: { power: 2.2 }, text: 'A heavy blow.' }),
  S({ id: 'double', group: 'craft', type: 'active', unlock: 2, name: 'Double Strike', mp: 4, target: 'enemy', anim: 'slash', fx: 'swoosh1', dmg: { power: 0.65, hits: 2 }, text: 'Two quick hits.' }),
  S({ id: 'keen_edge', group: 'craft', type: 'passive', unlock: 5, name: 'Keen Edge', text: '+5% critical chance.' }),
  S({ id: 'sunder', group: 'craft', type: 'active', unlock: 6, name: 'Sunder', mp: 6, cooldown: 2, target: 'enemy', anim: 'slash', fx: 'swoosh1', dmg: { power: 1 }, foe: { expose: 4 }, text: 'Crack the target\'s guard: it takes 25% more damage for 3 turns.' }),
  S({ id: 'bloodlust', group: 'craft', type: 'passive', unlock: 9, name: 'Bloodlust', text: '+15% damage against bleeding targets.' }),
  S({ id: 'whirlwind', group: 'craft', type: 'active', unlock: 11, name: 'Whirlwind', mp: 10, target: 'enemies', anim: 'slash', fx: 'swoosh1', dmg: { power: 0.8 }, text: 'Hit every enemy.' }),
  S({ id: 'opportunist', group: 'craft', type: 'passive', unlock: 14, name: 'Opportunist', text: '+25% damage against enemies under 40% HP.' }),
  S({ id: 'execute', group: 'craft', type: 'active', unlock: 16, name: 'Execute', mp: 8, cooldown: 2, target: 'enemy', anim: 'slash', fx: 'fire1', dmg: { power: 1.2, execute: 2.5 }, text: 'A finishing blow: 2.5× damage to enemies under 30% HP.' }),
  S({ id: 'momentum', group: 'craft', type: 'passive', unlock: 19, name: 'Momentum', text: 'Each kill restores 10% MP and fills your limit by 20.' }),
  S({ id: 'venom', group: 'craft', type: 'active', unlock: 22, name: 'Venom Edge', mp: 6, target: 'enemy', anim: 'slash', fx: 'puff', dmg: { power: 1 }, foe: { poison: 3 }, text: 'A hit that poisons the target for 3 turns.' }),
  S({ id: 'precision', group: 'craft', type: 'passive', unlock: 25, name: 'Precision', text: 'Critical hits deal 2× damage instead of 1.5×.' }),
  S({ id: 'flurry', group: 'craft', type: 'active', unlock: 28, name: 'Flurry', mp: 14, cooldown: 3, target: 'enemies', anim: 'slash', fx: 'swoosh1', dmg: { power: 0.55, hits: 4 }, text: 'Four hits on random enemies.' }),
  S({ id: 'relentless', group: 'craft', type: 'passive', unlock: 32, name: 'Relentless', text: 'Every skill with a cooldown is ready one turn sooner.' }),
  S({ id: 'mark', group: 'craft', type: 'active', unlock: 35, name: "Hunter's Mark", mp: 10, cooldown: 3, target: 'enemy', anim: 'thrust', fx: 'bolt1_6', dmg: { power: 1.2 }, foe: { expose: 4, bleed: 3 }, text: 'Expose the target and make it bleed.' }),
  S({ id: 'berserker', group: 'craft', type: 'passive', unlock: 40, name: 'Berserker', text: '+20% attack, but you take 10% more damage.' }),
  S({ id: 'annihilate', group: 'craft', type: 'active', unlock: 45, name: 'Annihilate', mp: 25, cooldown: 5, target: 'enemies', anim: 'slash', fx: 'fire1', dmg: { power: 2.2 }, text: 'A devastating strike on every enemy.' }),
  S({ id: 'limit', group: 'craft', type: 'limit', unlock: 1, name: 'Finisher', target: 'enemy', anim: 'slash', fx: 'bolt1_6', dmg: { power: 4.5, crit: 0.15 }, text: 'A devastating strike.' }),
];

/** Flavor names for the starting themes' first kit (basic, two starter actives, limit). */
const THEME_NAMES: Record<string, Record<string, string>> = {
  vowkeeper: { strike: 'Oath Strike', taunt: 'Steadfast Vow', guard: 'Shield of Devotion', limit: 'Undying Love' },
  guardian: { strike: 'Dad Swing', taunt: 'Dad Voice', guard: 'Protective Stance', limit: 'Last Stand' },
  purifier: { strike: 'Mop Smack', heal: 'Fresh Start', regen: 'Deep Clean', limit: 'Spotless' },
  wellspring: { strike: 'Rinse', heal: 'Healing Spring', regen: 'Morning Mist', limit: 'Font of Life' },
  woodwright: { strike: 'Measure Twice', bleed: 'Splinter', burst: 'Cut Once', limit: 'Master Joinery' },
  verdant: { strike: 'Prune', bleed: 'Overgrowth', burst: 'Thorn Lash', limit: 'Full Bloom' },
};

export const MAX_LOADOUT = 4;

/** Each theme's signature move (its strongest elemental skill). */
const SIGNATURE: Record<string, string> = {
  vowkeeper: 'Heartlight', guardian: "Dawnwarden's Wrath", shepherd: 'Stampede', scholar: 'Forbidden Chapter', purifier: 'Purge',
  wellspring: 'Geyser', woodwright: 'Raise the Beam', verdant: 'Worldroot', tinker: 'Overcharge', ember: 'Flambé',
  tidewarden: 'Riptide', steward: 'Audit', bard: 'Thunder Ballad', pilgrim: 'Stormrunner', sage: 'Enlightenment',
};
const RIDER: Record<Element, Pick<Skill, 'foe' | 'selfAlso'>> = {
  fire: { foe: { burn: 3 } },
  water: { foe: { weaken: 2 } },
  earth: { foe: { stun: 0.2 } },
  storm: { foe: { expose: 2 } },
  light: { selfAlso: { regen: 3 } },
  arcane: { foe: { poison: 3 } },
};
const EL_FX: Record<Element, Fx> = { fire: 'fire1', water: 'Ice3', earth: 'puff', storm: 'bolt1_6', light: 'bolt1_6', arcane: 'puff' };

/** The four elemental skills a job gets from its theme (same shapes per role, element and names from the theme). */
export function themeSkills(group: Group, theme?: string): Skill[] {
  const el = themeElement(theme);
  const W = ELEMENT_INFO[el].word;
  const r = RIDER[el];
  const fx = EL_FX[el];
  const sig = (theme && SIGNATURE[theme]) || `${W} Burst`;
  const heart = S({ id: 'el_heart', group, type: 'passive', unlock: 8, name: `${W} Heart`, el, text: `+20% ${ELEMENT_INFO[el].name} damage, and take 20% less ${ELEMENT_INFO[el].name} damage.` });
  const riderText = `${ELEMENT_INFO[el].name}: ${ELEMENT_INFO[el].rider}.`;
  const an = (w: string) => (/^[aeiou]/i.test(w) ? 'An' : 'A');
  if (group === 'hearth') return [
    S({ id: 'el_1', group, type: 'active', unlock: 1, name: `${W} Slam`, mp: 5, target: 'enemy', anim: 'slash', fx, el, dmg: { power: 0.9 }, ...r, text: `${an(el)} ${ELEMENT_INFO[el].name.toLowerCase()} blow. ${riderText}` }),
    S({ id: 'el_2', group, type: 'active', unlock: 3, name: `${W} Bastion`, mp: 8, cooldown: 3, fx, el, ally: { taunt: 3, barrier: 2 }, text: 'Taunt, and raise a barrier on yourself.' }),
    heart,
    S({ id: 'el_3', group, type: 'active', unlock: 20, name: sig, mp: 14, cooldown: 4, target: 'enemies', anim: 'slash', fx, el, dmg: { power: 1.2 }, ...r, text: `Your signature move: ${ELEMENT_INFO[el].name} damage to every enemy. ${riderText}` }),
  ];
  if (group === 'upkeep') return [
    S({ id: 'el_1', group, type: 'active', unlock: 1, name: `${W} Bolt`, mp: 5, target: 'enemy', fx, el, dmg: { power: 1.3, stat: 'mag' }, ...r, text: `${ELEMENT_INFO[el].name} magic at one enemy, powered by MAG. ${riderText}` }),
    S({ id: 'el_2', group, type: 'active', unlock: 3, name: `${W} Blessing`, mp: 10, cooldown: 2, target: 'party', fx: 'Cure2', el, heal: { power: 0.7 }, ally: { rally: 2 }, text: 'Heal the party a little and they deal 20% more damage for a turn.' }),
    heart,
    S({ id: 'el_3', group, type: 'active', unlock: 20, name: sig, mp: 16, cooldown: 4, target: 'enemies', fx, el, dmg: { power: 1.2, stat: 'mag' }, ...r, text: `Your signature move: ${ELEMENT_INFO[el].name} magic on every enemy. ${riderText}` }),
  ];
  return [
    S({ id: 'el_1', group, type: 'active', unlock: 1, name: `${W} Edge`, mp: 4, target: 'enemy', anim: 'slash', fx, el, dmg: { power: 1.2 }, ...r, text: `${an(el)} ${ELEMENT_INFO[el].name.toLowerCase()} strike. ${riderText}` }),
    S({ id: 'el_2', group, type: 'active', unlock: 3, name: `${W} Sweep`, mp: 8, cooldown: 2, target: 'enemies', anim: 'slash', fx, el, dmg: { power: 0.7 }, ...r, text: `${ELEMENT_INFO[el].name} damage to every enemy. ${riderText}` }),
    heart,
    S({ id: 'el_3', group, type: 'active', unlock: 20, name: sig, mp: 14, cooldown: 4, target: 'enemy', anim: 'slash', fx, el, dmg: { power: 2.6 }, ...r, text: `Your signature move: a huge ${ELEMENT_INFO[el].name.toLowerCase()} hit. ${riderText}` }),
  ];
}

/** Every skill a job can learn: its role's skills plus its theme's elemental skills, in unlock order. */
export const skillsOf = (group: Group, theme?: string) =>
  [...SKILLS.filter((s) => s.group === group), ...themeSkills(group, theme)].sort((a, b) => a.unlock - b.unlock);
export const skillName = (s: Skill, theme?: string) => (theme && THEME_NAMES[theme]?.[s.id]) || s.name;
export const unlockedSkills = (group: Group, level: number, theme?: string) => skillsOf(group, theme).filter((s) => s.unlock <= level);
export const skillsUnlockedAt = (group: Group, level: number, theme?: string) => skillsOf(group, theme).filter((s) => s.unlock === level && s.type !== 'basic' && s.type !== 'limit');

/** The actives a hero brings: their saved picks that are unlocked, topped up in unlock order. */
export function loadoutFor(group: Group, level: number, saved?: string[], theme?: string): string[] {
  const actives = unlockedSkills(group, level, theme).filter((s) => s.type === 'active').map((s) => s.id);
  const pick = (saved ?? []).filter((id) => actives.includes(id)).slice(0, MAX_LOADOUT);
  // Default top-up: the two role starters, then the theme's elemental skills (strongest first), then the rest.
  const starters = actives.filter((id) => !id.startsWith('el_')).slice(0, 2);
  const elemental = actives.filter((id) => id.startsWith('el_')).reverse();
  for (const id of [...starters, ...elemental, ...actives]) if (pick.length < MAX_LOADOUT && !pick.includes(id)) pick.push(id);
  return pick;
}

/** The skills a hero has in battle, in panel order: basic, loadout, limit. */
export function battleKit(group: Group, theme: string, level: number, saved?: string[]): Skill[] {
  const all = skillsOf(group, theme);
  const named = (s: Skill) => ({ ...s, name: skillName(s, theme) });
  return [
    named(all.find((s) => s.type === 'basic')!),
    ...loadoutFor(group, level, saved, theme).map((id) => named(all.find((s) => s.id === id)!)),
    named(all.find((s) => s.type === 'limit')!),
  ];
}

export function passivesFor(group: Group, level: number, theme?: string): Passives {
  const p: Passives = { ...NO_PASSIVES };
  for (const s of unlockedSkills(group, level, theme)) {
    if (s.type !== 'passive') continue;
    for (const [k, v] of Object.entries(PASSIVE_FX[s.id] ?? {})) {
      const key = k as keyof Passives;
      (p as unknown as Record<string, number | boolean>)[key] = typeof v === 'boolean' ? v : (p[key] as number) + (v as number);
    }
  }
  return p;
}
