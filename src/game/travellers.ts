import { addDays, daysBetween, jobLevel, newSeed, rng, uid, type Rng } from './core';
import { unlockedBands } from './bazaar';
import { GROUPS, MATERIALS, TIER_LEVELS, tierForLevel } from './data';
import { generateItem, jobById } from './engine';
import type { GameState, Group, Item, Relic } from './types';

/**
 * Wandering Travellers: visitors who stay a few days and ask for Favors and materials.
 * Fulfilling a request pays a reward chosen at arrival (shown up front). Leaving unfulfilled costs nothing.
 */

export type RewardKind = 'relic' | 'gear' | 'title' | 'crate';

export interface TravellerDef {
  key: string;
  name: string;
  epithet: string;
  icon: string;
  color: string;
  greeting: string;
  thanks: string;
  rewards: RewardKind[]; // weighted pool (repeat to weight)
  relic?: { name: string; effect: string; value: number };
  title?: string;
}

export const TRAVELLERS: TravellerDef[] = [
  { key: 'odile', name: 'Odile', epithet: 'the Cartographer', icon: 'book', color: '#e0b46a', greeting: 'Every map has a blank corner. Help me fill one?',
    thanks: 'There. Now neither of us will get lost.', rewards: ['relic', 'title', 'crate'], relic: { name: "Odile's Weathered Map", effect: 'freeAdv', value: 1 }, title: 'Pathfinder' },
  { key: 'fennick', name: 'Brother Fennick', epithet: 'of the Quiet Road', icon: 'pray', color: '#c9b7ff', greeting: 'Small kindnesses, done daily, become a pilgrimage.',
    thanks: 'Walk well, friend. You already do.', rewards: ['relic', 'title'], relic: { name: "Fennick's Prayer Beads", effect: 'allExp', value: 3 }, title: 'Blessed of the Road' },
  { key: 'mags', name: 'Mags Tallow', epithet: 'the Candlemaker', icon: 'flame', color: '#ffb36a', greeting: 'My wicks need good tallow and better company.',
    thanks: 'Take a light for the long nights.', rewards: ['relic', 'gear', 'crate'], relic: { name: 'Everlasting Taper', effect: 'crateAll', value: 3 } },
  { key: 'knight', name: 'The Quiet Knight', epithet: 'sworn to no one', icon: 'shield', color: '#9fb8e0', greeting: '...', thanks: 'A nod. Then a gift, set carefully at your feet.',
    rewards: ['gear', 'gear', 'title'], title: 'Sworn Companion' },
  { key: 'pimpell', name: 'Pim and Pell', epithet: 'twin peddlers', icon: 'bag', color: '#86d69c', greeting: '"Trade?" "Trade!" "We have a box." "A very good box."',
    thanks: '"Told you." "You did not." "Enjoy the box!"', rewards: ['crate', 'crate', 'gear'] },
  { key: 'auren', name: 'Sister Auren', epithet: 'the crystal pilgrim', icon: 'crystal', color: '#9fe0ff', greeting: 'The crystal hums near people who keep their promises.',
    thanks: 'Keep this shard. It remembers kindness.', rewards: ['relic', 'crate'], relic: { name: 'Shard of Auren', effect: 'allExp', value: 2 } },
  { key: 'haskel', name: 'Haskel Brine', epithet: 'the fisherman', icon: 'wave', color: '#6fb8e8', greeting: 'Tides wait for no one. Neither does supper.',
    thanks: 'Something the sea gave me. Now it is yours.', rewards: ['gear', 'crate'] },
  { key: 'wynn', name: 'Old Wynn', epithet: 'the storyteller', icon: 'scroll', color: '#e6d3a0', greeting: 'Sit. A story costs only a little help.',
    thanks: 'And that, friend, is how this one ends.', rewards: ['relic', 'title'], relic: { name: "Wynn's Tale-Book", effect: 'crowns', value: 10 }, title: 'Teller of Tall Tales' },
  { key: 'corvin', name: 'Corvin', epithet: 'the collector', icon: 'gem', color: '#cdb8ff', greeting: 'I collect rare things. Today, I collect favors.',
    thanks: 'A fair trade. Rarer than you think.', rewards: ['crate', 'gear'] },
  { key: 'isolde', name: 'Lady Isolde Vane', epithet: 'of House Vane', icon: 'star', color: '#ffd7f0', greeting: 'My household runs on order. Prove you understand it.',
    thanks: 'House Vane remembers its friends.', rewards: ['title', 'gear'], title: 'Friend of House Vane' },
  { key: 'tamsin', name: 'Tamsin Reed', epithet: 'the bard', icon: 'music', color: '#ffb3c8', greeting: 'I need verses for a song about an ordinary hero. Like you.',
    thanks: 'The song is done. Your name is in it.', rewards: ['relic', 'title'], relic: { name: "Tamsin's Lute String", effect: 'crateAll', value: 2 }, title: 'Hero of a Small Song' },
  { key: 'gorm', name: 'Gorm', epithet: 'the wandering smith', icon: 'hammer', color: '#c8a070', greeting: 'Bring me what I need, and I will make you something worth keeping.',
    thanks: 'Forged with care. Use it well.', rewards: ['gear', 'gear'] },
];
export const travellerDef = (key: string) => TRAVELLERS.find((t) => t.key === key)!;

