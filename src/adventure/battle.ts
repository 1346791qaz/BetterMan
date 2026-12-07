import { rng, type Rng } from '../game/core';
import type { Group } from '../game/types';
import { CREATURES, outfitFor, type Anim, type Creature, type Fx, type Move } from './data';
import { creatureElement, elementMult, themeElement, type Element } from './elements';
import { battleKit, NO_PASSIVES, passivesFor, type AllyEffect, type FoeEffect, type Passives, type Skill } from './skills';

export type Ability = Skill;

export interface Status {
  taunt?: number; // turns left: enemies must target this unit
  guard?: number; // rounds left: party takes 40% less damage
  laststand?: number; // turns left: allies can't drop below 1 HP
  regen?: number;
  bleed?: { turns: number; dmg: number };
  poison?: { turns: number };
  burn?: { turns: number };
  stun?: boolean; // loses its next turn
  weaken?: number; // deals 25% less damage
  expose?: number; // takes 25% more damage
  rally?: number; // deals 20% more damage
  bulwark?: number; // takes 50% less damage
  harden?: number; // (monsters) takes 40% less damage
  barrier?: number; // HP of shield left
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
  pas?: Passives;
  used?: { secondWind?: boolean; angel?: boolean };
  cooldowns: Record<string, number>;
  limit: number;
  // enemy
  creature?: string;
  elite?: boolean;
  synced?: number; // real level when level-synced down
  el?: Element; // hero: theme element; enemy: the element it attacks with
  wel?: Element; // hero: weapon element (plain attacks take it)
  res?: Partial<Record<Element, number>>; // hero: elemental resistance from armor (fraction)
  weak?: Element; // enemy
  resist?: Element; // enemy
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
  skills?: string[]; // chosen actives (loadout)
  wel?: Element;
  res?: Partial<Record<Element, number>>;
  look?: number; // which of the hero's 5 looks their armor earns
}

export function makeHero(h: HeroInput, idx: number): Unit {
  const L = h.level;
  const s = (k: string) => h.stats[k] ?? 0;
  const pas = passivesFor(h.group, L, h.theme);
  let hp = 180 + 45 * L;
  let atk = 14 + 5 * L;
  let mag = 12 + 3 * L;
  let def = 4 + 1.5 * L;
  let mp = 30 + 2.5 * L;
  let crit = 0.05;
  const spd = 9 + L * 0.1 + s('Haste') * 0.3;
  if (h.group === 'hearth') {
    hp = hp * HERO_K.tankHp + 6 * s('Vitality');
    def = def * 1.5 + 0.5 * s('Resolve');
    atk *= HERO_K.tankAtk;
  } else if (h.group === 'upkeep') {
    hp *= HERO_K.healerHp;
    mag = 14 + 4.5 * L + 1.2 * s('Mind');
    mp = mp * 1.4 + 1.5 * s('Spirit');
    atk *= 0.75;
  } else {
    hp *= HERO_K.dpsHp;
    atk = atk * HERO_K.dpsAtk + s('Might');
    crit += s('Precision') / 400;
  }
  hp *= 1 + pas.hpPct;
  def *= 1 + pas.defPct;
  atk *= 1 + pas.atkPct;
  mag *= 1 + pas.magPct;
  mp *= 1 + pas.mpPct;
  crit += pas.crit;
  return {
    uid: `p${idx}`, side: 'party', name: h.name, sprite: outfitFor(h.theme, h.group, h.look), level: L,
    maxHp: Math.round(hp), hp: Math.round(hp), maxMp: Math.round(mp), mp: Math.round(mp),
    atk: Math.round(atk), mag: Math.round(mag), def: Math.round(def), spd, crit, ko: false, status: {},
    el: themeElement(h.theme), wel: h.wel, res: h.res,
    jobId: h.jobId, group: h.group, theme: h.theme, abilities: battleKit(h.group, h.theme, L, h.skills), pas, used: {}, cooldowns: {}, limit: 0, turns: 0,
  };
}

