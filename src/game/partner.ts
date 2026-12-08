import { addDays, RARITY_NAMES, uid } from './core';
import { canComplete, completeDuty, processDays, today } from './engine';
import { checkOrders } from './habits';
import type { CompletionResult, Duty, Effort, GameState, Rarity } from './types';

/**
 * Partner mode. The partner has a PIN-locked view on the player's phone where they set Honey-Dos and choose the
 * reward. The hero marks one done (final, no undo), which locks in the day and holds the rewards until the
 * partner approves. Approve all pays everything out, priced as of the day it was marked done.
 */

const journal = (s: GameState, kind: string, text: string) => {
  s.journal.unshift({ at: Date.now(), kind, text });
  if (s.journal.length > 300) s.journal.length = 300;
};

export const isPartnerDuty = (d: Duty) => d.from === 'partner' && d.cadence.type === 'honeydo';

export interface PartnerHoneyDo { name: string; jobId: string; due: string; effort: Effort; tier: Rarity; boon?: string }

export function addPartnerHoneyDo(s: GameState, v: PartnerHoneyDo, now = new Date()): Duty {
  const d: Duty = {
    id: uid(), jobId: v.jobId, name: v.name.trim(), cadence: { type: 'honeydo', due: v.due }, effort: v.effort,
    chain: 0, bestChain: 0, archived: false, createdDay: today(s, now), from: 'partner',
    reward: { tier: v.tier, ...(v.boon?.trim() ? { boon: v.boon.trim() } : {}) },
  };
  s.duties.push(d);
  journal(s, 'honey', `${s.partner?.name ?? 'Your partner'} set a Honey-Do: ${d.name}.`);
  return d;
}

export function editPartnerHoneyDo(s: GameState, id: string, v: PartnerHoneyDo) {
  const d = s.duties.find((x) => x.id === id);
  if (!d || !isPartnerDuty(d) || d.done) return;
  d.name = v.name.trim();
  d.jobId = v.jobId;
  d.cadence = { type: 'honeydo', due: v.due };
  d.effort = v.effort;
  d.reward = { tier: v.tier, ...(v.boon?.trim() ? { boon: v.boon.trim() } : {}) };
}

export function removePartnerHoneyDo(s: GameState, id: string) {
  const d = s.duties.find((x) => x.id === id);
  if (d && isPartnerDuty(d) && !d.pending) s.duties = s.duties.filter((x) => x !== d);
}

/** The hero marks a partner Honey-Do done. It counts as done today; rewards wait for approval. */
export function submitHoneyDo(s: GameState, id: string, now = new Date()) {
  processDays(s, now);
  const day = today(s, now);
  const d = s.duties.find((x) => x.id === id);
  if (!d || !isPartnerDuty(d) || !canComplete(d, day)) return false;
  d.pending = { at: now.getTime(), day, ...(d.lastDoneDay ? { prevLastDoneDay: d.lastDoneDay } : {}) };
  d.done = true;
  d.lastDoneDay = day;
  checkOrders(s, day);
  journal(s, 'honey', `Marked ${d.name} done. Waiting for ${s.partner?.name ?? 'your partner'} to approve.`);
  return true;
}

export const pendingHoneyDos = (s: GameState) =>
  s.duties.filter((d) => isPartnerDuty(d) && d.pending).sort((a, b) => a.pending!.at - b.pending!.at);

/** Approve every pending Honey-Do: EXP (counting toward the level gate), the chosen crate, and any Boon. */
export function approveAll(s: GameState, now = new Date()): CompletionResult[] {
  const out: CompletionResult[] = [];
  const items: NonNullable<GameState['partnerResult']>['items'] = [];
  for (const d of pendingHoneyDos(s)) {
    const p = d.pending!;
    d.done = false;
    delete d.pending;
    const r = completeDuty(s, d.id, now, false, { honeyDay: p.day });
    if (!r) { d.done = true; d.pending = p; continue; }
    d.lastDoneDay = p.day; // the day it was really done
    const c = s.completions[s.completions.length - 1];
    if (c?.dutyId === d.id) { c.day = p.day; c.at = p.at; }
    const boon = d.reward?.boon;
    if (boon) {
      s.boons.push({ id: uid(), defId: 'partner', name: `From ${s.partner?.name ?? 'your partner'}: ${boon}`, rarity: d.reward!.tier, at: now.getTime() });
    }
    items.push({ name: d.name, exp: r.exp, tier: d.reward?.tier ?? 0, ...(boon ? { boon } : {}) });
    out.push(r);
  }
  if (items.length) {
    s.partnerResult = { at: now.getTime(), items };
    journal(s, 'honey', `${s.partner?.name ?? 'Your partner'} approved ${items.length} Honey-Do${items.length === 1 ? '' : 's'}.`);
  }
  return out;
}

/** The partner sends one back: it reopens with its original due date. */
export function sendBack(s: GameState, id: string) {
  const d = s.duties.find((x) => x.id === id);
  if (!d || !d.pending) return;
  d.done = false;
  d.lastDoneDay = d.pending.prevLastDoneDay;
  delete d.pending;
  journal(s, 'honey', `${s.partner?.name ?? 'Your partner'} sent back ${d.name}.`);
}

export function setPartner(s: GameState, name: string, pin: { hash: string; salt: string }) {
  s.partner = { name: name.trim(), pinHash: pin.hash, pinSalt: pin.salt };
}

/**
 * Remove the partner. Their Honey-Dos become the player's own (standard Honey-Do rewards); anything pending
 * reopens, so removing the partner never approves anything.
 */
export function removePartner(s: GameState) {
  for (const d of s.duties) {
    if (d.from !== 'partner') continue;
    if (d.pending) { d.done = false; d.lastDoneDay = d.pending.prevLastDoneDay; delete d.pending; }
    delete d.from;
    delete d.reward;
  }
  s.partner = undefined;
}

export const rewardText = (d: Duty) =>
  d.reward ? `${RARITY_NAMES[d.reward.tier]} crate${d.reward.boon ? ` + ${d.reward.boon}` : ''}` : '';

export const defaultDue = (s: GameState) => addDays(today(s), 6);