export interface Visit {
  id: string;
  key: string;
  arrived: string;
  leaves: string; // last day in town
  favors: Partial<Record<Group, number>>;
  materials: Record<string, number>;
  reward: { kind: RewardKind; crowns: number };
  done?: boolean;
}

export interface TravellerState { present: Visit[]; nextArrival: string; given: string[] }

export const RELIC_EFFECT_TEXT: Record<string, (v: number) => string> = {
  freeAdv: (v) => `+${v} free adventure each day`,
  allExp: (v) => `+${v}% EXP for every job`,
  crateAll: (v) => `+${v}% crate chance on all duties`,
  crowns: (v) => `+${v}% Crowns from crates`,
};

function makeVisit(s: GameState, def: TravellerDef, day: string, r: Rng): Visit {
  const band = Math.max(...unlockedBands(s));
  const groups = [...new Set(s.jobs.map((j) => j.group))] as Group[];
  const favors: Partial<Record<Group, number>> = {};
  const nFav = groups.length > 1 && r.chance(0.5) ? 2 : 1;
  for (let i = 0; i < nFav; i++) {
    const g = r.pick(groups.filter((x) => !favors[x]));
    favors[g] = r.int(4, 8) + (nFav === 1 ? 2 : 0);
  }
  const pool = MATERIALS.filter((m) => m.band === band && m.rarity <= 1);
  const materials: Record<string, number> = {};
  const nMat = r.chance(0.5) ? 2 : 1;
  for (let i = 0; i < nMat; i++) {
    const m = r.pick(pool.filter((x) => !materials[x.key]));
    materials[m.key] = m.rarity === 1 ? r.int(1, 3) : r.int(3, 6);
  }
  const available = def.rewards.filter((k) =>
    (k !== 'relic' || (def.relic && !(s.travellers?.given ?? []).includes(def.relic.name))) &&
    (k !== 'title' || (def.title && !s.titles.includes(def.title))));
  const kind: RewardKind = available.length ? r.pick(available) : 'crate';
  return {
    id: uid(), key: def.key, arrived: day, leaves: addDays(day, r.int(2, 5) - 1),
    favors, materials, reward: { kind, crowns: 80 * band + r.int(0, 40) },
  };
}

const log = (s: GameState, text: string) => s.journal.unshift({ at: Date.now(), kind: 'traveller', text });