/** Global difficulty knobs, tuned by simulation (see balance.test.ts). */
export const KNOBS = { hp: 0.65 * 1.5, atk: 4.0 * 1.3, hpGrow: 0.02, atkGrow: 0.03, boss: 1.15, elite: 1.7 };
export const HERO_K = { tankHp: 1.35, dpsAtk: 1.25, dpsHp: 1.15, tankAtk: 1.0, taunt: 0.85, guard: 0.7, healerHp: 1.05, rest: 0.25 };
const GROW_FROM = 4;
export const tune = (k: Partial<typeof KNOBS>) => Object.assign(KNOBS, k);
/** Extra growth per level past Lv 4 so later zones keep pace with geared heroes (tuned by simulation). */
const grow = (level: number, rate: number) => 1 + rate * Math.max(0, level - GROW_FROM);

export function makeEnemy(key: string, level: number, idx: number, boss = false, elite = false, diff = 1): Unit {
  const c = CREATURES[key];
  const k = 1 + 0.22 * (level - 1);
  const hp = Math.round(c.hp * k * KNOBS.hp * grow(level, KNOBS.hpGrow) * (boss ? KNOBS.boss : 1) * (elite ? KNOBS.elite : 1) * diff);
  return {
    uid: `e${idx}`, side: 'enemy', name: elite ? `Elite ${c.name}` : c.name, sprite: key, level, maxHp: hp, hp, maxMp: 0, mp: 0,
    atk: Math.round(c.atk * (1 + 0.16 * (level - 1)) * KNOBS.atk * grow(level, KNOBS.atkGrow) * (elite ? 1.2 : 1) * Math.sqrt(diff)), mag: 0, def: Math.round(c.def + level * 0.5), spd: c.spd + (elite ? 2 : 0),
    crit: 0.04, ko: false, status: {}, creature: key, elite, ...creatureElement(key), cooldowns: {}, limit: 0, turns: 0,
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
const P = (u: Unit) => u.pas ?? NO_PASSIVES;

function checkOutcome(b: Battle) {
  if (!alive(b, 'enemy').length) b.outcome = 'win';
  else if (!alive(b, 'party').length) b.outcome = 'lose';
}

/** Deal damage from src (if any) to t. Handles every damage modifier, barriers and on-hit passives. */
function hurt(b: Battle, t: Unit, raw: number, r: Rng, critChance: number, src?: Unit, el?: Element): Result {
  let dmg = raw * (0.9 + r.next() * 0.2) * (60 / (60 + t.def));
  let elNote: string | undefined;
  if (el) {
    if (t.side === 'enemy') {
      const m = elementMult(el, t.weak, t.resist);
      dmg *= m;
      elNote = m > 1 ? 'Weak!' : m < 1 ? 'Resisted' : undefined;
    } else {
      dmg *= 1 - Math.min(0.5, t.res?.[el] ?? 0);
      if (el === t.el) dmg *= 1 - P(t).elGuard;
    }
    if (src?.side === 'party' && el === src.el) dmg *= 1 + P(src).elBoost;
  }
  const crit = r.chance(critChance);
  if (crit) dmg *= 1.5 + (src ? P(src).critMult : 0);
  if (src) {
    if (src.status.weaken) dmg *= 0.75;
    if (src.status.rally) dmg *= 1.2;
    const sp = P(src);
    if (sp.vanguard && src.status.taunt) dmg *= 1 + sp.vanguard;
    if (sp.opportunist && t.hp / t.maxHp < 0.4) dmg *= 1 + sp.opportunist;
    if (sp.bloodlust && t.status.bleed) dmg *= 1 + sp.bloodlust;
  }
  if (t.status.expose) dmg *= 1.25;
  if (t.status.harden) dmg *= 0.6;
  if (t.side === 'party') {
    const party = alive(b, 'party');
    if (party.some((u) => u.status.guard)) dmg *= HERO_K.guard;
    if (t.status.taunt) dmg *= HERO_K.taunt;
    if (t.status.bulwark) dmg *= 0.5;
    const ser = Math.max(0, ...party.map((u) => P(u).serenity));
    dmg *= (1 - ser) * (1 + P(t).takenPct);
  }
  let amount = Math.max(1, Math.round(dmg));
  let note: string | undefined = elNote;
  if (t.status.barrier) {
    const soak = Math.min(t.status.barrier, amount);
    t.status.barrier -= soak;
    if (t.status.barrier <= 0) t.status.barrier = undefined;
    amount -= soak;
    if (soak) note = 'Barrier';
  }
  if (t.side === 'party' && t.hp - amount < 1) {
    const party = alive(b, 'party');
    const angel = party.find((u) => P(u).angel && !u.used?.angel);
    if (party.some((u) => u.status.laststand)) amount = t.hp - 1;
    else if (angel) { amount = t.hp - 1; angel.used = { ...angel.used, angel: true }; note = 'Saved!'; }
  }
  amount = Math.max(0, Math.min(t.hp, amount));
  t.hp -= amount;
  if (t.side === 'party') t.limit = Math.min(100, t.limit + (amount / t.maxHp) * 60);
  let ko = false;
  if (t.hp <= 0) {
    t.hp = 0;
    t.ko = true;
    t.status = {};
    ko = true;
    if (src && P(src).momentum) { src.mp = Math.min(src.maxMp, src.mp + Math.round(src.maxMp * 0.1)); src.limit = Math.min(100, src.limit + 20); }
  } else if (t.side === 'party' && P(t).secondWind && !t.used?.secondWind && t.hp / t.maxHp < 0.3) {
    t.used = { ...t.used, secondWind: true };
    t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.25));
    note = 'Second Wind';
  }
  return { target: t.uid, amount, crit, ko, note };
}

