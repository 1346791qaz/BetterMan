import { rng, type Rng } from '../game/core';
import type { Group } from '../game/types';
import { abilitiesFor, abilityName, CREATURES, outfitFor, type Ability, type Anim, type Creature, type Fx, type Move } from './data';

export interface Status {
  taunt?: number; // turns left: enemies must target this unit
  guard?: number; // rounds left: party takes 40% less damage
  laststand?: number; // turns left: allies can't drop below 1 HP
  regen?: number;
  bleed?: { turns: number; dmg: number };
  poison?: { turns: number };
  burn?: { turns: number };
}

export interface Unit {
  uid: string;
  side: 'party' | 'enemy';
  name: string;
  sprite: string; // outfit or creature key
  level: number;
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  atk: number;
  mag: number;
  def: number;
  spd: number;
  crit: number;
  ko: boolean;
  status: Status;
  // party
  jobId?: string;
  group?: Group;
  theme?: string;
  abilities?: Ability[];
  cooldowns: Record<string, number>;
  limit: number;
  // enemy
  creature?: string;
  turns: number;
  telegraphed?: boolean;
}

export interface Result { target: string; amount: number; heal?: boolean; crit?: boolean; ko?: boolean; note?: string }
export interface BattleEvent {
  actor: string;
  label: string; // ability or move name shown in the banner
  kind: 'attack' | 'heal' | 'buff' | 'telegraph' | 'tick';
  anim?: Anim;
  fx?: Fx;
  results: Result[];
  message: string;
}

export interface Battle {
  units: Unit[];
  queue: string[];
  round: number;
  seed: number;
  outcome?: 'win' | 'lose';
}

// ---------- Building units ----------
export interface HeroInput {
  jobId: string;
  name: string;
  group: Group;
  theme: string;
  level: number;
  stats: Record<string, number>; // equipped gear totals
}

export function makeHero(h: HeroInput, idx: number): Unit {
  const L = h.level;
  const s = (k: string) => h.stats[k] ?? 0;
  let hp = 180 + 45 * L;
  let atk = 14 + 5 * L;
  let mag = 12 + 3 * L;
  let def = 4 + 1.5 * L;
  let mp = 30 + 2.5 * L;
  let crit = 0.05;
  const spd = 9 + L * 0.1 + s('Haste') * 0.3;
  if (h.group === 'hearth') {
    hp = hp * 1.35 + 6 * s('Vitality');
    def = def * 1.5 + 0.5 * s('Resolve');
    atk *= 0.9;
  } else if (h.group === 'upkeep') {
    hp *= 0.95;
    mag = 14 + 4.5 * L + 1.2 * s('Mind');
    mp = mp * 1.4 + 1.5 * s('Spirit');
    atk *= 0.75;
  } else {
    atk = atk * 1.25 + s('Might');
    crit += s('Precision') / 400;
  }
  return {
    uid: `p${idx}`, side: 'party', name: h.name, sprite: outfitFor(h.theme, h.group), level: L,
    maxHp: Math.round(hp), hp: Math.round(hp), maxMp: Math.round(mp), mp: Math.round(mp),
    atk: Math.round(atk), mag: Math.round(mag), def: Math.round(def), spd, crit, ko: false, status: {},
    jobId: h.jobId, group: h.group, theme: h.theme, abilities: abilitiesFor(h.group, h.theme), cooldowns: {}, limit: 0, turns: 0,
  };
}

/** Global difficulty knobs, tuned by simulation (see battle.test.ts). */
export let ENEMY_HP = 0.65;
export let ENEMY_ATK = 4.0;
const GROW_FROM = 4;
export let HP_GROW = 0.02;
export let ATK_GROW = 0.03;
export const tune = (hp: number, atk: number, hpGrow = HP_GROW, atkGrow = ATK_GROW) => { ENEMY_HP = hp; ENEMY_ATK = atk; HP_GROW = hpGrow; ATK_GROW = atkGrow; };
/** Extra growth per level past Lv 4 so later zones keep pace with geared heroes (tuned by simulation). */
const grow = (level: number, rate: number) => 1 + rate * Math.max(0, level - GROW_FROM);

export function makeEnemy(key: string, level: number, idx: number, boss = false): Unit {
  const c = CREATURES[key];
  const k = 1 + 0.22 * (level - 1);
  const hp = Math.round(c.hp * k * ENEMY_HP * grow(level, HP_GROW) * (boss ? 1.15 : 1));
  return {
    uid: `e${idx}`, side: 'enemy', name: c.name, sprite: key, level, maxHp: hp, hp, maxMp: 0, mp: 0,
    atk: Math.round(c.atk * (1 + 0.16 * (level - 1)) * ENEMY_ATK * grow(level, ATK_GROW)), mag: 0, def: Math.round(c.def + level * 0.5), spd: c.spd,
    crit: 0.04, ko: false, status: {}, creature: key, cooldowns: {}, limit: 0, turns: 0,
  };
}

