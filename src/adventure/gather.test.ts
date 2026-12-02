import { describe, expect, it } from 'vitest';
import { STARTER_BOONS, STARTER_JOBS } from '../game/data';
import { newGame } from '../game/engine';
import { endGather, gatherTable, judge, startGather, swing, zoneOpenForGathering } from './gather';

const game = () => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: new Date('2026-12-01T12:00:00') });

describe('gathering', () => {
  it('needs a token and an unlocked zone', () => {
    const s = game();
    expect(startGather(s, 'briarhollow')).toBe(false); // no tokens yet
    s.hero.tokens.gather = 2;
    expect(zoneOpenForGathering(s, 'saltglass')).toBe(false);
    expect(startGather(s, 'saltglass')).toBe(false);
    expect(startGather(s, 'briarhollow')).toBe(true);
    expect(s.hero.tokens.gather).toBe(1);
  });

  it('banks materials per swing and perfect beats miss', () => {
    let perfect = 0;
    let miss = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (const q of ['perfect', 'miss'] as const) {
        const s = game();
        s.hero.tokens.gather = 1;
        startGather(s, 'briarhollow');
        for (let i = 0; i < 3; i++) swing(s, q, seed * 10 + i);
        const n = Object.values(s.materials).reduce((a, b) => a + b, 0);
        if (q === 'perfect') perfect += n; else miss += n;
        expect(s.gathering?.swings).toBe(0);
        endGather(s);
        expect(s.gathering).toBeUndefined();
      }
    }
    expect(perfect / 200).toBeGreaterThan(6);
    expect(miss / 200).toBeLessThan(2);
  });

  it('draws from the zone table and judges timing', () => {
    const t = gatherTable('briarhollow');
    expect(t.common).toEqual(['dewcap', 'briar']);
    expect(t.rare).toBe('heartseed');
    expect(judge(1.08)).toBe('perfect');
    expect(judge(0.8)).toBe('good');
    expect(judge(0.5)).toBe('miss');
  });
});
