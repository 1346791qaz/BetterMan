export type Group = 'hearth' | 'upkeep' | 'craft';
export type Effort = 'quick' | 'standard' | 'heavy';
export type Rarity = 0 | 1 | 2 | 3 | 4; // common, uncommon, rare, epic, legendary
export type Slot =
  | 'main' | 'off' | 'head' | 'body' | 'hands' | 'legs' | 'feet'
  | 'ears' | 'neck' | 'wrist' | 'ring1' | 'ring2';

export interface Job {
  id: string;
  name: string;
  group: Group;
  icon: string;
  theme: string;
  exp: number;
  createdAt: number;
  skills?: string[]; // chosen active skills for adventures (loadout)
  rewardedLevel?: number; // highest level whose level-up rewards were paid
  gate?: number; // duties done since reaching the current level (a level needs LEVEL_GATE of them)
  bank?: number; // EXP earned but held until enough duties open the next level
}

export type When = 'morning' | 'midday' | 'evening';

export type Cadence =
  | { type: 'daily'; weekdays: number[] } // 0 = Monday ... 6 = Sunday
  | { type: 'weekly'; perWeek: number }
  | { type: 'every'; n: number; nextDue: string }
  | { type: 'honeydo'; due: string };

export interface Duty {
  id: string;
  jobId: string;
  name: string;
  cadence: Cadence;
  effort: Effort;
  chain: number;
  bestChain: number;
  archived: boolean;
  done?: boolean; // honey-do finished
  createdDay: string;
  lastDoneDay?: string;
  lastWardDay?: string;
  skippedDays?: string[];
  prevNextDue?: string; // every-N: due date before the last completion or skip, for undo and today's count
  bonusDay?: string; // day of the last bonus (off-schedule) completion
  prevLastDoneDay?: string; // lastDoneDay before that bonus
  weekKey?: string;
  weekCount?: number;
  slips?: string[]; // days this duty was skipped or missed (last 3 weeks), for the slipping-duty nudge
  nudgeDay?: string; // last day the player answered the nudge; quiet for 14 days after
  when?: When; // part of the day it belongs to; missing = Anytime
  order?: number; // manual rank on the duty board (lower first); missing = after every ranked duty
  from?: 'partner'; // a Honey-Do set by the partner: only they edit it and approve it
  reward?: { tier: Rarity; boon?: string }; // partner Honey-Do: the crate they chose and an optional real-world reward
  pending?: { at: number; day: string; prevLastDoneDay?: string }; // marked done, waiting for the partner's approval
}

export interface TraitRoll { key: string; value: number }

export interface Item {
  id: string;
  jobId: string;
  slot: Slot;
  tier: number; // 1..10
  rarity: Rarity;
  ilvl: number;
  name: string;
  stats: Record<string, number>;
  traits: TraitRoll[];
  kind?: string; // catalog type id (see catalog.ts); missing = the theme's signature piece
  el?: import('../adventure/elements').Element; // weapon: attacks take this element; other gear: resists it
  obtainedAt: number;
  dur?: number; // durability; missing = full
  maxDur?: number; // shrinks with each crack; missing = DUR_MAX
  cracks?: number;
  repairs?: number; // repair attempts so far (raises crack odds)
}

export interface Crate {
  id: string;
  tier: Rarity;
  jobId: string;
  source: string;
  seed: number;
  at: number;
}

export interface BoonDef {
  id: string;
  name: string;
  rarity: Rarity;
  cooldownDays: number;
  lastDroppedDay?: string;
}

export interface BoonHeld { id: string; defId: string; name: string; rarity: Rarity; at: number }

export interface Relic { id: string; jobId: string; milestone: number; name: string; effect: string; value: number }

export interface JournalEntry { at: number; kind: string; text: string }

export interface Buff { key: string; remaining: number }

export interface Settings {
  dayResetHour: number;
  sound: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  autoWard: boolean;
  reminders?: Reminder[];
  remindersQuiet?: boolean; // skip a reminder when nothing is due
}

export interface Reminder { id: string; time: string; on: boolean }

export interface Daily {
  day: string;
  completions: number;
  gatherEarned: number;
  advEarned: number;
  clearAwarded: boolean;
  firstDutyBonus: boolean;
  freeAdv: number;
}

export interface AwayReport { day: string; saved: string[]; broken: string[]; wardsUsed: number }

