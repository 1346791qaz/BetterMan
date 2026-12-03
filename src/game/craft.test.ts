import { describe, expect, it } from 'vitest';
import { brew, canAfford, craftGear, gearCost, maxCraftTier, upgradeCost, upgradeItem } from './craft';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { newGame } from './engine';
import type { Item } from './types';

const game = () => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: new Date('2026-12-01T12:00:00') });
const rich = () => {
  const s = game();
  s.hero.crowns = 99999;
  for (const k of ['dewcap', 'briar', 'honeyamber', 'bristle', 'thornhide', 'heartseed', 'copperore', 'mossstone']) s.materials[k] = 99;
  return s;
};

describe('crafting', () => {
  it('gates tiers by the group level and charges the cost', () => {
    const s = rich();
    expect(maxCraftTier(s, 'hearth')).toBe(1);
    expect(craftGear(s, s.jobs[0].id, 'body', 2, 1)).toMatch(/cannot craft/);
    const before = s.materials.dewcap;
    const it = craftGear(s, s.jobs[1].id, 'body', 1, 1) as Item;
    expect(it.rarity).toBeGreaterThanOrEqual(1);
    expect(it.jobId).toBe(s.jobs[1].id);
    expect(s.materials.dewcap).toBe(before - gearCost('body', 1).materials.dewcap);
  });

  it('refuses when materials are short', () => {
    const s = game();
    expect(canAfford(s, gearCost('main', 1))).toBe(false);
    expect(craftGear(s, s.jobs[4].id, 'main', 1, 1)).toMatch(/Not enough/);
  });

  it('upgrades one rarity step and keeps the chosen trait', () => {
    const s = rich();
    const it = craftGear(s, s.jobs[5].id, 'main', 1, 7) as Item;
    const kept = it.traits[0];
    const r0 = it.rarity;
    const up = upgradeItem(s, it.id, 0, 99) as Item;
    expect(up.rarity).toBe(Math.min(4, r0 + 1));
    expect(up.traits.some((t) => t.key === kept.key && t.value === kept.value)).toBe(true);
    expect(upgradeCost(up).crowns).toBeGreaterThan(0);
  });

  it('brews consumables when the Upkeep level allows', () => {
    const s = rich();
    expect(brew(s, 'crateCharm')).toBe(true);
    expect(s.consumables.crateCharm).toBe(1);
    expect(brew(s, 'momentum')).toMatch(/Lv 10/);
  });
});
