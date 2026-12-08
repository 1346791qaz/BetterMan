import type { Rarity } from './types';

// ---------- RNG (mulberry32) ----------
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
    weighted: <T,>(entries: readonly (readonly [T, number])[]): T => {
      const total = entries.reduce((s, e) => s + e[1], 0);
      let r = next() * total;
      for (const [v, w] of entries) {
        if ((r -= w) < 0) return v;
      }
      return entries[entries.length - 1][0];
    },
  };
}
export type Rng = ReturnType<typeof rng>;

export function newSeed() {
  return (Math.random() * 2 ** 32) >>> 0;
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

// ---------- Level curves ----------
export const MAX_JOB_LEVEL = 50;
export const MAX_HERO_LEVEL = 99;

/** The original smooth curve; kept to find the levels saves had before the stepped curve (see grantLevels). */
export function legacyXpToNext(level: number) {
  return Math.round(150 + 15 * Math.pow(level, 1.6));
}

/** EXP per level for levels 1-5. Was 100 for a while; saves from then keep their levels (see engine migrateLevels). */
export const FIRST_BAND = 300;

/**
 * EXP for the next level. Stepped: flat within each 5-level band (matching the gear tiers), rising between bands.
 * Levels 1-5 cost FIRST_BAND each. Each later band costs the old curve's first level of the band, rounded down to 50.
 */
export function xpToNext(level: number, first = FIRST_BAND) {
  const start = Math.floor((level - 1) / 5) * 5 + 1;
  return start === 1 ? first : Math.floor(legacyXpToNext(start) / 50) * 50;
}

/** Total EXP a job needs to stand at `level`. */
export function expForLevel(level: number) {
  let t = 0;
  for (let l = 1; l < Math.min(level, MAX_JOB_LEVEL); l++) t += xpToNext(l);
  return t;
}

function levelInfo(exp: number, mult: number, cap: number) {
  let level = 1;
  let rem = exp;
  while (level < cap) {
    const need = xpToNext(level) * mult;
    if (rem < need) return { level, into: rem, need };
    rem -= need;
    level++;
  }
  return { level: cap, into: 0, need: 0 };
}

export const jobLevel = (exp: number) => levelInfo(exp, 1, MAX_JOB_LEVEL);

export function legacyJobLevel(exp: number) {
  let level = 1;
  while (level < MAX_JOB_LEVEL && exp >= legacyXpToNext(level)) exp -= legacyXpToNext(level++);
  return level;
}
export const heroLevel = (exp: number) => levelInfo(exp, 2, MAX_HERO_LEVEL);

// ---------- Days ----------
// A "day key" is YYYY-MM-DD for the game day, which starts at dayResetHour local time.
export function dayKey(date: Date, resetHour: number) {
  const d = new Date(date.getTime() - resetHour * 3600_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: string, n: number) {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d, 0);
}

export function daysBetween(a: string, b: string) {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400_000);
}

/** 0 = Monday ... 6 = Sunday */
export function weekday(key: string) {
  return (parseDay(key).getDay() + 6) % 7;
}

/** Monday of the week containing the day */
export function weekKey(key: string) {
  return addDays(key, -weekday(key));
}

/** "Due by Sun 3:59 AM · 2 days left" for a deadline game-day. */
export function deadlineText(deadline: string, day: string, resetHour: number) {
  const left = daysBetween(day, deadline);
  const time = resetHour === 0 ? '11:59 PM' : `${resetHour - 1}:59 AM`;
  const endDay = resetHour === 0 ? deadline : addDays(deadline, 1);
  const wd = parseDay(endDay).toLocaleDateString('en-US', { weekday: 'short' });
  if (left < 0) return `${-left} day${left === -1 ? '' : 's'} overdue`;
  if (left === 0) return resetHour === 0 ? 'Due by 11:59 PM tonight' : `Due by ${time} tonight · last day`;
  return `Due by ${wd} ${time} · ${left + 1} days left`;
}

/** Calendar date an every-N duty is due by: the moment its deadline game-day ends (e.g. "Fri, Dec 4"). */
export function dueByDate(deadline: string, _resetHour: number) {
  return parseDay(addDays(deadline, 1)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** "Due by Fri, Dec 4 · 3 days left" */
export function everyDueText(deadline: string, day: string, resetHour: number) {
  const left = daysBetween(day, deadline);
  if (left < 0) return `${-left} day${left === -1 ? '' : 's'} overdue`;
  return `Due by ${dueByDate(deadline, resetHour)} · ${left === 0 ? 'last day' : `${left + 1} days left`}`;
}

export function msUntilReset(now: Date, resetHour: number) {
  const next = new Date(now);
  next.setHours(resetHour, 0, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next.getTime() - now.getTime();
}

// ---------- Rarity ----------
export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
export const RARITY_COLORS = ['#c9d1e3', '#6fd08c', '#5aa8ff', '#b28cff', '#f0a640'] as const;
export const clampRarity = (n: number) => Math.max(0, Math.min(4, n)) as Rarity;

export function fmt(n: number) {
  return Math.round(n).toLocaleString('en-US');
}
