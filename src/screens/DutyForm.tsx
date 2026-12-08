import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { addDays, deadlineText, dueByDate } from '../game/core';
import { EFFORTS, GROUPS } from '../game/data';
import { addDuty, today } from '../game/engine';
import type { Cadence, Effort, When } from '../game/types';
import { WHENS } from '../game/board';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, JobBadge, Screen } from '../ui/kit';

type Kind = Cadence['type'];
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function DutyForm({ id, honey, jobId, focus }: { id?: string; honey?: boolean; jobId?: string; focus?: 'schedule' }) {
  const s = useGame()!;
  const nav = useNav();
  const existing = id ? s.duties.find((d) => d.id === id) : undefined;
  const day = today(s);
  const c = existing?.cadence;

  const [name, setName] = useState(existing?.name ?? '');
  const [job, setJob] = useState(existing?.jobId ?? jobId ?? s.jobs[0]?.id ?? '');
  const [kind, setKind] = useState<Kind>(c?.type ?? (honey ? 'honeydo' : 'daily'));
  const [weekdays, setWeekdays] = useState<number[]>(c?.type === 'daily' ? c.weekdays : [0, 1, 2, 3, 4, 5, 6]);
  const [perWeek, setPerWeek] = useState(c?.type === 'weekly' ? c.perWeek : 2);
  const [everyN, setEveryN] = useState(c?.type === 'every' ? c.n : 3);
  const [due, setDue] = useState(c?.type === 'honeydo' ? c.due : addDays(day, 6));
  const [effort, setEffort] = useState<Effort>(existing?.effort ?? 'standard');
  const [when, setWhen] = useState<When | undefined>(existing?.when);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const schedRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focus) setTimeout(() => schedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250); }, [focus]);
  const slips = existing?.slips?.filter((x) => x > addDays(day, -14)).length ?? 0;

  const selJob = s.jobs.find((j) => j.id === job);
  const valid = name.trim().length > 0 && !!selJob && (kind !== 'daily' || weekdays.length > 0);

  const save = () => {
    if (!valid) return;
    const cadence: Cadence =
      kind === 'daily' ? { type: 'daily', weekdays: [...weekdays].sort() }
        : kind === 'weekly' ? { type: 'weekly', perWeek }
          : kind === 'every' ? { type: 'every', n: everyN, nextDue: c?.type === 'every' && c.n === everyN ? c.nextDue : addDays(day, everyN - 1) }
            : { type: 'honeydo', due };
    act((g) => {
      if (existing) {
        const d = g.duties.find((x) => x.id === existing.id)!;
        if (d.cadence.type !== cadence.type) d.chain = 0;
        Object.assign(d, { name: name.trim(), jobId: job, cadence, effort, when: kind === 'honeydo' ? undefined : when });
      } else {
        addDuty(g, { name: name.trim(), jobId: job, cadence, effort, ...(when && kind !== 'honeydo' ? { when } : {}) });
      }
    });
    fx.milestone();
    nav.back();
  };

  const remove = () => {
    act((g) => {
      g.duties = g.duties.filter((d) => d.id !== existing!.id);
    });
    nav.back();
  };

  const base = EFFORTS[effort].exp * (kind === 'honeydo' ? 2.5 : 1);
  const crateText = kind === 'honeydo'
    ? `Guaranteed ${['', 'Uncommon', 'Rare', 'Epic'][{ quick: 1, standard: 2, heavy: 3 }[effort]]} crate`
    : `Crate roll ${Math.round(EFFORTS[effort].crate * 100)}%+`;

  return (
    <Screen title={existing ? 'Edit Duty' : kind === 'honeydo' ? 'New Honey-Do' : 'New Duty'} onBack={nav.back}>
      <div className="field">
        <label htmlFor="duty-name">Duty name</label>
        <input id="duty-name" className="input" value={name} maxLength={48} placeholder={kind === 'honeydo' ? 'e.g. Fix the squeaky door' : 'e.g. Wipe down the kitchen'} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="field">
        <span className="label">Job</span>
        <div className="row wrap" style={{ gap: 8 }}>
          {s.jobs.map((j) => (
            <button key={j.id} className={`chip${job === j.id ? ' on' : ''}`} style={{ paddingLeft: 6 }} onClick={() => { fx.tap(); setJob(j.id); }}>
              <JobBadge job={j} size={28} />{j.name}
            </button>
          ))}
          <button className="chip" onClick={() => nav.push({ name: 'jobForm' })}><Icon name="plus" size={18} />New job</button>
        </div>
      </div>

      <div className="field" ref={schedRef}
        style={focus ? { padding: 12, margin: '0 -12px', borderRadius: 14, border: '1.5px solid var(--gold)', boxShadow: '0 0 18px rgba(240,190,90,.35)', background: 'rgba(70,54,20,.25)' } : undefined}>
        <span className="label" style={focus ? { color: 'var(--gold-hi)' } : undefined}>How often</span>
        {focus && <span className="small" style={{ color: '#f0d48e' }}>Skipped or missed {slips} time{slips === 1 ? '' : 's'} in two weeks. A lighter schedule you keep beats one you skip.</span>}
        <div className="seg">
          {([['daily', 'Daily'], ['weekly', 'Weekly'], ['every', 'Every N'], ['honeydo', 'Honey-Do']] as [Kind, string][]).map(([k, l]) => (
            <button key={k} className={kind === k ? 'on' : ''} onClick={() => { fx.tap(); setKind(k); }}>{l}</button>
          ))}
        </div>
        {kind === 'daily' && (
          <div className="spread" style={{ alignItems: 'center' }}>
            {DAY_LETTERS.map((l, i) => {
              const on = weekdays.includes(i);
              return (
                <button key={i} aria-label={DAY_NAMES[i]} aria-pressed={on} onClick={() => { fx.tap(); setWeekdays((w) => (on ? w.filter((x) => x !== i) : [...w, i])); }}
                  style={{ width: 40, height: 40, borderRadius: 20, border: `1px solid ${on ? '#fff0c4' : 'var(--line)'}`, background: on ? 'var(--gold)' : 'transparent', color: on ? '#1a1206' : 'var(--ink-2)', fontWeight: 600 }}>
                  {l}
                </button>
              );
            })}
          </div>
        )}
        {kind === 'weekly' && <Stepper label="Times per week" value={perWeek} min={1} max={6} onChange={setPerWeek} />}
        {kind === 'every' && (
          <>
            <Stepper label="Every how many days" value={everyN} min={2} max={60} onChange={setEveryN} />
            <span className="small muted">{c?.type === 'every' && c.n === everyN ? '' : `First one: due by ${dueByDate(addDays(day, everyN - 1), s.settings.dayResetHour)}. `}Each time you complete it, the next due date moves {everyN} days past the current one, so finishing early never costs you time.</span>
          </>
        )}
        {kind === 'honeydo' && (
          <div className="field">
            <label htmlFor="due">Due date</label>
            <div className="row" style={{ gap: 6 }}>
              {([['Today', 0], ['3 days', 2], ['1 week', 6], ['2 weeks', 13]] as [string, number][]).map(([l, n]) => (
                <button key={l} className={`chip${due === addDays(day, n) ? ' on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0 }} onClick={() => { fx.tap(); setDue(addDays(day, n)); }}>{l}</button>
              ))}
            </div>
            <input id="due" type="date" className="input" value={due} min={existing ? undefined : day} onChange={(e) => e.target.value && setDue(e.target.value)} />
            <span className="small" style={{ color: 'var(--gold)' }}>{deadlineText(due, day, s.settings.dayResetHour)}</span>
            <span className="small muted">Finish 3+ days early: +25% EXP and a better crate. Overdue loses 10% a day.</span>
          </div>
        )}
      </div>

      {kind !== 'honeydo' && (
        <div className="field">
          <span className="label">When in the day</span>
          <div className="row" style={{ gap: 6 }}>
            {([[undefined, 'Anytime'], ...WHENS.map((w) => [w.key, w.name])] as [When | undefined, string][]).map(([k, l]) => (
              <button key={l} className={`chip${when === k ? ' on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0 }} onClick={() => { fx.tap(); setWhen(k); }}>{l}</button>
            ))}
          </div>
          <span className="small muted">Due today groups by part of the day, with the current part on top.</span>
        </div>
      )}

      <div className="field">
        <span className="label">Effort</span>
        <div className="row" style={{ gap: 8 }}>
          {(Object.keys(EFFORTS) as Effort[]).map((k) => (
            <button key={k} className={`chip${effort === k ? ' on' : ''}`} onClick={() => { fx.tap(); setEffort(k); }}
              style={{ flex: 1, flexDirection: 'column', gap: 2, padding: '10px 4px', height: 'auto' }}>
              <b style={{ fontSize: 14 }}>{EFFORTS[k].name}</b>
              <span style={{ fontSize: 11, opacity: 0.8 }}>{EFFORTS[k].hint}</span>
              <span className="exp" style={{ fontSize: 13 }}>{EFFORTS[k].exp * (kind === 'honeydo' ? 2.5 : 1)} EXP</span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel col" style={{ gap: 6, background: 'var(--panel-2)' }}>
        <span className="label">Each completion earns</span>
        <div className="row wrap" style={{ gap: '6px 14px', fontSize: 13 }}>
          <span style={{ color: 'var(--crystal)' }}>{base} EXP base</span>
          {kind !== 'honeydo' && <span style={{ color: 'var(--gold)' }}>+10% per Chain link</span>}
          {selJob && <span style={{ color: GROUPS[selJob.group].light }}>1 {GROUPS[selJob.group].name} Favor</span>}
          <span style={{ color: '#cfe3ff' }}>{crateText}</span>
          {effort !== 'quick' && <span style={{ color: '#cfe3ff' }}>{effort === 'heavy' ? 2 : 1} Gathering Token{effort === 'heavy' ? 's' : ''}</span>}
        </div>
      </div>

      <GoldButton onClick={save} disabled={!valid}>{existing ? 'Save changes' : 'Create duty'}</GoldButton>
      {existing && (confirmDelete ? (
        <div className="row">
          <GhostButton style={{ flex: 1 }} onClick={() => setConfirmDelete(false)}>Keep it</GhostButton>
          <GhostButton danger style={{ flex: 1 }} onClick={remove}>Delete for good</GhostButton>
        </div>
      ) : (
        <GhostButton danger onClick={() => setConfirmDelete(true)}>Delete duty</GhostButton>
      ))}
    </Screen>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="panel spread" style={{ alignItems: 'center', padding: 8, paddingLeft: 14 }}>
      <span>{label}</span>
      <span className="row">
        <button className="btn-ghost" style={{ width: 44, height: 44, padding: 0 }} aria-label="Less" onClick={() => { fx.tap(); onChange(Math.max(min, value - 1)); }}>−</button>
        <b style={{ width: 28, textAlign: 'center', fontSize: 18 }}>{value}</b>
        <button className="btn-ghost" style={{ width: 44, height: 44, padding: 0 }} aria-label="More" onClick={() => { fx.tap(); onChange(Math.min(max, value + 1)); }}>+</button>
      </span>
    </div>
  );
}
