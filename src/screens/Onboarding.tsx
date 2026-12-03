import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { GROUPS, STARTER_BOONS, STARTER_JOBS, themeOf } from '../game/data';
import { addDuty, newGame, today } from '../game/engine';
import { cadenceLabel, mergeTemplates, realCadence, TEMPLATES, type TemplateDuty } from '../game/templates';
import { createProfile, importAsNewProfile } from '../store';
import { PinPad } from '../ui/PinPad';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, GroupLabel, JobBadge, RarityTag, Sheet } from '../ui/kit';
import type { Group, Rarity } from '../game/types';
import { resizeImage } from '../ui/image';

export function Onboarding({ onCancel }: { onCancel?: () => void }) {
  const [step, setStep] = useState(0);
  const [pin, setPin] = useState<string | undefined>();
  const [pinSheet, setPinSheet] = useState(false);
  const [name, setName] = useState('');
  const [portrait, setPortrait] = useState<string | undefined>();
  const [picked, setPicked] = useState<string[]>([]);
  type PlanJob = { name: string; group: (typeof STARTER_JOBS)[number]['group']; icon: string; theme: string; on: boolean; duties: (TemplateDuty & { on: boolean })[] };
  const [jobs, setJobs] = useState<PlanJob[]>([]);
  const buildPlan = () => {
    const merged: PlanJob[] = mergeTemplates(picked).map((j) => ({ ...j, on: true, duties: j.duties.map((d) => ({ ...d, on: true })) }));
    // The classic starter jobs are offered too (off unless a template brought them, or nothing was picked).
    for (const j of STARTER_JOBS) if (!merged.some((m) => m.name === j.name)) merged.push({ ...j, on: picked.length === 0, duties: [] });
    setJobs(merged);
  };
  const [restoreError, setRestoreError] = useState('');
  const [boons, setBoons] = useState(STARTER_BOONS.map((b) => ({ ...b, on: true })));

  const next = () => { fx.nav(); setStep((s) => s + 1); };
  const finish = () => {
    const now = new Date();
    const chosen = jobs.filter((j) => j.on);
    const s = newGame({
      name: name.trim() || 'Hero of the House',
      portrait,
      jobs: chosen.map(({ name: n, group, icon, theme }) => ({ name: n, group, icon, theme })),
      boons: boons.filter((b) => b.on && b.name.trim()).map(({ on: _on, ...b }) => b),
      now,
    });
    const day = today(s, now);
    for (const j of chosen) {
      const job = s.jobs.find((x) => x.name === j.name);
      if (!job) continue;
      for (const d of j.duties.filter((x) => x.on)) addDuty(s, { jobId: job.id, name: d.name, effort: d.effort, cadence: realCadence(d.cadence, day) }, now);
    }
    fx.levelUp();
    createProfile(s, pin);
  };

  return (
    <div className="screen">
      <div className="screen-body" style={{ paddingTop: 28 }}>
        <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: i <= step ? '#ffe27a' : 'rgba(255,255,255,.3)' }} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} className="col" style={{ gap: 18 }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            {step === 0 && (
              <>
                <div className="col" style={{ alignItems: 'center', gap: 6 }}>
                  <img src="./art/brand/logo.png" alt="BetterMan" style={{ width: 'min(80%, 300px)', height: 'auto', marginBottom: 6 }} />
                  <h1 style={{ fontSize: 24, textAlign: 'center' }}>A new hero awakens</h1>
                  <p className="muted" style={{ textAlign: 'center', margin: 0 }}>Every real task you finish makes you stronger here.</p>
                </div>
                <div className="field">
                  <label htmlFor="hero-name">Hero name</label>
                  <input id="hero-name" className="input" value={name} placeholder="Your name or a hero name" maxLength={28} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="field">
                  <span className="label">Portrait (optional)</span>
                  <label className="panel row" style={{ cursor: 'pointer' }}>
                    {portrait ? (
                      <img src={portrait} alt="Your portrait" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--line)' }} />
                    ) : (
                      <span className="glass" style={{ width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="image" size={28} color="#f0d48e" /></span>
                    )}
                    <span className="grow">
                      <b>{portrait ? 'Change picture' : 'Choose a picture'}</b>
                      <br />
                      <span className="muted small">Any image on your phone. It never leaves this device.</span>
                    </span>
                    <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPortrait(await resizeImage(f, 480)); }} />
                  </label>
                </div>
                <button className="panel row" style={{ textAlign: 'left' }} onClick={() => { fx.tap(); if (pin) setPin(undefined); else setPinSheet(true); }}>
                  <Icon name="lock" size={22} color={pin ? '#f0d48e' : '#9fb8e0'} />
                  <span className="grow col" style={{ gap: 2 }}>
                    <b>{pin ? 'PIN set' : 'Add a PIN (optional)'}</b>
                    <span className="small muted">{pin ? 'Tap to remove it.' : 'Keeps others on this phone out of your hero.'}</span>
                  </span>
                  {pin && <Icon name="check" color="#86d69c" stroke={2.4} />}
                </button>
                <GoldButton onClick={next}>Continue</GoldButton>
                <label className="btn-ghost" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}>
                  <Icon name="upload" size={16} /> Restore from a backup
                  <input type="file" accept="application/json,.json" hidden onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      await importAsNewProfile(f);
                      fx.levelUp();
                    } catch (err) {
                      fx.error();
                      setRestoreError((err as Error).message || 'Could not read that file.');
                    }
                  }} />
                </label>
                {restoreError && <span className="small" style={{ color: '#ffb3a8' }}>{restoreError}</span>}
              </>
            )}
            {step === 1 && (
              <>
                <div className="col" style={{ gap: 4 }}>
                  <h1 style={{ fontSize: 22 }}>What's on your plate?</h1>
                  <p className="muted" style={{ margin: 0 }}>Pick everything that fits. Each one sets up jobs and a few real duties to start with. You can change all of it later.</p>
                </div>
                <div className="col">
                  {TEMPLATES.map((t) => {
                    const on = picked.includes(t.key);
                    return (
                      <button key={t.key} className="panel row" aria-pressed={on} style={{ textAlign: 'left', borderColor: on ? 'var(--gold)' : undefined }}
                        onClick={() => { fx.tap(); setPicked((p) => (on ? p.filter((x) => x !== t.key) : [...p, t.key])); }}>
                        <span className="glass" style={{ width: 46, height: 46, flex: 'none', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={t.icon} color="#f0d48e" size={24} /></span>
                        <span className="grow col" style={{ gap: 2 }}>
                          <b style={{ fontSize: 16 }}>{t.name}</b>
                          <span className="small muted">{t.blurb}</span>
                          <span className="small" style={{ color: '#9be3a8' }}>{t.jobs.map((j) => j.name).join(' · ')}</span>
                        </span>
                        <Icon name={on ? 'check' : 'plus'} color={on ? '#86d69c' : '#9fb8e0'} stroke={2.4} />
                      </button>
                    );
                  })}
                </div>
                <GoldButton onClick={() => { buildPlan(); next(); }}>{picked.length ? 'Continue' : 'Skip, I will set up my own'}</GoldButton>
              </>
            )}
            {step === 2 && (
              <>
                <div className="col" style={{ gap: 4 }}>
                  <h1 style={{ fontSize: 22 }}>Your jobs</h1>
                  <p className="muted" style={{ margin: 0 }}>Each job levels up on its own and fights in your adventure party. Untick anything that doesn't fit; add your own jobs and duties any time.</p>
                </div>
                <div className="col">
                  {jobs.map((j, i) => (
                    <div key={j.name} className="panel col" style={{ gap: 8, borderColor: j.on ? 'var(--gold)' : undefined, opacity: j.on ? 1 : 0.6 }}>
                      <button className="row" style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', color: 'inherit' }} aria-pressed={j.on}
                        onClick={() => { fx.tap(); setJobs((js) => js.map((x, k) => (k === i ? { ...x, on: !x.on } : x))); }}>
                        <JobBadge job={j} size={42} />
                        <span className="grow col" style={{ gap: 2 }}>
                          <b style={{ fontSize: 16 }}>{j.name}</b>
                          <span className="small"><GroupLabel group={j.group} /> <span className="muted">· {themeOf(j.theme).name} gear</span></span>
                        </span>
                        <Icon name={j.on ? 'check' : 'plus'} color={j.on ? '#86d69c' : '#9fb8e0'} stroke={2.4} />
                      </button>
                      {j.on && j.duties.map((d, k) => (
                        <button key={d.name} className="row small" aria-pressed={d.on} style={{ border: 0, background: 'transparent', padding: '2px 0 2px 54px', textAlign: 'left', color: 'inherit', opacity: d.on ? 1 : 0.5 }}
                          onClick={() => { fx.tap(); setJobs((js) => js.map((x, n) => (n === i ? { ...x, duties: x.duties.map((y, m) => (m === k ? { ...y, on: !y.on } : y)) } : x))); }}>
                          <Icon name={d.on ? 'check' : 'plus'} size={16} color={d.on ? '#86d69c' : '#9fb8e0'} stroke={2.4} />
                          <span className="grow">{d.name}</span>
                          <span className="muted">{cadenceLabel(d.cadence)}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
                {jobs.some((j) => j.on) && (Object.keys(GROUPS) as Group[]).filter((g) => !jobs.some((j) => j.on && j.group === g)).map((g) => {
                  const idx = jobs.findIndex((j) => j.group === g);
                  return (
                    <div key={g} className="panel row" style={{ gap: 10, borderStyle: 'dashed', borderColor: GROUPS[g].light }}>
                      <span className="grow small">Your adventure party has no <b style={{ color: GROUPS[g].light }}>{GROUPS[g].role}</b>. Fights are much harder without one.</span>
                      {idx >= 0 && (
                        <button className="chip" onClick={() => { fx.tap(); setJobs((js) => js.map((x, k) => (k === idx ? { ...x, on: true } : x))); }}>
                          <Icon name="plus" size={16} />{jobs[idx].name}
                        </button>
                      )}
                    </div>
                  );
                })}
                <GoldButton onClick={next} disabled={!jobs.some((j) => j.on)}>Continue</GoldButton>
                <GhostButton onClick={() => setStep(1)}>Back</GhostButton>
              </>
            )}
            {step === 3 && (
              <>
                <div className="col" style={{ gap: 4 }}>
                  <h1 style={{ fontSize: 22 }}>Your Boons</h1>
                  <p className="muted" style={{ margin: 0 }}>Real-world treats that drop from crates. Rarer crates drop bigger treats. Edit them to fit your life.</p>
                </div>
                <div className="col">
                  {boons.map((b, i) => (
                    <div key={i} className="panel row" style={{ padding: 10, opacity: b.on ? 1 : 0.5 }}>
                      <RarityTag rarity={b.rarity as Rarity} />
                      <input className="input grow" style={{ height: 42, fontSize: 14 }} value={b.name} aria-label="Boon name"
                        onChange={(e) => setBoons((bs) => bs.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                      <button className="icon-btn" aria-label={b.on ? 'Remove boon' : 'Keep boon'} onClick={() => setBoons((bs) => bs.map((x, k) => (k === i ? { ...x, on: !x.on } : x)))}>
                        <Icon name={b.on ? 'close' : 'plus'} />
                      </button>
                    </div>
                  ))}
                </div>
                <GoldButton onClick={finish}>Begin your story</GoldButton>
                <GhostButton onClick={() => setStep(2)}>Back</GhostButton>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        {onCancel && step === 0 && <GhostButton onClick={onCancel}>Back to heroes</GhostButton>}
      </div>
      <AnimatePresence>
        {pinSheet && (
          <Sheet onClose={() => setPinSheet(false)}>
            <div style={{ paddingTop: 18 }}>
              <PinPad mode="create" title="Choose a PIN" onCancel={() => setPinSheet(false)} onSubmit={(p) => { setPin(p); setPinSheet(false); fx.ward(); return true; }} />
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}
