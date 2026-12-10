import { uid, newSeed } from './core';
import type { GameState } from './types';

/**
 * New-player guidance:
 *  - First Steps: a short guided quest on Home, one step at a time, each paying a few Crowns and the
 *    whole set a Rare crate.
 *  - Tips: a one-time card the first time each screen opens.
 * Saves from before the tutorial existed have no `tutorial` field and are treated as finished.
 */
export interface TutorialState { steps: string[]; tips: string[]; finished?: boolean; finishSeen?: boolean }

export const STEP_REWARD = 50;

export const FIRST_STEPS: { key: string; title: string; text: string; go: string }[] = [
  { key: 'duty', title: 'Finish a real duty', text: 'Do one thing on your list for real, then check it off on the Duty Board.', go: 'duties' },
  { key: 'crate', title: 'Open your welcome crate', text: 'Crates drop from duties. They hold gear, materials and Crowns.', go: 'crates' },
  { key: 'gear', title: 'Check a job\'s gear', text: 'Open any job from the Hero screen to see and equip its gear.', go: 'hero' },
  { key: 'battle', title: 'Go on an adventure', text: 'Your jobs are your party. Take them into Briarhollow.', go: 'adventure' },
  { key: 'workbench', title: 'Visit the Workbench', text: 'Craft gear, brew potions and repair what wears out.', go: 'workbench' },
  { key: 'bazaar', title: 'Meet a traveller', text: 'Travellers visit the Bazaar with requests and rare rewards.', go: 'bazaar' },
];

export const tutorialOf = (s: GameState): TutorialState => s.tutorial ?? { steps: FIRST_STEPS.map((x) => x.key), tips: Object.keys(TIPS), finished: true, finishSeen: true };

export const currentStep = (s: GameState) => {
  const t = tutorialOf(s);
  return t.finished ? undefined : FIRST_STEPS.find((x) => !t.steps.includes(x.key));
};

/** Mark a First Steps step done (no-op if already done or the tutorial is off). Returns true if it just completed. */
export function markStep(s: GameState, key: string): boolean {
  const t = s.tutorial;
  if (!t || t.finished || t.steps.includes(key)) return false;
  t.steps.push(key);
  s.hero.crowns += STEP_REWARD;
  const step = FIRST_STEPS.find((x) => x.key === key);
  s.journal.unshift({ at: Date.now(), kind: 'tutorial', text: `First Steps: ${step?.title ?? key}. +${STEP_REWARD} Crowns.` });
  if (FIRST_STEPS.every((x) => t.steps.includes(x.key))) {
    t.finished = true;
    s.crates.push({ id: uid(), tier: 2, jobId: s.jobs[0]?.id ?? '', source: 'First Steps complete', seed: newSeed(), at: Date.now() });
    if (!s.titles.includes('Squire of the House')) s.titles.push('Squire of the House');
    s.journal.unshift({ at: Date.now(), kind: 'tutorial', text: 'First Steps complete! A Rare crate and the title "Squire of the House".' });
  }
  return true;
}

export const tipSeen = (s: GameState, id: string) => tutorialOf(s).tips.includes(id);
export function markTip(s: GameState, id: string) {
  const t = (s.tutorial ??= { steps: FIRST_STEPS.map((x) => x.key), tips: [], finished: true, finishSeen: true });
  if (!t.tips.includes(id)) t.tips.push(id);
}
export function resetTips(s: GameState) {
  const t = (s.tutorial ??= { steps: FIRST_STEPS.map((x) => x.key), tips: [], finished: true, finishSeen: true });
  t.tips = [];
}

