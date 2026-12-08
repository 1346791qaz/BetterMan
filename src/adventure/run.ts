import { jobLevel, newSeed, rng, uid } from '../game/core';
import { MATERIALS } from '../game/data';
import { ADV_FREE, equippedItems, lookTier, jobById, today } from '../game/engine';
import { markOrder } from '../game/habits';
import type { Crate, GameState, Job, Rarity } from '../game/types';
import { isBroken, runWear, wearJob } from '../game/wear';
import { markStep } from '../game/tutorial';
import { autoplay, makeEnemy, makeHero, newBattle, recover, type Battle, type Unit } from './battle';
import { CREATURES, ZONES, type Zone } from './data';
import { ROLE_COST } from './bestiary';
import { SIZE_DIFF, SUB_DIFF } from './difficulty';
import { PIECE_RESIST, RESIST_CAP, shardOf, type Element } from './elements';

export interface Loot { crowns: number; materials: Record<string, number> }
export interface Fight { keys: string[]; level: number; elite?: number; boss?: boolean; diff?: number }
export interface Run {
  zone: string;
  sub: number; // sub-area index
  fights: Fight[]; // planned when the run starts
  index: number; // current encounter
  party: Unit[];
  battle: Battle;
  level: number; // enemy level of the current fight
  loot: Loot;
  seed: number;
  pendingActor?: string; // a hero whose turn is waiting for the player (kept across app restarts)
  lootIndex?: number; // fight whose loot was already rolled
  lastLoot?: Loot;
}

export const zoneOf = (key: string) => ZONES.find((z) => z.key === key)!;

/** Tokens available now: today's free ones plus held Adventure Tokens. */
export function tokensLeft(s: GameState) {
  return (s.daily.freeAdv ?? ADV_FREE) + s.hero.tokens.adv;
}

function spendToken(s: GameState) {
  if ((s.daily.freeAdv ?? ADV_FREE) > 0) s.daily.freeAdv = (s.daily.freeAdv ?? ADV_FREE) - 1;
  else if (s.hero.tokens.adv > 0) s.hero.tokens.adv--;
  else return false;
  return true;
}

/** Level sync (like FF14 dungeons): an area allows heroes up to its top level + SYNC_OVER. */
export const SYNC_OVER = 2;
export const syncCap = (zoneKey: string, subIdx: number) => zoneOf(zoneKey).subs[subIdx].hi + SYNC_OVER;
/** Item level a synced hero's gear is capped at: about an Epic of the level's gear tier. */
export const syncIlvl = (level: number) => level + 4;
const ilvlBudget = (ilvl: number) => 4 + 1.2 * ilvl;

/** Lowest job level allowed into an area: no more than SYNC_OVER below its top level. */
export const minLevel = (zoneKey: string, subIdx: number) => Math.max(1, zoneOf(zoneKey).subs[subIdx].hi - SYNC_OVER);
export const canJoin = (job: Job, zoneKey: string, subIdx: number) => jobLevel(job.exp).level >= minLevel(zoneKey, subIdx);

/** The level a job fights at under a sync cap. */
export const syncedLevel = (job: Job, cap?: number) => Math.min(jobLevel(job.exp).level, cap ?? Infinity);

export function heroFromJob(s: GameState, job: Job, idx: number, cap?: number) {
  const real = jobLevel(job.exp).level;
  const level = syncedLevel(job, cap);
  const stats: Record<string, number> = {};
  let wel: Element | undefined;
  const res: Partial<Record<Element, number>> = {};
  for (const it of equippedItems(s, job.id)) {
    if (isBroken(it)) continue; // broken gear gives nothing
    if (it.el && it.slot === 'main') wel = it.el;
    else if (it.el) res[it.el] = Math.min(RESIST_CAP, (res[it.el] ?? 0) + PIECE_RESIST[it.rarity]);
    // Synced heroes keep their gear, but gear above the cap is scaled down to it.
    const k = level < real && it.ilvl > syncIlvl(level) ? ilvlBudget(syncIlvl(level)) / ilvlBudget(it.ilvl) : 1;
    for (const [key, v] of Object.entries(it.stats)) stats[key] = (stats[key] ?? 0) + Math.max(v > 0 ? 1 : 0, Math.round(v * k));
  }
  const hero = makeHero({ jobId: job.id, name: job.name, group: job.group, theme: job.theme, level, stats, skills: job.skills, wel, res, look: lookTier(equippedItems(s, job.id)) }, idx);
  if (level < real) hero.synced = real;
  return hero;
}

