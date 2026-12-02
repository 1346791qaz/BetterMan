import { jobLevel, newSeed, rng, uid } from '../game/core';
import { MATERIALS } from '../game/data';
import { ADV_FREE, equippedItems, jobById } from '../game/engine';
import type { Crate, GameState, Job, Rarity } from '../game/types';
import { isBroken, runWear, wearJob } from '../game/wear';
import { markStep } from '../game/tutorial';
import { makeEnemy, makeHero, newBattle, recover, type Battle, type Unit } from './battle';
import { ZONES, type Zone } from './data';

export interface Loot { crowns: number; materials: Record<string, number> }
export interface Run {
  zone: string;
  index: number; // current encounter
  party: Unit[];
  battle: Battle;
  level: number; // enemy level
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

export function heroFromJob(s: GameState, job: Job, idx: number) {
  const stats: Record<string, number> = {};
  for (const it of equippedItems(s, job.id)) {
    if (isBroken(it)) continue; // broken gear gives nothing
    for (const [k, v] of Object.entries(it.stats)) stats[k] = (stats[k] ?? 0) + v;
  }
  return makeHero({ jobId: job.id, name: job.name, group: job.group, theme: job.theme, level: jobLevel(job.exp).level, stats }, idx);
}

/** Default party: the strongest job of each group, topped up by level. */
export function defaultParty(s: GameState): string[] {
  const byLvl = [...s.jobs].sort((a, b) => b.exp - a.exp);
  const pick: string[] = [];
  for (const g of ['hearth', 'upkeep', 'craft'] as const) {
    const j = byLvl.find((x) => x.group === g);
    if (j) pick.push(j.id);
  }
  for (const j of byLvl) if (pick.length < 3 && !pick.includes(j.id)) pick.push(j.id);
  const last = s.adventure?.lastParty?.filter((id) => s.jobs.some((j) => j.id === id));
  return last?.length ? last.slice(0, 3) : pick.slice(0, 3);
}

function enemyLevel(z: Zone, party: Unit[]) {
  const avg = party.reduce((a, u) => a + u.level, 0) / party.length;
  return Math.max(z.band[0], Math.min(z.band[1], Math.round(avg)));
}

/** Spend a token and set up the first fight. Returns null if no token is left. */
export function startRun(s: GameState, zoneKey: string, jobIds: string[]): Run | null {
  if (!spendToken(s)) return null;
  const z = zoneOf(zoneKey);
  const party = jobIds.map((id, i) => heroFromJob(s, jobById(s, id)!, i));
  s.adventure = { cleared: s.adventure?.cleared ?? [], runs: (s.adventure?.runs ?? 0) + 1, wins: s.adventure?.wins ?? 0, lastParty: jobIds };
  const level = enemyLevel(z, party);
  const seed = newSeed();
  const run: Run = { zone: zoneKey, index: 0, party, level, loot: { crowns: 0, materials: {} }, seed, battle: newBattle([], [], seed) };
  setupFight(run);
  return run;
}

function setupFight(run: Run) {
  const z = zoneOf(run.zone);
  const last = run.index === z.encounters.length - 1;
  const enemies = z.encounters[run.index].map((k, i) => makeEnemy(k, run.level, i, last));
  run.battle = newBattle(run.party, enemies, (run.seed + run.index * 7919) >>> 0);
}

export const isBossFight = (run: Run) => run.index === zoneOf(run.zone).encounters.length - 1;

/** After a won fight: roll loot for it. Returns what dropped, for the victory banner. */
export function fightLoot(run: Run): Loot {
  if (run.lootIndex === run.index && run.lastLoot) return run.lastLoot; // already rolled (e.g. resumed)
  const z = zoneOf(run.zone);
  const r = rng((run.seed ^ (run.index * 104729)) >>> 0);
  const got: Loot = { crowns: 0, materials: {} };
  for (const e of run.battle.units.filter((u) => u.side === 'enemy')) {
    got.crowns += r.int(6, 14) + run.level * 2;
    if (r.chance(0.45)) {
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
  run.loot.crowns += got.crowns;
  for (const [k, n] of Object.entries(got.materials)) run.loot.materials[k] = (run.loot.materials[k] ?? 0) + n;
  run.lootIndex = run.index;
  run.lastLoot = got;
  return got;
}

/** Move to the next fight (party catches its breath). Returns false if that was the last. */
export function nextFight(run: Run) {
  const z = zoneOf(run.zone);
  if (run.index >= z.encounters.length - 1) return false;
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
  if (outcome === 'win') {
    adv.wins++;
    const first = !adv.cleared.includes(run.zone);
    if (first) adv.cleared.push(run.zone);
    crate = { id: uid(), tier: (first ? 2 : 1) as Rarity, jobId: run.party[0].jobId!, source: `${z.name} cleared${first ? ' (first time)' : ''}`, seed: newSeed(), at: Date.now() };
    s.crates.push(crate);
  }
  // Gear wear for everyone who fought
  const wear = runWear(run.index + 1);
  const broke = [...new Set(run.party.map((u) => u.jobId!))].flatMap((id) => wearJob(s, id, wear));
  markStep(s, 'battle');
  const verb = outcome === 'win' ? 'Cleared' : outcome === 'lose' ? 'Fell in' : 'Retreated from';
  s.journal.unshift({ at: Date.now(), kind: 'adventure', text: `${verb} ${z.name}. +${crowns} Crowns${Object.keys(materials).length ? `, ${Object.values(materials).reduce((a, b) => a + b, 0)} materials` : ''}.` });
  return { crowns, materials, crate, broke };
}

/** After loading a saved run, the party must be the same objects as the battle's units again. */
export function rebind(run: Run): Run {
  run.party = run.party.map((p) => run.battle.units.find((u) => u.uid === p.uid) ?? p);
  return run;
}
