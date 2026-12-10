import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { byRank, dueGroups, partOfDay, reorderDuties, WHENS } from '../game/board';
import { fx } from '../fx/fx';
import { daysBetween, deadlineText, dueByDate, everyDueText, fmt, weekday, weekKey } from '../game/core';
import { EFFORTS } from '../game/data';
import { bonuses, canBonus, chainPct, canSkip, completeDuty, dutyStatus, jobById, skipDuty, skipsLeft, today, unskipDuty, type DutyStatus } from '../game/engine';
import type { Duty, GameState, When } from '../game/types';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { isPartnerDuty, pendingHoneyDos, rewardText, submitHoneyDo } from '../game/partner';
import { Icon } from '../ui/Icon';
import { Divider, JobBadge, Screen } from '../ui/kit';
import { Tip } from '../ui/Tutorial';
import { LeaveSheet, LeaveStrip } from '../ui/Leave';
import { honeyPriceDay, weekTarget } from '../game/leave';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function previewExp(s: GameState, d: Duty, day: string) {
  const b = bonuses(s, d.jobId);
  const eff = EFFORTS[d.effort];
  if (d.cadence.type === 'honeydo') {
    const early = daysBetween(honeyPriceDay(s, d.cadence.due, day), d.cadence.due); // overdue days on leave don't count
    const mod = early >= 3 ? 0.25 : early > 0 ? 0.1 : early === 0 ? 0 : Math.max(-0.5, 0.1 * early);
    return Math.round(eff.exp * 2.5 * (1 + mod) * (1 + b.jobExp / 100));
  }
  // A bonus (off-schedule) completion keeps the current Chain instead of extending it.
  const links = canBonus(s, d, day) ? d.chain : d.chain + 1;
  const chain = Math.min(0.1 * links, 1 + b.chainCap / 100);
  const mom = s.buffs.some((x) => x.key === 'momentum') ? 2 : 1;
  return Math.round(eff.exp * (1 + chain) * mom * (1 + b.jobExp / 100));
}

function dueText(s: GameState, d: Duty, day: string, st: DutyStatus, reset: number) {
  const c = d.cadence;
  if (c.type === 'honeydo') {
    if (d.pending) return 'Waiting for approval';
    if (d.done) return 'Complete';
    const n = daysBetween(day, c.due);
    return deadlineText(c.due, day, reset) + (n >= 3 ? ' · early bonus' : '');
  }
  if (c.type === 'weekly') {
    const count = d.weekKey === weekKey(day) ? d.weekCount ?? 0 : 0;
    const target = weekTarget(s, c.perWeek, day);
    return `${count} of ${target} this week${target < c.perWeek ? ' (leave)' : ''}`;
  }
  if (c.type === 'every') {
    if (st === 'skipped') return 'Skipped, Chain held';
    if (st === 'done') return `Done ✓ · Due by ${dueByDate(c.nextDue, reset)}`;
    if (st === 'rest') return `Due by ${dueByDate(c.nextDue, reset)} · done this cycle`;
    if (st === 'overdue') return `${daysBetween(c.nextDue, day)} day${daysBetween(c.nextDue, day) === 1 ? '' : 's'} overdue · was due ${dueByDate(c.nextDue, reset)}`;
    return everyDueText(c.nextDue, day, reset);
  }
  if (st === 'rest') return 'Rest day';
  if (st === 'skipped') return 'Skipped, Chain held';
  if (st === 'done') return 'Done today';
  return deadlineText(day, day, reset);
}