function mend(t: Unit, amount: number, overflow = false): Result {
  const room = t.maxHp - t.hp;
  const a = Math.max(0, Math.min(room, Math.round(amount)));
  t.hp += a;
  if (overflow && amount > room) t.status.barrier = Math.round((t.status.barrier ?? 0) + Math.min(t.maxHp * 0.25, amount - room));
  return { target: t.uid, amount: a, heal: true };
}

// ---------- Turn order ----------
/** Advance to the next actor. Returns its uid plus any start-of-turn ticks (regen, bleed, poison, stun). */
export function nextTurn(b: Battle): { uid: string | null; ticks: BattleEvent[] } {
  checkOutcome(b);
  if (b.outcome) return { uid: null, ticks: [] };
  const ticks: BattleEvent[] = [];
  for (let guard = 0; guard < 80; guard++) {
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
    if (u.status.stun) {
      u.status.stun = false;
      u.telegraphed = false; // a stun breaks a wind-up
      ticks.push({ actor: u.uid, label: 'Stunned', kind: 'tick', fx: 'bolt1_6', results: [{ target: u.uid, amount: 0, note: 'Stunned' }], message: `${u.name} is stunned and loses a turn.` });
      continue;
    }
    return { uid, ticks };
  }
  return { uid: null, ticks };
}

function startOfTurn(b: Battle, u: Unit): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const st = u.status;
  for (const k of ['guard', 'taunt', 'laststand', 'weaken', 'expose', 'rally', 'bulwark', 'harden'] as const) {
    if (st[k]) st[k] = st[k]! - 1 || undefined;
  }
  for (const k of Object.keys(u.cooldowns)) if (u.cooldowns[k] > 0) u.cooldowns[k]--;
  const pas = P(u);
  if (pas.meditate) u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * pas.meditate));
  const tick = pas.tickHalf ? 0.5 : 1;
  if (st.regen) {
    st.regen--;
    const res = mend(u, u.maxHp * 0.08);
    if (res.amount) ev.push({ actor: u.uid, label: 'Regen', kind: 'tick', fx: 'Cure2', results: [res], message: `${u.name} regenerates.` });
  }
  if (st.poison) {
    const res = hurt(b, u, u.maxHp * 0.06 * tick * (60 + u.def) / 60, R(b), 0);
    st.poison = st.poison.turns > 1 ? { turns: st.poison.turns - 1 } : undefined;
    ev.push({ actor: u.uid, label: 'Poison', kind: 'tick', fx: 'puff', results: [res], message: `${u.name} suffers from poison.` });
  }
  if (st.burn) {
    const res = hurt(b, u, u.maxHp * 0.06 * tick * (60 + u.def) / 60, R(b), 0);
    st.burn = st.burn.turns > 1 ? { turns: st.burn.turns - 1 } : undefined;
    ev.push({ actor: u.uid, label: 'Burn', kind: 'tick', fx: 'fire1', results: [res], message: `${u.name} is burning.` });
  }
  if (st.bleed) {
    const res = hurt(b, u, st.bleed.dmg * tick * (60 + u.def) / 60, R(b), 0);
    st.bleed = st.bleed.turns > 1 ? { turns: st.bleed.turns - 1, dmg: st.bleed.dmg } : undefined;
    ev.push({ actor: u.uid, label: 'Bleed', kind: 'tick', results: [res], message: `${u.name} bleeds.` });
  }
  return ev;
}

