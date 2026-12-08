import { describe, expect, it } from 'vitest';
import { addDays, dayKey, jobLevel, legacyXpToNext, rng, weekday, xpToNext } from './core';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import {
  addDuty, canComplete, completeDuty, dutyStatus, equip, finalizeReview, generateItem, newGame, openCrate, processDays, reviewDuties, todayProgress, undoCompletion,
} from './engine';
import type { Rarity } from './types';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
// Daily Orders frozen (a far-future day) so their Ward use and rewards don't touch the Chain tests; habits.test.ts covers them.
const game = (d = '2026-12-01') => {
  const s = newGame({ name: 'Test', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at(d) });
  s.orders = { day: '9999-12-31', done: [], claimed: [], streak: 0, best: 0 };
  return s;
};
const everyDay = { type: 'daily' as const, weekdays: [0, 1, 2, 3, 4, 5, 6] };

describe('core', () => {
  it('level curve matches the design doc', () => {
    expect(xpToNext(1)).toBe(300);
    expect(xpToNext(5)).toBe(300);
    expect(xpToNext(6)).toBe(400); // flat within a band, steps between bands
    expect(xpToNext(10)).toBe(400);
    let total = 0;
    for (let l = 1; l < 50; l++) {
      total += xpToNext(l);
      if (l > 5) expect(xpToNext(l)).toBeLessThanOrEqual(legacyXpToNext(l)); // past the first band, never above the old curve
    }
    expect(total).toBeGreaterThan(130_000);
    expect(total).toBeLessThan(150_000);
    expect(jobLevel(299).level).toBe(1);
    expect(jobLevel(300).level).toBe(2);
  });
  it('day key respects the reset hour', () => {
    expect(dayKey(at('2026-12-02', 2), 4)).toBe('2026-12-01');
    expect(dayKey(at('2026-12-02', 5), 4)).toBe('2026-12-02');
    expect(weekday('2026-11-30')).toBe(0); // Monday
  });
  it('rng is deterministic', () => {
    expect(rng(5).next()).toBe(rng(5).next());
  });
});

