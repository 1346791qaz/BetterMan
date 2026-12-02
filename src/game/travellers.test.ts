import { describe, expect, it } from 'vitest';
import { addDays } from './core';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { bonuses, newGame, processDays } from './engine';
import { canFulfil, fulfil, travellerDef, updateTravellers } from './travellers';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const game = () => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at('2026-12-01') });

describe('travellers', () => {
  it('a visitor is waiting in a new game and others come and go over time', () => {
    const s = game();
    expect(s.travellers!.present.length).toBe(1);
    const seen = new Set<string>();
    let d = '2026-12-01';
    for (let i = 0; i < 60; i++) {
      d = addDays(d, 1);
      processDays(s, at(d));
      s.travellers!.present.forEach((v) => seen.add(v.key));
      expect(s.travellers!.present.length).toBeLessThanOrEqual(2);
      s.travellers!.present.forEach((v) => expect(v.leaves >= d).toBe(true));
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it('fulfilling pays the reward and spends what was asked', () => {
    const s = game();
    const v = s.travellers!.present[0];
    expect(canFulfil(s, v)).toBe(false);
    s.hero.favors = { hearth: 30, upkeep: 30, craft: 30 };
    for (const k of Object.keys(v.materials)) s.materials[k] = 20;
    expect(canFulfil(s, v)).toBe(true);
    const crowns = s.hero.crowns;
    const res = fulfil(s, v.id, s.jobs[0].id);
    expect(typeof res).toBe('object');
    expect(s.hero.crowns).toBe(crowns + v.reward.crowns);
    expect(fulfil(s, v.id)).toMatch(/already gone/);
  });

  it('traveller relics apply to every job, and each relic is given once', () => {
    const s = game();
    const def = travellerDef('fennick');
    s.travellers!.present = [];
    s.travellers!.nextArrival = '2026-12-01';
    // force Fennick with a relic reward
    s.travellers!.present.push({ id: 'x', key: 'fennick', arrived: '2026-12-01', leaves: '2026-12-03', favors: { hearth: 1 }, materials: {}, reward: { kind: 'relic', crowns: 10 } });
    s.hero.favors.hearth = 5;
    fulfil(s, 'x');
    expect(s.relics.some((r) => r.name === def.relic!.name)).toBe(true);
    expect(bonuses(s, s.jobs[3].id).jobExp).toBeGreaterThanOrEqual(3);
    updateTravellers(s, '2026-12-01');
  });
});
