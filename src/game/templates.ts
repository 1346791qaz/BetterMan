import { addDays } from './core';
import type { Cadence, Effort, Group } from './types';

/**
 * "Pick your life" starter templates for onboarding. Each bundles jobs and a few ready-made duties so a
 * new hero starts with something real to do. Picking several merges them (same job name = one job).
 */
export interface TemplateDuty { name: string; effort: Effort; cadence: TemplateCadence }
export type TemplateCadence =
  | { type: 'daily'; weekdays: number[] } // 0 = Monday
  | { type: 'weekly'; perWeek: number }
  | { type: 'every'; n: number };
export interface TemplateJob { name: string; group: Group; icon: string; theme: string; duties: TemplateDuty[] }
export interface LifeTemplate { key: string; name: string; blurb: string; icon: string; jobs: TemplateJob[] }

const ALL = [0, 1, 2, 3, 4, 5, 6];
const daily = (name: string, effort: Effort = 'quick', weekdays = ALL): TemplateDuty => ({ name, effort, cadence: { type: 'daily', weekdays } });
const weekly = (name: string, perWeek: number, effort: Effort = 'standard'): TemplateDuty => ({ name, effort, cadence: { type: 'weekly', perWeek } });
const every = (name: string, n: number, effort: Effort = 'standard'): TemplateDuty => ({ name, effort, cadence: { type: 'every', n } });

const HUSBAND = { name: 'Husband', group: 'hearth', icon: 'rings', theme: 'vowkeeper' } as const;
const FATHER = { name: 'Father', group: 'hearth', icon: 'shieldChild', theme: 'guardian' } as const;
const JANITOR = { name: 'Janitor', group: 'upkeep', icon: 'broom', theme: 'purifier' } as const;
const HYGIENIST = { name: 'Hygienist', group: 'upkeep', icon: 'drop', theme: 'wellspring' } as const;

export const TEMPLATES: LifeTemplate[] = [
  {
    key: 'family', name: 'Family Man', icon: 'users', blurb: 'Partner and kids. Show up for the people at home.',
    jobs: [
      { ...HUSBAND, duties: [daily('Check in with your partner'), weekly('Date night', 1, 'heavy'), weekly('Plan the week together', 1, 'quick')] },
      { ...FATHER, duties: [daily('Read with the kids'), weekly('One-on-one time with a kid', 2), daily('Help with homework', 'quick', [0, 1, 2, 3])] },
    ],
  },
  {
    key: 'newdad', name: 'New Dad', icon: 'shieldChild', blurb: 'Little one at home. Survive, support, bond.',
    jobs: [
      { ...FATHER, duties: [daily('Take a night or morning shift', 'standard'), daily('Play or tummy time'), weekly('Give your partner a few hours off', 2)] },
      { ...HUSBAND, duties: [daily('Tell your partner they are doing great')] },
      { ...HYGIENIST, duties: [daily('Shower and get dressed'), daily('Eat a real meal')] },
    ],
  },
  {
    key: 'homeowner', name: 'Homeowner', icon: 'home', blurb: 'Keep the house clean, fixed and the yard sharp.',
    jobs: [
      { ...JANITOR, duties: [daily('Dishes'), weekly('Laundry', 2), every('Clean the bathroom', 7), every('Vacuum the house', 7), weekly('Take out the trash', 1, 'quick')] },
      { name: 'Carpenter', group: 'craft', icon: 'hammer', theme: 'woodwright', duties: [weekly('Knock out a fix-it task', 1)] },
      { name: 'Gardener', group: 'craft', icon: 'sprout', theme: 'verdant', duties: [every('Mow the lawn', 7, 'heavy'), every('Water the plants', 3, 'quick')] },
    ],
  },
  {
    key: 'iron', name: 'Iron Body', icon: 'dumbbell', blurb: 'Train, move, sleep. Build the body that carries you.',
    jobs: [
      { name: 'Athlete', group: 'upkeep', icon: 'dumbbell', theme: 'pilgrim', duties: [daily('Workout', 'standard', [0, 2, 4]), daily('Walk or 8k steps'), daily('Stretch for 10 minutes')] },
      { ...HYGIENIST, duties: [daily('Floss'), daily('Lights out on time'), daily('Drink your water')] },
    ],
  },
  {
    key: 'solo', name: 'Own Place', icon: 'pan', blurb: 'Living solo or with roommates. Run your life like a pro.',
    jobs: [
      { ...JANITOR, duties: [daily('Dishes'), weekly('Laundry', 1), every('Clean the bathroom', 14)] },
      { name: 'Chef', group: 'craft', icon: 'pan', theme: 'ember', duties: [weekly('Cook at home', 3), weekly('Meal prep', 1, 'heavy')] },
      { name: 'Steward', group: 'craft', icon: 'money', theme: 'steward', duties: [weekly('Check your budget', 1, 'quick'), every('Pay the bills', 30)] },
    ],
  },
  {
    key: 'mind', name: 'Sharp Mind', icon: 'book', blurb: 'Read, learn, reflect. Level up between the ears.',
    jobs: [
      { name: 'Scholar', group: 'craft', icon: 'book', theme: 'scholar', duties: [daily('Read for 20 minutes'), weekly('Practice a skill', 3)] },
      { name: 'Sage', group: 'upkeep', icon: 'pray', theme: 'sage', duties: [daily('Meditate or pray'), weekly('Journal', 3, 'quick')] },
    ],
  },
];

/** Merge picked templates: jobs with the same name combine, duplicate duty names drop out. */
export function mergeTemplates(keys: string[]): TemplateJob[] {
  const out: TemplateJob[] = [];
  for (const t of TEMPLATES.filter((x) => keys.includes(x.key))) {
    for (const j of t.jobs) {
      const have = out.find((x) => x.name === j.name);
      if (!have) out.push({ ...j, duties: [...j.duties] });
      else for (const d of j.duties) if (!have.duties.some((x) => x.name === d.name)) have.duties.push(d);
    }
  }
  return out;
}

/** Turn a template cadence into a real one, starting today. */
export function realCadence(c: TemplateCadence, day: string): Cadence {
  return c.type === 'every' ? { type: 'every', n: c.n, nextDue: addDays(day, c.n - 1) } : c;
}

export function cadenceLabel(c: TemplateCadence): string {
  if (c.type === 'weekly') return `${c.perWeek}× a week`;
  if (c.type === 'every') return c.n === 7 ? 'weekly' : c.n === 14 ? 'every 2 weeks' : c.n === 30 ? 'monthly' : `every ${c.n} days`;
  if (c.weekdays.length === 7) return 'daily';
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return c.weekdays.map((d) => names[d]).join('/');
}
