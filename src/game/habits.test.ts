import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { addDuty, completeDuty, finalizeReview, newGame, openCrate, processDays, skipDuty } from './engine';
import { claimOrder, claimOrderBonus, claimWeek, liveStreak, markOrder, slippingDuty, weekNow, weekTier } from './habits';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const everyDay = { type: 'daily' as const, weekdays: [0, 1, 2, 3, 4, 5, 6] };
const game = (d = '2026-11-30') => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at(d) });
// 2026-11-30 is a Monday.

describe('weekly reckoning', () => {
  it('tiers by on-time share', () => {
    expect(weekTier(2, 0)).toBe(-1); // too few
    expect(weekTier(6, 4)).toBe(-1);
    expect(weekTier(7, 3)).toBe(0);
    expect(weekTier(9, 1)).toBe(2);
    expect(weekTier(19, 1)).toBe(3);
    expect(weekTier(10, 0)).toBe(4);
    expect(weekTier(5, 0)).toBe(3); // perfect but small: Epic, not Legendary
  });

  it('counts done, misses and skips, then offers a Boon when the week closes', () => {
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'A', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    for (const d of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) completeDuty(s, a.id, at(d));
    skipDuty(s, a.id, at('2026-12-05'));
    // Sunday missed
    expect(weekNow(s, '2026-12-05')).toMatchObject({ done: 5, missed: 1 });
    processDays(s, at('2026-12-07'));
    expect(s.weekResult).toBeUndefined(); // Sunday still in review
    finalizeReview(s, at('2026-12-07'));
    expect(s.weekResult).toMatchObject({ done: 5, missed: 2, tier: 0 });
    const common = s.boonDefs.find((d) => d.rarity === 0)!;
    expect(claimWeek(s, common.id)).toBe(common.name);
    expect(s.boons.length).toBe(1);
    expect(s.weekResult).toBeUndefined();
  });

  it('crates never drop Boons', () => {
    const s = game();
    for (let i = 0; i < 300; i++) s.crates.push({ id: `c${i}`, tier: 4, jobId: s.jobs[0].id, source: 't', seed: i * 7919, at: 0 });
    const drops = s.crates.slice().flatMap((c) => openCrate(s, c.id, at('2026-11-30')));
    expect(drops.some((d) => d.kind === 'boon')).toBe(false);
  });
});

describe('slipping duties', () => {
  it('flags a duty skipped or missed 3 times in two weeks, and stays quiet once answered', () => {
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'Floss', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    skipDuty(s, a.id, at('2026-11-30'));
    skipDuty(s, a.id, at('2026-12-01'));
    expect(slippingDuty(s, '2026-12-01')).toBeUndefined();
    processDays(s, at('2026-12-04'));
    finalizeReview(s, at('2026-12-04')); // 12-02 and 12-03 missed
    expect(slippingDuty(s, '2026-12-04')?.name).toBe('Floss');
    s.duties[0].nudgeDay = '2026-12-04';
    expect(slippingDuty(s, '2026-12-10')).toBeUndefined();
  });
});

