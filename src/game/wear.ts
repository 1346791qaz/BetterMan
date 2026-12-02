import type { GameState, Item } from './types';

/**
 * Gear durability. Every equipped piece wears a little with each duty its job completes and each
 * adventure it fights in. At 0 it is Broken and gives nothing (no stats, no bonuses) until repaired.
 * Repairs can fail: a failure cracks the item, permanently cutting its max durability by a third,
 * and the third crack shatters it. Odds rise with every repair, so gear eventually needs replacing.
 */
export const DUR_MAX = 150;
export const CRACKS_TO_SHATTER = 3;
export const WEAR_PER_DUTY = 1;
/** Durability lost per adventure run: one point per two fights fought. */
export const runWear = (fights: number) => Math.ceil(Math.max(1, fights) / 2);

export const maxDur = (it: Item) => it.maxDur ?? DUR_MAX;
export const durOf = (it: Item) => Math.max(0, Math.min(it.dur ?? maxDur(it), maxDur(it)));
export const isBroken = (it: Item) => durOf(it) <= 0;
export const isWorn = (it: Item) => !isBroken(it) && durOf(it) <= maxDur(it) * 0.2;
export const needsRepair = (it: Item) => durOf(it) < maxDur(it);

/** Chance a repair cracks the item: 5% on the first, +10% per repair already done, capped at 60%. */
export const crackChance = (it: Item) => Math.min(0.6, 0.05 + 0.1 * (it.repairs ?? 0));

function equipped(s: GameState, jobId: string): Item[] {
  const eq = s.equipped[jobId] ?? {};
  return Object.values(eq).map((id) => s.items.find((i) => i.id === id)).filter(Boolean) as Item[];
}

/** Wear (or, with a negative amount, un-wear) a job's equipped gear. Returns names of pieces that just broke. */
export function wearJob(s: GameState, jobId: string, amount: number): string[] {
  const broke: string[] = [];
  for (const it of equipped(s, jobId)) {
    const before = durOf(it);
    it.dur = Math.max(0, Math.min(maxDur(it), before - amount));
    if (before > 0 && it.dur === 0) {
      broke.push(it.name);
      s.journal.unshift({ at: Date.now(), kind: 'craft', text: `${it.name} broke. Repair it at the Workbench.` });
    }
  }
  return broke;
}