// ---------- Party actions ----------
export function usable(u: Unit, a: Ability) {
  if (a.type === 'limit') return u.limit >= 100;
  return u.mp >= a.mp && !(u.cooldowns[a.id] > 0);
}

function applyFoe(t: Unit, e: FoeEffect, src: Unit, r: Rng): string | undefined {
  if (t.ko) return undefined;
  const notes: string[] = [];
  if (e.bleed) { t.status.bleed = { turns: e.bleed, dmg: Math.round(src.atk * 0.35) }; notes.push('Bleeding'); }
  if (e.poison) { t.status.poison = { turns: e.poison }; notes.push('Poisoned'); }
  if (e.burn) { t.status.burn = { turns: e.burn }; notes.push('Burning'); }
  if (e.weaken) { t.status.weaken = e.weaken; notes.push('Weakened'); }
  if (e.expose) { t.status.expose = e.expose; notes.push('Exposed'); }
  if (e.stun && r.chance(e.stun * (t.creature && CREATURES[t.creature].boss ? 0.5 : 1))) { t.status.stun = true; notes.push('Stunned'); }
  return notes.join(' · ') || undefined;
}

function applyAlly(t: Unit, e: AllyEffect, src: Unit, skillId: string) {
  const st = t.status;
  if (e.taunt) st.taunt = e.taunt;
  if (e.guard) st.guard = e.guard;
  if (e.laststand) st.laststand = e.laststand;
  if (e.regen) st.regen = e.regen;
  if (e.rally) st.rally = e.rally;
  if (e.bulwark) st.bulwark = e.bulwark;
  if (e.barrier !== undefined) st.barrier = Math.round((st.barrier ?? 0) + (skillId === 'aegis' ? src.maxHp * 0.15 : src.mag * e.barrier));
  if (e.cleanse) { st.poison = undefined; st.burn = undefined; st.bleed = undefined; st.weaken = undefined; st.stun = false; }
}

