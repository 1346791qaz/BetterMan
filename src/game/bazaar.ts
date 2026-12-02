import { clampRarity, jobLevel, rng, RARITY_NAMES } from './core';
import { CONSUMABLES, MATERIALS, TIER_LEVELS, TITLES, tierForLevel } from './data';
import { generateItem, jobById, today, unlockedSlots } from './engine';
import type { GameState, Item, Rarity, Slot, StallItem } from './types';

/**
 * The Bazaar: a daily stall (6 one-off items, fixed at the day's start) and a standing catalog.
 * It never sells Boons, tokens, Wards or EXP. Selling materials is a fixed-price stand-in for the
 * adaptive market that comes later.
 */

export const CONSUMABLE_PRICES: Record<string, number> = { crateCharm: 120, luckyDraught: 300, momentum: 900 };
export const SHOP_TITLES = [
  { title: 'Hearth-Hallowed', price: 400 },
  { title: 'The Tidy Tempest', price: 400 },
  { title: 'Green-Thumbed', price: 400 },
  { title: 'Sawdust Saint', price: 600 },
  { title: 'Keeper of Small Promises', price: 800 },
  { title: 'Champion of the Chores', price: 1200 },
];
const RARITY_PRICE = [80, 200, 600, 1600, 4500];

export function gearPrice(it: Pick<Item, 'rarity' | 'tier'>) {
  return Math.round(RARITY_PRICE[it.rarity] * (1 + 0.35 * (it.tier - 1)));
}

/** Material sell price; buying from the catalog costs 3x. */
export function materialPrice(key: string) {
  const m = MATERIALS.find((x) => x.key === key);
  if (!m) return 0;
  return [4, 12, 40][m.rarity] * m.band;
}
export const materialBuyPrice = (key: string) => materialPrice(key) * 3;

/** Bands a hero can buy from: unlocked by the best job level (Lv 1, 10, 20, 30, 40). */
export const unlockedBands = (s: GameState) => {
  const top = Math.max(1, ...s.jobs.map((j) => jobLevel(j.exp).level));
  return [1, 2, 3, 4, 5].filter((b) => top >= (b === 1 ? 1 : (b - 1) * 10));
};

function daySeed(s: GameState, day: string) {
  let h = s.createdAt >>> 0;
  for (const ch of day) h = (Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0);
  return h;
}

/** Make sure today's stall exists (rolled once per game day). */
export function ensureStall(s: GameState, now = new Date()) {
  const day = today(s, now);
  if (s.bazaar?.day === day) return s.bazaar;
  const r = rng(daySeed(s, day));
  const stall: StallItem[] = [];
  const jobs = [...s.jobs];
  // two gear pieces, occasionally rare or epic
  for (let i = 0; i < 2 && jobs.length; i++) {
    const job = r.pick(jobs);
    const lv = jobLevel(job.exp).level;
    const rarity = r.weighted<Rarity>([[1, 55], [2, 33], [3, 11], [4, 1]]);
    const it = generateItem(r, job, lv, rarity, undefined, tierForLevel(lv), Date.now());
    stall.push({ id: `g${i}`, kind: 'gear', price: Math.round(gearPrice(it) * 1.1), item: it });
  }
  // two consumables at a discount
  for (let i = 0; i < 2; i++) {
    const key = r.weighted<string>([['crateCharm', 50], ['luckyDraught', 35], ['momentum', 15]]);
    stall.push({ id: `c${i}`, kind: 'consumable', key, qty: 1, price: Math.round(CONSUMABLE_PRICES[key] * 0.75) });
  }
  // a material bundle (uncommon or rare from an unlocked band)
  const bands = unlockedBands(s);
  const band = r.pick(bands);
  const pool = MATERIALS.filter((m) => m.band === band && m.rarity >= 1);
  const m = r.pick(pool);
  const qty = m.rarity === 2 ? 1 : 3;
  stall.push({ id: 'm0', kind: 'material', key: m.key, qty, price: Math.round(materialBuyPrice(m.key) * qty * 0.8) });
  // a title you don't have yet
  const titles = SHOP_TITLES.filter((t) => !s.titles.includes(t.title));
  if (titles.length) {
    const t = r.pick(titles);
    stall.push({ id: 't0', kind: 'title', title: t.title, price: Math.round(t.price * 0.8) });
  }
  s.bazaar = { day, stall, bought: [] };
  return s.bazaar;
}

