import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { addDays, deadlineText, RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { EFFORTS } from '../game/data';
import { today } from '../game/engine';
import {
  addPartnerHoneyDo, approveAll, editPartnerHoneyDo, isPartnerDuty, pendingHoneyDos, removePartner, removePartnerHoneyDo, rewardText, sendBack, setPartner,
  type PartnerHoneyDo,
} from '../game/partner';
import type { Duty, Effort, Rarity } from '../game/types';
import { useNav } from '../nav';
import { act, hashSecret, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Divider, GhostButton, GoldButton, JobBadge, Screen, Sheet } from '../ui/kit';
import { PinPad } from '../ui/PinPad';

/**
 * The partner's view: set up with a name and PIN, then unlocked by PIN each time. Leaving the screen locks it.
 * Biometrics aren't offered: Android accepts any fingerprint enrolled on the phone, so it can't tell who is holding it.
 */
export function Partner() {
  const s = useGame()!;
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [step, setStep] = useState<'name' | 'pin'>('name');
  const [forgot, setForgot] = useState(false);
  const p = s.partner;

  if (!p) {
    return (
      <Screen title="Partner" onBack={nav.back}>
        {step === 'name' ? (
          <>
            <p style={{ margin: 0, fontSize: 15 }}>Give your partner their own view on this phone. They set Honey-Dos, choose the reward, and approve what you finish.</p>
            <div className="field">
              <label htmlFor="partner-name">Partner's name</label>
              <input id="partner-name" className="input" value={name} maxLength={24} placeholder="e.g. Sam" onChange={(e) => setName(e.target.value)} />
            </div>
            <p className="small muted" style={{ margin: 0 }}>Hand the phone to them for the next step: they choose a PIN only they know.</p>
            <GoldButton disabled={!name.trim()} onClick={() => { fx.tap(); setStep('pin'); }}>Next</GoldButton>
          </>
        ) : (
          <PinPad mode="create" title={`${name.trim()}, choose a PIN`} subtitle="Only you should know it" onCancel={() => setStep('name')}
            onSubmit={async (pin) => {
              const h = await hashSecret(pin);
              act((g) => setPartner(g, name, h));
              fx.ward();
              setOpen(true);
              return true;
            }} />
        )}
      </Screen>
    );
  }

  if (!open) {
    return (
      <Screen title={`${p.name}'s view`} onBack={nav.back}>
        <PinPad title={`${p.name}, enter your PIN`} onCancel={nav.back}
          onSubmit={async (pin) => {
            const h = await hashSecret(pin, p.pinSalt);
            if (h.hash !== p.pinHash) return false;
            setOpen(true);
            return true;
          }} />
        {forgot ? (
          <div className="panel col" style={{ gap: 8 }}>
            <span className="small">Forgetting the PIN removes {p.name}'s view. Their Honey-Dos become ordinary ones, and anything waiting for approval reopens without rewards.</span>
            <div className="row" style={{ gap: 8 }}>
              <GhostButton style={{ flex: 1 }} onClick={() => setForgot(false)}>Keep it</GhostButton>
              <GhostButton danger style={{ flex: 1 }} onClick={() => { act((g) => removePartner(g)); nav.back(); }}>Remove {p.name}</GhostButton>
            </div>
          </div>
        ) : (
          <button className="small muted" style={{ background: 'none', border: 0, marginTop: 8 }} onClick={() => setForgot(true)}>Forgot PIN?</button>
        )}
      </Screen>
    );
  }

  return <PartnerView />;
}

function PartnerView() {
  const s = useGame()!;
  const nav = useNav();
  const p = s.partner!;
  const day = today(s);
  const pending = pendingHoneyDos(s);
  const open = s.duties.filter((d) => isPartnerDuty(d) && !d.done && !d.archived).sort((a, b) => due(a).localeCompare(due(b)));
  const [form, setForm] = useState<null | { id?: string }>(null);
  const [msg, setMsg] = useState('');
  const [pinSheet, setPinSheet] = useState(false);
  const [askRemove, setAskRemove] = useState(false);

  const approve = () => {
    fx.milestone();
    const n = act((g) => approveAll(g).length) ?? 0;
    setMsg(`Approved ${n}. ${s.hero.name} will see the rewards on Home.`);
  };

  return (
    <Screen title={`${p.name}'s view`} sub="Leaving this screen locks it" onBack={nav.back}
      right={<button className="icon-btn" aria-label="New partner Honey-Do" onClick={() => { fx.tap(); setForm({}); }}><Icon name="plus" size={26} color="#f0d48e" stroke={2.2} /></button>}>
      <Divider label={`Waiting for you${pending.length ? ` (${pending.length})` : ''}`} />
      {pending.length === 0 ? <p className="small muted" style={{ margin: 0 }}>Nothing to approve right now.</p> : (
        <>
          {pending.map((d) => (
            <div key={d.id} className="panel row" style={{ padding: 12, gap: 10 }}>
              <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{d.name}</span>
                <span className="small" style={{ color: '#cfe3ff' }}>Marked done {when(d.pending!.at)}</span>
                <span className="small" style={{ color: d.reward ? RARITY_COLORS[d.reward.tier] : undefined }}>{rewardText(d)}</span>
              </div>
              <GhostButton style={{ padding: '8px 12px', fontSize: 13 }} onClick={() => { fx.tap(); act((g) => sendBack(g, d.id)); }}>Send back</GhostButton>
            </div>
          ))}
          <GoldButton onClick={approve}>Approve all ({pending.length})</GoldButton>
        </>
      )}
      {msg && <div className="small" style={{ color: '#7ee29a', textAlign: 'center' }}>{msg}</div>}

      <Divider label="Your Honey-Dos" />
      {open.length === 0 && <p className="small muted" style={{ margin: 0 }}>None open. Tap + to set one.</p>}
      {open.map((d) => {
        const job = s.jobs.find((j) => j.id === d.jobId);
        return (
          <button key={d.id} className="panel row" style={{ padding: 12, gap: 10, textAlign: 'left' }} onClick={() => { fx.tap(); setForm({ id: d.id }); }} aria-label={`Edit ${d.name}`}>
            {job && <JobBadge job={job} size={32} />}
            <span className="grow col" style={{ gap: 2, minWidth: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{d.name}</span>
              <span className="small muted">{deadlineText(due(d), day, s.settings.dayResetHour)}</span>
              <span className="small" style={{ color: d.reward ? RARITY_COLORS[d.reward.tier] : undefined }}>{rewardText(d)}</span>
            </span>
          </button>
        );
      })}
      <GoldButton onClick={() => { fx.tap(); setForm({}); }}>New Honey-Do</GoldButton>

      <Divider label="Settings" />
      <div className="row" style={{ gap: 8 }}>
        <GhostButton style={{ flex: 1 }} onClick={() => setPinSheet(true)}>Change PIN</GhostButton>
        <GhostButton danger style={{ flex: 1 }} onClick={() => setAskRemove(true)}>Remove partner</GhostButton>
      </div>
      {askRemove && (
        <div className="panel col" style={{ gap: 8 }}>
          <span className="small">Your Honey-Dos become {s.hero.name}'s own, and anything waiting for approval reopens without rewards.</span>
          <div className="row" style={{ gap: 8 }}>
            <GhostButton style={{ flex: 1 }} onClick={() => setAskRemove(false)}>Keep</GhostButton>
            <GhostButton danger style={{ flex: 1 }} onClick={() => { act((g) => removePartner(g)); nav.back(); }}>Remove</GhostButton>
          </div>
        </div>
      )}

      <AnimatePresence>
        {form && <HoneyForm id={form.id} onClose={() => setForm(null)} />}
        {pinSheet && (
          <Sheet onClose={() => setPinSheet(false)}>
            <div style={{ paddingTop: 18 }}>
              <PinPad mode="create" title="Choose a new PIN" onCancel={() => setPinSheet(false)}
                onSubmit={async (pin) => { const h = await hashSecret(pin); act((g) => setPartner(g, p.name, h)); fx.ward(); setPinSheet(false); setMsg('PIN changed.'); return true; }} />
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </Screen>
  );
}

const due = (d: Duty) => (d.cadence.type === 'honeydo' ? d.cadence.due : '');
const when = (t: number) => new Date(t).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function HoneyForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const s = useGame()!;
  const day = today(s);
  const ex = id ? s.duties.find((d) => d.id === id) : undefined;
  const hearth = s.jobs.find((j) => j.group === 'hearth') ?? s.jobs[0];
  const [v, setV] = useState<PartnerHoneyDo>({
    name: ex?.name ?? '', jobId: ex?.jobId ?? hearth?.id ?? '', due: ex ? due(ex) : addDays(day, 6),
    effort: ex?.effort ?? 'standard', tier: ex?.reward?.tier ?? 1, boon: ex?.reward?.boon ?? '',
  });
  const [askDel, setAskDel] = useState(false);
  const up = (x: Partial<PartnerHoneyDo>) => setV((o) => ({ ...o, ...x }));
  const save = () => {
    fx.tap();
    act((g) => { if (ex) editPartnerHoneyDo(g, ex.id, v); else addPartnerHoneyDo(g, v); });
    onClose();
  };
  return (
    <Sheet title={ex ? 'Edit Honey-Do' : 'New Honey-Do'} onClose={onClose}>
      <div className="field">
        <label htmlFor="ph-name">What needs doing</label>
        <input id="ph-name" className="input" value={v.name} maxLength={48} placeholder="e.g. Fix the squeaky door" onChange={(e) => up({ name: e.target.value })} />
      </div>
      <div className="field">
        <span className="label">Which of {s.hero.name}'s jobs</span>
        <div className="row" style={{ overflowX: 'auto', gap: 8, paddingBottom: 2 }}>
          {s.jobs.map((j) => (
            <button key={j.id} className={`chip${v.jobId === j.id ? ' on' : ''}`} style={{ whiteSpace: 'nowrap', flex: 'none' }} onClick={() => { fx.tap(); up({ jobId: j.id }); }}>{j.name}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="ph-due">Due date</label>
        <div className="row" style={{ gap: 6 }}>
          {([['Today', 0], ['3 days', 2], ['1 week', 6], ['2 weeks', 13]] as [string, number][]).map(([l, n]) => (
            <button key={l} className={`chip${v.due === addDays(day, n) ? ' on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0 }} onClick={() => { fx.tap(); up({ due: addDays(day, n) }); }}>{l}</button>
          ))}
        </div>
        <input id="ph-due" type="date" className="input" value={v.due} onChange={(e) => e.target.value && up({ due: e.target.value })} />
      </div>
      <div className="field">
        <span className="label">Effort</span>
        <div className="row" style={{ gap: 8 }}>
          {(Object.keys(EFFORTS) as Effort[]).map((k) => (
            <button key={k} className={`chip${v.effort === k ? ' on' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => { fx.tap(); up({ effort: k }); }}>{EFFORTS[k].name}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Crate when you approve it</span>
        <div className="row" style={{ gap: 6 }}>
          {([0, 1, 2, 3, 4] as Rarity[]).map((t) => (
            <button key={t} className={`chip${v.tier === t ? ' on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0, fontSize: 12, color: RARITY_COLORS[t] }} onClick={() => { fx.tap(); up({ tier: t }); }}>{RARITY_NAMES[t]}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="ph-boon">A real reward from you (optional)</label>
        <input id="ph-boon" className="input" value={v.boon} maxLength={48} placeholder="e.g. Pick the movie Friday" onChange={(e) => up({ boon: e.target.value })} />
        <span className="small muted">Becomes a Boon {s.hero.name} can cash in with you.</span>
      </div>
      <GoldButton onClick={save} disabled={!v.name.trim() || !v.jobId}>{ex ? 'Save' : 'Set Honey-Do'}</GoldButton>
      {ex && (askDel ? (
        <div className="row" style={{ gap: 8 }}>
          <GhostButton style={{ flex: 1 }} onClick={() => setAskDel(false)}>Keep it</GhostButton>
          <GhostButton danger style={{ flex: 1 }} onClick={() => { act((g) => removePartnerHoneyDo(g, ex.id)); onClose(); }}>Delete</GhostButton>
        </div>
      ) : <GhostButton danger onClick={() => setAskDel(true)}>Delete</GhostButton>)}
    </Sheet>
  );
}