export function heroAct(b: Battle, uid: string, abilityId: string, targetUid?: string): BattleEvent {
  const u = unit(b, uid);
  const a = u.abilities!.find((x) => x.id === abilityId)!;
  const r = R(b);
  u.mp -= a.mp;
  if (a.cooldown) u.cooldowns[a.id] = Math.max(1, a.cooldown + 1 - P(u).burstCd);
  if (a.type === 'limit') u.limit = 0;
  else u.limit = Math.min(100, u.limit + 10);
  u.turns++;
  const foes = alive(b, 'enemy');
  const friends = alive(b, 'party');
  const results: Result[] = [];
  const label = a.name;
  let kind: BattleEvent['kind'] = a.dmg ? 'attack' : a.heal ? 'heal' : 'buff';
  let message = `${u.name} uses ${label}.`;

  // Damage
  if (a.dmg) {
    const d = a.dmg;
    const base = (d.stat === 'mag' ? u.mag : u.atk) * d.power;
    const one = (targetUid && foes.find((f) => f.uid === targetUid)) || foes[0];
    const hits: Unit[] = a.target === 'enemies' && d.hits ? Array.from({ length: d.hits }, () => r.pick(foes)) // random hits
      : a.target === 'enemies' ? foes : Array.from({ length: d.hits ?? 1 }, () => one);
    for (const t of hits) {
      if (t.ko) continue;
      const exec = d.execute && t.hp / t.maxHp < 0.3 ? d.execute : 1;
      const el = a.el ?? (d.stat === 'mag' ? undefined : u.wel);
      const res = hurt(b, t, base * exec, r, u.crit + (d.crit ?? 0), u, el);
      const note = a.foe ? applyFoe(t, a.foe, u, r) : undefined;
      results.push({ ...res, note: res.note ?? note });
    }
    if (a.target === 'enemy') message = `${u.name} uses ${label} on ${one.name}.`;
  } else if (a.foe) {
    for (const t of foes) results.push({ target: t.uid, amount: 0, note: applyFoe(t, a.foe, u, r) });
  }

  // Healing
  const healBoost = 1 + P(u).healPct;
  if (a.heal) {
    if (a.target === 'fallen' || a.heal.revive) {
      const down = b.units.filter((x) => x.side === 'party' && x.ko);
      const pick = a.target === 'fallen' ? [down.find((x) => x.uid === targetUid) ?? down[0]].filter(Boolean) : down;
      for (const t of pick as Unit[]) {
        t.ko = false; t.hp = 0; t.status = {};
        results.push({ ...mend(t, t.maxHp * (a.heal.pct ?? 0.4)), note: 'Revived' });
      }
    }
    if (a.target !== 'fallen') {
      const targets = a.target === 'ally' ? [(targetUid && friends.find((f) => f.uid === targetUid)) || [...friends].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]] : alive(b, 'party');
      for (const t of targets) {
        const amt = (a.heal.power ? u.mag * a.heal.power * (0.9 + r.next() * 0.2) : 0) + (a.heal.pct ? t.maxHp * a.heal.pct : 0);
        results.push(mend(t, amt * healBoost, P(u).overflow));
      }
      if (a.target === 'ally') message = `${u.name} uses ${label} on ${targets[0].name}.`;
    }
  }

  // Buffs
  if (a.ally) {
    const targets = a.target === 'party' ? alive(b, 'party') : a.target === 'ally' ? [(targetUid && friends.find((f) => f.uid === targetUid)) || [...friends].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]] : [u];
    for (const t of targets) {
      applyAlly(t, a.ally, u, a.id);
      if (!a.heal) results.push({ target: t.uid, amount: 0, note: label });
    }
    if (a.id === 'guard' && P(u).ironWill) for (const t of targets) results.push(mend(t, t.maxHp * 0.05));
  }
  if (a.selfAlso) applyAlly(u, a.selfAlso, u, a.id);
  if (!a.dmg && !a.heal && a.ally && a.ally.taunt) message = `${u.name} uses ${label}. Enemies turn to face them.`;
  if (a.type === 'limit') message = `${u.name} uses ${label}!`;
  if (kind === 'buff' && a.foe) kind = 'attack';
  checkOutcome(b);
  return { actor: uid, label, kind, anim: a.anim, fx: a.fx, results, message };
}

