import { describe, expect, it } from 'vitest';
import { enemyAct, heroAct, makeEnemy, makeHero, newBattle, nextTurn as nextTurnImport, unit, usable } from './battle';
import { CREATURES, ZONES } from './data';
import { planRun } from './run';
import { clearRate, PARTIES } from './sim';

const party = (level: number) => [
  makeHero({ jobId: 'a', name: 'Father', group: 'hearth', theme: 'guardian', level, stats: {} }, 0),
  makeHero({ jobId: 'b', name: 'Hygienist', group: 'upkeep', theme: 'wellspring', level, stats: {} }, 1),
  makeHero({ jobId: 'c', name: 'Gardener', group: 'craft', theme: 'verdant', level, stats: {} }, 2),
];

describe('battle engine', () => {
  it('builds heroes with role-appropriate stats and themed ability names', () => {
    const [tank, heal, dps] = party(5);
    expect(tank.maxHp).toBeGreaterThan(dps.maxHp);
    expect(heal.mag).toBeGreaterThan(tank.mag);
    expect(dps.atk).toBeGreaterThan(heal.atk);
    expect(tank.abilities![1].name).toBe('Dad Voice');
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
    const lim = dps.abilities!.find((a) => a.type === 'limit')!;
    expect(usable(dps, lim)).toBe(false);
    dps.limit = 100;
    expect(usable(dps, lim)).toBe(true);
    heroAct(b, 'p2', 'limit', 'e0');
    expect(dps.limit).toBe(0);
  });

  it('random runs: 5 different fights then the sub-area boss', () => {
    const z = ZONES[0];
    const plan = planRun(z, 2, 42);
    expect(plan).toHaveLength(6);
    expect(plan[5].boss).toBe(true);
    expect(plan[5].keys[0]).toBe(z.subs[2].boss);
    const sigs = new Set(plan.slice(0, 5).map((f) => [...f.keys].sort().join()));
    expect(sigs.size).toBeGreaterThanOrEqual(4);
    for (const f of plan.slice(0, 5)) for (const k of f.keys) expect([...z.subs[2].pool, ...z.subs[1].pool]).toContain(k);
    // different seeds, different runs
    expect(JSON.stringify(planRun(z, 2, 43))).not.toBe(JSON.stringify(plan));
  });

  it('every sub-area has a pool of 4 and a boss, levels step by 2', () => {
    ZONES.forEach((z, zi) => z.subs.forEach((s, si) => {
      expect(s.pool).toHaveLength(4);
      expect(CREATURES[s.boss]).toBeTruthy();
      s.pool.forEach((k) => expect(CREATURES[k]).toBeTruthy());
      expect(s.lo).toBe(zi * 10 + si * 2 + 1);
    }));
    expect(Object.keys(CREATURES)).toHaveLength(85);
  });

  it('balance: ~75% at level with typical gear, levels and gear matter, bosses are the main check', () => {
    const subs: [number, number][] = [[0, 2], [1, 1], [1, 4], [2, 3], [3, 2], [4, 0], [4, 4]];
    const avg = (p: string, off: number, f: number) => subs.reduce((a, [z, s]) => a + clearRate(PARTIES[p], off, f, z, s, 12), 0) / subs.length;
    const thd = avg('T/H/D', 0, 0.5);
    const ddh = avg('D/D/H', 0, 0.5);
    expect(thd).toBeGreaterThan(0.75);
    expect(thd).toBeLessThan(0.99);
    expect(ddh).toBeGreaterThan(0.35);
    expect(ddh).toBeLessThan(0.85);
    expect(avg('T/H/D', 3, 0.5)).toBeGreaterThan(0.93);
    expect(avg('T/H/D', 0, 0.2)).toBeLessThan(thd);
  });
});

describe('skills', () => {
  it('unlock with level, loadout holds 4 actives plus basic and limit', async () => {
    const { battleKit, loadoutFor, skillsOf, passivesFor } = await import('./skills');
    for (const g of ['hearth', 'upkeep', 'craft'] as const) {
      expect(skillsOf(g, 'ember').length).toBeGreaterThanOrEqual(20);
      expect(skillsOf(g, 'ember').length).toBeLessThanOrEqual(24);
      expect(battleKit(g, 'ember', 1).length).toBe(5); // basic + 2 role starters + 1 elemental + limit
      expect(battleKit(g, 'ember', 3).length).toBe(6); // a real choice from Lv 3
      expect(skillsOf(g, 'ember').filter((x) => x.type === 'active' && x.unlock <= 3).length).toBeGreaterThan(4);
      expect(battleKit(g, 'x', 50).length).toBe(6); // basic + 4 + limit
    }
    expect(loadoutFor('craft', 50, ['annihilate', 'execute'])).toEqual(['annihilate', 'execute', 'bleed', 'burst']);
    expect(loadoutFor('craft', 10, ['annihilate'])).toEqual(['bleed', 'burst', 'el_2', 'el_1']); // locked picks are ignored, elemental skills by default
    expect(passivesFor('hearth', 5).hpPct).toBeCloseTo(0.1);
    expect(passivesFor('hearth', 4).hpPct).toBe(0);
    expect(passivesFor('craft', 8, 'ember').elBoost).toBeCloseTo(0.2);
  });

  it('stun skips a turn and breaks a telegraphed attack', () => {
    const b = newBattle([makeHero({ jobId: 'a', name: 'T', group: 'hearth', theme: 'guardian', level: 10, stats: {} }, 0)], [makeEnemy('mossback_toad', 10, 0)], 5);
    const e = unit(b, 'e0');
    e.telegraphed = true;
    e.status.stun = true;
    b.queue = ['e0', 'p0'];
    const { uid, ticks } = nextTurnImport(b);
    expect(uid).toBe('p0');
    expect(ticks.some((t) => t.label === 'Stunned')).toBe(true);
    expect(e.telegraphed).toBe(false);
  });

  it('barriers soak damage before HP', () => {
    const b = newBattle([makeHero({ jobId: 'a', name: 'H', group: 'upkeep', theme: 'wellspring', level: 20, stats: {}, skills: ['ward'] }, 0)], [makeEnemy('bramble_cub', 20, 0)], 9);
    heroAct(b, 'p0', 'ward');
    const h = unit(b, 'p0');
    const hp = h.hp;
    expect(h.status.barrier).toBeGreaterThan(0);
    const before = h.status.barrier!;
    enemyAct(b, 'e0');
    expect(h.hp === hp || !h.status.barrier).toBe(true);
    expect(h.status.barrier ?? 0).toBeLessThan(before);
  });
});