export const TIPS: Record<string, { title: string; body: string[] }> = {
  duties: { title: 'The Duty Board', body: [
    'Do the thing for real, then tap the check. Every completion earns EXP for that job.',
    'Doing a duty on schedule grows its Chain: each link adds 10% EXP. Missing a scheduled day breaks the Chain, unless a Ward saves it.',
    'The moon icon skips a day without breaking anything (twice a week). Upkeep duties can also be done extra on rest days for a bonus.',
  ] },
  honey: { title: 'Honey-Do Quests', body: [
    'One-off jobs with a due date: fix the faucet, call the plumber, build the shelf.',
    'They pay 2.5× EXP and always drop a crate. Finish early for a bonus; late still pays, just less.',
  ] },
  crates: { title: 'Crates', body: [
    'Crates drop from duties, level-ups, Chain milestones and adventures. Rarer crates hold better loot.',
    'Inside: gear for a job, Boons (real-world treats), potions and Crowns.',
  ] },
  hero: { title: 'Your Hero', body: [
    'Your hero level is all your jobs combined. Tap a job to see its gear.',
    'Wards (right) save a Chain when you miss a day. You hold up to 3, and one recharges every 7 duties.',
    'Relics (left) are permanent bonuses earned at job levels 10, 20, 30, 40, 50 and from Travellers.',
  ] },
  job: { title: 'Jobs and gear', body: [
    'Each job has its own gear. More slots unlock as the job levels, and a new gear tier arrives every 5 levels.',
    'Gear wears down with use. Broken gear gives nothing until you repair it at the Workbench.',
  ] },
  boons: { title: 'Boons', body: [
    'Boons are real treats you set up yourself: a fancy coffee, an hour of gaming, takeout night.',
    'They drop from crates. Claim one when you take the treat. Each has a cooldown so they stay special.',
  ] },
  inventory: { title: 'Inventory', body: [
    'Potions, materials and spare gear live here. Use a potion to boost your next duties.',
  ] },
  adventure: { title: 'Adventures', body: [
    'Up to four of your jobs form a party. Only real duties level them up, so the game rewards the life work.',
    'You get 3 free runs a day, plus a token for every 3 duties. Each world has 5 areas; a run is 5 random fights and the area boss. Clear an area to open the next.',
    'Jobs learn new skills as they level. Pick which 4 to bring on the job page.',
    'In battle: tap an ability, or switch to Auto. When an enemy warns of a big attack, Guard, Taunt or stun it. Glowing enemies are elites: tougher, with double loot. The flag retreats and keeps half your loot.',
  ] },
  gather: { title: 'Gathering', body: [
    'Spend a Gathering Token to mine or harvest. Each round, pick one of three nodes: what is inside is luck, unless a charm shows you.',
    'Then tap when the ring hits gold for double materials.',
    'Duties earn Gathering Tokens. Materials feed the Workbench and Travellers.',
  ] },
  workbench: { title: 'The Workbench', body: [
    'Each bench belongs to a job group: Hearth forges armor, Craft makes weapons and upgrades, Upkeep brews potions.',
    'Repair restores worn gear, but every repair risks a crack. The third crack shatters it, so plan to replace old favorites.',
  ] },
  bazaar: { title: 'The Bazaar', body: [
    'The stall changes daily. The catalog always has the basics. Sell spare gear and materials for Crowns.',
    'Travellers stop by for a few days with requests. Bring what they ask for to earn Relics, titles and rare gear.',
  ] },
};

export const GLOSSARY: { term: string; text: string }[] = [
  { term: 'Job', text: 'A role in your life (Father, Janitor, Athlete). Each levels separately from its own duties and has its own gear.' },
  { term: 'Hearth, Upkeep, Craft', text: 'Job groups. Hearth (people) tanks in battle, Upkeep (care) heals, Craft (making) deals damage.' },
  { term: 'Duty', text: 'A recurring task: on certain weekdays, a number of times a week, or every N days.' },
  { term: 'Honey-Do', text: 'A one-off quest with a due date. Big EXP and a guaranteed crate.' },
  { term: 'Chain', text: 'Your on-schedule streak for a duty. Each link adds 10% EXP; milestones drop crates.' },
  { term: 'Ward', text: 'Saves a Chain, or your Daily Orders streak, when you miss a day. Auto-Ward guards the streak first. Hold up to 3; recharges every 7 duties.' },
  { term: 'Level gate', text: 'Each level needs 3 duties for that job (bonus completions and Honey-Dos count), so one big duty can never skip a level. Extra EXP is banked and arrives when the gate opens.' },
  { term: 'Daily Orders', text: 'Report in, Hold the line (half of what is due today) and Venture out. Doing the first two each day builds a streak that raises every reward.' },
  { term: 'Skip', text: 'Rest a duty for a day with no reward and no broken Chain. Twice per duty per week.' },
  { term: 'Bonus completion', text: 'Upkeep duties can be done extra on rest days, once a day, for full rewards. The Chain and schedule stay as they are.' },
  { term: 'Crate', text: 'Loot box earned only by doing things. Rarity: Common, Uncommon, Rare, Epic, Legendary.' },
  { term: 'Boon', text: 'A real-world treat you defined. Earned by a strong week (70%+ of duties on time); claim it when you take it.' },
  { term: 'Leave', text: 'Days you can\'t keep up (a trip, a conference). Nothing breaks on leave, and whatever you still do counts. 3 a month, up to 10 saved. Take it on the Duty Board, or for yesterday from the review.' },
  { term: 'Partner', text: 'Your partner\'s PIN-locked view. They set Honey-Dos and choose the reward; when you mark one done, the rewards wait until they approve.' },
  { term: 'Favor', text: 'Earned per job group with each duty. Travellers ask for them.' },
  { term: 'Crowns', text: 'Gold. Spend at the Bazaar and Workbench.' },
  { term: 'Relic', text: 'A permanent bonus. Equip up to 5 on the Hero screen.' },
  { term: 'Durability', text: 'Gear wears with duties and battles. At 0 it is Broken. Repairs can crack it; three cracks shatter it.' },
  { term: 'Adventure / Gathering Token', text: 'Spent to start a battle run or a gathering trip. Earned from duties.' },
  { term: 'Element', text: 'Fire, Water, Earth, Storm, Light or Arcane. Your job theme sets your element; enemies weak to it take 75% more from elemental skills, and resisting enemies take half.' },
  { term: 'Level sync', text: 'Jobs more than 2 levels above an area fight at its cap. Jobs more than 2 levels below its top level cannot enter.' },
  { term: 'Imbue', text: 'Bind an element into gear at the Workbench with shards. Weapons attack with it; armor resists it.' },
  { term: 'Telegraph', text: 'An enemy announcing a big attack one turn early. Guard or Taunt to soften it.' },
];
