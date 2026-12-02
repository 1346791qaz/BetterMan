import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS, THEMES } from './data';
import { addDuty, completeDuty, newGame, openCrate } from './engine';
import { cadenceLabel, mergeTemplates, realCadence, TEMPLATES } from './templates';
import { currentStep, FIRST_STEPS, markStep, markTip, resetTips, STEP_REWARD, tipSeen, TIPS } from './tutorial';
import { JOB_ICONS } from '../ui/Icon';

const at = (d: string) => new Date(`${d}T12:00:00`);
const game = () => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at('2026-11-30') });

describe('life templates', () => {
  it('use real themes and job icons, and every job has a group', () => {
    for (const t of TEMPLATES) for (const j of t.jobs) {
      expect(THEMES.some((x) => x.key === j.theme), j.theme).toBe(true);
      expect(JOB_ICONS, j.icon).toContain(j.icon);
      expect(['hearth', 'upkeep', 'craft']).toContain(j.group);
      expect(j.duties.length).toBeGreaterThan(0);
    }
  });
  it('merge combines same-named jobs and drops duplicate duties', () => {
    const m = mergeTemplates(['family', 'newdad']);
    expect(m.filter((j) => j.name === 'Father')).toHaveLength(1);
    const husband = m.find((j) => j.name === 'Husband')!;
    expect(husband.duties.map((d) => d.name)).toContain('Tell your partner they are doing great');
    expect(new Set(husband.duties.map((d) => d.name)).size).toBe(husband.duties.length);
  });
  it('turns template cadences into real ones', () => {
    expect(realCadence({ type: 'every', n: 7 }, '2026-11-30')).toEqual({ type: 'every', n: 7, nextDue: '2026-12-06' });
    expect(cadenceLabel({ type: 'daily', weekdays: [0, 2, 4] })).toBe('Mon/Wed/Fri');
    expect(cadenceLabel({ type: 'every', n: 30 })).toBe('monthly');
  });
});

describe('first steps', () => {
  it('a new game starts on step 1; doing things advances it and pays Crowns', () => {
    const s = game();
    expect(currentStep(s)?.key).toBe('duty');
    const crowns = s.hero.crowns;
    const d = addDuty(s, { jobId: s.jobs[0].id, name: 'Dishes', cadence: { type: 'daily', weekdays: [0, 1, 2, 3, 4, 5, 6] }, effort: 'quick' }, at('2026-11-30'));
    completeDuty(s, d.id, at('2026-11-30'));
    expect(currentStep(s)?.key).toBe('crate');
    expect(s.hero.crowns).toBeGreaterThanOrEqual(crowns + STEP_REWARD);
    openCrate(s, s.crates[0].id);
    expect(currentStep(s)?.key).toBe('gear');
  });
  it('finishing every step grants a Rare crate and a title once', () => {
    const s = game();
    const crates = s.crates.length;
    for (const st of FIRST_STEPS) markStep(s, st.key);
    expect(currentStep(s)).toBeUndefined();
    expect(s.tutorial!.finished).toBe(true);
    expect(s.crates.length).toBe(crates + 1);
    expect(s.crates.at(-1)!.tier).toBe(2);
    expect(s.titles).toContain('Squire of the House');
    expect(markStep(s, 'duty')).toBe(false);
  });
  it('older saves without tutorial data are treated as finished, tips included', () => {
    const s = game();
    delete s.tutorial;
    expect(currentStep(s)).toBeUndefined();
    expect(markStep(s, 'duty')).toBe(false);
    expect(Object.keys(TIPS).every((id) => tipSeen(s, id))).toBe(true);
    resetTips(s);
    expect(tipSeen(s, 'duties')).toBe(false);
    expect(currentStep(s)).toBeUndefined();
  });
  it('tips are shown once', () => {
    const s = game();
    expect(tipSeen(s, 'duties')).toBe(false);
    markTip(s, 'duties');
    expect(tipSeen(s, 'duties')).toBe(true);
  });
});