describe('level sync', () => {
  it('caps a high-level job at the area top level + 2, with gear and skills to match', async () => {
    const { newGame, generateItem } = await import('../game/engine');
    const { STARTER_JOBS, STARTER_BOONS } = await import('../game/data');
    const { heroFromJob, syncCap } = await import('./run');
    const { rng } = await import('../game/core');
    const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: new Date('2026-12-01T12:00:00') });
    const job = s.jobs.find((j) => j.group === 'upkeep')!;
    job.exp = 1e7; // max level
    const it = generateItem(rng(1), job, 40, 4);
    s.items.push(it); s.equipped[job.id] = { ...(s.equipped[job.id] ?? {}), [it.slot]: it.id };
    const cap = syncCap('briarhollow', 0);
    expect(cap).toBe(4);
    const full = heroFromJob(s, job, 0);
    const synced = heroFromJob(s, job, 0, cap);
    expect(synced.level).toBe(4);
    expect(synced.synced).toBe(full.level);
    expect(synced.maxHp).toBeLessThan(full.maxHp / 3);
    expect(synced.abilities!.every((x) => x.unlock <= 4)).toBe(true); // only skills known at Lv 4
    expect(synced.pas!.elBoost).toBe(0); // Lv 8 passive is off while synced
    expect(full.pas!.elBoost).toBeGreaterThan(0);
    // the Lv 40 item is scaled down: weaker than a Lv 4 hero wearing it unscaled
    const raw = makeHero({ jobId: job.id, name: job.name, group: job.group, theme: job.theme, level: 4, stats: it.stats }, 0);
    expect(synced.mag + synced.maxMp).toBeLessThan(raw.mag + raw.maxMp);
  });
});

describe('elemental gear', () => {
  it('imbued weapons attack with the element and imbued armor resists it', async () => {
    const { newGame, generateItem } = await import('../game/engine');
    const { STARTER_JOBS, STARTER_BOONS } = await import('../game/data');
    const { imbueItem } = await import('../game/craft');
    const { heroFromJob } = await import('./run');
    const { rng } = await import('../game/core');
    const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: new Date('2026-12-01T12:00:00') });
    const job = s.jobs.find((j) => j.group === 'craft')!;
    job.exp = 5000;
    const w = generateItem(rng(2), job, 1, 1, 'main', 1); delete w.el;
    const b = generateItem(rng(3), job, 1, 4, 'body', 1); delete b.el;
    s.items.push(w, b);
    s.equipped[job.id] = { main: w.id, body: b.id };
    expect(typeof imbueItem(s, w.id, 'water')).toBe('string'); // no shards yet
    s.materials.shard_water = 10; s.materials.shard_fire = 10; s.materials.dewcap = 5; s.materials.briar = 5; s.materials.honeyamber = 5; s.hero.crowns = 1000;
    expect(imbueItem(s, w.id, 'water')).not.toBeTypeOf('string');
    expect(imbueItem(s, b.id, 'fire')).not.toBeTypeOf('string');
    const h = heroFromJob(s, job, 0);
    expect(h.wel).toBe('water');
    expect(h.res?.fire).toBeCloseTo(0.15);
  });
});

describe('party size', () => {
  it('enemies and loot scale to party size, and auto-resolve banks a run', async () => {
    const { defaultParty, lootScale, PARTY_MAX, resolveRun, sizeDiff, startRun } = await import('./run');
    const { newGame } = await import('../game/engine');
    const { STARTER_BOONS, STARTER_JOBS } = await import('../game/data');
    expect(PARTY_MAX).toBe(4);
    expect(sizeDiff(4)).toBe(1);
    expect(sizeDiff(3)).toBeLessThan(1);
    expect(sizeDiff(1)).toBeLessThan(sizeDiff(2));
    expect(lootScale(4)).toBeCloseTo(4 / 3);
    expect(lootScale(3)).toBe(1);
    const s = newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: new Date('2026-12-01T12:00:00') });
    for (const j of s.jobs) j.exp = 5000;
    const ids = defaultParty(s);
    expect(ids.length).toBe(Math.min(4, s.jobs.length));
    const run = startRun(s, ZONES[0].key, ids, 0)!;
    expect(run.party.length).toBe(ids.length);
    const before = s.hero.crowns;
    const res = resolveRun(s, run);
    expect(['win', 'lose']).toContain(res.outcome);
    expect(res.fought).toBeGreaterThan(0);
    expect(s.hero.crowns).toBeGreaterThan(before);
  });
});
