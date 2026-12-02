import { describe, expect, it } from 'vitest';
import { buyCatalogGear, buyConsumable, buyMaterial, buyStall, ensureStall, materialBuyPrice, materialPrice, sellMaterial } from './bazaar';
import { STARTER_BOONS, STARTER_JOBS } from './data';
import { newGame } from './engine';
import type { Item } from './types';

const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const game = () => newGame({ name: 'T', jobs: STARTER_JOBS, boons: STARTER_BOONS, now: at('2026-12-01') });

describe('bazaar', () => {
  it('rolls a fixed stall per day and rerolls the next day', () => {
    const s = game();
    const a = JSON.stringify(ensureStall(s, at('2026-12-01')).stall);
    expect(JSON.stringify(ensureStall(s, at('2026-12-01', 20)).stall)).toBe(a);
    expect(ensureStall(s, at('2026-12-01')).stall.length).toBe(6);
    s.bazaar!.day = 'old';
    const b = JSON.stringify(ensureStall(s, at('2026-12-02')).stall);
    expect(b).not.toBe(a);
  });

  it('stall items sell once and cost Crowns', () => {
    const s = game();
    s.hero.crowns = 100000;
    const stall = ensureStall(s, at('2026-12-01'));
    const gear = stall.stall.find((x) => x.kind === 'gear')!;
    const before = s.items.length;
    expect(buyStall(s, gear.id)).toBe(true);
    expect(s.items.length).toBe(before + 1);
    expect(buyStall(s, gear.id)).toMatch(/Already sold/);
  });

  it('catalog gear, consumables and materials; never Boons', () => {
    const s = game();
    s.hero.crowns = 5000;
    const it = buyCatalogGear(s, s.jobs[0].id, 'body', 1, 3) as Item;
    expect(it.rarity).toBe(1);
    expect(buyCatalogGear(s, s.jobs[0].id, 'ring1', 0, 3)).toMatch(/can't use/);
    expect(buyConsumable(s, 'crateCharm')).toBe(true);
    expect(buyMaterial(s, 'dewcap', 5)).toBe(true);
    expect(buyMaterial(s, 'heartseed', 1)).toBe('Not sold here.');
    expect(ensureStall(s).stall.some((x) => (x.kind as string) === 'boon')).toBe(false);
  });

  it('sells materials at a third of the buy price', () => {
    const s = game();
    s.materials.dewcap = 10;
    const c = s.hero.crowns;
    expect(sellMaterial(s, 'dewcap', 4)).toBe(materialPrice('dewcap') * 4);
    expect(s.hero.crowns).toBe(c + materialPrice('dewcap') * 4);
    expect(materialBuyPrice('dewcap')).toBe(materialPrice('dewcap') * 3);
    expect(sellMaterial(s, 'dewcap', 99)).toBe(materialPrice('dewcap') * 6);
    expect(s.materials.dewcap).toBeUndefined();
  });
});