const spend = (s: GameState, price: number) => {
  if (s.hero.crowns < price) return false;
  s.hero.crowns -= price;
  return true;
};
const log = (s: GameState, text: string) => s.journal.unshift({ at: Date.now(), kind: 'bazaar', text });

export function buyStall(s: GameState, id: string): string | true {
  const b = ensureStall(s);
  const x = b.stall.find((i) => i.id === id);
  if (!x) return 'That item is gone.';
  if (b.bought.includes(id)) return 'Already sold.';
  if (!spend(s, x.price)) return 'Not enough Crowns.';
  b.bought.push(id);
  if (x.kind === 'gear' && x.item) {
    if (!jobById(s, x.item.jobId)) return true;
    s.items.push({ ...x.item, obtainedAt: Date.now() });
    log(s, `Bought ${x.item.name} (${RARITY_NAMES[x.item.rarity]}) at the Bazaar.`);
  } else if (x.kind === 'consumable' && x.key) {
    s.consumables[x.key] = (s.consumables[x.key] ?? 0) + (x.qty ?? 1);
    log(s, `Bought ${CONSUMABLES[x.key].name} at the Bazaar.`);
  } else if (x.kind === 'material' && x.key) {
    s.materials[x.key] = (s.materials[x.key] ?? 0) + (x.qty ?? 1);
    log(s, `Bought ${x.qty} ${MATERIALS.find((m) => m.key === x.key)?.name} at the Bazaar.`);
  } else if (x.kind === 'title' && x.title) {
    if (!s.titles.includes(x.title)) s.titles.push(x.title);
    log(s, `Bought the title "${x.title}".`);
  }
  return true;
}

/** Catalog gear: Common or Uncommon, the job's current tier, chosen slot. */
export function catalogGearPrice(rarity: 0 | 1, tier: number) {
  return gearPrice({ rarity, tier });
}
export function buyCatalogGear(s: GameState, jobId: string, slot: Slot, rarity: 0 | 1, seed: number): Item | string {
  const job = jobById(s, jobId);
  if (!job) return 'Unknown job.';
  const lv = jobLevel(job.exp).level;
  if (!unlockedSlots(lv).some((x) => x.slot === slot)) return `${job.name} can't use that slot yet.`;
  const tier = tierForLevel(lv);
  if (!spend(s, catalogGearPrice(rarity, tier))) return 'Not enough Crowns.';
  const it = generateItem(rng(seed), job, TIER_LEVELS[tier - 1], clampRarity(rarity), slot, tier);
  s.items.push(it);
  log(s, `Bought ${it.name} at the Bazaar.`);
  return it;
}

export function buyConsumable(s: GameState, key: string): string | true {
  const price = CONSUMABLE_PRICES[key];
  if (!price) return 'Not sold here.';
  if (!spend(s, price)) return 'Not enough Crowns.';
  s.consumables[key] = (s.consumables[key] ?? 0) + 1;
  return true;
}

export function buyMaterial(s: GameState, key: string, qty: number): string | true {
  const m = MATERIALS.find((x) => x.key === key);
  if (!m || m.rarity !== 0 || !unlockedBands(s).includes(m.band)) return 'Not sold here.';
  if (!spend(s, materialBuyPrice(key) * qty)) return 'Not enough Crowns.';
  s.materials[key] = (s.materials[key] ?? 0) + qty;
  return true;
}

export function buyTitle(s: GameState, title: string): string | true {
  const t = SHOP_TITLES.find((x) => x.title === title);
  if (!t || s.titles.includes(title)) return 'Not available.';
  if (!spend(s, t.price)) return 'Not enough Crowns.';
  s.titles.push(title);
  return true;
}

export function sellMaterial(s: GameState, key: string, qty: number): number {
  const have = s.materials[key] ?? 0;
  const n = Math.min(have, qty);
  if (n <= 0) return 0;
  const gain = materialPrice(key) * n;
  s.materials[key] = have - n;
  if (!s.materials[key]) delete s.materials[key];
  s.hero.crowns += gain;
  log(s, `Sold ${n} ${MATERIALS.find((m) => m.key === key)?.name} for ${gain} Crowns.`);
  return gain;
}

export { TITLES };