/** Up to 4 jobs per run. */
export const PARTY_MAX = 4;
/** Enemies scale to party size (calibrated so any size clears about as often as a full party). */
export const sizeDiff = (n: number) => SIZE_DIFF[Math.max(1, Math.min(PARTY_MAX, n))] ?? 1;
/** Loot scales with party size: a full party of 4 earns a third more than a party of 3, a party of 1 a third as much. */
export const lootScale = (n: number) => Math.max(1, Math.min(PARTY_MAX, n)) / 3;

/** Default party: the strongest job of each group, topped up by level. */
export function defaultParty(s: GameState): string[] {
  const byLvl = [...s.jobs].sort((a, b) => b.exp - a.exp);
  const pick: string[] = [];
  for (const g of ['hearth', 'upkeep', 'craft'] as const) {
    const j = byLvl.find((x) => x.group === g);
    if (j) pick.push(j.id);
  }
  for (const j of byLvl) if (pick.length < PARTY_MAX && !pick.includes(j.id)) pick.push(j.id);
  const last = s.adventure?.lastParty?.filter((id) => s.jobs.some((j) => j.id === id));
  return last?.length ? last.slice(0, PARTY_MAX) : pick.slice(0, PARTY_MAX);
}

/** Plan a run: 5 random fights from the sub-area's pool (never the same line-up twice), then its boss. */
export function planRun(z: Zone, subIdx: number, seed: number): Fight[] {
  const r = rng(seed ^ 0x5bd1e995);
  const sub = z.subs[subIdx];
  const prev = subIdx > 0 ? z.subs[subIdx - 1].pool : [];
  const fights: Fight[] = [];
  const seen = new Set<string>();
  const cost = (k: string) => ROLE_COST[CREATURES[k].role];
  for (let i = 0; i < 5; i++) {
    const budget = 4 + (i >= 3 ? 1 : 0) + (subIdx >= 3 ? 1 : 0);
    let keys: string[] = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      keys = [];
      let left = budget;
      while (keys.length < 4 && left >= 1) {
        const from = prev.length && r.chance(0.2) ? prev : sub.pool;
        const ok = from.filter((k) => cost(k) <= left && !(CREATURES[k].role === 'support' && keys.some((x) => CREATURES[x].role === 'support')));
        if (!ok.length) break;
        const k = r.pick(ok);
        keys.push(k);
        left -= cost(k);
      }
      const sig = [...keys].sort().join();
      if (!seen.has(sig) || attempt === 7) { seen.add(sig); break; }
    }
    // tanks and brutes stand in front
    keys.sort((a, b) => cost(b) - cost(a));
    fights.push({ keys, level: i < 3 ? sub.lo : sub.hi, diff: SUB_DIFF[sub.key] ?? 1, elite: i > 0 && r.chance(0.15) ? r.int(0, keys.length - 1) : undefined });
  }
  const adds = sub.pool.filter((k) => ['swarm', 'skirmisher', 'support'].includes(CREATURES[k].role));
  const bossAdds = subIdx === 4 ? 2 : 1;
  fights.push({ keys: [sub.boss, ...Array.from({ length: bossAdds }, () => r.pick(adds.length ? adds : sub.pool))], level: sub.hi, boss: true, diff: SUB_DIFF[sub.key] ?? 1 });
  return fights;
}