/** Auto-pilot: score every usable skill for the situation and take the best. */
export function autoChoice(b: Battle, uid: string): { abilityId: string; target?: string } {
  const u = unit(b, uid);
  const foes = alive(b, 'enemy');
  const friends = alive(b, 'party');
  const down = b.units.filter((x) => x.side === 'party' && x.ko);
  const frac = (x: Unit) => x.hp / x.maxHp;
  const weakest = [...friends].sort((x, y) => frac(x) - frac(y))[0];
  const avg = friends.reduce((s, f) => s + frac(f), 0) / friends.length;
  const lowFoe = [...foes].sort((x, y) => x.hp - y.hp)[0];
  const bigFoe = [...foes].sort((x, y) => y.hp - x.hp)[0];
  const winding = foes.find((f) => f.telegraphed);
  const healer = foes.find((f) => CREATURES[f.creature!]?.special?.heal || CREATURES[f.creature!]?.basic.heal);
  const focus = winding ?? healer ?? lowFoe;
  let best = { abilityId: u.abilities![0].id, target: focus?.uid as string | undefined, score: 1 };
  const consider = (id: string, score: number, target?: string) => { if (score > best.score) best = { abilityId: id, target, score }; };
  for (const a of u.abilities!) {
    if (!usable(u, a) || a.type === 'basic') continue;
    const id = a.id;
    if (a.type === 'limit') {
      if (u.group === 'upkeep') consider(id, avg < 0.5 || down.length ? 20 : 0);
      else if (u.group === 'hearth') consider(id, frac(weakest) < 0.35 ? 18 : 0);
      else consider(id, 15, bigFoe?.uid);
      continue;
    }
    if (a.heal?.revive) { consider(id, down.length ? 16 + down.length * 2 : 0, down[0]?.uid); continue; }
    if (a.heal && a.target === 'ally') { consider(id, frac(weakest) < 0.55 ? 14 - frac(weakest) * 10 : 0, weakest.uid); continue; }
    if (a.heal && a.target === 'party') { consider(id, avg < 0.65 ? 15 - avg * 10 : 0); continue; }
    if (a.ally?.regen) { consider(id, avg < 0.85 && !friends.some((f) => f.status.regen) ? 7 : 0); continue; }
    if (a.ally?.cleanse) { consider(id, friends.filter((f) => f.status.poison || f.status.burn || f.status.bleed || f.status.weaken).length * 3.5); continue; }
    if (a.ally?.barrier !== undefined && a.target === 'ally') { consider(id, frac(weakest) < 0.7 && !weakest.status.barrier ? 6 : 0, weakest.uid); continue; }
    if (a.ally?.guard) { consider(id, winding ? 12 : avg < 0.5 ? 5 : 0); continue; }
    if (a.ally?.taunt && !a.dmg) { consider(id, u.status.taunt ? 0 : 8 + (a.ally.bulwark && frac(u) < 0.6 ? 3 : 0)); continue; }
    if (a.ally?.rally) { consider(id, friends.some((f) => f.status.rally) ? 0 : foes.length >= 2 || bigFoe.hp > u.atk * 4 ? 6 : 0); continue; }
    if (a.foe?.weaken && !a.dmg) { consider(id, foes.filter((f) => !f.status.weaken).length >= 2 || winding ? 7 : 0); continue; }
    if (a.dmg) {
      const n = a.target === 'enemies' ? foes.length : 1;
      let sc = a.dmg.power * (a.dmg.hits ?? 1) * (a.target === 'enemies' && !a.dmg.hits ? n : 1) * (a.dmg.stat === 'mag' ? u.mag / u.atk : 1);
      let tgt: string | undefined = focus?.uid;
      if (a.foe?.stun) { sc += winding ? 6 : 0.5; tgt = winding?.uid ?? focus?.uid; }
      if (a.foe?.bleed) { const t = foes.find((f) => !f.status.bleed && frac(f) > 0.4); sc = t ? sc + 1.4 : 0; tgt = t?.uid; }
      if (a.foe?.poison) { const t = foes.find((f) => !f.status.poison && frac(f) > 0.4); sc = t ? sc + 1.4 : sc * 0.6; tgt = t?.uid ?? tgt; }
      if (a.foe?.expose) { const t = foes.find((f) => !f.status.expose && f.hp > u.atk * 3); sc = t ? sc + 1.5 : sc * 0.6; tgt = t?.uid ?? tgt; }
      if (a.dmg.execute) { const t = foes.find((f) => frac(f) < 0.3); if (t) { sc *= a.dmg.execute; tgt = t.uid; } }
      if (a.selfAlso?.taunt) sc += u.status.taunt ? 0 : 1;
      // elements: aim single hits at a weak foe; area hits average over everyone
      const el = a.el ?? (a.dmg.stat === 'mag' ? undefined : u.wel);
      if (el && foes.length) {
        if (a.target === 'enemies') sc *= foes.reduce((x, f) => x + elementMult(el, f.weak, f.resist), 0) / foes.length;
        else {
          const cur = foes.find((f) => f.uid === tgt) ?? focus ?? foes[0];
          const weak = elementMult(el, cur.weak, cur.resist) > 1 ? cur : foes.find((f) => elementMult(el, f.weak, f.resist) > 1);
          const t = weak ?? cur;
          sc *= elementMult(el, t.weak, t.resist);
          tgt = t.uid;
        }
      }
      if (a.foe?.burn) { const t = foes.find((f) => f.uid === tgt) ?? foes[0]; if (t.status.burn) sc *= 0.8; else sc += 1; }
      // healers attack only when no one needs them; tanks prefer their kit
      if (u.group === 'upkeep' && avg < 0.7) sc *= 0.3;
      consider(id, sc + (a.mp ? 0 : 0.2), tgt);
    }
  }
  if (best.abilityId === u.abilities![0].id) best.target = focus?.uid;
  return { abilityId: best.abilityId, target: best.target };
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
  if (sp && !sp.telegraph && u.turns % sp.every === sp.every - 1) return useMove(b, u, sp, r);
  return useMove(b, u, c.basic, r);
}