describe('daily orders', () => {
  it('report in on open; hold the line at half of what is due; streak and rewards grow', () => {
    const s = game();
    const a = addDuty(s, { jobId: s.jobs[0].id, name: 'A', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    addDuty(s, { jobId: s.jobs[0].id, name: 'B', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    addDuty(s, { jobId: s.jobs[0].id, name: 'C', cadence: everyDay, effort: 'quick' }, at('2026-11-30'));
    processDays(s, at('2026-11-30', 13));
    expect(s.orders!.done).toEqual(['checkin']);
    completeDuty(s, a.id, at('2026-11-30'));
    expect(s.orders!.done).toEqual(['checkin']); // 1 of 3: needs 2
    completeDuty(s, s.duties[1].id, at('2026-11-30'));
    expect(s.orders!.done).toEqual(['checkin', 'hold']);
    expect(liveStreak(s, '2026-11-30')).toBe(1);
    const c0 = s.hero.crowns;
    expect(claimOrder(s, 'checkin')[0]).toBe('+20 Crowns');
    expect(s.hero.crowns).toBe(c0 + 20);
    markOrder(s, 'venture', '2026-11-30');
    claimOrder(s, 'hold'); claimOrder(s, 'venture');
    const n = s.crates.length;
    expect(claimOrderBonus(s)).toBe('Common crate');
    expect(s.crates.length).toBe(n + 1);
    // next day, keep it going
    for (const d of s.duties) completeDuty(s, d.id, at('2026-12-01'));
    expect(liveStreak(s, '2026-12-01')).toBe(2);
  });

  it('a Ward holds a streak of 2+ over a missed day; without one it ends', () => {
    const s = game();
    for (const d of ['2026-11-30', '2026-12-01']) processDays(s, at(d)); // nothing due: reporting in holds the line
    expect(s.orders!.streak).toBe(2);
    s.hero.wards = 1;
    processDays(s, at('2026-12-03')); // 12-02 skipped entirely
    expect(s.hero.wards).toBe(0);
    expect(s.orders!.streak).toBe(3);
    processDays(s, at('2026-12-05'));
    expect(s.orders!.streak).toBe(1);
  });

  it('a 7-day streak drops a Rare crate', () => {
    const s = game();
    for (let i = 0; i < 7; i++) processDays(s, at(`2026-12-0${i + 1}`));
    expect(s.orders!.streak).toBe(7);
    expect(s.crates.some((c) => c.source === '7-day Orders streak' && c.tier === 2)).toBe(true);
  });
});

describe('stepped levels and gear EXP', () => {
  it('a save from an older curve keeps every level and gets no duplicate rewards', async () => {
    const { expForLevel, jobLevel, legacyJobLevel } = await import('./core');
    const s = game();
    delete s.levelCurve; // as saved before this version
    const [a, b, c] = s.jobs;
    a.exp = 2000; a.rewardedLevel = 9; // Lv 9 under the 100-EXP first band (already paid)
    b.exp = 600; delete b.rewardedLevel; // older still: smooth curve only, never tracked
    c.exp = 4000; c.rewardedLevel = 11; // a job the new curve leaves where it was (or higher)
    const before = jobLevel(c.exp).level;
    const n = s.crates.length;
    processDays(s, at('2026-12-01'));
    expect(jobLevel(a.exp).level).toBe(9);
    expect(a.exp).toBe(expForLevel(9)); // topped up just enough
    expect(jobLevel(b.exp).level).toBe(legacyJobLevel(600)); // kept its old level, no higher
    expect(c.exp).toBe(4000);
    expect(jobLevel(c.exp).level).toBe(before);
    expect(s.crates.length).toBe(n); // nothing new was earned
    expect(s.levelCurve).toBe(2);
    const e = a.exp;
    processDays(s, at('2026-12-02'));
    expect(a.exp).toBe(e); // migration runs once
  });

  it('a new game starts on the current curve; a level takes 300 EXP early', () => {
    const s = game();
    expect(s.levelCurve).toBe(2);
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Lift', cadence: everyDay, effort: 'heavy' }, at('2026-11-30'));
    const r = completeDuty(s, d.id, at('2026-11-30'))!;
    expect(r.exp).toBe(275); // 250 +10% Chain
    expect(r.levelAfter).toBe(1);
  });

  it('job EXP on gear grows with tier', async () => {
    const { expTraitRange, generateItem } = await import('./engine');
    const { rng } = await import('./core');
    expect(expTraitRange(1)).toEqual([2, 5]);
    expect(expTraitRange(10)).toEqual([8, 23]);
    const s = game();
    const vals = (lv: number) => Array.from({ length: 400 }, (_, i) => generateItem(rng(i + 1), s.jobs[0], lv, 3))
      .flatMap((it) => it.traits.filter((t) => t.key === 'jobExp').map((t) => t.value));
    const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    expect(avg(vals(48))).toBeGreaterThan(avg(vals(3)) * 2.5);
  });
});
