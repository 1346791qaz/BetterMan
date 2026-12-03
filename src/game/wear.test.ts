import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { repairCost, repairItem } from './craft';
import { addDuty, bonuses, canBonus, canComplete, completeDuty, dutyStatus, equip, finalizeReview, generateItem, newGame, processDays, todayProgress, undoCompletion } from './engine';
import { rng } from './core';
import { CRACKS_TO_SHATTER, DUR_MAX, durOf, isBroken, maxDur, wearJob } from './wear';
import type { Item } from './types';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const game = (d = '2026-11-30') => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at(d) });
// 2026-11-30 is a Monday
const monFri = { type: 'daily' as const, weekdays: [0, 4] };

describe('bonus completions (Upkeep only)', () => {
  it('lets an Upkeep duty be done on an off day with full rewards, without touching chain or schedule', () => {
    const s = game();
    const hyg = s.jobs.find((j) => j.name === 'Hygienist')!;
    const d = addDuty(s, { jobId: hyg.id, name: 'CrossFit', cadence: monFri, effort: 'standard' }, at('2026-11-30'));
    const mon = completeDuty(s, d.id, at('2026-11-30'))!;
    expect(mon.chain).toBe(1);
    // Tuesday: resting, but a bonus is allowed
    expect(canComplete(d, '2026-12-01')).toBe(false);
    expect(canBonus(s, d, '2026-12-01')).toBe(true);
    const tue = completeDuty(s, d.id, at('2026-12-01'))!;
    expect(tue).not.toBeNull();
    expect(tue.chain).toBe(1); // unchanged
    expect(tue.exp).toBe(Math.round(120 * 1.1)); // full base plus the current chain bonus
    expect(completeDuty(s, d.id, at('2026-12-01', 18))).toBeNull(); // once a day
    expect(todayProgress(s, '2026-12-01')).toEqual({ total: 0, done: 0 }); // doesn't count toward today's duties
    // Friday is still due and still builds the chain
    expect(dutyStatus(d, '2026-12-04')).toBe('due');
    expect(completeDuty(s, d.id, at('2026-12-04'))!.chain).toBe(2);
  });

  it('a skipped Friday still breaks the chain even after a bonus Thursday', () => {
    const s = game();
    s.settings.autoWard = false;
    const hyg = s.jobs.find((j) => j.name === 'Hygienist')!;
    const d = addDuty(s, { jobId: hyg.id, name: 'CrossFit', cadence: monFri, effort: 'standard' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-12-03'));
    processDays(s, at('2026-12-05'));
    finalizeReview(s);
    expect(d.chain).toBe(0);
  });

  it('is Upkeep only', () => {
    const s = game();
    const father = s.jobs.find((j) => j.group === 'hearth')!;
    const d = addDuty(s, { jobId: father.id, name: 'Date night', cadence: monFri, effort: 'standard' }, at('2026-11-30'));
    expect(canBonus(s, d, '2026-12-01')).toBe(false);
    expect(completeDuty(s, d.id, at('2026-12-01'))).toBeNull();
  });

  it('undo of a bonus restores the earlier state', () => {
    const s = game();
    const hyg = s.jobs.find((j) => j.name === 'Hygienist')!;
    const d = addDuty(s, { jobId: hyg.id, name: 'CrossFit', cadence: monFri, effort: 'standard' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    const exp = hyg.exp;
    completeDuty(s, d.id, at('2026-12-01'));
    expect(undoCompletion(s, d.id, at('2026-12-01'))).toBe(true);
    expect(hyg.exp).toBe(exp);
    expect(d.lastDoneDay).toBe('2026-11-30');
    expect(d.chain).toBe(1);
    expect(canBonus(s, d, '2026-12-01')).toBe(true);
  });

  it('works for every-N and weekly duties once they are satisfied', () => {
    const s = game();
    const jan = s.jobs.find((j) => j.name === 'Janitor')!;
    const ev = addDuty(s, { jobId: jan.id, name: 'Mop', cadence: { type: 'every', n: 3, nextDue: '2026-12-02' }, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, ev.id, at('2026-11-30')); // early: next due 12-05, window opens 12-03
    expect(dutyStatus(ev, '2026-12-01')).toBe('rest');
    const nextDue = (ev.cadence as { nextDue: string }).nextDue;
    expect(completeDuty(s, ev.id, at('2026-12-01'))).not.toBeNull();
    expect((ev.cadence as { nextDue: string }).nextDue).toBe(nextDue);
    const wk = addDuty(s, { jobId: jan.id, name: 'Laundry', cadence: { type: 'weekly', perWeek: 1 }, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, wk.id, at('2026-11-30'));
    expect(completeDuty(s, wk.id, at('2026-12-01'))).not.toBeNull();
    expect(wk.weekCount).toBe(1);
  });
});

describe('gear wear and repair', () => {
  const setup = () => {
    const s = game();
    s.hero.crowns = 99999;
    for (const k of ['dewcap', 'briar', 'honeyamber', 'bristle', 'thornhide', 'heartseed']) s.materials[k] = 999;
    const job = s.jobs[0];
    const it = generateItem(rng(1), job, 1, 2, 'main', 1);
    it.traits = [{ key: 'jobExp', value: 5 }];
    s.items.push(it);
    equip(s, it.id);
    return { s, job, it };
  };

  it('duties wear equipped gear; broken gear gives no bonuses', () => {
    const { s, job, it } = setup();
    const d = addDuty(s, { jobId: job.id, name: 'Dishes', cadence: { type: 'daily', weekdays: [0, 1, 2, 3, 4, 5, 6] }, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    expect(durOf(it)).toBe(DUR_MAX - 1);
    expect(bonuses(s, job.id).jobExp).toBeGreaterThanOrEqual(5);
    const before = bonuses(s, job.id).jobExp;
    const broke = wearJob(s, job.id, 1000);
    expect(broke).toEqual([it.name]);
    expect(isBroken(it)).toBe(true);
    expect(bonuses(s, job.id).jobExp).toBe(before - 5);
  });

  it('repairs succeed, crack, and finally shatter as odds rise', () => {
    const { s, it } = setup();
    let seed = 1;
    let shattered = false;
    for (let i = 0; i < 60 && !shattered; i++) {
      it.dur = 0;
      const r = repairItem(s, it.id, seed++);
      if (typeof r === 'string') throw new Error(r);
      if (r.outcome === 'repaired') expect(durOf(it)).toBe(maxDur(it));
      if (r.outcome === 'cracked') expect(maxDur(it)).toBe(Math.round(DUR_MAX * (1 - it.cracks! / CRACKS_TO_SHATTER)));
      if (r.outcome === 'shattered') shattered = true;
    }
    expect(shattered).toBe(true);
    expect(s.items.find((x) => x.id === it.id)).toBeUndefined();
    expect(Object.values(s.equipped).some((e) => Object.values(e).includes(it.id))).toBe(false);
  });

  it('repair cost rises with each repair, and full gear refuses repair', () => {
    const { s, it } = setup();
    expect(repairItem(s, it.id, 1)).toMatch(/perfect/);
    const c0 = repairCost(it).crowns;
    it.repairs = 4;
    expect(repairCost(it).crowns).toBeGreaterThan(c0);
  });

  it('typical lifetime: a repaired piece survives several repairs on average', () => {
    let total = 0;
    for (let k = 0; k < 400; k++) {
      const it = { repairs: 0, cracks: 0 } as Item;
      const r = rng(k + 7);
      let n = 0;
      while ((it.cracks ?? 0) < CRACKS_TO_SHATTER) {
        if (r.chance(Math.min(0.6, 0.05 + 0.1 * it.repairs!))) it.cracks!++;
        it.repairs!++;
        n++;
      }
      total += n;
    }
    const avg = total / 400;
    expect(avg).toBeGreaterThan(4);
    expect(avg).toBeLessThan(10);
  });
});
