import { clampRarity, jobLevel, rng, RARITY_NAMES } from './core';
import { CONSUMABLES, MATERIALS, TIER_LEVELS, tierForLevel, TRAITS } from './data';
import { bonuses, fortuneUpgradeChance, generateItem, jobById } from './engine';
import type { GameState, Group, Item, Rarity, Slot } from './types';
import { ELEMENT_INFO, shardOf, type Element } from '../adventure/elements';
import { GATHER } from '../adventure/gather';
import { crackChance, CRACKS_TO_SHATTER, DUR_MAX, maxDur, needsRepair } from './wear';

/**
 * Crafting: each job group works a different bench.
 *  - Hearth: armor (head, body, hands, legs, feet, off-hand)
 *  - Craft:  weapons and jewelry (main, ears, neck, wrist, rings), plus upgrading gear
 *  - Upkeep: brewing consumables
 * Recipe tiers are gated by the group's best job level. Crafting never grants job EXP.
 */
export const ARMOR_SLOTS: Slot[] = ['head', 'body', 'hands', 'legs', 'feet', 'off'];
export const ARMS_SLOTS: Slot[] = ['main', 'ears', 'neck', 'wrist', 'ring1'];
export const benchGroup = (slot: Slot): Group => (ARMOR_SLOTS.includes(slot) ? 'hearth' : 'craft');

export interface Cost { materials: Record<string, number>; crowns: number }

export function groupTopLevel(s: GameState, g: Group) {
  const lv = s.jobs.filter((j) => j.group === g).map((j) => jobLevel(j.exp).level);
  return lv.length ? Math.max(...lv) : 0;
}

/** Highest gear tier a group can craft (0 = no job in that group). */
export const maxCraftTier = (s: GameState, g: Group) => {
  const lv = groupTopLevel(s, g);
  return lv ? tierForLevel(lv) : 0;
};

/** Materials for a tier come from the matching zone: tiers 1-2 Briarhollow, 3-4 Saltglass, and so on. */
const bandMats = (tier: number) => {
  const band = Math.min(5, Math.ceil(tier / 2));
  return MATERIALS.filter((m) => m.band === band).map((m) => m.key);
};

export function gearCost(slot: Slot, tier: number, el?: Element): Cost {
  const m = bandMats(tier);
  const half = Math.ceil(tier / 2);
  const gz = GATHER[Math.min(5, Math.ceil(tier / 2)) - 1];
  const c: Cost = benchGroup(slot) === 'hearth'
    ? { materials: { [m[0]]: 2 + half, [m[3]]: 2, [m[2]]: tier >= 3 ? 2 : 1, [gz.mine.common[0]]: 1 + half }, crowns: 25 + 25 * tier }
    : { materials: { [m[1]]: 2 + half, [m[4]]: 1, [m[2]]: 1, [gz.mine.common[1]]: half }, crowns: 30 + 30 * tier };
  if (el) c.materials[shardOf(el)] = 2 + half; // forging an element in costs shards of it
  return c;
}

export function upgradeCost(it: Item): Cost {
  const m = bandMats(it.tier);
  return { materials: { [m[5]]: it.rarity >= 2 ? 2 : 1, [m[2]]: 2 }, crowns: 100 * (it.rarity + 1) * Math.ceil(it.tier / 2) };
}

export const BREWS: { key: string; level: number; cost: Cost }[] = [
  { key: 'crateCharm', level: 1, cost: { materials: { dewcap: 3, briar: 2 }, crowns: 25 } },
  { key: 'prospectorCharm', level: 3, cost: { materials: { copperore: 3, dewcap: 2 }, crowns: 40 } },
  { key: 'luckyDraught', level: 5, cost: { materials: { honeyamber: 2, bristle: 3 }, crowns: 60 } },
  { key: 'divinerCharm', level: 12, cost: { materials: { quartz: 2, pearl: 2, tideglass: 3 }, crowns: 140 } },
  { key: 'momentum', level: 10, cost: { materials: { heartseed: 1, honeyamber: 2, thornhide: 2 }, crowns: 120 } },
];

export const canAfford = (s: GameState, c: Cost) =>
  s.hero.crowns >= c.crowns && Object.entries(c.materials).every(([k, n]) => (s.materials[k] ?? 0) >= n);

function pay(s: GameState, c: Cost) {
  s.hero.crowns -= c.crowns;
  for (const [k, n] of Object.entries(c.materials)) {
    s.materials[k] = (s.materials[k] ?? 0) - n;
    if (s.materials[k] <= 0) delete s.materials[k];
  }
}

const log = (s: GameState, text: string) => s.journal.unshift({ at: Date.now(), kind: 'craft', text });

/** Craft a piece of gear for a job. Crafted gear is always Uncommon or better. */
export function craftGear(s: GameState, jobId: string, slot: Slot, tier: number, seed: number, el?: Element): Item | string {
  const job = jobById(s, jobId);
  if (!job) return 'Unknown job.';
  const g = benchGroup(slot);
  if (tier < 1 || tier > maxCraftTier(s, g)) return 'Your workshop cannot craft that tier yet.';
  const cost = gearCost(slot, tier, el);
  if (!canAfford(s, cost)) return 'Not enough materials or Crowns.';
  pay(s, cost);
  const r = rng(seed);
  let rarity = r.weighted<Rarity>([[1, 60], [2, 30], [3, 9], [4, 1]]);
  if (rarity < 4 && r.chance(fortuneUpgradeChance(bonuses(s).fortune))) rarity = clampRarity(rarity + 1);
  const it = generateItem(r, job, TIER_LEVELS[tier - 1], rarity, slot, tier);
  if (el) it.el = el;
  s.items.push(it);
  log(s, `Crafted ${it.name} (${RARITY_NAMES[it.rarity]}) for ${job.name}.`);
  return it;
}