export function Duties({ honey }: { honey?: boolean }) {
  const s = useGame()!;
  const nav = useNav();
  const [mode, setMode] = useState<'duties' | 'honey'>(honey ? 'honey' : 'duties');
  const [filter, setFilter] = useState<string>('all');
  const [arrange, setArrange] = useState(false);
  const [leave, setLeave] = useState(false);
  const day = today(s);
  const list = s.duties.filter((d) => !d.archived && (filter === 'all' || d.jobId === filter));

  const groups: { label: string; items: Duty[]; arrangeable?: boolean }[] = [];
  if (mode === 'duties') {
    const reg = list.filter((d) => d.cadence.type !== 'honeydo');
    const st = (d: Duty) => dutyStatus(d, day);
    const dueNow = reg.filter((d) => st(d) === 'overdue' || st(d) === 'due');
    for (const g of dueGroups(dueNow, s.duties, partOfDay(new Date(), s.settings.dayResetHour))) groups.push({ label: g.label, items: g.items, arrangeable: true });
    const nextDue = (d: Duty) => (d.cadence.type === 'every' ? d.cadence.nextDue : 'z');
    // Manual order first; duties never arranged fall back to the soonest due date.
    groups.push({ label: 'Open', arrangeable: true, items: byRank(reg.filter((d) => st(d) === 'open'), s.duties).sort((a, b) => ((a.order ?? 1e9) - (b.order ?? 1e9)) || nextDue(a).localeCompare(nextDue(b))) });
    const upcoming = (d: Duty) => d.cadence.type === 'every' && (st(d) === 'rest' || st(d) === 'done');
    groups.push({ label: 'Done', items: reg.filter((d) => st(d) === 'done' && !upcoming(d)) });
    groups.push({ label: 'Upcoming', items: reg.filter(upcoming).sort((a, b) => (a.cadence as { nextDue: string }).nextDue.localeCompare((b.cadence as { nextDue: string }).nextDue)) });
    groups.push({ label: 'Skipped today', items: reg.filter((d) => st(d) === 'skipped') });
    groups.push({ label: 'Resting today', items: reg.filter((d) => st(d) === 'rest' && !upcoming(d)) });
  } else {
    const hd = list.filter((d) => d.cadence.type === 'honeydo');
    const due = (d: Duty) => (d.cadence.type === 'honeydo' ? d.cadence.due : '');
    groups.push({ label: `Waiting for ${s.partner?.name ?? 'approval'}`, items: pendingHoneyDos(s).filter((d) => list.includes(d)) });
    groups.push({ label: 'Open quests', items: hd.filter((d) => !d.done).sort((a, b) => due(a).localeCompare(due(b))) });
    groups.push({ label: 'Completed', items: hd.filter((d) => d.done && !d.pending).slice(-10).reverse() });
  }
  const empty = groups.every((g) => g.items.length === 0);

  return (
    <Screen title={mode === 'honey' ? 'Honey-Do Quests' : 'Duty Board'} sub={WEEKDAYS[weekday(day)]} onBack={nav.back}
      right={<>{mode === 'duties' && <button className="icon-btn" aria-label={arrange ? 'Done arranging' : 'Arrange duties'} aria-pressed={arrange} onClick={() => { fx.tap(); setArrange((v) => !v); }}>{arrange ? <span style={{ color: '#f0d48e', fontWeight: 600, fontSize: 14 }}>Done</span> : <Icon name="grip" size={24} color="#f0d48e" />}</button>}{mode === 'honey' && <button className="icon-btn" aria-label="Partner view" onClick={() => { fx.tap(); nav.push({ name: 'partner' }); }}><Icon name="heart" size={24} color="#f0a0b8" /></button>}<button className="icon-btn" aria-label="New duty" onClick={() => nav.push({ name: 'dutyForm', honey: mode === 'honey' })}><Icon name="plus" size={26} color="#f0d48e" stroke={2.2} /></button></>}>
      <Tip id={mode === 'honey' ? 'honey' : 'duties'} />
      <div className="seg">
        <button className={mode === 'duties' ? 'on' : ''} onClick={() => { fx.tap(); setMode('duties'); }}>Duties</button>
        <button className={mode === 'honey' ? 'on' : ''} onClick={() => { fx.tap(); setMode('honey'); setArrange(false); }}>Honey-Do</button>
      </div>
      <div className="row" style={{ overflowX: 'auto', gap: 8, paddingBottom: 2, flex: 'none' }}>
        <button className={`chip${filter === 'all' ? ' on' : ''}`} onClick={() => { fx.tap(); setFilter('all'); }}>All</button>
        {s.jobs.map((j) => (
          <button key={j.id} className={`chip${filter === j.id ? ' on' : ''}`} style={{ whiteSpace: 'nowrap', flex: 'none' }} onClick={() => { fx.tap(); setFilter(j.id); }}>{j.name}</button>
        ))}
      </div>
      {empty && (
        <div className="empty">
          {mode === 'honey' ? 'No Honey-Do quests yet. Add one-off jobs with a due date. Finish early for bigger rewards.' : 'No duties yet. Add the habits you want to build.'}
          <div style={{ marginTop: 16 }}>
            <button className="btn-ghost" onClick={() => nav.push({ name: 'dutyForm', honey: mode === 'honey' })}>{mode === 'honey' ? 'New Honey-Do' : 'New Duty'}</button>
          </div>
        </div>
      )}
      {mode === 'duties' && !arrange && <LeaveStrip s={s} onOpen={() => setLeave(true)} />}
      {arrange && (
        <p className="small muted" style={{ margin: 0 }}>
          Drag the handle to reorder. Tap the time tag to set when in the day a duty belongs.{filter !== 'all' ? ' Only the duties shown move.' : ''}
        </p>
      )}
      {groups.filter((g) => g.items.length && (!arrange || g.arrangeable)).map((g) => (
        <div key={g.label} className="col">
          <Divider label={g.label} />
          {arrange ? <ArrangeList items={g.items} /> : (
            <AnimatePresence initial={false}>
              {g.items.map((d) => <DutyRow key={d.id} duty={d} day={day} preview={previewExp(s, d, day)} />)}
            </AnimatePresence>
          )}
        </div>
      ))}
      <AnimatePresence>{leave && <LeaveSheet s={s} onClose={() => setLeave(false)} />}</AnimatePresence>
    </Screen>
  );
}

