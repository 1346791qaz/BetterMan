import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { addDuty, completeDuty, finalizeReview, newGame, processDays } from './engine';
import { liveStreak, markOrder } from './habits';
import { cancelLeave, onLeave, refreshLeave, takeLeave, weekTarget } from './leave';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const everyDay = { type: 'daily' as const, weekdays: [0, 1, 2, 3, 4, 5, 6] };
// 2026-11-30 is a Monday.
const game = () => {
  const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at('2026-11-30') });
  s.orders = { day: '9999-12-31', done: [], claimed: [], streak: 0, best: 0 };
  s.duties = [];
  refreshLeave(s, '2026-11-30');
  return s;
};
const job = (s: ReturnType<typeof game>) => s.jobs[0].id;

describe('leave', () => {
  it('only leave days are forgiven: a real miss next to leave still breaks', () => {
    const s = game();
    s.settings.autoWard = false;
    const d = addDuty(s, { jobId: job(s), name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-12-01'));
    takeLeave(s, ['2026-12-02'], at('2026-12-01'));
    processDays(s, at('2026-12-04'));
    finalizeReview(s, at('2026-12-04'));
    expect(d.chain).toBe(0); // 12-03 was a real miss
    expect(d.slips).toEqual(['2026-12-03']);
  });

  it('keeps the Chain across leave when the only gap is leave', () => {
    const s = game();
    const d = addDuty(s, { jobId: job(s), name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-12-01'));
    takeLeave(s, ['2026-12-02', '2026-12-03'], at('2026-12-01'));
    const wards = s.hero.wards;
    expect(completeDuty(s, d.id, at('2026-12-04'))!.chain).toBe(3);
    expect(s.hero.wards).toBe(wards);
    expect(d.slips ?? []).toEqual([]);
    expect(s.weeks?.['2026-11-30']).toEqual({ done: 3, missed: 0 });
  });

  it('anything done on leave still pays and grows its Chain', () => {
    const s = game();
    const d = addDuty(s, { jobId: job(s), name: 'Brush teeth', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    takeLeave(s, ['2026-12-01'], at('2026-11-30'));
    const r = completeDuty(s, d.id, at('2026-12-01'))!;
    expect(r.chain).toBe(2);
    expect(r.exp).toBeGreaterThan(0);
    expect(s.weeks?.['2026-11-30']).toEqual({ done: 1, missed: 0 }); // but leave days are left out of the week's Boon
  });

  it('moves every-N duties due on leave to the first day back', () => {
    const s = game();
    const d = addDuty(s, { jobId: job(s), name: 'Mow', cadence: { type: 'every', n: 3, nextDue: '2026-12-02' }, effort: 'standard' }, at('2026-11-30'));
    takeLeave(s, ['2026-12-02', '2026-12-03'], at('2026-11-30'));
    processDays(s, at('2026-12-04'));
    expect((d.cadence as { nextDue: string }).nextDue).toBe('2026-12-04');
    expect(s.pendingReview).toBeUndefined();
  });

  it('shrinks weekly targets by the leave days in that week', () => {
    const s = game();
    expect(weekTarget(s, 3, '2026-12-01')).toBe(3);
    takeLeave(s, ['2026-12-04', '2026-12-05', '2026-12-06'], at('2026-11-30'));
    expect(weekTarget(s, 3, '2026-12-01')).toBe(2);
    const d = addDuty(s, { jobId: job(s), name: 'Gym', cadence: { type: 'weekly', perWeek: 3 }, effort: 'standard' }, at('2026-11-29'));
    d.createdDay = '2026-11-23';
    completeDuty(s, d.id, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-12-01'));
    processDays(s, at('2026-12-08'));
    finalizeReview(s, at('2026-12-08'));
    expect(s.weekResult ?? { missed: 0 }).toMatchObject({ missed: 0 });
  });

  it('leave on Sunday does not forgive a weekly shortfall beyond the reduced target', () => {
    const s = game();
    s.settings.autoWard = false;
    const d = addDuty(s, { jobId: job(s), name: 'Gym', cadence: { type: 'weekly', perWeek: 3 }, effort: 'standard' }, at('2026-11-29'));
    d.createdDay = '2026-11-23';
    d.chain = 4;
    completeDuty(s, d.id, at('2026-11-30')); // 1 of 3, target 3 with only Sunday off
    takeLeave(s, ['2026-12-06'], at('2026-11-30'));
    expect(weekTarget(s, 3, '2026-12-06')).toBe(3);
    processDays(s, at('2026-12-08'));
    finalizeReview(s, at('2026-12-08'));
    expect(d.chain).toBe(0);
  });

  it('3 days a month, rolling over up to 10; future days can be given back', () => {
    const s = game();
    expect(s.leave!.bank).toBe(3);
    expect(takeLeave(s, ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'], at('2026-11-30'))).toHaveLength(3);
    expect(s.leave!.bank).toBe(0);
    expect(cancelLeave(s, '2026-12-12', at('2026-11-30'))).toBe(true);
    expect(s.leave!.bank).toBe(1);
    expect(onLeave(s, '2026-12-12')).toBe(false);
    refreshLeave(s, '2026-12-01');
    expect(s.leave!.bank).toBe(4);
    refreshLeave(s, '2027-06-01');
    expect(s.leave!.bank).toBe(10);
  });

  it('yesterday can be marked only while its review is open, and then nothing breaks', () => {
    const s = game();
    const d = addDuty(s, { jobId: job(s), name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-12-01'));
    processDays(s, at('2026-12-03')); // 12-02 missed (the conference), held for review
    expect(s.pendingReview?.day).toBe('2026-12-02');
    expect(takeLeave(s, ['2026-12-01'], at('2026-12-03'))).toEqual([]); // too far back
    expect(takeLeave(s, ['2026-12-02'], at('2026-12-03'))).toEqual(['2026-12-02']);
    expect(s.pendingReview).toBeUndefined();
    expect(d.chain).toBe(2);
    expect(completeDuty(s, d.id, at('2026-12-03'))!.chain).toBe(3);
  });

  it('a settled yesterday cannot become leave', () => {
    const s = game();
    processDays(s, at('2026-12-03'));
    finalizeReview(s, at('2026-12-03'));
    expect(takeLeave(s, ['2026-12-02'], at('2026-12-03'))).toEqual([]);
  });

  it('pauses Honey-Do overdue loss on leave days', () => {
    const s = game();
    const d = addDuty(s, { jobId: job(s), name: 'Gutters', cadence: { type: 'honeydo', due: '2026-11-30' }, effort: 'standard' }, at('2026-11-30'));
    takeLeave(s, ['2026-12-01', '2026-12-02'], at('2026-11-30'));
    expect(completeDuty(s, d.id, at('2026-12-03'))!.honeyNote).toBe('1 day overdue');
  });

  it('Hold the line still counts on a leave day when it is held', () => {
    const s = game();
    s.orders = undefined;
    const d = addDuty(s, { jobId: job(s), name: 'Brush teeth', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    takeLeave(s, ['2026-12-01'], at('2026-11-30'));
    processDays(s, at('2026-12-01'));
    expect(s.orders!.done).toEqual(['checkin']);
    completeDuty(s, d.id, at('2026-12-01'));
    expect(s.orders!.done).toContain('hold');
  });

  it('holds the Orders streak over leave, and restores it when yesterday is marked late', () => {
    const s = game();
    s.settings.autoWard = false;
    s.orders = undefined;
    for (const day of ['2026-11-30', '2026-12-01', '2026-12-02']) { markOrder(s, 'checkin', day); markOrder(s, 'hold', day); }
    expect(liveStreak(s, '2026-12-02')).toBe(3);
    takeLeave(s, ['2026-12-03', '2026-12-04'], at('2026-12-02'));
    markOrder(s, 'checkin', '2026-12-05'); markOrder(s, 'hold', '2026-12-05');
    expect(s.orders!.streak).toBe(4);
    // the conference: 12-06 missed without leave, the streak ends on 12-07...
    markOrder(s, 'checkin', '2026-12-07');
    expect(liveStreak(s, '2026-12-07')).toBe(0);
    s.pendingReview = { day: '2026-12-06', dutyIds: [] };
    s.lastProcessedDay = '2026-12-07';
    takeLeave(s, ['2026-12-06'], at('2026-12-07'));
    expect(liveStreak(s, '2026-12-07')).toBe(4);
    markOrder(s, 'hold', '2026-12-07');
    expect(s.orders!.streak).toBe(5);
  });
});
