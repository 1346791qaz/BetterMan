import { skillsUnlockedAt } from '../adventure/skills';
import { ELEMENT_DROP, ELEMENTS } from '../adventure/elements';
import { KINDS, LEAN_SPLIT } from './catalog';
import {
  addDays, dueByDate, clampRarity, dayKey, daysBetween, expForLevel, fmt, heroLevel, jobLevel, legacyJobLevel, MAX_JOB_LEVEL, newSeed, rng, uid, weekKey, weekday,
  RARITY_NAMES, type Rng,
} from './core';
import {
  CONSUMABLES, EFFORTS, GROUPS, MATERIALS, RELIC_MILESTONES, SLOTS, TIER_LEVELS, TITLES, TRAITS,
  themeOf, tierForLevel,
} from './data';
import { updateTravellers } from './travellers';
import type {
  AwayReport, BoonDef, CompletionResult, Crate, Duty, GameState, Group, Item, Job, LootDrop, Rarity, Relic, Slot,
} from './types';
import { isBroken, wearJob, WEAR_PER_DUTY } from './wear';
import { markStep } from './tutorial';
import { addSlip, checkOrders, closeWeeks, rollOrders, tally } from './habits';

// ======================= Caps and constants =======================
export const BASE_WARD_CAP = 3;
export const FAVOR_CAP = 30;
export const ADV_HOLD_CAP = 10;
export const ADV_EARN_CAP = 5;
export const ADV_FREE = 3;
export const GATHER_HOLD_CAP = 15;
export const GATHER_EARN_CAP = 8;
export const CHAIN_MILESTONES = [7, 30, 100, 365];

// ======================= Creation =======================
export function freshDaily(day: string) {
  return { day, completions: 0, gatherEarned: 0, advEarned: 0, clearAwarded: false, firstDutyBonus: false, freeAdv: ADV_FREE };
}

export function newGame(opts: {
  name: string;
  portrait?: string;
  jobs: { name: string; group: Group; icon: string; theme: string }[];
  boons: { name: string; rarity: number; cooldownDays: number }[];
  now: Date;
  dayResetHour?: number;
}): GameState {
  const reset = opts.dayResetHour ?? 4;
  const today = dayKey(opts.now, reset);
  const jobs: Job[] = opts.jobs.map((j) => ({ ...j, id: uid(), exp: 0, createdAt: opts.now.getTime() }));
  const s: GameState = {
    version: 1,
    levelCurve: LEVEL_CURVE,
    createdAt: opts.now.getTime(),
    hero: {
      name: opts.name || 'Hero of the House',
      title: 'Novice of the Hearth',
      portrait: opts.portrait,
      crowns: 100,
      wards: 1,
      wardProgress: 0,
      tokens: { adv: 0, gather: 0 },
      favors: { hearth: 0, upkeep: 0, craft: 0 },
    },
    jobs,
    duties: [],
    completions: [],
    items: [],
    equipped: {},
    crates: [],
    boonDefs: opts.boons.map((b) => ({ id: uid(), name: b.name, rarity: clampRarity(b.rarity), cooldownDays: b.cooldownDays })),
    boons: [],
    consumables: {},
    materials: {},
    titles: ['Novice of the Hearth'],
    relics: [],
    relicSlots: [null, null, null, null, null],
    buffs: [],
    journal: [{ at: opts.now.getTime(), kind: 'start', text: 'Your story begins.' }],
    settings: { dayResetHour: reset, sound: true, haptics: true, reducedMotion: false, autoWard: true },
    lastProcessedDay: today,
    daily: freshDaily(today),
    pity: 0,
    seq: newSeed(),
    tutorial: { steps: [], tips: [] },
  };
  // Starter kit: one item for each job's main hand and a welcome crate.
  const r = rng(s.seq);
  for (const j of jobs) {
    const it = generateItem(r, j, 1, 0, 'main', 1, opts.now.getTime());
    s.items.push(it);
    s.equipped[j.id] = { main: it.id };
  }
  if (jobs[0]) s.crates.push({ id: uid(), tier: 1, jobId: jobs[0].id, source: 'Welcome gift', seed: newSeed(), at: opts.now.getTime() });
  updateTravellers(s, today); // the first visitor is waiting in town
  return s;
}

const nextRng = (s: GameState) => {
  s.seq = (s.seq + 0x9e3779b9) >>> 0;
  return rng(s.seq);
};

const log = (s: GameState, kind: string, text: string, at = Date.now()) => {
  s.journal.unshift({ at, kind, text });
  if (s.journal.length > 500) s.journal.length = 500;
};

export const today = (s: GameState, now = new Date()) => dayKey(now, s.settings.dayResetHour);
export const jobById = (s: GameState, id: string) => s.jobs.find((j) => j.id === id);
export const totalExp = (s: GameState) => s.jobs.reduce((a, j) => a + j.exp, 0);
export const wardCap = (s: GameState) =>
  BASE_WARD_CAP + Math.min(1, activeRelics(s).filter((r) => r.effect === 'wardCap').length);
export const activeRelics = (s: GameState) =>
  s.relicSlots.map((id) => s.relics.find((r) => r.id === id)).filter(Boolean) as Relic[];

// ======================= Bonuses =======================
export interface Bonuses {
  jobExp: number; crateChance: number; chainCap: number; honeyFavor: number; doubleChain: number;
  crowns: number; fortune: number; firstDutyToken: boolean; wardFast: boolean;
}

export function equippedItems(s: GameState, jobId: string): Item[] {
  const eq = s.equipped[jobId] ?? {};
  return Object.values(eq).map((id) => s.items.find((i) => i.id === id)).filter(Boolean) as Item[];
}

/** Armor slots that set how a hero looks. */
const LOOK_SLOTS = ['head', 'body', 'hands', 'legs', 'feet'];
/**
 * Which of a hero's 5 looks to show: the average gear tier over the armor slots (empty slots count as 0),
 * two tiers per look. Tiers 1-2 look 1 ... tiers 9-10 look 5.
 */
export function lookTier(items: Item[]): number {
  const tiers = LOOK_SLOTS.map((sl) => items.find((it) => it.slot.replace(/\d$/, '') === sl)?.tier ?? 0);
  const avg = tiers.reduce((a, b) => a + b, 0) / LOOK_SLOTS.length;
  return Math.max(1, Math.min(5, Math.ceil(avg / 2)));
}
export const jobLook = (s: GameState, jobId: string) => lookTier(equippedItems(s, jobId));

export function setCounts(items: Item[]) {
  const c: Record<number, number> = {};
  for (const it of items) c[it.tier] = (c[it.tier] ?? 0) + 1;
  return c;
}

/** Most EXP gear can add for a job: 15% at tier 1, rising 5% per gear tier the job has reached, to 60% at Lv 45+. */
export const expGearCap = (job: Job) => 10 + 5 * tierForLevel(jobLevel(job.exp).level);