/** Sub-areas open in order: clear one to open the next. Players already past a sub-area's level skip ahead. */
export function subOpen(s: GameState, zoneKey: string, i: number, bestLevel: number): boolean {
  const zi = ZONES.findIndex((z) => z.key === zoneKey);
  const z = ZONES[zi];
  const adv = s.adventure;
  if (adv?.cleared.includes(zoneKey)) return true;
  if (bestLevel > z.subs[i].hi) return true;
  if (i === 0) return zi === 0 || !!adv?.cleared.includes(ZONES[zi - 1].key) || !!adv?.subCleared?.includes(ZONES[zi - 1].subs[4].key);
  return !!adv?.subCleared?.includes(z.subs[i - 1].key);
}
export const subCleared = (s: GameState, key: string) => !!s.adventure?.subCleared?.includes(key);

/** Spend a token and set up the first fight. Returns null if no token is left. */
export function startRun(s: GameState, zoneKey: string, jobIds: string[], subIdx = 0): Run | null {
  if (!spendToken(s)) return null;
  const z = zoneOf(zoneKey);
  const cap = syncCap(zoneKey, subIdx);
  const party = jobIds.slice(0, PARTY_MAX).map((id, i) => heroFromJob(s, jobById(s, id)!, i, cap));
  s.adventure = { ...s.adventure, cleared: s.adventure?.cleared ?? [], runs: (s.adventure?.runs ?? 0) + 1, wins: s.adventure?.wins ?? 0, lastParty: jobIds.slice(0, PARTY_MAX) };
  const seed = newSeed();
  const fights = planRun(z, subIdx, seed);
  const run: Run = { zone: zoneKey, sub: subIdx, fights, index: 0, party, level: fights[0].level, loot: { crowns: 0, materials: {} }, seed, battle: newBattle([], [], seed) };
  setupFight(run);
  return run;
}

function setupFight(run: Run) {
  const f = run.fights[run.index];
  run.level = f.level;
  const enemies = f.keys.map((k, i) => makeEnemy(k, f.level, i, !!f.boss && i === 0, f.elite === i, (f.diff ?? 1) * sizeDiff(run.party.length)));
  run.battle = newBattle(run.party, enemies, (run.seed + run.index * 7919) >>> 0);
}

export const isBossFight = (run: Run) => !!run.fights[run.index]?.boss;
export const subOf = (run: Run) => zoneOf(run.zone).subs[run.sub];

/** After a won fight: roll loot for it. Returns what dropped, for the victory banner. */
export function fightLoot(run: Run): Loot {
  if (run.lootIndex === run.index && run.lastLoot) return run.lastLoot; // already rolled (e.g. resumed)
  const z = zoneOf(run.zone);
  const r = rng((run.seed ^ (run.index * 104729)) >>> 0);
  const got: Loot = { crowns: 0, materials: {} };
  for (const e of run.battle.units.filter((u) => u.side === 'enemy')) {
    got.crowns += (r.int(6, 14) + run.level * 2) * (e.elite ? 2 : 1);
    if (e.el && r.chance(e.elite || e.creature && CREATURES[e.creature].boss ? 0.6 : 0.12)) {
      const k = shardOf(e.el);
      got.materials[k] = (got.materials[k] ?? 0) + 1;
    }
    if (r.chance(e.elite ? 1 : 0.45)) {
      const pool = MATERIALS.filter((m) => z.materials.includes(m.key) && m.rarity <= (isBossFight(run) ? 2 : 1));
      const m = r.pick(pool);
      got.materials[m.key] = (got.materials[m.key] ?? 0) + r.int(1, 2);
    }
  }
  if (isBossFight(run)) {
    const rare = MATERIALS.find((m) => z.materials.includes(m.key) && m.rarity === 2);
    if (rare && r.chance(0.6)) got.materials[rare.key] = (got.materials[rare.key] ?? 0) + 1;
    got.crowns += 60 + run.level * 10;
  }
  // Scale to party size; fractional material counts round up by chance.
  const ls = lootScale(run.party.length);
  got.crowns = Math.round(got.crowns * ls);
  for (const [k, n] of Object.entries(got.materials)) {
    const v = n * ls;
    const m = Math.floor(v) + (r.chance(v - Math.floor(v)) ? 1 : 0);
    if (m > 0) got.materials[k] = m; else delete got.materials[k];
  }
  run.loot.crowns += got.crowns;
  for (const [k, n] of Object.entries(got.materials)) run.loot.materials[k] = (run.loot.materials[k] ?? 0) + n;
  run.lootIndex = run.index;
  run.lastLoot = got;
  return got;
}