describe('duties and chains', () => {
  it('completes once per day and builds a chain', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Dishes', cadence: everyDay, effort: 'standard' }, at('2026-12-01'));
    const r1 = completeDuty(s, d.id, at('2026-12-01'))!;
    expect(r1.chain).toBe(1);
    expect(r1.exp).toBe(132); // 120 * 1.1
    expect(completeDuty(s, d.id, at('2026-12-01', 18))).toBeNull();
    const r2 = completeDuty(s, d.id, at('2026-12-02'))!;
    expect(r2.chain).toBe(2);
    expect(r2.exp).toBe(144);
  });

  it('breaks a chain on a missed day without a Ward', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Dishes', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    completeDuty(s, d.id, at('2026-12-01'));
    completeDuty(s, d.id, at('2026-12-02'));
    s.hero.wards = 0;
    processDays(s, at('2026-12-04'));
    finalizeReview(s);
    expect(s.duties[0].chain).toBe(0);
    expect(s.awayReport?.broken).toContain('Dishes');
  });

  it('Auto-Ward spends one Ward per duty on any Chain, longest first, day after day', async () => {
    const { autoWardPick } = await import('./engine');
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'AM teeth', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    const b = addDuty(s, { jobId: s.jobs[0].id, name: 'PM teeth', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    const c = addDuty(s, { jobId: s.jobs[0].id, name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    completeDuty(s, a.id, at('2026-12-02'));
    for (const day of ['2026-12-01', '2026-12-02']) { completeDuty(s, b.id, at(day)); completeDuty(s, c.id, at(day)); }
    // missed all three on 12-03 (a ×1 Chain, b and c ×2); two Wards
    s.hero.wards = 2;
    processDays(s, at('2026-12-04'));
    expect(autoWardPick(s, s.duties)).toEqual([b.id, c.id]);
    finalizeReview(s);
    expect(s.duties.map((x) => x.chain)).toEqual([0, 2, 2]);
    expect(s.hero.wards).toBe(0);
    expect(s.awayReport?.saved).toEqual(['PM teeth', 'Floss']);
    // a Ward can protect the same duty again the next day
    s.hero.wards = 1;
    processDays(s, at('2026-12-05'));
    finalizeReview(s, at('2026-12-05'), [c.id]);
    expect(s.duties.map((x) => x.chain)).toEqual([0, 0, 2]);
  });

  it('the review uses the Wards the player picked, even on a ×1 Chain', () => {
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'New habit', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    const b = addDuty(s, { jobId: s.jobs[0].id, name: 'Old habit', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    completeDuty(s, a.id, at('2026-12-02'));
    for (const day of ['2026-12-01', '2026-12-02']) completeDuty(s, b.id, at(day));
    s.hero.wards = 1;
    processDays(s, at('2026-12-04'));
    finalizeReview(s, at('2026-12-04'), [a.id]);
    expect(s.duties.map((x) => x.chain)).toEqual([1, 0]);
    expect(s.hero.wards).toBe(0);
  });

  it('weekly duties allow N completions and break at week end if short', () => {
    const s = game('2026-11-23');
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Mow', cadence: { type: 'weekly', perWeek: 2 }, effort: 'heavy' }, at('2026-11-23'));
    completeDuty(s, d.id, at('2026-11-30'));
    expect(dutyStatus(s.duties[0], '2026-11-30')).toBe('done');
    expect(dutyStatus(s.duties[0], '2026-12-01')).toBe('open');
    completeDuty(s, d.id, at('2026-12-01'));
    expect(canComplete(s.duties[0], '2026-12-02')).toBe(false);
    s.hero.wards = 0;
    processDays(s, at('2026-12-15')); // next week had 0 completions
    expect(s.duties[0].chain).toBe(0);
  });

  it('honey-do rewards early completion and always gives a crate', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[4].id, name: 'Fix door', cadence: { type: 'honeydo', due: addDays('2026-12-01', 5) }, effort: 'standard' }, at('2026-12-01'));
    const r = completeDuty(s, d.id, at('2026-12-01'))!;
    expect(r.exp).toBe(375); // 300 * 1.25
    expect(r.crates.some((c) => c.tier === 3)).toBe(true); // Rare upgraded to Epic
    expect(dutyStatus(s.duties[0], '2026-12-02')).toBe('finished');
  });

  it('overdue honey-do loses value down to half', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[4].id, name: 'Shelves', cadence: { type: 'honeydo', due: '2026-11-20' }, effort: 'standard' }, at('2026-11-10'));
    const r = completeDuty(s, d.id, at('2026-12-01'))!;
    expect(r.exp).toBe(150);
  });

  it('daily clear grants a bonus crate once', () => {
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'A', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    const b = addDuty(s, { jobId: s.jobs[1].id, name: 'B', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    expect(completeDuty(s, a.id, at('2026-12-01'))!.dailyClear).toBe(false);
    expect(completeDuty(s, b.id, at('2026-12-01'))!.dailyClear).toBe(true);
    expect(todayProgress(s, '2026-12-01')).toEqual({ total: 2, done: 2 });
  });

  it('undo reverts exp and chain', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'A', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    completeDuty(s, d.id, at('2026-12-01'));
    expect(undoCompletion(s, d.id, at('2026-12-01'))).toBe(true);
    expect(s.jobs[0].exp).toBe(0);
    expect(s.duties[0].chain).toBe(0);
    expect(canComplete(s.duties[0], '2026-12-01')).toBe(true);
  });

  it('wards recharge every 7 duties', () => {
    const s = game();
    s.hero.wards = 0;
    const ds = Array.from({ length: 7 }, (_, i) => addDuty(s, { jobId: s.jobs[0].id, name: `D${i}`, cadence: everyDay, effort: 'quick' }, at('2026-12-01')));
    ds.forEach((d) => completeDuty(s, d.id, at('2026-12-01')));
    expect(s.hero.wards).toBe(1);
  });
});