export function newBattle(party: Unit[], enemies: Unit[], seed: number): Battle {
  return { units: [...party, ...enemies], queue: [], round: 0, seed };
}

// ---------- Helpers ----------
const R = (b: Battle): Rng => {
  b.seed = (b.seed + 0x9e3779b9) >>> 0;
  return rng(b.seed);
};
export const unit = (b: Battle, uid: string) => b.units.find((u) => u.uid === uid)!;
export const alive = (b: Battle, side: 'party' | 'enemy') => b.units.filter((u) => u.side === side && !u.ko);

function checkOutcome(b: Battle) {
  if (!alive(b, 'enemy').length) b.outcome = 'win';
  else if (!alive(b, 'party').length) b.outcome = 'lose';
}

function hurt(b: Battle, t: Unit, raw: number, r: Rng, critChance: number): Result {
  let dmg = raw * (0.9 + r.next() * 0.2) * (60 / (60 + t.def));
  const crit = r.chance(critChance);
  if (crit) dmg *= 1.5;
  if (t.side === 'party') {
    if (alive(b, 'party').some((u) => u.status.guard)) dmg *= 0.6;
    if (t.status.taunt) dmg *= 0.75;
  }
  let amount = Math.max(1, Math.round(dmg));
  const floor = t.side === 'party' && alive(b, 'party').some((u) => u.status.laststand) ? 1 : 0;
  if (t.hp - amount < floor) amount = t.hp - floor;
  t.hp -= amount;
  if (t.side === 'party') t.limit = Math.min(100, t.limit + (amount / t.maxHp) * 60);
  let ko = false;
  if (t.hp <= 0) {
    t.hp = 0;
    t.ko = true;
    t.status = {};
    ko = true;
  }
  return { target: t.uid, amount, crit, ko };
}

function mend(t: Unit, amount: number): Result {
  const a = Math.max(0, Math.min(t.maxHp - t.hp, Math.round(amount)));
  t.hp += a;
  return { target: t.uid, amount: a, heal: true };
}

// ---------- Turn order ----------
/** Advance to the next actor. Returns its uid plus any start-of-turn ticks (regen, bleed, poison). */
export function nextTurn(b: Battle): { uid: string | null; ticks: BattleEvent[] } {
  checkOutcome(b);
  if (b.outcome) return { uid: null, ticks: [] };
  const ticks: BattleEvent[] = [];
  for (let guard = 0; guard < 50; guard++) {
    if (!b.queue.length) {
      b.round++;
      const r = R(b);
      b.queue = b.units.filter((u) => !u.ko).map((u) => ({ u, k: u.spd + r.next() * 4 })).sort((a, c) => c.k - a.k).map((x) => x.u.uid);
    }
    const uid = b.queue.shift()!;
    const u = unit(b, uid);
    if (u.ko) continue;
    ticks.push(...startOfTurn(b, u));
    checkOutcome(b);
    if (b.outcome) return { uid: null, ticks };
    if (u.ko) continue; // a tick finished it off: move on to the next actor
    return { uid, ticks };
  }
  return { uid: null, ticks };
}

function startOfTurn(b: Battle, u: Unit): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const st = u.status;
  if (st.guard) st.guard--;
  if (st.taunt) st.taunt--;
  if (st.laststand) st.laststand--;
  for (const k of Object.keys(u.cooldowns)) if (u.cooldowns[k] > 0) u.cooldowns[k]--;
  if (st.regen) {
    st.regen--;
    const res = mend(u, u.maxHp * 0.08);
    if (res.amount) ev.push({ actor: u.uid, label: 'Regen', kind: 'tick', fx: 'Cure2', results: [res], message: `${u.name} regenerates.` });
  }
  if (st.poison) {
    const r = R(b);
    const res = hurt(b, u, u.maxHp * 0.06 * (60 + u.def) / 60, r, 0);
    st.poison = st.poison.turns > 1 ? { turns: st.poison.turns - 1 } : undefined;
    ev.push({ actor: u.uid, label: 'Poison', kind: 'tick', fx: 'puff', results: [res], message: `${u.name} suffers from poison.` });
  }
  if (st.burn) {
    const r = R(b);
    const res = hurt(b, u, u.maxHp * 0.06 * (60 + u.def) / 60, r, 0);
    st.burn = st.burn.turns > 1 ? { turns: st.burn.turns - 1 } : undefined;
    ev.push({ actor: u.uid, label: 'Burn', kind: 'tick', fx: 'fire1', results: [res], message: `${u.name} is burning.` });
  }
  if (st.bleed) {
    const r = R(b);
    const res = hurt(b, u, st.bleed.dmg * (60 + u.def) / 60, r, 0);
    st.bleed = st.bleed.turns > 1 ? { turns: st.bleed.turns - 1, dmg: st.bleed.dmg } : undefined;
    ev.push({ actor: u.uid, label: 'Bleed', kind: 'tick', results: [res], message: `${u.name} bleeds.` });
  }
  return ev;
}