function DutyRow({ duty, day, preview }: { duty: Duty; day: string; preview: number }) {
  const s = useGame()!;
  const nav = useNav();
  const btn = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const job = jobById(s, duty.jobId);
  const st = dutyStatus(duty, day);
  const doable = st === 'due' || st === 'open' || st === 'overdue';
  const bonusable = !doable && canBonus(s, duty, day);
  const bonusToday = duty.bonusDay === day && duty.lastDoneDay === day;
  const doneToday = duty.lastDoneDay === day && st !== 'finished' || (st === 'finished' && duty.lastDoneDay === day);
  const isHoney = duty.cadence.type === 'honeydo';
  const partner = isPartnerDuty(duty);
  const overdue = st === 'overdue';
  const breaking = !isHoney && duty.chain >= 2 && st === 'due';

  const complete = () => {
    if (busy) return;
    setBusy(true);
    fx.complete(btn.current, null);
    if (partner) act((g) => submitHoneyDo(g, duty.id)); // rewards wait for the partner's approval
    else {
      const res = act((g) => completeDuty(g, duty.id));
      if (res) setTimeout(() => nav.showReward(res), 380);
    }
    setBusy(false);
  };
  const [askSkip, setAskSkip] = useState(false);
  const [askDone, setAskDone] = useState(false); // completions can't be undone, so each one is confirmed
  const skippable = canSkip(duty, day);
  const skip = () => {
    fx.ward();
    act((g) => skipDuty(g, duty.id));
    setAskSkip(false);
  };

  if (!job) return null;
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: bonusable ? 1 : duty.cadence.type === 'every' && (st === 'done' || st === 'rest') ? 1 : st === 'done' || st === 'finished' || st === 'rest' || st === 'skipped' ? 0.6 : 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
      className="panel row" style={{
        padding: 12, gap: 12,
        borderColor: overdue ? 'rgba(242,163,107,.8)' : isHoney && doable ? 'rgba(240,212,142,.7)' : undefined,
        background: overdue ? 'linear-gradient(160deg, rgba(90,40,20,.6), rgba(18,26,60,.9))' : isHoney && doable ? 'linear-gradient(160deg, rgba(70,52,18,.5), rgba(10,24,64,.88))' : undefined,
        animation: overdue ? 'ember 2.4s ease-in-out infinite' : undefined,
      }}>
      <button onClick={() => !partner && nav.push({ name: 'dutyForm', id: duty.id })} aria-label={partner ? duty.name : `Edit ${duty.name}`} style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, textAlign: 'left' }}>
        <JobBadge job={job} size={36} />
        <span className="grow col" style={{ gap: 3 }}>
          <span style={{ fontWeight: 600, fontSize: 15, textDecoration: (st === 'done' && duty.cadence.type !== 'every') || st === 'finished' ? 'line-through' : undefined }}>{duty.name}</span>
          <span className="small" style={{ color: 'var(--muted)' }}>
            {askDone ? <span style={{ color: '#f0d48e' }}>{partner ? `Mark as done? ${s.partner?.name ?? 'Your partner'} approves the rewards.` : "Mark as done? This can't be undone."}</span> : askSkip ? <span style={{ color: '#cfe3ff' }}>No reward, Chain held · {skipsLeft(duty, day)} skip{skipsLeft(duty, day) === 1 ? '' : 's'} left this week</span> : <>{job.name} · {bonusToday ? 'Bonus done today' : dueText(s, duty, day, st, s.settings.dayResetHour)}{bonusable ? ' · extra welcome' : ''}{partner ? <span style={{ color: '#f0a0b8' }}> · From {s.partner?.name}: {rewardText(duty)}</span> : null}</>}
            {!askSkip && !askDone && !isHoney && duty.chain > 0 && <span style={{ color: breaking ? '#f2a36b' : 'var(--gold)' }}> · Chain ×{duty.chain} · +{chainPct(s, duty)}% EXP</span>}
          </span>
        </span>
      </button>
      {askDone ? (
        <>
          <button className="btn-ghost" style={{ height: 44, padding: '0 12px', fontSize: 13 }} onClick={() => { fx.tap(); setAskDone(false); }}>No</button>
          <button ref={btn} className="btn-gold" style={{ height: 44, padding: '0 14px', fontSize: 13 }} onClick={() => { setAskDone(false); complete(); }} aria-label={`Yes, ${duty.name} is done`}>Yes</button>
        </>
      ) : askSkip ? (
        <>
          <button className="btn-ghost" style={{ height: 44, padding: '0 10px', fontSize: 13 }} onClick={() => { fx.tap(); setAskSkip(false); }}>Cancel</button>
          <button className="btn-gold" style={{ height: 44, padding: '0 10px', fontSize: 12 }} onClick={skip} aria-label={`Confirm skip ${duty.name}, ${skipsLeft(duty, day) - 1} skips left this week`}>Skip</button>
        </>
      ) : st === 'skipped' ? (
        <button className="icon-btn" onClick={() => { fx.tap(); act((g) => unskipDuty(g, duty.id)); }} aria-label={`Undo skip ${duty.name}`}><Icon name="undo" color="#9fb8e0" /></button>
      ) : doable ? (
        <>
          {skippable && (
            <button className="icon-btn" style={{ width: 36 }} onClick={() => { fx.tap(); setAskSkip(true); }} aria-label={`Skip ${duty.name} today`}>
              <Icon name="moon" size={20} color="#9fb8e0" />
            </button>
          )}
          <span className="col" style={{ alignItems: 'flex-end', gap: 0 }}>
            <span className="exp" style={{ fontSize: 15 }}>+{fmt(preview)}</span>
            <span style={{ fontSize: 10, color: 'var(--muted)' }}>EXP</span>
          </span>
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => { fx.tap(); setAskDone(true); }} aria-label={`Complete ${duty.name}`}
            style={{ width: 48, height: 48, flex: 'none', borderRadius: 10, border: '1px solid #d8b86a', background: 'linear-gradient(160deg,#2b3459,#141c33)', color: '#f3dca0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={24} stroke={2.4} />
          </motion.button>
        </>
      ) : bonusable ? (
        <>
          <span className="col" style={{ alignItems: 'flex-end', gap: 0 }}>
            <span className="exp" style={{ fontSize: 15 }}>+{fmt(preview)}</span>
            <span style={{ fontSize: 10, color: 'var(--muted)' }}>BONUS</span>
          </span>
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => { fx.tap(); setAskDone(true); }} aria-label={`Bonus completion: ${duty.name}`}
            style={{ width: 48, height: 48, flex: 'none', borderRadius: 10, border: '1px dashed #d8b86a', background: 'rgba(20,28,51,.6)', color: '#f3dca0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={22} stroke={2.4} />
          </motion.button>
        </>
      ) : doneToday || st === 'done' || st === 'finished' || (st === 'rest' && duty.cadence.type === 'every') ? (
        <Icon name="check" color="#86d69c" stroke={2.4} />
      ) : null}
    </motion.div>
  );
}

