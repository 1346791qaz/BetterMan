import { useState } from 'react';
import { fx } from '../fx/fx';
import { addDays, daysBetween } from '../game/core';
import { today } from '../game/engine';
import { cancelLeave, LEAVE_AHEAD, LEAVE_CAP, LEAVE_PER_MONTH, leaveBlock, onLeave, takeLeave } from '../game/leave';
import type { GameState } from '../game/types';
import { act } from '../store';
import { Icon } from './Icon';
import { GhostButton, GoldButton, Sheet } from './kit';

const nice = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** Book or give back leave days. */
export function LeaveSheet({ s, onClose }: { s: GameState; onClose: () => void }) {
  const t = today(s);
  const bank = s.leave?.bank ?? LEAVE_PER_MONTH;
  const [from, setFrom] = useState(addDays(t, 1));
  const [to, setTo] = useState(addDays(t, 1));
  const [msg, setMsg] = useState('');
  const range: string[] = [];
  if (to >= from) for (let d = from; d <= to && range.length < 31; d = addDays(d, 1)) range.push(d);
  const free = range.filter((d) => !onLeave(s, d));
  const booked = (s.leave?.days ?? []).filter((d) => d >= addDays(t, -1));
  const take = (days: string[]) => {
    fx.ward();
    const got = act((g) => takeLeave(g, days)) ?? [];
    setMsg(got.length ? `On leave: ${got.map(nice).join(', ')}` : 'No days taken.');
  };
  const quick = (label: string, day: string) => {
    const why = leaveBlock(s, day);
    return (
      <GhostButton style={{ flex: 1, padding: '8px 6px', fontSize: 13 }} onClick={() => (why ? setMsg(`${label}: ${why}.`) : take([day]))}>
        {onLeave(s, day) ? `${label} ✓` : label}
      </GhostButton>
    );
  };
  return (
    <Sheet title="Leave" onClose={onClose}>
      <p className="small muted" style={{ margin: 0 }}>
        For days you can't keep up, like a conference or a camping trip. On leave nothing breaks: no Chain breaks, no Ward is spent, and your Orders streak holds. Leave days are left out of the week's Boon. Anything you still do pays and grows its Chain.
      </p>
      <div className="panel row" style={{ gap: 10, background: 'var(--panel-2)' }}>
        <Icon name="moon" color="#f0d48e" />
        <span className="grow"><b style={{ color: '#f0d48e' }}>{bank}</b> leave day{bank === 1 ? '' : 's'} left</span>
        <span className="small muted">+{LEAVE_PER_MONTH} a month, holds {LEAVE_CAP}</span>
      </div>
      <div className="row" style={{ gap: 8 }}>
        {s.pendingReview?.day === addDays(t, -1) && quick('Yesterday', addDays(t, -1))}
        {quick('Today', t)}
        {quick('Tomorrow', addDays(t, 1))}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="leave-from">From</label>
          <input id="leave-from" type="date" className="input" value={from} min={t} max={addDays(t, LEAVE_AHEAD)} onChange={(e) => { if (e.target.value) { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); } }} />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="leave-to">To</label>
          <input id="leave-to" type="date" className="input" value={to} min={from} max={addDays(t, LEAVE_AHEAD)} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </div>
      </div>
      <GoldButton disabled={!free.length || free.length > bank} onClick={() => take(free)}>
        {!free.length ? 'Already on leave' : free.length > bank ? `Needs ${free.length} days, ${bank} left` : `Take ${free.length} day${free.length === 1 ? '' : 's'} of leave`}
      </GoldButton>
      {msg && <div className="small" style={{ color: '#7ee29a', textAlign: 'center' }}>{msg}</div>}
      {booked.length > 0 && (
        <div className="col" style={{ gap: 6 }}>
          <span className="label">Booked</span>
          {booked.map((d) => (
            <div key={d} className="panel row" style={{ padding: '8px 12px', gap: 10 }}>
              <span className="grow">{nice(d)}{d === t ? ' · today' : d < t ? ' · yesterday' : daysBetween(t, d) === 1 ? ' · tomorrow' : ''}</span>
              {d >= t && <button className="small" style={{ background: 'none', border: 0, color: '#9fb8e0' }} onClick={() => { fx.tap(); act((g) => cancelLeave(g, d)); }} aria-label={`Give back ${nice(d)}`}>Give back</button>}
            </div>
          ))}
        </div>
      )}
      <span className="small muted">Yesterday can be marked only while its review is open. Days today or later can be given back.</span>
    </Sheet>
  );
}

/** Duty Board strip: on leave today, or a way in to book leave. */
export function LeaveStrip({ s, onOpen }: { s: GameState; onOpen: () => void }) {
  const t = today(s);
  const on = onLeave(s, t);
  const next = (s.leave?.days ?? []).find((d) => d > t);
  return (
    <button className="panel row" onClick={() => { fx.tap(); onOpen(); }} aria-label="Leave"
      style={{ padding: '8px 12px', gap: 10, textAlign: 'left', borderColor: on ? 'var(--gold)' : undefined, background: on ? 'linear-gradient(160deg, rgba(70,52,18,.5), rgba(10,24,64,.88))' : undefined }}>
      <Icon name="moon" size={20} color={on ? '#f0d48e' : '#9fb8e0'} />
      <span className="grow small" style={{ color: on ? '#f0d48e' : '#cfe3ff' }}>
        {on ? 'On leave today. Nothing breaks; whatever you do still counts.' : next ? `Leave booked: ${nice(next)}` : 'Time off? Take leave'}
      </span>
      <span className="small muted">{s.leave?.bank ?? LEAVE_PER_MONTH} left</span>
    </button>
  );
}
