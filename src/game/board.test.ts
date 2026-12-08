import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { addDuty, newGame } from './engine';
import { byRank, dueGroups, partOfDay, reorderDuties } from './board';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const everyDay = { type: 'daily' as const, weekdays: [0, 1, 2, 3, 4, 5, 6] };
const setup = () => {
  const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at('2026-11-30') });
  s.duties = [];
  const mk = (name: string) => addDuty(s, { jobId: s.jobs[0].id, name, cadence: everyDay, effort: 'quick' });
  return { s, a: mk('A'), b: mk('B'), c: mk('C'), d: mk('D') };
};
const names = (l: { name: string }[]) => l.map((x) => x.name).join('');

describe('duty board order', () => {
  it('parts of the day follow the clock, and late night before reset is still evening', () => {
    expect(partOfDay(at('2026-12-01', 7), 4)).toBe('morning');
    expect(partOfDay(at('2026-12-01', 13), 4)).toBe('midday');
    expect(partOfDay(at('2026-12-01', 20), 4)).toBe('evening');
    expect(partOfDay(at('2026-12-01', 2), 4)).toBe('evening');
  });

  it('starts in creation order, and a rearranged section keeps its place among other duties', () => {
    const { s, a, b, c, d } = setup();
    expect(names(byRank(s.duties, s.duties))).toBe('ABCD');
    reorderDuties(s, [d.id, b.id]); // only B and D were in the arranged section
    expect(names(byRank(s.duties, s.duties))).toBe('ADCB');
    reorderDuties(s, [c.id, a.id]);
    expect(names(byRank(s.duties, s.duties))).toBe('CDAB');
    const e = addDuty(s, { jobId: s.jobs[0].id, name: 'E', cadence: everyDay, effort: 'quick' });
    expect(names(byRank(s.duties, s.duties))).toBe('CDABE'); // new ones go last
    expect(e.order).toBeUndefined();
  });

  it('splits Due today by part of the day: now, running behind, anytime, later', () => {
    const { s, a, b, c, d } = setup();
    expect(dueGroups(s.duties, s.duties, 'midday').map((g) => g.label)).toEqual(['Due today']);
    a.when = 'morning'; b.when = 'evening'; c.when = 'midday';
    const g = dueGroups(s.duties, s.duties, 'midday');
    expect(g.map((x) => `${x.label}:${names(x.items)}`)).toEqual(['Midday · now:C', 'Morning · running behind:A', 'Anytime today:D', 'Evening · later:B']);
    expect(g[1].behind).toBe(true);
    expect(d.when).toBeUndefined();
  });
});
