import { addDays, clampRarity, daysBetween, fmt, newSeed, RARITY_NAMES, uid, weekKey } from './core';
import { GATHER_HOLD_CAP, todayProgress, wardCap } from './engine';
import { leaveBetween, onLeave } from './leave';
import type { Duty, GameState, OrderKey, Orders, Rarity } from './types';

/**
 * Consistency systems that sit beside the duty board:
 * - The weekly reckoning: on-time duties vs misses (skips count) decide which Boon the week earns.
 * - The slipping-duty nudge: a duty skipped or missed often gets a prompt to fix its schedule.
 * - Daily Orders: small app-wide goals with a streak, so a bad day still has something to win.
 */

const journal = (s: GameState, kind: string, text: string) => {
  s.journal.unshift({ at: Date.now(), kind, text });
  if (s.journal.length > 300) s.journal.length = 300;
};

// ======================= The weekly reckoning =======================
/** Count an on-time duty (done) or a miss for the week containing `day`. Honey-Dos and leave-day completions don't count. */
export function tally(s: GameState, d: Duty, day: string, field: 'done' | 'missed', n = 1) {
  if (d.cadence.type === 'honeydo' || !n) return;
  if (field === 'done' && onLeave(s, day)) return; // leave days are left out of the week's Boon entirely
  const k = weekKey(day);
  const w = ((s.weeks ??= {})[k] ??= { done: 0, missed: 0 });
  w[field] = Math.max(0, w[field] + n);
}

export const WEEK_MIN = 3; // fewer scheduled duties than this in a week earns no Boon

/** Best Boon rarity a week earns, or -1. 70% on time: Common, 80 Uncommon, 90 Rare, 95 Epic, perfect week of 10+: Legendary. */
export function weekTier(done: number, missed: number): number {
  const total = done + missed;
  if (total < WEEK_MIN) return -1;
  const r = done / total;
  if (r >= 1 && total >= 10) return 4;
  if (r >= 0.95) return 3;
  if (r >= 0.9) return 2;
  if (r >= 0.8) return 1;
  if (r >= 0.7) return 0;
  return -1;
}

export const WEEK_STEPS = [0.7, 0.8, 0.9, 0.95, 1];

export function weekNow(s: GameState, day: string) {
  const w = s.weeks?.[weekKey(day)] ?? { done: 0, missed: 0 };
  return { ...w, tier: weekTier(w.done, w.missed) };
}

/**
 * Close every finished week. A week whose last day is still in yesterday's review stays open until the review
 * is done, so late check-offs count. The newest closed week becomes the pending result.
 */
export function closeWeeks(s: GameState, day: string) {
  if (!s.weeks) return;
  const cur = weekKey(day);
  const held = s.pendingReview ? weekKey(s.pendingReview.day) : undefined;
  for (const k of Object.keys(s.weeks).sort()) {
    if (k >= cur || k === held) continue;
    const w = s.weeks[k];
    delete s.weeks[k];
    const tier = weekTier(w.done, w.missed);
    const total = w.done + w.missed;
    if (total === 0) continue;
    s.weekResult = { key: k, done: w.done, missed: w.missed, tier };
    journal(s, 'week', `Week of ${k}: ${w.done} of ${total} on time (${Math.round((w.done / total) * 100)}%).${tier >= 0 ? ` Earned a ${RARITY_NAMES[tier]} Boon.` : ''}`);
  }
}

/** Take the week's Boon (any of the player's Boons up to the earned rarity), or Crowns if none fits. */
export function claimWeek(s: GameState, defId?: string) {
  const r = s.weekResult;
  if (!r) return null;
  s.weekResult = undefined;
  if (r.tier < 0) return null;
  const def = defId ? s.boonDefs.find((d) => d.id === defId && d.rarity <= r.tier) : undefined;
  if (def) {
    s.boons.push({ id: uid(), defId: def.id, name: def.name, rarity: def.rarity, at: Date.now() });
    journal(s, 'boon', `Earned ${def.name} for a strong week.`);
    return def.name;
  }
  const crowns = [60, 120, 220, 350, 500][r.tier];
  s.hero.crowns += crowns;
  journal(s, 'boon', `A strong week: +${fmt(crowns)} Crowns.`);
  return `${fmt(crowns)} Crowns`;
}