export function bonuses(s: GameState, jobId?: string): Bonuses {
  const b: Bonuses = { jobExp: 0, crateChance: 0, chainCap: 0, honeyFavor: 0, doubleChain: 0, crowns: 0, fortune: 0, firstDutyToken: false, wardFast: false };
  for (const job of s.jobs) {
    const items = equippedItems(s, job.id).filter((it) => !isBroken(it)); // broken gear gives nothing
    const mine = job.id === jobId;
    let gearExp = 0;
    for (const it of items) {
      b.fortune += it.stats.Fortune ?? 0;
      for (const t of it.traits) {
        switch (t.key) {
          case 'crowns': b.crowns += t.value; break;
          case 'fortune': b.fortune += t.value; break;
          case 'firstDutyToken': b.firstDutyToken = true; break;
          case 'wardFast': b.wardFast = true; break;
          default:
            if (!mine) break;
            if (t.key === 'jobExp') gearExp += t.value;
            if (t.key === 'crateChance') b.crateChance += t.value;
            if (t.key === 'chainCap') b.chainCap += t.value;
            if (t.key === 'honeyFavor') b.honeyFavor += t.value;
            if (t.key === 'doubleChain') b.doubleChain += t.value;
        }
      }
    }
    if (mine && Object.values(setCounts(items)).some((n) => n >= 4)) b.jobExp += 5;
    if (mine) b.jobExp += Math.min(gearExp, expGearCap(job));
  }
  for (const r of activeRelics(s)) {
    if (r.effect === 'crowns') b.crowns += r.value;
    if (r.effect === 'allExp') b.jobExp += r.value; // traveller relics apply to every job
    if (r.effect === 'crateAll') b.crateChance += r.value;
    if (r.jobId === jobId && r.effect === 'jobExp') b.jobExp += r.value;
    if (r.jobId === jobId && r.effect === 'crateChance') b.crateChance += r.value;
  }
  const job = jobId ? jobById(s, jobId) : undefined;
  b.jobExp = Math.min(b.jobExp, (job ? expGearCap(job) : 15) + 20); // Relics and set bonuses add up to 20 on top
  b.crateChance = Math.min(b.crateChance, 10);
  b.crowns = Math.min(b.crowns, 50);
  b.chainCap = Math.min(b.chainCap, 50);
  return b;
}

/** A duty's current Chain bonus as a whole percent (+10% per link, capped at +100% plus gear and Relic cap bonuses). */
export const chainPct = (s: GameState, d: Duty) => Math.round(Math.min(0.1 * d.chain, 1 + bonuses(s, d.jobId).chainCap / 100) * 100);
export const fortuneUpgradeChance = (fortune: number) => Math.min(fortune / 1000, 0.15);

// ======================= Schedule =======================
export type DutyStatus = 'due' | 'done' | 'rest' | 'open' | 'overdue' | 'finished' | 'skipped';

export function dutyStatus(d: Duty, day: string): DutyStatus {
  const c = d.cadence;
  if ((c.type === 'daily' || c.type === 'every') && d.skippedDays?.includes(day) && d.lastDoneDay !== day) return 'skipped';
  switch (c.type) {
    case 'daily':
      if (d.lastDoneDay === day) return 'done';
      return c.weekdays.includes(weekday(day)) ? 'due' : 'rest';
    case 'weekly': {
      const count = d.weekKey === weekKey(day) ? d.weekCount ?? 0 : 0;
      if (d.lastDoneDay === day) return count >= c.perWeek ? 'done' : 'done';
      return count >= c.perWeek ? 'done' : 'open';
    }
    case 'every': {
      // A window of n days ending on nextDue (the deadline day). Done early: rest until the next window opens.
      if (d.lastDoneDay === day) return 'done';
      if (c.nextDue < day) return 'overdue';
      if (day < addDays(c.nextDue, -(c.n - 1))) return 'rest';
      return c.nextDue === day ? 'due' : 'open';
    }
    case 'honeydo':
      if (d.done) return 'finished';
      return c.due < day ? 'overdue' : 'open';
  }
}

export const canComplete = (d: Duty, day: string) => {
  if (d.archived) return false;
  const st = dutyStatus(d, day);
  return st === 'due' || st === 'open' || st === 'overdue';
};

/**
 * Bonus completion: an Upkeep duty done again before it is next due (e.g. a Mon/Fri workout done on a
 * Wednesday). Once per duty per day, full rewards, but it never moves the Chain or the schedule.
 */
export function canBonus(s: GameState, d: Duty, day: string) {
  if (d.archived || d.cadence.type === 'honeydo' || d.lastDoneDay === day) return false;
  if (jobById(s, d.jobId)?.group !== 'upkeep') return false;
  const st = dutyStatus(d, day);
  return st === 'rest' || st === 'done';
}

/** Today's scheduled count for the Home screen: daily and every-N duties due today. */
/**
 * Home counter: only what is due today (or overdue). Dailies scheduled today, every-N duties whose due
 * date is today or past, and Honey-Dos due today or past. Weekly duties and early completions don't count.
 */
export function todayProgress(s: GameState, day: string) {
  let total = 0;
  let done = 0;
  for (const d of s.duties) {
    if (d.archived) continue;
    const c = d.cadence;
    const doneToday = d.lastDoneDay === day && d.bonusDay !== day; // bonus completions never count here
    if (c.type === 'daily') {
      if (!c.weekdays.includes(weekday(day)) || (d.skippedDays?.includes(day) && !doneToday)) continue;
      total++;
      if (doneToday) done++;
    } else if (c.type === 'every') {
      if (doneToday) {
        if ((d.prevNextDue ?? c.nextDue) <= day) { total++; done++; }
      } else if (!d.skippedDays?.includes(day) && c.nextDue <= day) total++;
    } else if (c.type === 'honeydo') {
      if (c.due > day) continue;
      if (d.done) { if (doneToday) { total++; done++; } } else total++;
    }
  }
  return { total, done };
}

/** Repair every-N duties created before N-day due dates existed (their first due date was the creation day). */
export const LEVEL_CURVE = 2;

// ======================= The level gate =======================
/** Duties a job must do at each level before it can reach the next, so one or two big duties never skip a level. */
export const LEVEL_GATE = 3;

/** Duties still needed before the job can reach its next level (0 = open, or at the cap). */
export function gateLeft(job: Job) {
  if (jobLevel(job.exp).level >= MAX_JOB_LEVEL) return 0;
  return Math.max(0, LEVEL_GATE - (job.gate ?? 0));
}

/**
 * One line about the gate for a job, or null when there's nothing to say:
 * "EXP ready · 2 more duties to reach Lv 8 · 340 banked", or "1 more duty before Lv 8 can be reached".
 */
export function gateText(job: Job): string | null {
  const left = gateLeft(job);
  const L = jobLevel(job.exp).level;
  const bank = job.bank ?? 0;
  const banked = bank > 0 ? ` · ${fmt(bank)} banked` : '';
  const duties = `${left} more dut${left === 1 ? 'y' : 'ies'}`;
  if (left > 0 && (bank > 0 || job.exp >= expCap(job))) return `EXP ready · ${duties} to reach Lv ${L + 1}${banked}`;
  if (left > 0) return `${duties} before Lv ${L + 1} can be reached`;
  return bank > 0 ? `${fmt(bank)} EXP banked for the levels ahead` : null;
}