/** Raise an item one rarity step. Traits are rerolled, except the one you keep. */
export function upgradeItem(s: GameState, itemId: string, keepTrait: number, seed: number): Item | string {
  const it = s.items.find((x) => x.id === itemId);
  if (!it) return 'Item not found.';
  if (it.rarity >= 4) return 'Already Legendary.';
  if (maxCraftTier(s, 'craft') < it.tier) return 'A Craft job needs a higher level to upgrade this.';
  const job = jobById(s, it.jobId);
  if (!job) return 'Unknown job.';
  const cost = upgradeCost(it);
  if (!canAfford(s, cost)) return 'Not enough materials or Crowns.';
  pay(s, cost);
  const r = rng(seed);
  const fresh = generateItem(r, job, TIER_LEVELS[it.tier - 1], clampRarity(it.rarity + 1), it.slot, it.tier);
  const kept = it.traits[keepTrait];
  if (kept) {
    const same = fresh.traits.findIndex((t) => t.key === kept.key);
    if (same >= 0) fresh.traits[same] = kept;
    else {
      const normal = fresh.traits.map((t, i) => ({ t, i })).filter(({ t }) => !TRAITS.find((d) => d.key === t.key)?.legendary);
      if (normal.length) fresh.traits[normal[r.int(0, normal.length - 1)].i] = kept;
    }
  }
  Object.assign(it, { rarity: fresh.rarity, ilvl: fresh.ilvl, stats: fresh.stats, traits: fresh.traits });
  log(s, `Upgraded ${it.name} to ${RARITY_NAMES[it.rarity]}.`);
  return it;
}

/** Imbue gear with an element (replacing any it has). Weapons then attack with it; other gear resists it. */
export function imbueCost(it: Item, el: Element): Cost {
  return { materials: { [shardOf(el)]: 2 + it.rarity, [bandMats(it.tier)[2]]: 1 }, crowns: 40 * it.tier };
}
export function imbueItem(s: GameState, itemId: string, el: Element): Item | string {
  const it = s.items.find((x) => x.id === itemId);
  if (!it) return 'Item not found.';
  if (it.el === el) return `Already ${ELEMENT_INFO[el].name}.`;
  if (maxCraftTier(s, 'craft') < it.tier) return 'A Craft job needs a higher level to imbue this.';
  const cost = imbueCost(it, el);
  if (!canAfford(s, cost)) return 'Not enough materials or Crowns.';
  pay(s, cost);
  it.el = el;
  log(s, `Imbued ${it.name} with ${ELEMENT_INFO[el].name}.`);
  return it;
}

/** Brew a consumable at the Upkeep bench. */
export function brew(s: GameState, key: string): true | string {
  const b = BREWS.find((x) => x.key === key);
  if (!b) return 'Unknown recipe.';
  if (groupTopLevel(s, 'upkeep') < b.level) return `An Upkeep job must reach Lv ${b.level}.`;
  if (!canAfford(s, b.cost)) return 'Not enough materials or Crowns.';
  pay(s, b.cost);
  s.consumables[key] = (s.consumables[key] ?? 0) + 1;
  log(s, `Brewed ${CONSUMABLES[key].name}.`);
  return true;
}

// ---------- Repair ----------
/** Anyone can repair; costs scale with the item's tier and get steeper with each repair. */
export function repairCost(it: Item): Cost {
  const m = bandMats(it.tier);
  const half = Math.ceil(it.tier / 2);
  return { materials: { [m[0]]: 1 + half, [m[3]]: 1 }, crowns: Math.round((15 + 15 * it.tier) * (1 + 0.25 * (it.repairs ?? 0))) };
}

export type RepairOutcome = { outcome: 'repaired' | 'cracked' | 'shattered'; name: string; salvage?: Record<string, number> };

/** Attempt a repair. Success restores full durability; failure cracks it (max durability down a third), and the last crack shatters it. */
export function repairItem(s: GameState, itemId: string, seed: number): RepairOutcome | string {
  const it = s.items.find((x) => x.id === itemId);
  if (!it) return 'Item not found.';
  if (!needsRepair(it)) return 'Already in perfect shape.';
  const cost = repairCost(it);
  if (!canAfford(s, cost)) return 'Not enough materials or Crowns.';
  pay(s, cost);
  const r = rng(seed);
  const failed = r.chance(crackChance(it));
  it.repairs = (it.repairs ?? 0) + 1;
  if (!failed) {
    it.dur = maxDur(it);
    log(s, `Repaired ${it.name}.`);
    return { outcome: 'repaired', name: it.name };
  }
  it.cracks = (it.cracks ?? 0) + 1;
  if (it.cracks >= CRACKS_TO_SHATTER) {
    // Gone for good; salvage a few materials.
    s.items = s.items.filter((x) => x.id !== it.id);
    for (const eq of Object.values(s.equipped)) for (const [sl, id] of Object.entries(eq)) if (id === it.id) delete eq[sl as Slot];
    const m = bandMats(it.tier);
    const salvage = { [m[0]]: 2, [m[2]]: 1 };
    for (const [k, n] of Object.entries(salvage)) s.materials[k] = (s.materials[k] ?? 0) + n;
    log(s, `${it.name} shattered during repair.`);
    return { outcome: 'shattered', name: it.name, salvage };
  }
  it.maxDur = Math.round(DUR_MAX * (1 - it.cracks / CRACKS_TO_SHATTER));
  it.dur = it.maxDur;
  log(s, `${it.name} cracked during repair (${it.cracks} of ${CRACKS_TO_SHATTER}).`);
  return { outcome: 'cracked', name: it.name };
}
