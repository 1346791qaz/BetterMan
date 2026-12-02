import { describe, expect, it } from 'vitest';
import { autoChoice, enemyAct, heroAct, makeEnemy, makeHero, newBattle, nextTurn, recover, unit, usable, type Battle } from './battle';
import { ZONES } from './data';

const party = (level: number) => [
  makeHero({ jobId: 'a', name: 'Father', group: 'hearth', theme: 'guardian', level, stats: {} }, 0),
  makeHero({ jobId: 'b', name: 'Hygienist', group: 'upkeep', theme: 'wellspring', level, stats: {} }, 1),
  makeHero({ jobId: 'c', name: 'Gardener', group: 'craft', theme: 'verdant', level, stats: {} }, 2),
];

/** Play a whole battle on auto. */
function autoplay(b: Battle) {
  let steps = 0;
  while (!b.outcome && steps++ < 2000) {
    const { uid } = nextTurn(b);
    if (!uid) break;
    const u = unit(b, uid);
    if (u.side === 'party') {
      const c = autoChoice(b, uid);
      heroAct(b, uid, c.abilityId, c.target);
    } else enemyAct(b, uid);
  }
  return steps;
}

describe('battle engine', () => {
  it('builds heroes with role-appropriate stats and themed ability names', () => {
    const [tank, heal, dps] = party(5);
    expect(tank.maxHp).toBeGreaterThan(dps.maxHp);
    expect(heal.mag).toBeGreaterThan(tank.mag);
    expect(dps.atk).toBeGreaterThan(heal.atk);
    expect(tank.abilities![1].text).toContain('Dad Voice');
  });

  it('enemies telegraph their special a turn ahead, then use it', () => {
    const b = newBattle(party(3), [makeEnemy('mossback_toad', 3, 0)], 7);
    const toad = unit(b, 'e0');
    const labels: string[] = [];
    for (let i = 0; i < 4; i++) labels.push(enemyAct(b, toad.uid).label);
    expect(labels[1]).toContain('puffs itself up');
    expect(labels[2]).toBe('Belly Slam');
  });

  it('taunt redirects single-target attacks to the tank', () => {
    const b = newBattle(party(3), [makeEnemy('bramble_cub', 3, 0)], 11);
    heroAct(b, 'p0', 'taunt');
    for (let i = 0; i < 2; i++) expect(enemyAct(b, 'e0').results[0].target).toBe('p0');
  });

  it('limit becomes usable at 100 and resets after use', () => {
    const b = newBattle(party(3), [makeEnemy('bramble_cub', 3, 0)], 3);
    const dps = unit(b, 'p2');
    const lim = dps.abilities!.find((a) => a.slot === 'limit')!;
    expect(usable(dps, lim)).toBe(false);
    dps.limit = 100;
    expect(usable(dps, lim)).toBe(true);
    heroAct(b, 'p2', 'limit', 'e0');
    expect(dps.limit).toBe(0);
  });

  it('a level-appropriate party can clear Briarhollow on auto', () => {
    let wins = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const p = party(4);
      let ok = true;
      ZONES[0].encounters.forEach((enc, i) => {
        if (!ok) return;
        const last = i === ZONES[0].encounters.length - 1;
        const b = newBattle(p, enc.map((k, j) => makeEnemy(k, 4, j, last)), seed * 100 + i);
        autoplay(b);
        if (b.outcome !== 'win') ok = false;
        p.forEach(recover);
      });
      if (ok) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(12); // winnable but not trivial
  });

  it('every zone is clearable on auto by a reasonably geared party, and gear matters late', () => {
    const gear = (L: number, f: number, a: string, b: string) => { const bud = 13.2 * (4 + 1.2 * L) * f; return { [a]: bud * 0.6, [b]: bud * 0.3 }; };
    const geared = (L: number, f: number) => [
      makeHero({ jobId: 'a', name: 'Father', group: 'hearth', theme: 'guardian', level: L, stats: gear(L, f, 'Vitality', 'Resolve') }, 0),
      makeHero({ jobId: 'b', name: 'Hygienist', group: 'upkeep', theme: 'wellspring', level: L, stats: gear(L, f, 'Mind', 'Spirit') }, 1),
      makeHero({ jobId: 'c', name: 'Gardener', group: 'craft', theme: 'verdant', level: L, stats: gear(L, f, 'Might', 'Precision') }, 2),
    ];
    const rate = (zi: number, L: number, f: number) => {
      const z = ZONES[zi];
      let wins = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const p = geared(L, f);
        let ok = true;
        z.encounters.forEach((enc, i) => {
          if (!ok) return;
          const b = newBattle(p, enc.map((k, j) => makeEnemy(k, L, j, i === z.encounters.length - 1)), seed * 100 + i);
          autoplay(b);
          if (b.outcome !== 'win') ok = false;
          p.forEach(recover);
        });
        if (ok) wins++;
      }
      return wins / 20;
    };
    for (let zi = 1; zi < ZONES.length; zi++) {
      expect(ZONES[zi].encounters.length).toBe(6);
      expect(rate(zi, ZONES[zi].band[0], 0.5)).toBeGreaterThanOrEqual(0.75);
    }
    expect(rate(4, 40, 0)).toBeLessThan(0.5); // the Spire needs gear
  });
});