/** Most EXP the job may hold now: just short of the level after the one its gate allows. */
function expCap(job: Job) {
  const L = jobLevel(job.exp).level;
  if (L >= MAX_JOB_LEVEL) return Infinity;
  const reach = gateLeft(job) === 0 ? L + 1 : L;
  return reach >= MAX_JOB_LEVEL ? Infinity : expForLevel(reach + 1) - 1;
}

/** Add EXP (plus anything banked) up to the gate; the rest stays banked. Reaching a new level resets the gate. */
export function addJobExp(job: Job, amount: number) {
  const before = jobLevel(job.exp).level;
  const pool = amount + (job.bank ?? 0);
  const take = Math.max(0, Math.min(pool, expCap(job) - job.exp));
  job.exp += take;
  job.bank = pool - take;
  if (jobLevel(job.exp).level > before) job.gate = 0;
}

/** Take back a completion's EXP (bank first) and its gate count. */
function undoJobExp(job: Job, amount: number) {
  const before = jobLevel(job.exp).level;
  const fromBank = Math.min(job.bank ?? 0, amount);
  job.bank = (job.bank ?? 0) - fromBank;
  job.exp = Math.max(0, job.exp - (amount - fromBank));
  // Dropped back a level: it took a full gate to get there, less this duty. Otherwise just count it back.
  job.gate = jobLevel(job.exp).level < before ? LEVEL_GATE - 1 : Math.max(0, (job.gate ?? 0) - 1);
}

function migrateLevels(s: GameState) {
  // Once, on moving to the current curve: no job drops below the level it had under any earlier curve.
  // A job that would fall is topped up with just enough EXP to stay.
  if ((s.levelCurve ?? 0) < LEVEL_CURVE) {
    for (const j of s.jobs) {
      // rewardedLevel holds the level a save reached under the 100-EXP first band; older saves only had the smooth curve.
      const keep = Math.max(j.rewardedLevel ?? 1, legacyJobLevel(j.exp));
      if (jobLevel(j.exp).level < keep) j.exp = expForLevel(keep);
      j.rewardedLevel = Math.max(j.rewardedLevel ?? 1, keep);
    }
    s.levelCurve = LEVEL_CURVE;
  }
  for (const j of s.jobs) {
    const lv = jobLevel(j.exp).level;
    if (j.rewardedLevel !== undefined && j.rewardedLevel >= lv) continue;
    const got = grantLevels(s, j, lv);
    s.crates.push(...got.crates);
  }
}

function migrateDuties(s: GameState) {
  for (const d of s.duties) {
    const c = d.cadence;
    if (c.type === 'every' && !d.lastDoneDay && !d.skippedDays?.length) {
      const first = addDays(d.createdDay, c.n - 1);
      if (c.nextDue < first) c.nextDue = first;
    }
  }
}

function missedOn(d: Duty, day: string): boolean {
  if (d.archived || d.createdDay > day) return false;
  const c = d.cadence;
  if (d.skippedDays?.includes(day)) return false;
  if (c.type === 'daily') return c.weekdays.includes(weekday(day)) && d.lastDoneDay !== day;
  if (c.type === 'weekly') {
    if (weekday(day) !== 6) return false;
    if (d.createdDay > weekKey(day)) return false; // created mid-week: grace week
    const count = d.weekKey === weekKey(day) ? d.weekCount ?? 0 : 0;
    return count < c.perWeek;
  }
  if (c.type === 'every') return c.nextDue === day;
  return false;
}

/** Which at-risk duties Auto-Ward would protect: the longest Chains first, one Ward each, while Wards last. */
export function autoWardPick(s: GameState, duties: Duty[]): string[] {
  if (!s.settings.autoWard) return [];
  return duties.filter((x) => x.chain > 0).sort((x, y) => y.chain - x.chain).slice(0, s.hero.wards).map((x) => x.id);
}

/**
 * Settle day `d`: each missed duty with a Chain either spends one Ward (if chosen and one is left) or breaks.
 * `wardIds` is the player's pick from the review; without it, Auto-Ward picks.
 */
function settleDay(s: GameState, d: string, missed: Duty[], report: AwayReport, wardIds?: string[]) {
  for (const x of missed) {
    const c = x.cadence;
    const n = c.type === 'weekly' ? Math.max(1, c.perWeek - (x.weekKey === weekKey(d) ? x.weekCount ?? 0 : 0)) : 1;
    tally(s, x, d, 'missed', n);
    addSlip(x, d);
  }
  const atRisk = missed.filter((x) => x.chain > 0);
  const pick = wardIds ?? autoWardPick(s, atRisk);
  const saved: string[] = [];
  for (const x of atRisk) {
    if (pick.includes(x.id) && s.hero.wards > 0) {
      s.hero.wards--;
      report.wardsUsed++;
      x.lastWardDay = d;
      saved.push(x.name);
      if (!report.saved.includes(x.name)) report.saved.push(x.name);
    } else {
      if (!report.broken.includes(x.name)) report.broken.push(x.name);
      log(s, 'chain', `Chain broken: ${x.name} (was ×${x.chain}).`);
      x.chain = 0;
    }
  }
  if (saved.length) log(s, 'ward', `${saved.length === 1 ? 'A Ward' : `${saved.length} Wards`} shattered to protect ${saved.join(', ')}.`);
}

function showReport(s: GameState, report: AwayReport) {
  const anything = report.saved.length || report.broken.length;
  if (anything) {
    const prev = s.awayReport;
    if (prev && prev.day === report.day) {
      report = { day: report.day, saved: [...new Set([...prev.saved, ...report.saved])], broken: [...new Set([...prev.broken, ...report.broken])], wardsUsed: prev.wardsUsed + report.wardsUsed };
    }
    s.awayReport = report;
  }
  return anything ? report : null;
}

/**
 * Close yesterday's review: whatever is still unchecked counts as missed, so Wards and Chain breaks land now.
 * Returns the away report if anything happened.
 */
export function finalizeReview(s: GameState, now = new Date(), wardIds?: string[]): AwayReport | null {
  const pr = s.pendingReview;
  if (!pr) return null;
  s.pendingReview = undefined;
  const report: AwayReport = { day: today(s, now), saved: [], broken: [], wardsUsed: 0 };
  const missed = s.duties.filter((x) => pr.dutyIds.includes(x.id) && missedOn(x, pr.day));
  settleDay(s, pr.day, missed, report, wardIds);
  closeWeeks(s, today(s, now));
  return showReport(s, report);
}

/** Duties still open in yesterday's review (missed and not checked off late). */
export function reviewDuties(s: GameState): Duty[] {
  const pr = s.pendingReview;
  if (!pr) return [];
  return s.duties.filter((x) => pr.dutyIds.includes(x.id) && missedOn(x, pr.day));
}

/**
 * Roll the calendar forward to `now`: break or save Chains for missed days, reset dailies.
 * Yesterday is held back for review: its misses wait in `pendingReview` so a forgotten check-in can still be
 * logged before Chains break. Older days settle at once.
 */