// ---------- Party actions ----------
export function usable(u: Unit, a: Ability) {
  if (a.slot === 'limit') return u.limit >= 100;
  return u.mp >= a.mp && !(u.cooldowns[a.id] > 0);
}

export function heroAct(b: Battle, uid: string, abilityId: string, targetUid?: string): BattleEvent {
  const u = unit(b, uid);
  const a = u.abilities!.find((x) => x.id === abilityId)!;
  const r = R(b);
  const idx = u.abilities!.indexOf(a);
  const label = abilityName(u.group!, u.theme!, idx);
  u.mp -= a.mp;
  if (a.cooldown) u.cooldowns[a.id] = a.cooldown + 1;
  if (a.slot === 'limit') u.limit = 0;
  else u.limit = Math.min(100, u.limit + 10);
  u.turns++;
  const foes = alive(b, 'enemy');
  const friends = alive(b, 'party');
  const pickFoe = () => (targetUid && foes.find((f) => f.uid === targetUid)) || foes[0];
  const results: Result[] = [];
  let kind: BattleEvent['kind'] = 'attack';
  let message = '';
  switch (a.kind) {
    case 'attack':
    case 'burst':
    case 'finisher': {
      const t = pickFoe();
      results.push(hurt(b, t, u.atk * a.power, r, u.crit + (a.kind === 'finisher' ? 0.15 : 0)));
      message = `${u.name} uses ${label} on ${t.name}.`;
      break;
    }
    case 'bleed': {
      const t = pickFoe();
      const res = hurt(b, t, u.atk * a.power, r, u.crit);
      if (!t.ko) t.status.bleed = { turns: 3, dmg: Math.round(u.atk * 0.35) };
      results.push({ ...res, note: t.ko ? undefined : 'Bleeding' });
      message = `${u.name} uses ${label}. ${t.name} is bleeding.`;
      break;
    }
    case 'taunt':
      kind = 'buff';
      u.status.taunt = 3;
      results.push({ target: u.uid, amount: 0, note: 'Taunt' });
      message = `${u.name} uses ${label}. Enemies turn to face them.`;
      break;
    case 'guard':
      kind = 'buff';
      u.status.guard = 2;
      friends.forEach((f) => results.push({ target: f.uid, amount: 0, note: 'Guard' }));
      message = `${u.name} uses ${label}. The party braces.`;
      break;
    case 'laststand':
      kind = 'buff';
      u.status.laststand = 3;
      friends.forEach((f) => results.push({ target: f.uid, amount: 0, note: 'Last Stand' }));
      message = `${u.name} uses ${label}! No one falls.`;
      break;
    case 'heal': {
      kind = 'heal';
      const t = (targetUid && friends.find((f) => f.uid === targetUid)) || [...friends].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      results.push(mend(t, u.mag * 2.2 * (0.9 + r.next() * 0.2)));
      message = `${u.name} uses ${label} on ${t.name}.`;
      break;
    }
    case 'regen':
      kind = 'heal';
      friends.forEach((f) => { f.status.regen = 3; results.push({ target: f.uid, amount: 0, note: 'Regen' }); });
      message = `${u.name} uses ${label}. A gentle mist settles.`;
      break;
    case 'restore':
      kind = 'heal';
      friends.forEach((f) => { f.status.poison = undefined; f.status.bleed = undefined; results.push(mend(f, f.maxHp)); });
      message = `${u.name} uses ${label}!`;
      break;
  }
  checkOutcome(b);
  return { actor: uid, label, kind, anim: a.anim, fx: a.fx, results, message };
}

