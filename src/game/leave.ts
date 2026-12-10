import { addDays, weekKey } from './core';
import { closeWeeks } from './habits';
import { reviewDuties, today } from './engine';
import type { GameState } from './types';

/**
 * Leave: days the hero can't keep up (a conference, a camping trip). On a leave day nothing breaks: no Chain
 * breaks, no Ward is spent, misses don't count against the week or as slips, and the Orders streak holds.
 * Anything done still pays and still grows its Chain. Every-N duties due on leave move to the first day back,
 * weekly targets shrink with the leave days in that week, and Honey-Do overdue days don't count leave.
 * Hold the line can still be earned on leave; a leave day without it just bridges the Orders streak.
 * 3 days a month, unused days roll over up to 10. Yesterday can be marked while its review is open.
 */

export const LEAVE_PER_MONTH = 3;
export const LEAVE_CAP = 10;
export const LEAVE_AHEAD = 90; // how far ahead leave can be booked

const monthIndex = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;

export const onLeave = (s: GameState, day: string) => !!s.leave?.days.includes(day);

/** Leave days in (a, b]. */
export function leaveBetween(s: GameState, a: string, b: string) {
  return (s.leave?.days ?? []).filter((x) => x > a && x <= b).length;
}

/** Grant this month's leave days (and any months missed), drop old leave days. */
export function refreshLeave(s: GameState, day: string) {
  const m = day.slice(0, 7);
  if (!s.leave) { s.leave = { days: [], bank: LEAVE_PER_MONTH, month: m }; return; }
  const n = monthIndex(day) - monthIndex(`${s.leave.month}-01`);
  if (n > 0) {
    s.leave.bank = Math.min(LEAVE_CAP, s.leave.bank + LEAVE_PER_MONTH * n);
    s.leave.month = m;
  }
  const keep = addDays(day, -60);
  s.leave.days = s.leave.days.filter((x) => x >= keep);
}

/** A weekly duty's target for the week of `day`, reduced by the leave days in it (3 per week, 3 days off: 2). */
export function weekTarget(s: GameState, perWeek: number, day: string) {
  const wk = weekKey(day);
  let off = 0;
  for (let i = 0; i < 7; i++) if (onLeave(s, addDays(wk, i))) off++;
  return off ? Math.ceil((perWeek * (7 - off)) / 7) : perWeek;
}

/** The day a Honey-Do's EXP is priced at: overdue days spent on leave don't count. */
export function honeyPriceDay(s: GameState, due: string, day: string) {
  if (day <= due) return day;
  const moved = addDays(day, -leaveBetween(s, due, day));
  return moved < due ? due : moved;
}

/** Every-N duties due on a leave day move to the first day back. */
export function leaveShift(s: GameState, d: string) {
  let back = addDays(d, 1);
  while (onLeave(s, back)) back = addDays(back, 1);
  for (const x of s.duties) {
    const c = x.cadence;
    if (c.type === 'every' && !x.archived && c.nextDue === d && x.lastDoneDay !== d) c.nextDue = back;
  }
}

/** Why `day` can't be taken as leave, or '' if it can. */
export function leaveBlock(s: GameState, day: string, now = new Date()) {
  const t = today(s, now);
  if (onLeave(s, day)) return 'Already on leave';
  if (day < addDays(t, -1)) return 'Too far back';
  if (day === addDays(t, -1) && s.pendingReview?.day !== day) return 'Yesterday is already settled';
  if (day > addDays(t, LEAVE_AHEAD)) return 'Too far ahead';
  if ((s.leave?.bank ?? 0) < 1) return 'No leave days left';
  return '';
}

/** Take leave on each of `days` that is allowed while leave days last. Returns the days taken. */
export function takeLeave(s: GameState, days: string[], now = new Date()): string[] {
  const t = today(s, now);
  refreshLeave(s, t);
  const taken: string[] = [];
  for (const day of [...new Set(days)].sort()) {
    if (leaveBlock(s, day, now)) continue;
    s.leave!.days.push(day);
    s.leave!.bank--;
    taken.push(day);
  }
  s.leave!.days.sort();
  const yesterday = addDays(t, -1);
  if (taken.includes(yesterday)) {
    leaveShift(s, yesterday);
    restoreStreak(s, yesterday);
    if (s.pendingReview && !reviewDuties(s).length) { s.pendingReview = undefined; closeWeeks(s, t); }
  }
  return taken;
}

/** Give back a leave day that hasn't happened yet (today or later). */
export function cancelLeave(s: GameState, day: string, now = new Date()) {
  const l = s.leave;
  if (!l || !l.days.includes(day) || day < today(s, now)) return false;
  l.days = l.days.filter((x) => x !== day);
  l.bank = Math.min(LEAVE_CAP, l.bank + 1);
  return true;
}

/** Yesterday became leave after the Orders streak already ended over it: bring the streak back. */
function restoreStreak(s: GameState, yesterday: string) {
  const o = s.orders;
  const lost = o?.lost;
  if (!o || !lost) return;
  for (let d = addDays(lost.streakDay, 1); d <= yesterday; d = addDays(d, 1)) if (!onLeave(s, d)) return;
  const todayCounted = o.streakDay === today(s); // today already started a new streak of 1
  o.streak = lost.streak + (todayCounted ? o.streak : 0);
  if (!todayCounted) o.streakDay = yesterday;
  o.best = Math.max(o.best, o.streak);
  o.lost = undefined;
}
