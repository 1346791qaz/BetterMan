import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { fx } from '../fx/fx';
import { currentStep, FIRST_STEPS, markStep, markTip, STEP_REWARD, tipSeen, TIPS, tutorialOf } from '../game/tutorial';
import type { Route } from '../nav';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon } from './Icon';

/** Mark a First Steps step when a screen opens. */
export function useStepOnOpen(key: string) {
  const s = useGame();
  const pending = !!s?.tutorial && !s.tutorial.finished && !s.tutorial.steps.includes(key);
  useEffect(() => {
    if (pending) act((g) => { markStep(g, key); });
  }, [pending, key]);
}

/** A one-time explainer card shown the first time a screen opens. */
export function Tip({ id }: { id: string }) {
  const s = useGame();
  const tip = TIPS[id];
  const show = !!s && !!tip && !tipSeen(s, id);
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div key={id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: -12 }}
          className="panel col" role="note" style={{ gap: 8, borderColor: 'rgba(159,224,255,.75)', background: 'linear-gradient(160deg, rgba(40,90,170,.85), rgba(10,28,72,.95))', overflow: 'hidden' }}>
          <div className="row" style={{ gap: 10 }}>
            <Icon name="crystal" color="#9fe0ff" size={20} />
            <b className="serif grow" style={{ fontSize: 16 }}>{tip.title}</b>
          </div>
          {tip.body.map((line, i) => <span key={i} className="small" style={{ color: '#dbeaff', lineHeight: 1.45 }}>{line}</span>)}
          <button className="btn-ghost" style={{ height: 38, alignSelf: 'flex-end', padding: '0 16px', fontSize: 13 }} onClick={() => { fx.tap(); act((g) => markTip(g, id)); }}>Got it</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Home card: the current First Steps step, or the completion notice once. */
export function FirstStepsCard() {
  const s = useGame()!;
  const nav = useNav();
  const t = tutorialOf(s);
  const step = currentStep(s);
  if (!step && (t.finishSeen || !s.tutorial)) return null;
  if (!step) {
    return (
      <button className="glass row" onClick={() => { fx.milestone(); act((g) => { g.tutorial!.finishSeen = true; }); nav.push({ name: 'crates' }); }}
        style={{ padding: '12px 16px', borderRadius: 16, marginBottom: 14, textAlign: 'left', minHeight: 68, borderColor: 'var(--gold)' }}>
        <Icon name="chest" color="#f0d48e" />
        <div className="grow col" style={{ gap: 2 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>First Steps complete!</span>
          <span className="small" style={{ color: '#cfe3ff' }}>A Rare crate and a new title. Tap to open it.</span>
        </div>
      </button>
    );
  }
  const n = FIRST_STEPS.indexOf(step);
  return (
    <button className="glass row" onClick={() => { fx.nav(); nav.push({ name: step.go } as Route); }}
      style={{ padding: '10px 14px', borderRadius: 16, marginBottom: 14, textAlign: 'left', minHeight: 68, borderColor: 'rgba(159,224,255,.75)' }}
      aria-label={`First Steps ${n + 1} of ${FIRST_STEPS.length}: ${step.title}`}>
      <span style={{ width: 40, height: 40, flex: 'none', borderRadius: 20, border: '1.5px solid #9fe0ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--cond)', fontWeight: 600, color: '#9fe0ff' }}>
        {n + 1}/{FIRST_STEPS.length}
      </span>
      <div className="grow col" style={{ gap: 2 }}>
        <span style={{ fontSize: 10, letterSpacing: '.14em', color: '#9fe0ff' }}>FIRST STEPS · +{STEP_REWARD} CROWNS</span>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{step.title}</span>
        <span className="small" style={{ color: '#cfe3ff' }}>{step.text}</span>
      </div>
    </button>
  );
}