export function processDays(s: GameState, now = new Date()): AwayReport | null {
  migrateDuties(s);
  migrateLevels(s);
  const t = today(s, now);
  if (s.lastProcessedDay >= t) { checkOrders(s, t); return null; }
  rollOrders(s, t); // the Orders streak takes its Ward before any Chain does
  const report: AwayReport = { day: t, saved: [], broken: [], wardsUsed: 0 };
  // A review left open from an earlier day settles first.
  if (s.pendingReview) {
    const pr = s.pendingReview;
    s.pendingReview = undefined;
    settleDay(s, pr.day, s.duties.filter((x) => pr.dutyIds.includes(x.id) && missedOn(x, pr.day)), report);
  }
  const yesterday = addDays(t, -1);
  let d = s.lastProcessedDay;
  let guard = 0;
  while (d < t && guard++ < 400) {
    const missed = s.duties.filter((x) => missedOn(x, d));
    if (d === yesterday && missed.length) {
      s.pendingReview = { day: d, dutyIds: missed.map((x) => x.id) };
    } else {
      settleDay(s, d, missed, report);
    }
    d = addDays(d, 1);
  }
  s.lastProcessedDay = t;
  s.daily = freshDaily(t);
  s.daily.freeAdv += activeRelics(s).filter((r) => r.effect === 'freeAdv').reduce((a, r) => a + r.value, 0);
  updateTravellers(s, t);
  closeWeeks(s, t);
  checkOrders(s, t);
  return showReport(s, report);
}

/**
 * Pay level-up rewards (crate, Relic milestones, unlock notes) for every level from the last one paid up to `to`.
 * Tracking the last paid level means a level is rewarded once, even after an undo or a change to the EXP curve.
 */
export function grantLevels(s: GameState, job: Job, to: number, at = Date.now()) {
  const crates: Crate[] = [];
  const relics: Relic[] = [];
  const side: string[] = [];
  const from = job.rewardedLevel ?? legacyJobLevel(job.exp);
  if (to <= from) { job.rewardedLevel ??= from; return { crates, relics, side }; }
  for (let L = from + 1; L <= to; L++) {
    const c: Crate = { id: uid(), tier: L % 5 === 0 ? 2 : 1, jobId: job.id, source: `${job.name} reached Lv ${L}`, seed: newSeed(), at };
    crates.push(c);
    log(s, 'level', `${job.name} reached level ${L}.`, at);
    const ms = RELIC_MILESTONES.find((m) => m.level === L);
    if (ms) {
      const theme = themeOf(job.theme);
      const relic: Relic = { id: uid(), jobId: job.id, milestone: L, name: theme.relics[RELIC_MILESTONES.indexOf(ms)], effect: ms.effect, value: ms.value };
      s.relics.push(relic);
      relics.push(relic);
      const free = s.relicSlots.indexOf(null);
      if (free >= 0) s.relicSlots[free] = relic.id;
      log(s, 'relic', `Relic earned: ${relic.name}.`, at);
    }
    if (SLOTS.some((x) => x.unlock === L)) side.push(`New gear slot unlocked: ${SLOTS.filter((x) => x.unlock === L).map((x) => x.label).join(', ')}`);
    for (const sk of skillsUnlockedAt(job.group, L, job.theme)) side.push(`New ${sk.type === 'passive' ? 'passive' : 'skill'}: ${sk.name}${sk.type === 'active' ? ' (choose it on the job page)' : ''}`);
    if (TIER_LEVELS.includes(L) && L > 1) side.push(`New gear tier: ${themeOf(job.theme).sets[tierForLevel(L) - 1]} set`);
  }
  job.rewardedLevel = to;
  return { crates, relics, side };
}

// ======================= Completing a duty =======================
function honeyModifier(due: string, day: string) {
  const early = daysBetween(day, due);
  if (early >= 3) return { mod: 0.25, crateUp: 1, note: `${early} days early` };
  if (early > 0) return { mod: 0.1, crateUp: 0, note: 'before the due date' };
  if (early === 0) return { mod: 0, crateUp: 0, note: 'on the due date' };
  return { mod: Math.max(-0.5, 0.1 * early), crateUp: 0, note: `${-early} day${early === -1 ? '' : 's'} overdue` };
}

/**
 * Complete a duty. With `late`, it is logged for the day under review (yesterday) instead: the Chain grows as if
 * it had been done on time, and rewards count toward today's caps.
 */
