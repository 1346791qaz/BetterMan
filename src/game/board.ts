import type { Duty, GameState, When } from './types';

/**
 * Duty board order. Each duty can belong to a part of the day (When); within a part, duties follow one manual
 * rank shared by every section, so an order set once holds as duties move between Due today and Open.
 */

export const WHENS: { key: When; name: string; from: number }[] = [
  { key: 'morning', name: 'Morning', from: 0 },
  { key: 'midday', name: 'Midday', from: 11 },
  { key: 'evening', name: 'Evening', from: 17 },
];

/** The part of the day it is now. Hours after midnight but before the day resets still count as evening. */
export function partOfDay(now: Date, resetHour: number): When {
  const h = now.getHours();
  if (h < resetHour || h >= 17) return 'evening';
  return h >= 11 ? 'midday' : 'morning';
}

const rank = (d: Duty) => d.order ?? Number.POSITIVE_INFINITY;

/** Sort by manual rank; unranked duties keep their creation order after the ranked ones. */
export function byRank(list: Duty[], all: Duty[]): Duty[] {
  const idx = new Map(all.map((d, i) => [d.id, i]));
  return [...list].sort((a, b) => rank(a) - rank(b) || (idx.get(a.id) ?? 0) - (idx.get(b.id) ?? 0));
}

export interface DueGroup { key: When | 'any'; label: string; behind?: boolean; items: Duty[] }

/**
 * Split Due today by part of the day: the current part first, then earlier parts still undone (running behind),
 * then Anytime, then later parts. With no When set on any duty, it stays a single Due today list.
 */
export function dueGroups(items: Duty[], all: Duty[], now: When): DueGroup[] {
  const sorted = byRank(items, all);
  if (!sorted.some((d) => d.when)) return [{ key: 'any', label: 'Due today', items: sorted }];
  const at = WHENS.findIndex((w) => w.key === now);
  const part = (k: When) => sorted.filter((d) => d.when === k);
  const groups: DueGroup[] = [
    { key: now, label: `${WHENS[at].name} · now`, items: part(now) },
    ...WHENS.slice(0, at).map((w) => ({ key: w.key, label: `${w.name} · running behind`, behind: true, items: part(w.key) })),
    { key: 'any', label: 'Anytime today', items: sorted.filter((d) => !d.when) },
    ...WHENS.slice(at + 1).map((w) => ({ key: w.key, label: `${w.name} · later`, items: part(w.key) })),
  ];
  return groups.filter((g) => g.items.length);
}

/**
 * Save a new order for some duties (one section as arranged). They take over the rank slots they already held, so
 * their place relative to every other duty is kept. Unranked duties get ranks first, in creation order.
 */
export function reorderDuties(s: GameState, ids: string[]) {
  const ranked = byRank(s.duties, s.duties);
  ranked.forEach((d, i) => { d.order = i; });
  const moved = ids.map((id) => s.duties.find((d) => d.id === id)).filter((d): d is Duty => !!d);
  const slots = moved.map((d) => d.order!).sort((a, b) => a - b);
  moved.forEach((d, i) => { d.order = slots[i]; });
}