// ======================= Slipping duties =======================
export const SLIP_LIMIT = 3; // skips or misses in 14 days before the nudge

export function addSlip(d: Duty, day: string, remove = false) {
  const keep = (d.slips ?? []).filter((x) => x > addDays(day, -21) && x !== day);
  d.slips = remove ? keep : [...keep, day];
}

/** The duty most in need of a schedule check, if any. */
export function slippingDuty(s: GameState, day: string): (Duty & { slipCount: number }) | undefined {
  let best: (Duty & { slipCount: number }) | undefined;
  for (const d of s.duties) {
    if (d.archived || d.cadence.type === 'honeydo') continue;
    if (d.nudgeDay && daysBetween(d.nudgeDay, day) < 14) continue;
    const n = (d.slips ?? []).filter((x) => x > addDays(day, -14)).length;
    if (n >= SLIP_LIMIT && (!best || n > best.slipCount)) best = { ...d, slipCount: n };
  }
  return best;
}

export function answerNudge(s: GameState, dutyId: string, day: string) {
  const d = s.duties.find((x) => x.id === dutyId);
  if (d) d.nudgeDay = day;
}

// ======================= Daily Orders =======================
export const ORDERS: { key: OrderKey; name: string; text: string; icon: string }[] = [
  { key: 'checkin', name: 'Report in', text: 'Open BetterMan today.', icon: 'crystal' },
  { key: 'hold', name: 'Hold the line', text: 'Finish at least half of the duties due today.', icon: 'shield' },
  { key: 'venture', name: 'Venture out', text: 'Finish an Adventure or a Gathering trip.', icon: 'sword' },
];
/** Streak days with a milestone crate. */
export const STREAK_MILESTONES: [number, Rarity][] = [[7, 2], [14, 2], [30, 3], [60, 3], [100, 4]];

const fresh = (day: string, o?: Orders): Orders => ({ day, done: [], claimed: [], streak: o?.streak ?? 0, best: o?.best ?? 0, streakDay: o?.streakDay, ...(o?.lost ? { lost: o.lost } : {}) });

/** How many of today's due duties Hold the line needs. */
export function holdNeed(s: GameState, day: string) {
  const p = todayProgress(s, day);
  return { ...p, need: Math.ceil(p.total / 2) };
}

/** The streak as it stands today: alive if it counted today or yesterday. */
export function liveStreak(s: GameState, day: string) {
  const o = s.orders;
  if (!o?.streakDay) return 0;
  return o.streakDay === day || o.streakDay === addDays(day, -1) ? o.streak : 0;
}

/**
 * Move Orders to a new day. Any reward left unclaimed is paid out. Days that didn't count (Report in and Hold the
 * line both done) break the streak unless Wards cover them; Auto-Ward spends them here before Chains get any.
 */
export function rollOrders(s: GameState, day: string) {
  const o = s.orders;
  if (!o) { s.orders = fresh(day); return; }
  if (o.day >= day) return;
  for (const k of o.done) if (!o.claimed.includes(k)) claimOrder(s, k);
  if (o.claimed.length === ORDERS.length && !o.bonusClaimed) claimOrderBonus(s);
  const yesterday = addDays(day, -1);
  if (o.streak > 0 && o.streakDay && o.streakDay < yesterday) {
    let gap = daysBetween(o.streakDay, yesterday) - leaveBetween(s, o.streakDay, yesterday); // leave days hold the streak
    let used = 0;
    while (gap > 0 && o.streak >= 2 && s.settings.autoWard && s.hero.wards > 0) { s.hero.wards--; gap--; used++; }
    if (gap === 0) {
      o.streakDay = yesterday;
      if (used) journal(s, 'ward', `${used === 1 ? 'A Ward' : `${used} Wards`} held your ${o.streak}-day Orders streak.`);
    } else {
      if (used) s.hero.wards += used; // not enough Wards to bridge the gap: keep them
      journal(s, 'chain', `Orders streak ended at ${o.streak} days.`);
      o.lost = { streak: o.streak, streakDay: o.streakDay };
      o.streak = 0;
    }
  }
  s.orders = fresh(day, o);
}