/** Called at each day roll: departures, then maybe an arrival. Deterministic per hero and day. */
export function updateTravellers(s: GameState, day: string) {
  const t = (s.travellers ??= { present: [], nextArrival: day, given: [] });
  for (const v of t.present) {
    if (!v.done && v.leaves < day) log(s, `${travellerDef(v.key).name} moved on.`);
  }
  t.present = t.present.filter((v) => v.leaves >= day && !v.done);
  if (day >= t.nextArrival && t.present.length < 2 && s.jobs.length) {
    let h = s.createdAt >>> 0;
    for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
    const r = rng(h);
    const choices = TRAVELLERS.filter((d) => !t.present.some((v) => v.key === d.key));
    const def = r.pick(choices);
    const v = makeVisit(s, def, day, r);
    t.present.push(v);
    t.nextArrival = addDays(day, r.int(3, 6));
    log(s, `${def.name} ${def.epithet} has arrived in town.`);
  }
  return t;
}

export function canFulfil(s: GameState, v: Visit) {
  return Object.entries(v.favors).every(([g, n]) => s.hero.favors[g as Group] >= (n ?? 0)) &&
    Object.entries(v.materials).every(([k, n]) => (s.materials[k] ?? 0) >= n);
}

export function daysLeft(v: Visit, today: string) {
  return Math.max(0, daysBetween(today, v.leaves) + 1);
}

/** Hand over what they asked for and collect the reward. Gear rewards go to the chosen job. */
export function fulfil(s: GameState, visitId: string, jobIdForGear?: string): { text: string; item?: Item; relic?: Relic } | string {
  const t = s.travellers;
  const v = t?.present.find((x) => x.id === visitId);
  if (!t || !v || v.done) return 'They have already gone.';
  if (!canFulfil(s, v)) return 'You do not have everything yet.';
  const def = travellerDef(v.key);
  for (const [g, n] of Object.entries(v.favors)) s.hero.favors[g as Group] -= n ?? 0;
  for (const [k, n] of Object.entries(v.materials)) {
    s.materials[k] -= n;
    if (!s.materials[k]) delete s.materials[k];
  }
  s.hero.crowns += v.reward.crowns;
  v.done = true;
  const r = rng(newSeed());
  let text = `${def.name} rewards you with ${v.reward.crowns} Crowns`;
  let item: Item | undefined;
  let relic: Relic | undefined;
  if (v.reward.kind === 'relic' && def.relic && !t.given.includes(def.relic.name)) {
    relic = { id: uid(), jobId: '', milestone: 0, name: def.relic.name, effect: def.relic.effect, value: def.relic.value };
    s.relics.push(relic);
    t.given.push(def.relic.name);
    const free = s.relicSlots.indexOf(null);
    if (free >= 0) s.relicSlots[free] = relic.id;
    text += ` and the Relic ${relic.name}`;
  } else if (v.reward.kind === 'title' && def.title) {
    if (!s.titles.includes(def.title)) s.titles.push(def.title);
    text += ` and the title "${def.title}"`;
  } else if (v.reward.kind === 'gear') {
    const job = jobById(s, jobIdForGear ?? '') ?? s.jobs[0];
    const lv = jobLevel(job.exp).level;
    const tier = tierForLevel(lv);
    item = generateItem(r, job, TIER_LEVELS[tier - 1], r.chance(0.15) ? 4 : 3, undefined, tier);
    s.items.push(item);
    text += ` and ${item.name} for ${job.name}`;
  } else {
    s.crates.push({ id: uid(), tier: 4, jobId: s.jobs[0].id, source: `Gift from ${def.name}`, seed: newSeed(), at: Date.now() });
    text += ' and a Legendary crate';
  }
  log(s, `${text}.`);
  return { text, item, relic };
}

export const rewardLabel = (v: Visit) => {
  const def = travellerDef(v.key);
  switch (v.reward.kind) {
    case 'relic': return `Relic: ${def.relic?.name} (${RELIC_EFFECT_TEXT[def.relic!.effect](def.relic!.value)})`;
    case 'title': return `Title: "${def.title}"`;
    case 'gear': return 'Epic gear (sometimes Legendary) for a job you choose';
    default: return 'A Legendary crate';
  }
};

export const groupName = (g: string) => GROUPS[g as Group].name;