export function completeDuty(s: GameState, dutyId: string, now = new Date(), late = false): CompletionResult | null {
  if (!late) {
    processDays(s, now);
    if (s.pendingReview) finalizeReview(s, now); // checking off today closes yesterday's review
  }
  const pr = s.pendingReview;
  if (late && (!pr || !pr.dutyIds.includes(dutyId))) return null;
  const day = late ? pr!.day : today(s, now);
  const duty = s.duties.find((d) => d.id === dutyId);
  if (!duty) return null;
  if (late && !missedOn(duty, day)) return null;
  const bonus = !late && !canComplete(duty, day) && canBonus(s, duty, day);
  if (!bonus && !canComplete(duty, day)) return null;
  const job = jobById(s, duty.jobId);
  if (!job) return null;
  const r = nextRng(s);
  const b = bonuses(s, job.id);
  const eff = EFFORTS[duty.effort];
  const lines: CompletionResult['lines'] = [];
  const side: string[] = [];
  const crates: Crate[] = [];
  const relics: Relic[] = [];
  const at = now.getTime();

  const isHoney = duty.cadence.type === 'honeydo';
  let base: number = eff.exp;
  let mult = 1;
  let honeyNote: string | undefined;
  let honeyCrateUp = 0;
  if (isHoney) {
    base = Math.round(eff.exp * 2.5);
    const hm = honeyModifier((duty.cadence as { due: string }).due, day);
    honeyNote = hm.note;
    honeyCrateUp = hm.crateUp;
    if (hm.mod !== 0) {
      mult *= 1 + hm.mod;
      lines.push({ label: `Honey-Do, ${hm.note}`, value: `${hm.mod > 0 ? '+' : ''}${Math.round(hm.mod * 100)}%`, tone: hm.mod > 0 ? 'gold' : 'ember' });
    }
  }
  lines.unshift({ label: isHoney ? 'Base (Honey-Do)' : 'Base', value: fmt(base) });
  if (bonus) side.push('Bonus completion: Chain and schedule unchanged');
  if (late) side.push('Logged for yesterday: Chain kept');

  // Chain
  if (!isHoney && bonus && duty.chain > 0) {
    // Full rewards: the current Chain bonus applies, but an off-schedule completion doesn't extend it.
    const chainBonus = Math.min(0.1 * duty.chain, 1 + b.chainCap / 100);
    mult *= 1 + chainBonus;
    lines.push({ label: `Chain ×${duty.chain} bonus`, value: `+${Math.round(chainBonus * 100)}%`, tone: 'gold' });
  } else if (!isHoney && !bonus) {
    duty.chain += 1;
    if (b.doubleChain && r.chance(b.doubleChain / 100)) {
      duty.chain += 1;
      side.push('Lucky link! Chain +2');
    }
    duty.bestChain = Math.max(duty.bestChain, duty.chain);
    const chainBonus = Math.min(0.1 * duty.chain, 1 + b.chainCap / 100);
    mult *= 1 + chainBonus;
    lines.push({ label: `Chain ×${duty.chain} bonus`, value: `+${Math.round(chainBonus * 100)}%`, tone: 'gold' });
  }

  // Buff
  const mom = s.buffs.find((x) => x.key === 'momentum');
  if (mom) {
    mult *= 2;
    mom.remaining--;
    lines.push({ label: 'Elixir of Momentum', value: '×2', tone: 'epic' });
  }
  if (b.jobExp > 0) {
    mult *= 1 + b.jobExp / 100;
    lines.push({ label: 'Gear and Relics', value: `+${b.jobExp}%`, tone: 'rare' });
  }
  const exp = Math.round(base * mult);

  const levelBefore = jobLevel(job.exp).level;
  job.rewardedLevel ??= levelBefore;
  const heroBefore = heroLevel(totalExp(s)).level;
  const expBefore = job.exp;
  const prev = { exp: job.exp, bank: job.bank ?? 0, gate: job.gate ?? 0 }; // for an exact undo
  job.gate = (job.gate ?? 0) + 1; // this duty counts toward opening the next level
  addJobExp(job, exp);
  const levelAfter = jobLevel(job.exp).level;
  const heroAfter = heroLevel(totalExp(s)).level;

  const lv = grantLevels(s, job, levelAfter, at);
  crates.push(...lv.crates);
  relics.push(...lv.relics);
  side.push(...lv.side);
  if (heroAfter > heroBefore) log(s, 'hero', `Hero level ${heroAfter}!`, at);

  // Chain milestones
  if (!isHoney && !bonus && CHAIN_MILESTONES.includes(duty.chain)) {
    const tier = clampRarity(CHAIN_MILESTONES.indexOf(duty.chain) + 1);
    crates.push({ id: uid(), tier, jobId: job.id, source: `${duty.name}: Chain ×${duty.chain}`, seed: newSeed(), at });
    side.push(`Chain milestone ×${duty.chain}!`);
    log(s, 'chain', `Chain milestone: ${duty.name} ×${duty.chain}.`, at);
  }

  // Favors
  const fav = 1 + (isHoney ? b.honeyFavor : 0);
  s.hero.favors[job.group] = Math.min(FAVOR_CAP, s.hero.favors[job.group] + fav);
  side.push(`+${fav} ${GROUPS[job.group].name} Favor`);

  // Gathering tokens
  let g = duty.effort === 'quick' ? (r.chance(0.3) ? 1 : 0) : duty.effort === 'standard' ? 1 : 2;
  g = Math.max(0, Math.min(g, GATHER_EARN_CAP - s.daily.gatherEarned, GATHER_HOLD_CAP - s.hero.tokens.gather));
  if (g > 0) {
    s.daily.gatherEarned += g;
    s.hero.tokens.gather += g;
    side.push(`+${g} Gathering Token${g > 1 ? 's' : ''}`);
  }

  // Adventure tokens
  s.daily.completions++;
  let a = s.daily.completions % 3 === 0 ? 1 : 0;
  if (b.firstDutyToken && !s.daily.firstDutyBonus) {
    s.daily.firstDutyBonus = true;
    a++;
  }
  a = Math.max(0, Math.min(a, ADV_EARN_CAP - s.daily.advEarned, ADV_HOLD_CAP - s.hero.tokens.adv));
  if (a > 0) {
    s.daily.advEarned += a;
    s.hero.tokens.adv += a;
    side.push(`+${a} Adventure Token`);
  }

  // Wards
  let wardGained = false;
  s.hero.wardProgress++;
  if (s.hero.wardProgress >= (b.wardFast ? 6 : 7)) {
    s.hero.wardProgress = 0;
    if (s.hero.wards < wardCap(s)) {
      s.hero.wards++;
      wardGained = true;
      side.push('A Ward has recharged');
    }
  }

  // Mark the duty
  const c = duty.cadence;
  if (bonus) {
    duty.prevLastDoneDay = duty.lastDoneDay;
    duty.bonusDay = day;
  }
  if (!duty.lastDoneDay || duty.lastDoneDay < day) duty.lastDoneDay = day;
  if (bonus) {
    // schedule untouched
  } else if (c.type === 'weekly') {
    const wk = weekKey(day);
    duty.weekCount = duty.weekKey === wk ? (duty.weekCount ?? 0) + 1 : 1;
    duty.weekKey = wk;
  } else if (c.type === 'every') {
    duty.prevNextDue = c.nextDue;
    c.nextDue = c.nextDue < day ? addDays(day, c.n - 1) : addDays(c.nextDue, c.n);
  } else if (c.type === 'honeydo') {
    duty.done = true;
  }

  // Crates
  const charm = s.buffs.find((x) => x.key === 'crateCharm');
  if (isHoney) {
    const tier = clampRarity({ quick: 1, standard: 2, heavy: 3 }[duty.effort] + honeyCrateUp);
    crates.push({ id: uid(), tier, jobId: job.id, source: `Honey-Do: ${duty.name}`, seed: newSeed(), at });
  } else {
    const chance = eff.crate + Math.min(duty.chain, 20) * 0.01 + b.crateChance / 100 + (charm ? 0.1 : 0);
    if (r.chance(chance)) {
      const tier = r.weighted<Rarity>([[0, 60], [1, 28], [2, 10], [3, 2]]);
      crates.push({ id: uid(), tier, jobId: job.id, source: duty.name, seed: newSeed(), at });
    }
  }
  if (charm) charm.remaining--;

  // Daily clear
  let dailyClear = false;
  const prog = todayProgress(s, day);
  if (!late && !s.daily.clearAwarded && prog.total > 0 && prog.done === prog.total) {
    s.daily.clearAwarded = true;
    dailyClear = true;
    const tier = r.weighted<Rarity>([[1, 70], [2, 25], [3, 5]]);
    crates.push({ id: uid(), tier, jobId: job.id, source: 'All duties cleared today', seed: newSeed(), at });
    log(s, 'clear', 'Every duty cleared today.', at);
  }

  markStep(s, 'duty');

  // Gear wear
  for (const name of wearJob(s, job.id, WEAR_PER_DUTY)) side.push(`${name} broke! Repair it at the Workbench.`);

  s.buffs = s.buffs.filter((x) => x.remaining > 0);
  s.crates.push(...crates);
  s.completions.push({ dutyId: duty.id, jobId: job.id, day, at, exp, prev, ...(bonus ? { bonus: true } : {}) });
  if (!bonus) tally(s, duty, day, 'done');
  if (late) addSlip(duty, day, true); // done after all: not a slip
  log(s, 'duty', `${duty.name} complete${late ? ' (logged late for yesterday)' : ''}. +${fmt(exp)} ${job.name} EXP.`, at);
  if (late && pr) {
    pr.dutyIds = pr.dutyIds.filter((x) => x !== duty.id);
    if (!pr.dutyIds.length) { s.pendingReview = undefined; closeWeeks(s, today(s, now)); }
  }
  if (!late) checkOrders(s, day);

  return {
    dutyName: duty.name, jobId: job.id, base, lines, exp, chain: duty.chain,
    levelBefore, levelAfter, expBefore, expAfter: job.exp, heroLevelBefore: heroBefore, heroLevelAfter: heroAfter,
    crates, relics, side, wardGained, dailyClear, honeyNote, banked: job.bank ?? 0, gateLeft: gateLeft(job),
  };
}