/** Auto-pilot: a sensible choice for the hero's role. */
export function autoChoice(b: Battle, uid: string): { abilityId: string; target?: string } {
  const u = unit(b, uid);
  const ab = (id: string) => u.abilities!.find((a) => a.id === id)!;
  const can = (id: string) => usable(u, ab(id));
  const foes = alive(b, 'enemy');
  const friends = alive(b, 'party');
  const weakest = [...friends].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
  const avg = friends.reduce((s, f) => s + f.hp / f.maxHp, 0) / friends.length;
  const lowFoe = [...foes].sort((x, y) => x.hp - y.hp)[0];
  const bigFoe = [...foes].sort((x, y) => y.hp - x.hp)[0];
  if (u.group === 'upkeep') {
    if (can('limit') && avg < 0.5) return { abilityId: 'limit' };
    if (can('heal') && weakest.hp / weakest.maxHp < 0.55) return { abilityId: 'heal', target: weakest.uid };
    if (can('regen') && avg < 0.85 && !friends.some((f) => f.status.regen)) return { abilityId: 'regen' };
    return { abilityId: 'strike', target: lowFoe?.uid };
  }
  if (u.group === 'hearth') {
    if (can('limit') && weakest.hp / weakest.maxHp < 0.35) return { abilityId: 'limit' };
    if (can('guard') && foes.some((f) => f.telegraphed)) return { abilityId: 'guard' };
    if (can('taunt') && !u.status.taunt) return { abilityId: 'taunt' };
    return { abilityId: 'strike', target: lowFoe?.uid };
  }
  if (can('limit')) return { abilityId: 'limit', target: bigFoe?.uid };
  if (can('burst')) return { abilityId: 'burst', target: bigFoe?.uid };
  const unbled = foes.find((f) => !f.status.bleed && f.hp / f.maxHp > 0.4);
  if (can('bleed') && unbled) return { abilityId: 'bleed', target: unbled.uid };
  return { abilityId: 'strike', target: lowFoe?.uid };
}

// ---------- Enemy actions ----------
export function enemyAct(b: Battle, uid: string): BattleEvent {
  const u = unit(b, uid);
  const c: Creature = CREATURES[u.creature!];
  const r = R(b);
  u.turns++;
  const sp = c.special;
  if (sp && u.telegraphed) {
    u.telegraphed = false;
    return useMove(b, u, sp, r);
  }
  if (sp && u.turns % sp.every === sp.every - 1 && sp.telegraph) {
    u.telegraphed = true;
    return { actor: uid, label: `${u.name} ${sp.telegraph}...`, kind: 'telegraph', results: [], message: `${u.name} ${sp.telegraph}. ${sp.name} is coming!` };
  }
  return useMove(b, u, c.basic, r);
}

function useMove(b: Battle, u: Unit, m: Move, r: Rng): BattleEvent {
  if (m.heal) {
    const allies = alive(b, 'enemy');
    const t = allies.reduce((lo, x) => (x.hp / x.maxHp < lo.hp / lo.maxHp ? x : lo), allies[0]);
    // nobody hurt: attack instead
    if (t.hp < t.maxHp) {
      const res = mend(t, u.atk * m.power * 2.2);
      return { actor: u.uid, label: m.name, kind: 'heal', fx: m.fx, results: [res],
        message: t === u ? `${u.name} mends itself.` : `${u.name} mends ${t.name}.` };
    }
    m = CREATURES[u.creature!].basic;
  }
  const heroes = alive(b, 'party');
  const taunter = heroes.find((h) => h.status.taunt);
  const targets = m.target === 'all' ? heroes : [taunter ?? r.pick(heroes)];
  const results = targets.map((t) => {
    const res = hurt(b, t, u.atk * m.power, r, u.crit);
    if (m.poison && !t.ko) t.status.poison = { turns: 3 };
    if (m.burn && !t.ko) t.status.burn = { turns: 3 };
    if (m.drain) mend(u, res.amount * 0.5);
    return { ...res, note: t.ko ? undefined : m.poison ? 'Poisoned' : m.burn ? 'Burning' : undefined };
  });
  checkOutcome(b);
  return {
    actor: u.uid, label: m.name, kind: 'attack', fx: m.fx, results,
    message: m.target === 'all' ? `${u.name} uses ${m.name}!` : `${u.name} uses ${m.name} on ${targets[0].name}.`,
  };
}

/** Between fights: a breather restores some HP and MP; fallen allies get up with a little HP. */
export function recover(u: Unit) {
  if (u.ko) {
    u.ko = false;
    u.hp = Math.round(u.maxHp * 0.25);
  } else u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.25));
  u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * 0.3));
  u.status = {};
  u.cooldowns = {};
}

export type { Creature };
