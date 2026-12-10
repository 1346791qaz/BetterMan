import { useEffect, useState } from 'react';
import { fx } from '../fx/fx';
import { RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { today } from '../game/engine';
import {
  answerNudge, checkOrders, claimOrder, claimOrderBonus, claimWeek, holdNeed, liveStreak, ORDERS, orderReward, slippingDuty, STREAK_MILESTONES, WEEK_STEPS, weekNow,
} from '../game/habits';
import type { GameState, OrderKey } from '../game/types';
import { useNav } from '../nav';
import { act } from '../store';
import { Icon } from './Icon';
import { GhostButton, GoldButton, Sheet } from './kit';

const pct = (done: number, missed: number) => (done + missed ? Math.round((done / (done + missed)) * 100) : 0);

/** One-line strip on Home: the three orders, the streak, and how the week is going. Tap for details. */
export function OrdersStrip({ s, onOpen }: { s: GameState; onOpen: () => void }) {
  const day = today(s);
  const o = s.orders;
  const streak = liveStreak(s, day);
  const w = weekNow(s, day);
  const ready = ORDERS.some((x) => o?.done.includes(x.key) && !o.claimed.includes(x.key)) || (o?.claimed.length === ORDERS.length && !o.bonusClaimed);
  return (
    <button className="glass row" onClick={() => { fx.tap(); onOpen(); }} aria-label="Daily Orders"
      style={{ padding: '8px 12px', borderRadius: 14, marginBottom: 10, gap: 10, textAlign: 'left', borderColor: ready ? 'var(--gold)' : undefined }}>
      <span className="row" style={{ gap: 5 }}>
        {ORDERS.map((x) => {
          const done = o?.done.includes(x.key);
          return <span key={x.key} style={{ width: 11, height: 11, borderRadius: 6, border: '1.5px solid #f0d48e', background: done ? '#f0d48e' : 'transparent' }} />;
        })}
      </span>
      <span className="grow" style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.06em', whiteSpace: 'nowrap' }}>
        {ready ? 'REWARD READY' : 'ORDERS'}
      </span>
      <span className="small" style={{ color: '#f0d48e' }}>{streak > 0 ? `${streak}-day streak` : 'No streak'}</span>
      <span className="small" style={{ color: '#cfe3ff' }}>Week {w.done + w.missed ? `${pct(w.done, w.missed)}%` : '–'}</span>
    </button>
  );
}

export function OrdersSheet({ s, onClose }: { s: GameState; onClose: () => void }) {
  const day = today(s);
  const o = s.orders;
  const streak = liveStreak(s, day);
  const hold = holdNeed(s, day);
  const w = weekNow(s, day);
  const [got, setGot] = useState<string[]>([]);
  useEffect(() => { act((g) => checkOrders(g, today(g))); }, []); // re-check on open so a met order is always claimable
  const claim = (k: OrderKey) => { fx.milestone(); setGot(act((g) => claimOrder(g, k)) ?? []); };
  const bonus = () => { fx.milestone(); const r = act((g) => claimOrderBonus(g)); setGot(r ? [r] : []); };
  const allClaimed = o?.claimed.length === ORDERS.length;
  const next = STREAK_MILESTONES.find(([n]) => n > streak);
  const total = w.done + w.missed;
  return (
    <Sheet title="Daily Orders" onClose={onClose}>
      <p className="small muted" style={{ margin: 0 }}>
        Report in and Hold the line every day to grow your streak. Rewards rise with it for 10 days. A Ward covers a missed day once the streak is 2+.
      </p>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span style={{ fontSize: 15 }}><b style={{ color: '#f0d48e' }}>{streak}</b>-day streak{o && o.best > streak ? <span className="muted"> · best {o.best}</span> : null}</span>
        {next && <span className="small muted">{next[0]} days: {RARITY_NAMES[next[1]]} crate</span>}
      </div>
      <div className="col" style={{ gap: 8 }}>
        {ORDERS.map((x) => {
          const done = !!o?.done.includes(x.key);
          const claimed = !!o?.claimed.includes(x.key);
          const r = orderReward(s, x.key);
          const pay = [`${r.crowns} Crowns`, 'ward' in r ? 'Ward charge' : '', 'gather' in r ? 'Gathering Token' : ''].filter(Boolean).join(' · ');
          return (
            <div key={x.key} className="panel row" style={{ padding: '10px 12px', gap: 10, borderColor: done && !claimed ? 'var(--gold)' : undefined }}>
              <Icon name={done ? 'check' : x.icon} color={done ? '#7ee29a' : '#f0d48e'} />
              <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>{x.name}</span>
                <span className="small" style={{ color: '#cfe3ff' }}>
                  {x.key === 'hold' && !done ? `${hold.done} of ${hold.need} done. ` : ''}{x.text}
                </span>
                <span className="small muted">{pay}</span>
              </div>
              {claimed ? <span className="small muted">Claimed</span>
                : done ? <GoldButton onClick={() => claim(x.key)} style={{ padding: '8px 12px', fontSize: 13 }}>Claim</GoldButton>
                  : null}
            </div>
          );
        })}
      </div>
      {allClaimed && !o?.bonusClaimed && <GoldButton onClick={bonus}>All three done: claim a crate</GoldButton>}
      {got.length > 0 && <div className="small" style={{ color: '#7ee29a', textAlign: 'center' }}>{got.join(' · ')}</div>}

      <div className="panel col" style={{ gap: 8, background: 'var(--panel-2)' }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="label">This week's Boon</span>
          <span className="small">{w.done} of {total} on time</span>
        </div>
        <div className="row" style={{ gap: 4 }}>
          {WEEK_STEPS.map((p, i) => {
            const on = w.tier >= i;
            return (
              <div key={i} className="col" style={{ flex: 1, gap: 3, alignItems: 'center' }}>
                <div style={{ height: 6, width: '100%', borderRadius: 3, background: on ? RARITY_COLORS[i] : 'rgba(255,255,255,.12)' }} />
                <span style={{ fontSize: 10, color: on ? RARITY_COLORS[i] : '#8fa6cc' }}>{i === 4 ? 'Perfect' : `${Math.round(p * 100)}%`}</span>
              </div>
            );
          })}
        </div>
        <span className="small muted">Skips count as misses. The week closes on Sunday night and you pick a Boon up to the rarity earned.</span>
      </div>
    </Sheet>
  );
}

/** Home card: a closed week waiting for its Boon pick. */
export function WeekCard({ s, onOpen }: { s: GameState; onOpen: () => void }) {
  const r = s.weekResult!;
  const total = r.done + r.missed;
  return (
    <button className="glass row" onClick={() => { fx.tap(); onOpen(); }} style={{ padding: '12px 14px', borderRadius: 16, marginBottom: 14, textAlign: 'left', borderColor: r.tier >= 0 ? RARITY_COLORS[r.tier] : undefined }}>
      <Icon name="gift" color={r.tier >= 0 ? RARITY_COLORS[r.tier] : '#cfe3ff'} />
      <div className="grow col" style={{ gap: 2 }}>
        <span style={{ fontSize: 15, fontWeight: 500 }}>{r.tier >= 0 ? `Your week earned a ${RARITY_NAMES[r.tier]} Boon` : 'Last week closed'}</span>
        <span className="small" style={{ color: '#cfe3ff' }}>{r.done} of {total} on time ({pct(r.done, r.missed)}%). Tap to {r.tier >= 0 ? 'choose' : 'see it'}.</span>
      </div>
    </button>
  );
}

export function WeekSheet({ s, onClose }: { s: GameState; onClose: () => void }) {
  const r = s.weekResult;
  if (!r) return null;
  const total = r.done + r.missed;
  const options = s.boonDefs.filter((d) => d.rarity <= r.tier).sort((a, b) => b.rarity - a.rarity);
  const take = (id?: string) => { fx.milestone(); act((g) => { claimWeek(g, id); }); onClose(); };
  return (
    <Sheet title="The week's reckoning" onClose={onClose}>
      <p style={{ margin: 0, fontSize: 15 }}>{r.done} of {total} duties on time: <b>{pct(r.done, r.missed)}%</b>.</p>
      {r.tier < 0 ? (
        <>
          <p className="small muted" style={{ margin: 0 }}>
            {total < 3 ? 'Too few duties were due to earn a Boon.' : 'A Boon needs 70% on time. If a duty keeps slipping, its schedule may be asking too much.'}
          </p>
          <GhostButton onClick={() => take()}>Close the week</GhostButton>
        </>
      ) : (
        <>
          <p className="small muted" style={{ margin: 0 }}>Choose one Boon, {RARITY_NAMES[r.tier]} or below.</p>
          <div className="col" style={{ gap: 8 }}>
            {options.map((d) => (
              <button key={d.id} className="panel row" onClick={() => take(d.id)} style={{ padding: '10px 12px', gap: 10, textAlign: 'left', borderColor: RARITY_COLORS[d.rarity] }}>
                <Icon name="gift" color={RARITY_COLORS[d.rarity]} />
                <span className="grow" style={{ fontSize: 15 }}>{d.name}</span>
                <span className="small" style={{ color: RARITY_COLORS[d.rarity] }}>{RARITY_NAMES[d.rarity]}</span>
              </button>
            ))}
          </div>
          {options.length === 0 && <GoldButton onClick={() => take()}>No Boons that rare yet: take Crowns</GoldButton>}
        </>
      )}
    </Sheet>
  );
}

/** Home card: a duty that keeps slipping. Adjust opens its settings with the schedule highlighted. */
export function NudgeCard({ s }: { s: GameState }) {
  const nav = useNav();
  const day = today(s);
  const d = slippingDuty(s, day);
  if (!d) return null;
  const answer = () => act((g) => answerNudge(g, d.id, day));
  return (
    <div className="glass col" style={{ padding: '12px 14px', borderRadius: 16, marginBottom: 14, gap: 10, borderColor: '#f0b64a' }}>
      <div className="row" style={{ gap: 10 }}>
        <Icon name="scroll" color="#f0b64a" />
        <div className="grow col" style={{ gap: 2 }}>
          <span style={{ fontSize: 15, fontWeight: 500 }}>{d.name} has slipped {d.slipCount} times in two weeks</span>
          <span className="small" style={{ color: '#cfe3ff' }}>Is the schedule more than you need?</span>
        </div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <GoldButton style={{ flex: 1, padding: '8px 12px', fontSize: 13 }} onClick={() => { fx.tap(); answer(); nav.push({ name: 'dutyForm', id: d.id, focus: 'schedule' }); }}>Adjust schedule</GoldButton>
        <GhostButton style={{ flex: 1, padding: '8px 12px', fontSize: 13 }} onClick={() => { fx.tap(); answer(); }}>It's right</GhostButton>
      </div>
    </div>
  );
}