describe('loot and gear', () => {
  it('opens crates into drops and applies pity', () => {
    const s = game();
    s.crates = [];
    for (let i = 0; i < 30; i++) s.crates.push({ id: `c${i}`, tier: 0, jobId: s.jobs[0].id, source: 't', seed: i + 1, at: 0 });
    let epicPlus = 0;
    for (let i = 0; i < 30; i++) {
      const drops = openCrate(s, `c${i}`, at('2026-12-01'));
      expect(drops.length).toBe(2);
      if (drops.some((d) => d.rarity >= 3)) epicPlus++;
    }
    expect(epicPlus).toBeGreaterThanOrEqual(2);
  });

  it('generates themed items and respects slot unlocks', () => {
    const s = game();
    const job = s.jobs[5];
    const it = generateItem(rng(1), job, 1, 4 as Rarity, 'main', 1);
    expect(it.name.startsWith('Seedling ')).toBe(true); // theme set name + item type
    expect(it.traits.length).toBeGreaterThanOrEqual(4);
    const head = generateItem(rng(2), job, 3, 0, 'head', 1);
    s.items.push(head);
    expect(equip(s, head.id)).toBe(false); // job is level 1
    job.exp = 1000;
    expect(equip(s, head.id)).toBe(true);
  });
});

describe('skipping', () => {
  it('holds the chain, drops out of today, and is limited to 2 per 7 days', async () => {
    const { skipDuty, unskipDuty, canSkip } = await import('./engine');
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'AM teeth', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    const other = addDuty(s, { jobId: s.jobs[0].id, name: 'PM teeth', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    for (const day of ['2026-12-01', '2026-12-02', '2026-12-03']) completeDuty(s, d.id, at(day));
    expect(skipDuty(s, d.id, at('2026-12-04'))).toBe(true);
    expect(dutyStatus(s.duties[0], '2026-12-04')).toBe('skipped');
    expect(todayProgress(s, '2026-12-04')).toEqual({ total: 1, done: 0 });
    // finishing the only other duty clears the day despite the skip
    expect(completeDuty(s, other.id, at('2026-12-04'))!.dailyClear).toBe(true);
    processDays(s, at('2026-12-05'));
    expect(s.duties[0].chain).toBe(3); // held, not broken
    expect(s.hero.wards).toBe(1); // no ward spent
    expect(completeDuty(s, d.id, at('2026-12-05'))!.chain).toBe(4);
    expect(skipDuty(s, d.id, at('2026-12-06'))).toBe(true);
    expect(canSkip(s.duties[0], '2026-12-07')).toBe(false); // 2 used in 7 days
    expect(canSkip(s.duties[0], '2026-12-11')).toBe(true); // first skip aged out
    expect(unskipDuty(s, d.id, at('2026-12-06'))).toBe(true);
    expect(dutyStatus(s.duties[0], '2026-12-06')).toBe('due');
  });

  it('every-N skip moves the next due date', async () => {
    const { skipDuty } = await import('./engine');
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Sheets', cadence: { type: 'every', n: 3, nextDue: '2026-12-03' }, effort: 'standard' }, at('2026-12-01'));
    skipDuty(s, d.id, at('2026-12-01'));
    expect((s.duties[0].cadence as { nextDue: string }).nextDue).toBe('2026-12-06');
    processDays(s, at('2026-12-03'));
    expect(s.awayReport).toBeUndefined();
  });
});

describe("yesterday's review", () => {
  it('holds yesterday open so a forgotten check-in still counts, Chain and all', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'PM teeth', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    for (const day of ['2026-12-01', '2026-12-02']) completeDuty(s, d.id, at(day));
    processDays(s, at('2026-12-04', 7)); // forgot 12-03
    expect(s.pendingReview).toEqual({ day: '2026-12-03', dutyIds: [d.id] });
    expect(s.duties[0].chain).toBe(2);
    expect(s.awayReport).toBeUndefined();
    const r = completeDuty(s, d.id, at('2026-12-04', 7), true)!;
    expect(r.chain).toBe(3);
    expect(s.completions.at(-1)!.day).toBe('2026-12-03');
    expect(s.pendingReview).toBeUndefined();
    expect(dutyStatus(s.duties[0], '2026-12-04')).toBe('due'); // today is still open
    expect(completeDuty(s, d.id, at('2026-12-04', 8))!.chain).toBe(4);
  });

  it('finishing the review breaks what is left; a later day only reviews yesterday', () => {
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'A', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    const b = addDuty(s, { jobId: s.jobs[1].id, name: 'B', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    for (const day of ['2026-12-01', '2026-12-02']) { completeDuty(s, a.id, at(day)); completeDuty(s, b.id, at(day)); }
    s.hero.wards = 0;
    processDays(s, at('2026-12-04'));
    expect(reviewDuties(s).map((x) => x.name)).toEqual(['A', 'B']);
    completeDuty(s, a.id, at('2026-12-04'), true);
    expect(completeDuty(s, a.id, at('2026-12-04'), true)).toBeNull(); // only once
    finalizeReview(s);
    expect(s.duties.map((x) => x.chain)).toEqual([3, 0]);
    expect(s.awayReport?.broken).toEqual(['B']);
    // away three days: older days settle at once, only the last one is reviewable
    processDays(s, at('2026-12-08'));
    expect(s.duties[0].chain).toBe(0);
    expect(s.pendingReview?.day).toBe('2026-12-07');
  });

  it("checking off today's duty closes an open review", () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    completeDuty(s, d.id, at('2026-12-01'));
    completeDuty(s, d.id, at('2026-12-02'));
    s.hero.wards = 0;
    processDays(s, at('2026-12-04'));
    expect(completeDuty(s, d.id, at('2026-12-04'))!.chain).toBe(1); // missed 12-03 broke it first
    expect(s.pendingReview).toBeUndefined();
  });

  it('an unfinished review settles at the next rollover', () => {
    const s = game();
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    completeDuty(s, d.id, at('2026-12-01'));
    s.hero.wards = 0;
    processDays(s, at('2026-12-03'));
    expect(s.duties[0].chain).toBe(1);
    processDays(s, at('2026-12-04'));
    expect(s.duties[0].chain).toBe(0);
    expect(s.pendingReview?.day).toBe('2026-12-03');
  });
});

describe('every-N windows', () => {
  const mk = (s: ReturnType<typeof game>) =>
    addDuty(s, { jobId: s.jobs[0].id, name: 'Sheets', cadence: { type: 'every', n: 3, nextDue: addDays('2026-12-01', 2) }, effort: 'standard' }, at('2026-12-01'));

  it('a new duty has the full window with no penalty for waiting', () => {
    const s = game();
    const d = mk(s);
    expect(dutyStatus(s.duties[0], '2026-12-01')).toBe('open');
    expect(dutyStatus(s.duties[0], '2026-12-03')).toBe('due');
    processDays(s, at('2026-12-03', 23));
    expect(s.awayReport).toBeUndefined();
    expect(completeDuty(s, d.id, at('2026-12-04', 3))!.chain).toBe(1); // 3 AM still counts for 12-03
  });

  it('doing it early rests until the window closes, then a new window opens', () => {
    const s = game();
    const d = mk(s);
    completeDuty(s, d.id, at('2026-12-01'));
    expect(dutyStatus(s.duties[0], '2026-12-02')).toBe('rest');
    expect(canComplete(s.duties[0], '2026-12-03')).toBe(false);
    expect(dutyStatus(s.duties[0], '2026-12-04')).toBe('open');
    expect(completeDuty(s, d.id, at('2026-12-06'))!.chain).toBe(2);
  });

  it('a missed due date breaks the chain once and stays overdue until done', () => {
    const s = game();
    const d = mk(s);
    s.duties[0].chain = 5;
    s.hero.wards = 0;
    processDays(s, at('2026-12-08'));
    expect(s.duties[0].chain).toBe(0);
    expect(s.awayReport?.broken).toEqual(['Sheets']);
    expect(dutyStatus(s.duties[0], '2026-12-08')).toBe('overdue');
    expect((s.duties[0].cadence as { nextDue: string }).nextDue).toBe('2026-12-03');
    expect(d.id).toBeTruthy();
  });
});

describe('reminders', () => {
  it('summarizes what is still due, soonest first', async () => {
    const { dueSummary, reminders } = await import('./engine');
    const s = game();
    expect(reminders(s).map((r) => r.time)).toEqual(['07:00', '12:00', '17:00', '22:00']);
    expect(dueSummary(s, at('2026-12-01')).title).toBe('BetterMan · all clear');
    addDuty(s, { jobId: s.jobs[4].id, name: 'Fix door', cadence: { type: 'honeydo', due: '2026-12-05' }, effort: 'standard' }, at('2026-12-01'));
    const floss = addDuty(s, { jobId: s.jobs[3].id, name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    addDuty(s, { jobId: s.jobs[2].id, name: 'Sheets', cadence: { type: 'every', n: 3, nextDue: '2026-12-03' }, effort: 'standard' }, at('2026-12-01'));
    const sum = dueSummary(s, at('2026-12-01', 7));
    expect(sum.title).toBe('BetterMan · 3 due');
    expect(sum.body).toBe('Floss (tonight) · Sheets (due Dec 4) · Fix door (due Sat)');
    completeDuty(s, floss.id, at('2026-12-01', 9));
    expect(dueSummary(s, at('2026-12-01', 12)).count).toBe(2);
  });
});

describe('every-N wording', () => {
  it('shows the calendar due date and moves it N past the current one on completion', async () => {
    const { everyDueText, dueByDate } = await import('./core');
    const s = game();
    // 30-day duty created Dec 1: due by Dec 31 (end of Dec 30 game day)
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Filters', cadence: { type: 'every', n: 30, nextDue: addDays('2026-12-01', 29) }, effort: 'standard' }, at('2026-12-01'));
    const c = () => s.duties[0].cadence as { nextDue: string };
    expect(everyDueText(c().nextDue, '2026-12-01', 4)).toBe('Due by Thu, Dec 31 · 30 days left');
    completeDuty(s, d.id, at('2026-12-02'));
    expect(dueByDate(c().nextDue, 4)).toBe('Sat, Jan 30');
    expect(canComplete(s.duties[0], '2026-12-15')).toBe(false); // one completion per cycle
    expect(canComplete(s.duties[0], '2026-12-31')).toBe(true);
  });
});

describe("user's 30-day example", () => {
  const mk30 = (s: ReturnType<typeof game>) =>
    addDuty(s, { jobId: s.jobs[1].id, name: 'Ellie Date', cadence: { type: 'every', n: 30, nextDue: addDays('2026-12-01', 29) }, effort: 'heavy' }, at('2026-12-01'));
  const due = (s: ReturnType<typeof game>) => (s.duties[0].cadence as { nextDue: string }).nextDue;

  it('repairs a duty created by the old version (first due = creation day)', async () => {
    const { dueByDate } = await import('./core');
    const s = game();
    addDuty(s, { jobId: s.jobs[1].id, name: 'Ellie Date', cadence: { type: 'every', n: 30, nextDue: '2026-12-01' }, effort: 'heavy' }, at('2026-12-01'));
    s.lastProcessedDay = '2026-11-30';
    processDays(s, at('2026-12-01'));
    expect(dueByDate(due(s), 4)).toBe('Thu, Dec 31');
  });

  it('on time: next due = old due date + 30', async () => {
    const { dueByDate } = await import('./core');
    const s = game();
    const d = mk30(s);
    completeDuty(s, d.id, at('2026-12-02'));
    expect(dueByDate(due(s), 4)).toBe('Sat, Jan 30');
  });

  it('late: next due = completion date + 30', async () => {
    const { dueByDate } = await import('./core');
    const s = game();
    const d = mk30(s);
    completeDuty(s, d.id, at('2027-01-05'));
    expect(dueByDate(due(s), 4)).toBe('Thu, Feb 4');
  });

  it('undo restores the previous due date', () => {
    const s = game();
    const d = mk30(s);
    completeDuty(s, d.id, at('2027-01-05'));
    undoCompletion(s, d.id, at('2027-01-05'));
    expect(due(s)).toBe('2026-12-30');
  });
});

describe('home counter', () => {
  it('counts only what is due today or overdue', () => {
    const s = game();
    const daily = addDuty(s, { jobId: s.jobs[0].id, name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-12-01'));
    addDuty(s, { jobId: s.jobs[0].id, name: 'Mow', cadence: { type: 'weekly', perWeek: 1 }, effort: 'heavy' }, at('2026-12-01'));
    const early = addDuty(s, { jobId: s.jobs[0].id, name: 'Filters', cadence: { type: 'every', n: 30, nextDue: '2026-12-30' }, effort: 'standard' }, at('2026-12-01'));
    addDuty(s, { jobId: s.jobs[0].id, name: 'Bins', cadence: { type: 'every', n: 3, nextDue: '2026-12-01' }, effort: 'standard' }, at('2026-11-29'));
    addDuty(s, { jobId: s.jobs[4].id, name: 'Door', cadence: { type: 'honeydo', due: '2026-12-01' }, effort: 'standard' }, at('2026-12-01'));
    addDuty(s, { jobId: s.jobs[4].id, name: 'Shelf', cadence: { type: 'honeydo', due: '2026-12-09' }, effort: 'standard' }, at('2026-12-01'));
    expect(todayProgress(s, '2026-12-01')).toEqual({ total: 3, done: 0 }); // Floss, Bins, Door
    completeDuty(s, daily.id, at('2026-12-01'));
    completeDuty(s, early.id, at('2026-12-01')); // early: not counted
    expect(todayProgress(s, '2026-12-01')).toEqual({ total: 3, done: 1 });
  });
});

describe('gear catalog', () => {
  it('has about 30 types per slot across roles, opening up by tier', async () => {
    const { KINDS, kindCount } = await import('./catalog');
    expect(kindCount()).toBe(3 * 11 * 9);
    const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: new Date('2026-12-01T12:00:00') });
    const job = s.jobs.find((j) => j.group === 'hearth')!;
    const seen = new Set<string>();
    for (let i = 1; i <= 300; i++) seen.add(generateItem(rng(i), job, 50, 2, 'body', 10).name.split(' ').slice(1).join(' '));
    expect(seen.size).toBeGreaterThanOrEqual(9); // 9 types + the theme's own piece
    const low = new Set<string>();
    for (let i = 1; i <= 200; i++) low.add(generateItem(rng(i), job, 1, 0, 'body', 1).kind ?? 'sig');
    expect([...low].every((k) => k === 'sig' || KINDS.hearth.body.find((x) => x.id === k)!.minTier <= 1)).toBe(true);
  });
});

describe('hero looks', () => {
  it('follow the average armor tier, two tiers per look, empty slots count as 0', async () => {
    const { lookTier } = await import('./engine');
    const { outfitFor } = await import('../adventure/data');
    const piece = (slot: string, tier: number) => ({ slot, tier }) as never;
    expect(lookTier([])).toBe(1);
    expect(lookTier(['head', 'body', 'hands', 'legs', 'feet'].map((x) => piece(x, 6)))).toBe(3);
    expect(lookTier(['head', 'body', 'hands', 'legs', 'feet', 'main'].map((x) => piece(x, 10)))).toBe(5);
    expect(lookTier(['head', 'body'].map((x) => piece(x, 10)))).toBe(2); // 20 / 5 = tier 4
    expect(outfitFor('guardian', 'hearth', 3)).toBe('father');
    expect(outfitFor('guardian', 'hearth', 1)).toBe('father_t1');
  });
});
