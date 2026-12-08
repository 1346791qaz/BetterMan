import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { completeDuty, dutyStatus, newGame, todayProgress } from './engine';
import { addPartnerHoneyDo, approveAll, pendingHoneyDos, removePartner, removePartnerHoneyDo, sendBack, setPartner, submitHoneyDo } from './partner';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
// 2026-11-30 is a Monday.
const setup = () => {
  const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at('2026-11-30') });
  s.orders = { day: '9999-12-31', done: [], claimed: [], streak: 0, best: 0 };
  setPartner(s, 'Sam', { hash: 'h', salt: 's' });
  const job = s.jobs[0];
  const d = addPartnerHoneyDo(s, { name: 'Fix the gate', jobId: job.id, due: '2026-12-06', effort: 'standard', tier: 3, boon: 'Back rub' }, at('2026-11-30'));
  return { s, job, d };
};

describe('partner Honey-Dos', () => {
  it('the hero cannot pay one out directly', () => {
    const { s, d } = setup();
    expect(completeDuty(s, d.id, at('2026-12-01'))).toBeNull();
  });

  it('marking done holds rewards, counts on the board, and locks the day', () => {
    const { s, job, d } = setup();
    const exp0 = job.exp;
    const crates0 = s.crates.length;
    expect(submitHoneyDo(s, d.id, at('2026-12-01'))).toBe(true);
    expect(job.exp).toBe(exp0);
    expect(s.crates.length).toBe(crates0);
    expect(dutyStatus(d, '2026-12-01')).toBe('finished');
    expect(pendingHoneyDos(s)).toHaveLength(1);
    expect(submitHoneyDo(s, d.id, at('2026-12-01'))).toBe(false); // once
    // approved a week later, past the due date: still priced as 5 days early
    const res = approveAll(s, at('2026-12-08'));
    expect(res).toHaveLength(1);
    expect(res[0].honeyNote).toBe('5 days early');
    expect(job.exp).toBeGreaterThan(exp0);
    expect(job.gate).toBe(1);
    expect(s.crates.find((c) => c.source === 'Honey-Do: Fix the gate')!.tier).toBe(3); // the partner's choice
    expect(s.boons.at(-1)!.name).toBe('From Sam: Back rub');
    expect(s.completions.at(-1)!.day).toBe('2026-12-01');
    expect(d.lastDoneDay).toBe('2026-12-01');
    expect(pendingHoneyDos(s)).toHaveLength(0);
    expect(s.partnerResult!.items[0]).toMatchObject({ name: 'Fix the gate', boon: 'Back rub' });
  });

  it('counts as done for today while pending', () => {
    const { s, d } = setup();
    const due = addPartnerHoneyDo(s, { name: 'Today', jobId: s.jobs[0].id, due: '2026-12-01', effort: 'quick', tier: 0 });
    expect(todayProgress(s, '2026-12-01')).toEqual({ total: 1, done: 0 });
    submitHoneyDo(s, due.id, at('2026-12-01'));
    expect(todayProgress(s, '2026-12-01')).toEqual({ total: 1, done: 1 });
    expect(d.done).toBeFalsy();
  });

  it('send back reopens it with no rewards', () => {
    const { s, job, d } = setup();
    submitHoneyDo(s, d.id, at('2026-12-01'));
    sendBack(s, d.id);
    expect(dutyStatus(d, '2026-12-01')).toBe('open');
    expect(d.lastDoneDay).toBeUndefined();
    expect(approveAll(s, at('2026-12-02'))).toHaveLength(0);
    expect(job.exp).toBe(0);
  });

  it('pending ones cannot be deleted; removing the partner reopens them without paying', () => {
    const { s, job, d } = setup();
    submitHoneyDo(s, d.id, at('2026-12-01'));
    removePartnerHoneyDo(s, d.id);
    expect(s.duties).toContain(d);
    removePartner(s);
    expect(s.partner).toBeUndefined();
    expect(d.from).toBeUndefined();
    expect(d.done).toBe(false);
    expect(job.exp).toBe(0);
    // now an ordinary Honey-Do
    expect(completeDuty(s, d.id, at('2026-12-02'))).not.toBeNull();
  });
});