/** Move to the next fight (party catches its breath). Returns false if that was the last. */
export function nextFight(run: Run) {
  if (run.index >= run.fights.length - 1) return false;
  run.index++;
  run.party.forEach(recover);
  setupFight(run);
  return true;
}

/** Bank the run's rewards. A loss or retreat keeps half the materials and Crowns. */
export function finishRun(s: GameState, run: Run, outcome: 'win' | 'lose' | 'retreat'): { crowns: number; materials: Record<string, number>; crate?: Crate; broke: string[] } {
  const keep = outcome === 'win' ? 1 : 0.5;
  const crowns = Math.floor(run.loot.crowns * keep);
  const materials: Record<string, number> = {};
  for (const [k, n] of Object.entries(run.loot.materials)) {
    const m = Math.floor(n * keep);
    if (m > 0) materials[k] = m;
  }
  s.hero.crowns += crowns;
  for (const [k, n] of Object.entries(materials)) s.materials[k] = (s.materials[k] ?? 0) + n;
  let crate: Crate | undefined;
  const adv = (s.adventure ??= { cleared: [], runs: 0, wins: 0 });
  const z = zoneOf(run.zone);
  const sub = z.subs[run.sub ?? 0];
  if (outcome === 'win') {
    adv.wins++;
    adv.subCleared ??= [];
    const first = !adv.subCleared.includes(sub.key);
    if (first) adv.subCleared.push(sub.key);
    if (sub.index === 4 && !adv.cleared.includes(run.zone)) adv.cleared.push(run.zone);
    const tier = first ? (sub.index === 4 ? 3 : 2) : 1;
    crate = { id: uid(), tier: tier as Rarity, jobId: run.party[0].jobId!, source: `${sub.name} cleared${first ? ' (first time)' : ''}`, seed: newSeed(), at: Date.now() };
    s.crates.push(crate);
  }
  // Gear wear for everyone who fought
  const wear = runWear(run.index + 1);
  const broke = [...new Set(run.party.map((u) => u.jobId!))].flatMap((id) => wearJob(s, id, wear));
  markStep(s, 'battle');
  markOrder(s, 'venture', today(s));
  const verb = outcome === 'win' ? 'Cleared' : outcome === 'lose' ? 'Fell in' : 'Retreated from';
  s.journal.unshift({ at: Date.now(), kind: 'adventure', text: `${verb} ${sub.name} (${z.name}). +${crowns} Crowns${Object.keys(materials).length ? `, ${Object.values(materials).reduce((a, b) => a + b, 0)} materials` : ''}.` });
  return { crowns, materials, crate, broke };
}

/**
 * Auto-resolve: play every remaining fight on Auto with no animation and bank the result, exactly as if the
 * player had watched it on Auto. Only offered for areas already cleared once.
 */
export function resolveRun(s: GameState, run: Run) {
  let fought = 0;
  for (;;) {
    autoplay(run.battle);
    fought++;
    if (run.battle.outcome !== 'win') return { outcome: 'lose' as const, fought, ...finishRun(s, run, 'lose') };
    fightLoot(run);
    if (!nextFight(run)) return { outcome: 'win' as const, fought, ...finishRun(s, run, 'win') };
  }
}

/** After loading a saved run, the party must be the same objects as the battle's units again. */
export function rebind(run: Run): Run {
  run.party = run.party.map((p) => run.battle.units.find((u) => u.uid === p.uid) ?? p);
  return run;
}
