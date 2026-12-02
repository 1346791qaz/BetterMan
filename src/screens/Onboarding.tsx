import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { STARTER_BOONS, STARTER_JOBS, themeOf } from '../game/data';
import { newGame } from '../game/engine';
import { createProfile, importAsNewProfile } from '../store';
import { PinPad } from '../ui/PinPad';
import { Icon } from '../ui/Icon';
import { Crystal, GhostButton, GoldButton, GroupLabel, JobBadge, RarityTag, Sheet } from '../ui/kit';
import type { Rarity } from '../game/types';
import { resizeImage } from '../ui/image';

export function Onboarding({ onCancel }: { onCancel?: () => void }) {
  const [step, setStep] = useState(0);
  const [pin, setPin] = useState<string | undefined>();
  const [pinSheet, setPinSheet] = useState(false);
  const [name, setName] = useState('');
  const [portrait, setPortrait] = useState<string | undefined>();
  const [jobs, setJobs] = useState(STARTER_JOBS.map((j) => ({ ...j, on: true })));
  const [restoreError, setRestoreError] = useState('');
  const [boons, setBoons] = useState(STARTER_BOONS.map((b) => ({ ...b, on: true })));

  const next = () => { fx.nav(); setStep((s) => s + 1); };
  const finish = () => {
    const s = newGame({
      name: name.trim() || 'Hero of the House',
      portrait,
      jobs: jobs.filter((j) => j.on).map(({ on: _on, ...j }) => j),
      boons: boons.filter((b) => b.on && b.name.trim()).map(({ on: _on, ...b }) => b),
      now: new Date(),
    });
    fx.levelUp();
    createProfile(s, pin);
  };

  return (
    <div className="screen">
      <div className="screen-body" style={{ paddingTop: 28 }}>
        <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: i <= step ? '#ffe27a' : 'rgba(255,255,255,.3)' }} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} className="col" style={{ gap: 18 }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            {step === 0 && (
              <>
                <div className="col" style={{ alignItems: 'center', gap: 6 }}>
                  <Crystal size={70} style={{ filter: 'drop-shadow(0 0 18px rgba(150,215,255,.8))' }} />
                  <h1 style={{ fontSize: 24, textAlign: 'center' }}>A new hero awakens</h1>
                  <p className="muted" style={{ textAlign: 'center', margin: 0 }}>Every real task you finish makes you stronger here.</p>
                </div>
                <div className="field">
                  <label htmlFor="hero-name">Hero name</label>
                  <input id="hero-name" className="input" value={name} placeholder="Hero of the House" maxLength={28} onChange={(e) => setName(e.target.value)} />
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
                  <h1 style={{ fontSize: 22 }}>Choose your jobs</h1>
                  <p className="muted" style={{ margin: 0 }}>Each job levels up on its own. You can rename these, add your own and change them any time.</p>
                </div>
                <div className="col">
                  {jobs.map((j, i) => (
                    <button key={j.name} className={`panel row`} style={{ textAlign: 'left', borderColor: j.on ? 'var(--gold)' : undefined, opacity: j.on ? 1 : 0.55 }}
                      onClick={() => { fx.tap(); setJobs((js) => js.map((x, k) => (k === i ? { ...x, on: !x.on } : x))); }}>
                      <JobBadge job={j} size={42} />
                      <span className="grow col" style={{ gap: 2 }}>
                        <b style={{ fontSize: 16 }}>{j.name}</b>
                        <span className="small"><GroupLabel group={j.group} /> <span className="muted">· {themeOf(j.theme).name} gear</span></span>
                      </span>
                      <Icon name={j.on ? 'check' : 'plus'} color={j.on ? '#86d69c' : '#9fb8e0'} stroke={2.4} />
                    </button>
                  ))}
                </div>
                <GoldButton onClick={next} disabled={!jobs.some((j) => j.on)}>Continue</GoldButton>
              </>
            )}
            {step === 2 && (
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
                <GhostButton onClick={() => setStep(1)}>Back</GhostButton>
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