export interface GameState {
  version: 1;
  createdAt: number;
  hero: {
    name: string;
    title: string;
    portrait?: string;
    crowns: number;
    wards: number;
    wardProgress: number;
    tokens: { adv: number; gather: number };
    favors: Record<Group, number>;
  };
  jobs: Job[];
  duties: Duty[];
  completions: { dutyId: string; jobId: string; day: string; at: number; exp: number; bonus?: boolean }[];
  items: Item[];
  equipped: Record<string, Partial<Record<Slot, string>>>; // jobId -> slot -> itemId
  crates: Crate[];
  boonDefs: BoonDef[];
  boons: BoonHeld[];
  consumables: Record<string, number>;
  materials: Record<string, number>;
  titles: string[];
  relics: Relic[];
  relicSlots: (string | null)[];
  buffs: Buff[];
  journal: JournalEntry[];
  settings: Settings;
  lastProcessedDay: string;
  daily: Daily;
  pity: number;
  seq: number;
  awayReport?: AwayReport;
  /** Yesterday's misses, held open until the review is finished so a forgotten check-in can be logged. */
  pendingReview?: { day: string; dutyIds: string[] };
  adventure?: { cleared: string[]; subCleared?: string[]; runs: number; wins: number; lastParty?: string[] };
  gathering?: { // a gather in progress
    zone: string; swings: number; found: Record<string, number>;
    kind?: 'mine' | 'harvest'; charm?: 'prospectorCharm' | 'divinerCharm';
    nodes?: (0 | 1 | 2 | 3)[]; looks?: number[]; picked?: number; // this round's nodes (hidden quality) and the pick
  };
  bazaar?: { day: string; stall: StallItem[]; bought: string[] };
  travellers?: import('./travellers').TravellerState;
  tutorial?: { steps: string[]; tips: string[]; finished?: boolean; finishSeen?: boolean };
  /** On-time duties vs misses (skips count as misses), by week (Monday key). Closed weeks become weekResult. */
  levelCurve?: number; // 2 = current stepped curve (300-EXP first band); older saves migrate once
  weeks?: Record<string, { done: number; missed: number }>;
  /** A finished week waiting for its Boon pick. tier: best Boon rarity earned, -1 = none. */
  weekResult?: { key: string; done: number; missed: number; tier: number };
  /** Daily Orders: today's progress and the check-in streak. */
  orders?: Orders;
  /** Leave days taken (recent and booked), days available, and the last month leave was granted. */
  leave?: { days: string[]; bank: number; month: string };
  /** The player's partner: a PIN-locked view on this phone for setting and approving Honey-Dos. */
  partner?: { name: string; pinHash: string; pinSalt: string };
  /** The last batch the partner approved, shown once on Home. */
  partnerResult?: { at: number; items: { name: string; exp: number; tier: Rarity; boon?: string }[] };
}

export type OrderKey = 'checkin' | 'hold' | 'venture';
export interface Orders {
  day: string;
  done: OrderKey[];
  claimed: OrderKey[];
  bonusClaimed?: boolean;
  streak: number;
  best: number;
  streakDay?: string; // last day that counted toward the streak (or was held by a Ward)
  lost?: { streak: number; streakDay: string }; // the streak that just ended, in case leave covers the gap after all
}

export interface CompletionResult {
  dutyName: string;
  jobId: string;
  base: number;
  lines: { label: string; value: string; tone?: string }[];
  exp: number;
  chain: number;
  levelBefore: number;
  honeyNote?: string;
  levelAfter: number;
  expBefore: number;
  expAfter: number;
  heroLevelBefore: number;
  heroLevelAfter: number;
  crates: Crate[];
  relics: Relic[];
  side: string[];
  wardGained: boolean;
  dailyClear: boolean;
  banked: number; // EXP waiting in the job's bank after this duty
  gateLeft: number; // duties still needed before the next level can be reached (0 = open)
}

export interface LootDrop {
  kind: 'crowns' | 'gear' | 'consumable' | 'tokens' | 'boon' | 'title' | 'ward' | 'material';
  rarity: Rarity;
  name: string;
  detail: string;
  icon: string;
  ref?: string;
}

export interface StallItem {
  id: string;
  kind: 'gear' | 'consumable' | 'material' | 'title';
  price: number;
  item?: Item;
  key?: string;
  qty?: number;
  title?: string;
}