const WHEN_CYCLE: (When | undefined)[] = [undefined, 'morning', 'midday', 'evening'];
const whenName = (w?: When) => WHENS.find((x) => x.key === w)?.name ?? 'Anytime';

/** One section in Arrange mode: drag by the handle; the new order saves on drop. */
function ArrangeList({ items }: { items: Duty[] }) {
  const key = items.map((d) => d.id).join();
  const [ids, setIds] = useState(items.map((d) => d.id));
  const latest = useRef(ids);
  useEffect(() => { setIds(items.map((d) => d.id)); latest.current = items.map((d) => d.id); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const byId = new Map(items.map((d) => [d.id, d]));
  const save = () => { fx.tap(); act((g) => reorderDuties(g, latest.current)); };
  return (
    <Reorder.Group axis="y" values={ids} onReorder={(v) => { latest.current = v; setIds(v); }} className="col" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 'inherit' }}>
      {ids.map((id) => byId.get(id) && <ArrangeRow key={id} duty={byId.get(id)!} onDrop={save} />)}
    </Reorder.Group>
  );
}

function ArrangeRow({ duty, onDrop }: { duty: Duty; onDrop: () => void }) {
  const s = useGame()!;
  const controls = useDragControls();
  const job = jobById(s, duty.jobId);
  const cycle = () => {
    fx.tap();
    const next = WHEN_CYCLE[(WHEN_CYCLE.indexOf(duty.when) + 1) % WHEN_CYCLE.length];
    act((g) => { const d = g.duties.find((x) => x.id === duty.id); if (d) d.when = next; });
  };
  return (
    <Reorder.Item value={duty.id} dragListener={false} dragControls={controls} onDragEnd={onDrop} className="panel row" style={{ padding: '10px 12px', gap: 12, touchAction: 'pan-y' }}>
      {job && <JobBadge job={job} size={32} />}
      <span className="grow" style={{ fontWeight: 600, fontSize: 15, minWidth: 0 }}>{duty.name}</span>
      <button className={`chip${duty.when ? ' on' : ''}`} style={{ flex: 'none', height: 34, fontSize: 12, padding: '0 10px' }} onClick={cycle} aria-label={`${duty.name}: ${whenName(duty.when)}. Tap to change`}>{whenName(duty.when)}</button>
      <span onPointerDown={(e) => controls.start(e)} aria-label={`Drag ${duty.name}`} role="button"
        style={{ touchAction: 'none', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'grab', flex: 'none' }}>
        <Icon name="grip" size={24} color="#9fb8e0" />
      </span>
    </Reorder.Item>
  );
}