/** Undo the most recent completion of a duty today (mis-tap protection). Rewards already granted stay. */
// ======================= Reminders =======================
export const DEFAULT_REMINDERS = ['07:00', '12:00', '17:00', '22:00'];

export function reminders(s: GameState) {
  return s.settings.reminders ?? DEFAULT_REMINDERS.map((time, i) => ({ id: `r${i}`, time, on: true }));
}

/** What is still actionable at a given moment, for a compact notification. Pure: does not roll days. */
export function dueSummary(s: GameState, at = new Date()) {
  const day = today(s, at);
  const items: { name: string; note: string; sort: string }[] = [];
  for (const d of s.duties) {
    if (d.archived) continue;
    const st = dutyStatus(d, day);
    if (st !== 'due' && st !== 'open' && st !== 'overdue') continue;
    const c = d.cadence;
    if (c.type === 'daily') items.push({ name: d.name, note: 'tonight', sort: day });
    else if (c.type === 'every') {
      const left = daysBetween(day, c.nextDue);
      items.push({ name: d.name, note: left < 0 ? 'overdue' : left === 0 ? 'last day' : `due ${dueByDate(c.nextDue, s.settings.dayResetHour).replace(/^\w+, /, '')}`, sort: c.nextDue });
    } else if (c.type === 'weekly') {
      const count = d.weekKey === weekKey(day) ? d.weekCount ?? 0 : 0;
      items.push({ name: d.name, note: `${count}/${c.perWeek} this wk`, sort: addDays(weekKey(day), 6) });
    } else if (c.type === 'honeydo') {
      const left = daysBetween(day, c.due);
      const wd = new Date(`${c.due}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
      items.push({ name: d.name, note: left < 0 ? 'overdue' : left === 0 ? 'today' : `due ${wd}`, sort: c.due });
    }
  }
  items.sort((a, b) => a.sort.localeCompare(b.sort));
  const title = items.length ? `BetterMan · ${items.length} due` : 'BetterMan · all clear';
  const body = items.length ? items.map((i) => `${i.name} (${i.note})`).join(' · ') : 'Nothing due right now. Rest, hero.';
  return { count: items.length, title, body };
}

// ======================= Skipping =======================
export const SKIP_LIMIT = 2; // per duty, per rolling 7 days

export function skipsLeft(d: Duty, day: string) {
  const recent = (d.skippedDays ?? []).filter((x) => x > addDays(day, -7) && x <= day);
  return Math.max(0, SKIP_LIMIT - recent.length);
}

export function canSkip(d: Duty, day: string) {
  if (d.archived || (d.cadence.type !== 'daily' && d.cadence.type !== 'every')) return false;
  const st = dutyStatus(d, day);
  return (st === 'due' || st === 'overdue' || (d.cadence.type === 'every' && st === 'open')) && skipsLeft(d, day) > 0;
}

/** Skip today's occurrence: no reward, Chain held (neither broken nor grown). */
export function skipDuty(s: GameState, dutyId: string, now = new Date()) {
  processDays(s, now);
  const day = today(s, now);
  const d = s.duties.find((x) => x.id === dutyId);
  if (!d || !canSkip(d, day)) return false;
  d.skippedDays = [...(d.skippedDays ?? []).filter((x) => x > addDays(day, -14)), day];
  if (d.cadence.type === 'every') {
    d.prevNextDue = d.cadence.nextDue;
    d.cadence.nextDue = d.cadence.nextDue < day ? addDays(day, d.cadence.n - 1) : addDays(d.cadence.nextDue, d.cadence.n);
  }
  tally(s, d, day, 'missed');
  addSlip(d, day);
  checkOrders(s, day);
  log(s, 'skip', `Skipped ${d.name} today. Chain held at ×${d.chain}.`, now.getTime());
  return true;
}

export function unskipDuty(s: GameState, dutyId: string, now = new Date()) {
  const day = today(s, now);
  const d = s.duties.find((x) => x.id === dutyId);
  if (!d?.skippedDays?.includes(day)) return false;
  d.skippedDays = d.skippedDays.filter((x) => x !== day);
  tally(s, d, day, 'missed', -1);
  addSlip(d, day, true);
  if (d.cadence.type === 'every') d.cadence.nextDue = d.prevNextDue ?? addDays(d.cadence.nextDue, -d.cadence.n);
  log(s, 'undo', `Un-skipped ${d.name}.`, now.getTime());
  return true;
}

export function undoCompletion(s: GameState, dutyId: string, now = new Date()) {
  const day = today(s, now);
  const idx = s.completions.map((c) => c.dutyId).lastIndexOf(dutyId);
  const comp = s.completions[idx];
  const duty = s.duties.find((d) => d.id === dutyId);
  const job = duty && jobById(s, duty.jobId);
  if (!comp || comp.day !== day || !duty || !job) return false;
  const latestForJob = !s.completions.slice(idx + 1).some((c) => c.jobId === job.id);
  if (latestForJob && comp.prev) Object.assign(job, comp.prev); // nothing since: put the job back exactly
  else undoJobExp(job, comp.exp);
  s.completions.splice(idx, 1);
  wearJob(s, job.id, -WEAR_PER_DUTY);
  s.daily.completions = Math.max(0, s.daily.completions - 1);
  if (!comp.bonus) tally(s, duty, comp.day, 'done', -1);
  if (comp.bonus) {
    duty.lastDoneDay = duty.prevLastDoneDay;
    duty.bonusDay = undefined;
    log(s, 'undo', `Undid ${duty.name}.`);
    return true;
  }
  duty.lastDoneDay = undefined;
  if (duty.cadence.type !== 'honeydo') duty.chain = Math.max(0, duty.chain - 1);
  if (duty.cadence.type === 'weekly') duty.weekCount = Math.max(0, (duty.weekCount ?? 1) - 1);
  if (duty.cadence.type === 'every') duty.cadence.nextDue = duty.prevNextDue ?? addDays(duty.cadence.nextDue, -duty.cadence.n);
  if (duty.cadence.type === 'honeydo') duty.done = false;
  log(s, 'undo', `Undid ${duty.name}.`);
  return true;
}

// ======================= Gear =======================
export function unlockedSlots(level: number) {
  return SLOTS.filter((x) => x.unlock <= level);
}

export function generateItem(r: Rng, job: Job, level: number, rarity: Rarity, slot?: Slot, tier?: number, at = Date.now()): Item {
  const slots = unlockedSlots(level);
  const sd = slot ? SLOTS.find((x) => x.slot === slot)! : r.pick(slots);
  const maxTier = tierForLevel(level);
  const t = tier ?? (r.chance(0.75) || maxTier === 1 ? maxTier : r.int(1, maxTier - 1));
  const ilvl = TIER_LEVELS[t - 1] + [0, 2, 4, 6, 8][rarity];
  const budget = Math.round((4 + 1.2 * ilvl) * sd.weight);
  const g = GROUPS[job.group];
  // Item type: the theme's signature piece, or one of the role's catalog types open at this tier.
  const kinds = KINDS[job.group][sd.base].filter((k) => k.minTier <= t);
  const kind = r.chance(0.25) || !kinds.length ? undefined : r.pick(kinds);
  const [wa, wb, ws] = LEAN_SPLIT[kind?.lean ?? 'balanced'];
  const sec = kind?.lean === 'swift' ? 'Haste' : kind?.lean === 'lucky' ? 'Fortune' : r.chance(0.5) ? 'Haste' : 'Fortune';
  const stats: Record<string, number> = {
    [g.primaryA]: Math.max(1, Math.round(budget * wa)),
    [g.primaryB]: Math.max(1, Math.round(budget * wb)),
    [sec]: Math.max(1, Math.round(budget * ws)),
  };
  const traits: Item['traits'] = [];
  const normalCount = rarity === 4 ? 3 : rarity;
  const scale = Math.min(1, 0.5 + ilvl / 110);
  const pool = TRAITS.filter((x) => !x.legendary);
  while (traits.length < normalCount) {
    const td = r.pick(pool);
    if (traits.some((x) => x.key === td.key)) continue;
    traits.push({ key: td.key, value: rollGearTrait(r, td.key, td.min, td.max, scale, t) });
  }
  if (kind?.sig && !traits.some((x) => x.key === kind.sig)) {
    const td = TRAITS.find((x) => x.key === kind.sig)!;
    traits.unshift({ key: td.key, value: rollGearTrait(r, td.key, td.min, td.max, scale, t) }); // the type's signature bonus
  }
  if (rarity === 4) {
    const td = r.pick(TRAITS.filter((x) => x.legendary));
    traits.push({ key: td.key, value: td.min });
  }
  const theme = themeOf(job.theme);
  const el = r.chance(ELEMENT_DROP[rarity]) ? r.pick(ELEMENTS) : undefined;
  return {
    id: uid(), jobId: job.id, slot: sd.slot, tier: t, rarity, ilvl,
    name: `${theme.sets[t - 1]} ${kind?.name ?? theme.nouns[sd.base]}`,
    stats, traits, obtainedAt: at, ...(el ? { el } : {}), ...(kind ? { kind: kind.id } : {}),
  };
}

/** Job EXP grows with the gear tier: tier 1 rolls 2-5%, tier 10 rolls 8-23%. Other traits scale with item level. */
export const expTraitRange = (tier: number) => { const max = 3 + 2 * tier; return [Math.ceil(max / 3), max] as const; };
function rollGearTrait(r: Rng, key: string, min: number, max: number, scale: number, tier: number) {
  if (key === 'jobExp') { const [a, b] = expTraitRange(tier); return rollTrait(r, a, b, 1); }
  return rollTrait(r, min, max, scale);
}

function rollTrait(r: Rng, min: number, max: number, scale: number) {
  if (min === max) return min;
  return Math.max(min, Math.round(min + (max - min) * (0.3 + 0.7 * r.next()) * scale));
}

export const itemScore = (it: Item) => Object.values(it.stats).reduce((a, b) => a + b, 0) + it.traits.length * 8;

export function equip(s: GameState, itemId: string) {
  const it = s.items.find((x) => x.id === itemId);
  const job = it && jobById(s, it.jobId);
  if (!it || !job) return false;
  let slot = it.slot;
  const lv = jobLevel(job.exp).level;
  // Rings fit either ring slot
  if (slot === 'ring1' || slot === 'ring2') {
    const eq = s.equipped[job.id] ?? {};
    const r1ok = lv >= 18, r2ok = lv >= 20;
    if (r1ok && !eq.ring1) slot = 'ring1';
    else if (r2ok && !eq.ring2) slot = 'ring2';
    else if (r1ok) slot = 'ring1';
    else return false;
  }
  const sd = SLOTS.find((x) => x.slot === slot)!;
  if (lv < sd.unlock || lv < TIER_LEVELS[it.tier - 1]) return false;
  s.equipped[job.id] = { ...(s.equipped[job.id] ?? {}), [slot]: it.id };
  for (const [k, v] of Object.entries(s.equipped[job.id])) {
    if (v === it.id && k !== slot) delete (s.equipped[job.id] as Record<string, string>)[k];
  }
  return true;
}

export const isEquipped = (s: GameState, itemId: string) =>
  Object.values(s.equipped).some((eq) => Object.values(eq).includes(itemId));

export const salvageValue = (it: Item) => Math.round((8 + it.ilvl * 2) * [1, 1.6, 2.5, 4, 7][it.rarity]);

export function salvage(s: GameState, itemId: string) {
  const it = s.items.find((x) => x.id === itemId);
  if (!it || isEquipped(s, itemId)) return 0;
  const v = salvageValue(it);
  s.hero.crowns += v;
  s.items = s.items.filter((x) => x.id !== itemId);
  return v;
}

// ======================= Crates =======================
const CRATE_ROLLS = [2, 3, 3, 4, 5];
const CRATE_ODDS: [Rarity, number][][] = [
  [[0, 70], [1, 25], [2, 5]],
  [[0, 45], [1, 40], [2, 13], [3, 2]],
  [[0, 20], [1, 45], [2, 28], [3, 6], [4, 1]],
  [[1, 30], [2, 45], [3, 20], [4, 5]],
  [[2, 40], [3, 45], [4, 15]],
];
const CATEGORY_WEIGHTS: [LootDrop['kind'], number][] = [
  ['crowns', 28], ['material', 24], ['gear', 16], ['consumable', 12], ['tokens', 8], ['title', 4], ['ward', 2],
];
const CROWN_RANGES = [[20, 50], [50, 100], [100, 180], [180, 280], [280, 400]];

export function openCrate(s: GameState, crateId: string, now = new Date()): LootDrop[] {
  const crate = s.crates.find((c) => c.id === crateId);
  if (!crate) return [];
  s.crates = s.crates.filter((c) => c.id !== crateId);
  markStep(s, 'crate');
  const r = rng(crate.seed);
  const job = jobById(s, crate.jobId) ?? s.jobs[0];
  const lv = job ? jobLevel(job.exp).level : 1;
  const b = bonuses(s, job?.id);
  const day = today(s, now);

  // Rarities first
  const rar: Rarity[] = [];
  for (let i = 0; i < CRATE_ROLLS[crate.tier]; i++) {
    let x = r.weighted(CRATE_ODDS[crate.tier]);
    if (x < 4 && r.chance(fortuneUpgradeChance(b.fortune))) x = (x + 1) as Rarity;
    rar.push(x);
  }
  rar.sort((a, b2) => b2 - a);
  const lucky = s.buffs.find((x) => x.key === 'luckyDraught');
  if (lucky) {
    rar[0] = clampRarity(rar[0] + 1);
    lucky.remaining = 0;
    s.buffs = s.buffs.filter((x) => x.remaining > 0);
  }
  if (rar[0] >= 3) s.pity = 0;
  else if (++s.pity >= 10) {
    rar[0] = 3;
    s.pity = 0;
  }

  const drops: LootDrop[] = [];
  for (const rarity of rar) {
    drops.push(rollDrop(s, r, rarity, job, lv, b.crowns, day, now.getTime()));
  }
  log(s, 'crate', `Opened a ${RARITY_NAMES[crate.tier]} crate: ${drops.map((d) => d.name).join(', ')}.`, now.getTime());
  return drops;
}

function crownsDrop(s: GameState, r: Rng, rarity: Rarity, crownPct: number): LootDrop {
  const [lo, hi] = CROWN_RANGES[rarity];
  const n = Math.round(r.int(lo, hi) * (1 + crownPct / 100));
  s.hero.crowns += n;
  return { kind: 'crowns', rarity, name: `${fmt(n)} Crowns`, detail: 'Spend in the Bazaar on boons and gear.', icon: 'coin' };
}

function rollDrop(s: GameState, r: Rng, rarity: Rarity, job: Job | undefined, lv: number, crownPct: number, day: string, at: number): LootDrop {
  const kind = r.weighted(CATEGORY_WEIGHTS);
  switch (kind) {
    case 'gear': {
      if (!job) break;
      const it = generateItem(r, job, lv, rarity, undefined, undefined, at);
      s.items.push(it);
      return { kind, rarity, name: it.name, detail: `${job.name} gear · Item level ${it.ilvl}`, icon: 'shield', ref: it.id };
    }
    case 'material': {
      const band = Math.min(5, Math.floor((lv - 1) / 10) + 1);
      const maxMatR = rarity <= 1 ? 0 : rarity === 2 ? 1 : 2;
      const pool = MATERIALS.filter((m) => m.band <= band && m.rarity <= maxMatR);
      const m = r.pick(pool.filter((p) => p.band === band).length ? [...pool.filter((p) => p.band === band), ...pool] : pool);
      const qty = r.int(...([[1, 3], [2, 4], [2, 5], [3, 6], [4, 8]][rarity] as [number, number]));
      s.materials[m.key] = (s.materials[m.key] ?? 0) + qty;
      return { kind, rarity, name: `${qty} ${m.name}`, detail: 'A material for crafting and trade.', icon: 'gem', ref: m.key };
    }
    case 'consumable': {
      const key = rarity >= 3 ? 'momentum' : rarity === 2 ? (r.chance(0.5) ? 'luckyDraught' : 'divinerCharm') : r.chance(0.5) ? 'crateCharm' : 'prospectorCharm';
      s.consumables[key] = (s.consumables[key] ?? 0) + 1;
      return { kind, rarity, name: CONSUMABLES[key].name, detail: CONSUMABLES[key].text, icon: CONSUMABLES[key].icon, ref: key };
    }
    case 'tokens': {
      const n = [1, 1, 2, 2, 3][rarity];
      if (r.chance(0.5)) {
        s.hero.tokens.adv = Math.min(ADV_HOLD_CAP, s.hero.tokens.adv + n);
        return { kind, rarity, name: `${n} Adventure Token${n > 1 ? 's' : ''}`, detail: 'Spend on adventures (coming in Phase 2).', icon: 'sword' };
      }
      s.hero.tokens.gather = Math.min(GATHER_HOLD_CAP, s.hero.tokens.gather + n);
      return { kind, rarity, name: `${n} Gathering Token${n > 1 ? 's' : ''}`, detail: 'Spend on gathering (coming in Phase 2).', icon: 'pick' };
    }
    case 'boon': {
      const eligible = s.boonDefs.filter((d) => d.rarity <= rarity && !(d.lastDroppedDay && daysBetween(d.lastDroppedDay, day) < d.cooldownDays));
      if (!eligible.length) break;
      const best = Math.max(...eligible.map((d) => d.rarity));
      const def: BoonDef = r.pick(eligible.filter((d) => d.rarity === best));
      def.lastDroppedDay = day;
      s.boons.push({ id: uid(), defId: def.id, name: def.name, rarity: def.rarity, at });
      return { kind, rarity: def.rarity, name: def.name, detail: 'Real-world reward. Redeem it from Boons on the home screen.', icon: 'gift', ref: def.id };
    }
    case 'title': {
      const unowned = TITLES.filter((t) => !s.titles.includes(t));
      if (!unowned.length) break;
      const t = r.pick(unowned);
      s.titles.push(t);
      return { kind, rarity, name: `Title: ${t}`, detail: 'Equip it in Settings.', icon: 'scroll' };
    }
    case 'ward': {
      if (s.hero.wards >= wardCap(s)) break;
      s.hero.wards++;
      return { kind, rarity, name: 'Ward', detail: 'Protects your Chains on a missed day.', icon: 'crystal' };
    }
    default:
      break;
  }
  return crownsDrop(s, r, rarity, crownPct);
}

// ======================= Misc actions =======================
export const GATHER_CHARMS = ['prospectorCharm', 'divinerCharm'];
export function useConsumable(s: GameState, key: string) {
  if (!s.consumables[key] || GATHER_CHARMS.includes(key)) return false;
  const remaining = key === 'momentum' ? 3 : key === 'crateCharm' ? 5 : 1;
  const existing = s.buffs.find((b) => b.key === key);
  if (existing) existing.remaining += remaining;
  else s.buffs.push({ key, remaining });
  s.consumables[key]--;
  if (!s.consumables[key]) delete s.consumables[key];
  log(s, 'buff', `Used ${CONSUMABLES[key].name}.`);
  return true;
}

export function redeemBoon(s: GameState, boonId: string) {
  const b = s.boons.find((x) => x.id === boonId);
  if (!b) return false;
  s.boons = s.boons.filter((x) => x.id !== boonId);
  log(s, 'boon', `Redeemed: ${b.name}. Enjoy it.`);
  return true;
}

export function addJob(s: GameState, j: { name: string; group: Group; icon: string; theme: string }) {
  const job: Job = { ...j, id: uid(), exp: 0, createdAt: Date.now() };
  s.jobs.push(job);
  const it = generateItem(nextRng(s), job, 1, 0, 'main', 1);
  s.items.push(it);
  s.equipped[job.id] = { main: it.id };
  log(s, 'job', `New job: ${job.name}.`);
  return job;
}

export function deleteJob(s: GameState, jobId: string) {
  s.jobs = s.jobs.filter((j) => j.id !== jobId);
  s.duties = s.duties.filter((d) => d.jobId !== jobId);
  s.items = s.items.filter((i) => i.jobId !== jobId);
  delete s.equipped[jobId];
  const relicIds = s.relics.filter((r) => r.jobId === jobId).map((r) => r.id);
  s.relics = s.relics.filter((r) => r.jobId !== jobId);
  s.relicSlots = s.relicSlots.map((id) => (id && relicIds.includes(id) ? null : id));
}

export function addDuty(s: GameState, d: Omit<Duty, 'id' | 'chain' | 'bestChain' | 'archived' | 'createdDay'>, now = new Date()) {
  const duty: Duty = { ...d, id: uid(), chain: 0, bestChain: 0, archived: false, createdDay: today(s, now) };
  s.duties.push(duty);
  return duty;
}

export { RARITY_NAMES };