/** Mark an order done for today (and count the streak once Report in and Hold the line are both done). */
export function markOrder(s: GameState, key: OrderKey, day: string) {
  rollOrders(s, day);
  const o = s.orders!;
  if (!o.done.includes(key)) o.done.push(key);
  if (o.done.includes('checkin') && o.done.includes('hold') && o.streakDay !== day) {
    o.streak = (o.streakDay === addDays(day, -1) ? o.streak : 0) + 1;
    o.best = Math.max(o.best, o.streak);
    o.streakDay = day;
    const m = STREAK_MILESTONES.find(([n]) => n === o.streak);
    if (m) {
      s.crates.push({ id: uid(), tier: m[1], jobId: leadJob(s), source: `${o.streak}-day Orders streak`, seed: newSeed(), at: Date.now() });
      journal(s, 'clear', `${o.streak}-day Orders streak! A ${RARITY_NAMES[m[1]]} crate.`);
    }
  }
}

/** Re-check the orders that depend on the board (Hold the line). Report in is marked on every app open. */
export function checkOrders(s: GameState, day: string) {
  markOrder(s, 'checkin', day);
  const h = holdNeed(s, day);
  if (h.done >= h.need) markOrder(s, 'hold', day);
}

const leadJob = (s: GameState) => [...s.jobs].sort((a, b) => b.exp - a.exp)[0]?.id ?? '';

/** What each order pays, growing with the streak (capped at 10 days of growth). */
export function orderReward(s: GameState, key: OrderKey) {
  const st = Math.min(10, s.orders?.streak ?? 0);
  switch (key) {
    case 'checkin': return { crowns: 15 + 5 * st };
    case 'hold': return { crowns: 25 + 5 * st, ward: 1 };
    case 'venture': return { crowns: 20 + 3 * st, gather: 1 };
  }
}

export function claimOrder(s: GameState, key: OrderKey): string[] {
  const o = s.orders;
  if (!o || !o.done.includes(key) || o.claimed.includes(key)) return [];
  o.claimed.push(key);
  const r = orderReward(s, key);
  const got = [`+${fmt(r.crowns)} Crowns`];
  s.hero.crowns += r.crowns;
  if ('ward' in r) {
    s.hero.wardProgress++;
    got.push('Ward charge +1');
    if (s.hero.wardProgress >= 7) {
      s.hero.wardProgress = 0;
      if (s.hero.wards < wardCap(s)) { s.hero.wards++; got.push('A Ward has recharged'); }
    }
  }
  if ('gather' in r && s.hero.tokens.gather < GATHER_HOLD_CAP) { s.hero.tokens.gather++; got.push('+1 Gathering Token'); }
  return got;
}

/** All three orders claimed: a crate that improves with the streak. */
export function claimOrderBonus(s: GameState): string | null {
  const o = s.orders;
  if (!o || o.bonusClaimed || o.claimed.length < ORDERS.length) return null;
  o.bonusClaimed = true;
  const tier = clampRarity(o.streak >= 14 ? 2 : o.streak >= 7 ? 1 : 0);
  s.crates.push({ id: uid(), tier, jobId: leadJob(s), source: 'Daily Orders complete', seed: newSeed(), at: Date.now() });
  return `${RARITY_NAMES[tier]} crate`;
}