function useMove(b: Battle, u: Unit, m: Move, r: Rng): BattleEvent {
  const allies = alive(b, 'enemy');
  if (m.heal) {
    const t = allies.reduce((lo, x) => (x.hp / x.maxHp < lo.hp / lo.maxHp ? x : lo), allies[0]);
    if (t.hp < t.maxHp * 0.9) {
      const res = mend(t, u.atk * m.power * 2.2);
      return { actor: u.uid, label: m.name, kind: 'heal', fx: m.fx, results: [res],
        message: t === u ? `${u.name} mends itself.` : `${u.name} mends ${t.name}.` };
    }
    m = CREATURES[u.creature!].basic; // nobody hurt: attack instead
  }
  if (m.harden || m.rally) {
    const tgts = m.target === 'all' ? allies : [u];
    for (const t of tgts) { if (m.harden) t.status.harden = 3; if (m.rally) t.status.rally = 3; }
    if (!m.power) return { actor: u.uid, label: m.name, kind: 'buff', fx: m.fx, results: tgts.map((t) => ({ target: t.uid, amount: 0, note: m.harden ? 'Hardened' : 'Enraged' })), message: `${u.name} uses ${m.name}!` };
  }
  const heroes = alive(b, 'party');
  const taunter = heroes.find((h) => h.status.taunt);
  const targets = m.target === 'all' ? heroes : Array.from({ length: m.hits ?? 1 }, () => taunter ?? r.pick(heroes));
  const results: Result[] = [];
  for (const t of targets) {
    if (t.ko) continue;
    const res = hurt(b, t, u.atk * m.power, r, u.crit, u, u.el);
    const notes: string[] = [];
    if (!t.ko) {
      if (m.poison) { t.status.poison = { turns: 3 }; notes.push('Poisoned'); }
      if (m.burn) { t.status.burn = { turns: 3 }; notes.push('Burning'); }
      if (m.weaken) { t.status.weaken = 3; notes.push('Weakened'); }
      if (m.stun && r.chance(m.stun)) { t.status.stun = true; notes.push('Stunned'); }
    }
    if (m.drain) mend(u, res.amount * 0.5);
    results.push({ ...res, note: res.note ?? (notes.join(' · ') || undefined) });
    // Counter: a tank may strike back at whoever hit them
    if (!t.ko && !u.ko && P(t).counter && r.chance(P(t).counter)) {
      const c = hurt(b, u, t.atk * 0.6, r, t.crit, t, t.wel);
      results.push({ ...c, note: 'Counter' });
    }
  }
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
    u.hp = Math.round(u.maxHp * 0.2);
  } else u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * HERO_K.rest));
  u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * 0.3));
  u.status = {};
  u.cooldowns = {};
  u.used = {};
}

/** Play a battle to the end on Auto (used by auto-resolve and the balance harness). */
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
  if (!b.outcome) b.outcome = 'lose'; // a stalemate counts as a loss
}

export type { Creature };
