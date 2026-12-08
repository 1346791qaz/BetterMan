import { CrateIcon } from '../ui/ArtIcon';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel, RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { jobById } from '../game/engine';
import type { CompletionResult } from '../game/types';
import { useNav } from '../nav';
import { useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Bar, GhostButton, GoldButton, JobBadge } from '../ui/kit';

const TONES: Record<string, string> = { gold: '#f0d48e', ember: '#f2a36b', epic: '#cdb8ff', rare: '#8fc6ff' };

export function RewardOverlay({ result, onClose }: { result: CompletionResult; onClose: () => void }) {
  const s = useGame()!;
  const nav = useNav();
  const job = jobById(s, result.jobId);
  const [phase, setPhase] = useState(0); // 0 intro, 1 lines, 2 count, 3 bar, 4 level, 5 spoils
  const [count, setCount] = useState(0);
  const [barExp, setBarExp] = useState(result.expBefore);
  const leveled = result.levelAfter > result.levelBefore;
  const chainRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const t: number[] = [];
    const at = (ms: number, f: () => void) => t.push(window.setTimeout(f, ms));
    if (result.chain > 0) at(250, () => fx.chain(result.chain, chainRef.current));
    at(350, () => setPhase(1));
    const linesDone = 350 + result.lines.length * 220;
    at(linesDone, () => {
      setPhase(2);
      const dur = 900;
      const start = performance.now();
      let i = 0;
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - k, 3);
        setCount(Math.round(result.exp * eased));
        fx.expTick(i++);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    at(linesDone + 1000, () => {
      setPhase(3);
      setBarExp(result.expAfter);
    });
    if (leveled) at(linesDone + 1700, () => { setPhase(4); fx.levelUp(); });
    at(linesDone + (leveled ? 2600 : 1600), () => {
      setPhase(5);
      result.crates.forEach((c, i) => window.setTimeout(() => fx.crateDrop(c.tier), i * 260));
      if (result.relics.length) fx.milestone();
    });
    return () => t.forEach(clearTimeout);
  }, []);

  const lvl = jobLevel(barExp);
  // While levelling, show the old level filling to the top before the jump.
  const showFull = leveled && phase === 3;
  const skip = () => { if (phase < 5) setPhase(5); };

  return (
    <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={skip}>
      <div className="rays" />
      <motion.div initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        style={{ position: 'relative', marginTop: 10 }}>
        {job && <span style={{ display: 'inline-block', filter: 'drop-shadow(0 0 24px rgba(160,230,190,.6))' }}><JobBadge job={job} size={92} /></span>}
      </motion.div>
      <motion.div className="col" style={{ alignItems: 'center', gap: 6, position: 'relative' }} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }}>
        <span className="big-title" style={{ fontSize: 28 }}>DUTY COMPLETE</span>
        <span style={{ color: '#c3cadb' }}>{result.dutyName}</span>
        {result.chain > 0 && <span ref={chainRef} className="serif" style={{ color: 'var(--gold)', fontSize: 15 }}>Chain ×{result.chain}</span>}
      </motion.div>

      <div className="panel" style={{ width: '100%', position: 'relative', background: 'rgba(10,15,32,.88)', borderColor: 'rgba(216,184,106,.35)' }}>
        {result.lines.map((l, i) => (
          <motion.div key={i} className="spread" initial={{ opacity: 0, x: -14 }} animate={phase >= 1 ? { opacity: 1, x: 0 } : {}} transition={{ delay: i * 0.2 }}
            style={{ fontSize: 13, padding: '6px 0', borderBottom: '1px solid #1f2742' }}>
            <span style={{ color: l.tone ? TONES[l.tone] : 'var(--muted)' }}>{l.label}</span>
            <span style={{ color: l.tone ? TONES[l.tone] : undefined }}>{l.value}</span>
          </motion.div>
        ))}
        <div className="spread" style={{ paddingTop: 10, alignItems: 'baseline' }}>
          <span className="serif muted" style={{ fontSize: 13, letterSpacing: '.12em' }}>TOTAL</span>
          <motion.span className="exp" style={{ fontWeight: 700, fontSize: 32, textShadow: '0 0 14px rgba(127,211,255,.6)' }}
            animate={phase === 2 ? { scale: [1, 1.08, 1] } : {}} transition={{ duration: 0.3, repeat: phase === 2 ? Infinity : 0 }}>
            +{fmt(phase >= 2 ? (phase > 2 ? result.exp : count) : 0)} EXP
          </motion.span>
        </div>
      </div>

      {job && (
        <div className="col" style={{ width: '100%', gap: 8, position: 'relative' }}>
          <div className="spread">
            <b>{job.name}</b>
            <span className="serif gold-text">Lv {phase >= 4 || !leveled ? lvl.level : result.levelBefore}{leveled && phase >= 4 && <span className="muted" style={{ fontSize: 12 }}> (was {result.levelBefore})</span>}</span>
          </div>
          <Bar value={showFull ? 1 : phase >= 3 ? lvl.into : jobLevel(result.expBefore).into} max={showFull ? 1 : phase >= 3 ? lvl.need : jobLevel(result.expBefore).need} height={10} />
          <AnimatePresence>
            {phase >= 3 && result.gateLeft > 0 && (result.banked > 0 || lvl.need - lvl.into <= 1) && (
              <motion.span key="gate" className="small" style={{ color: '#f0d48e', textAlign: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                EXP ready · {result.gateLeft} more dut{result.gateLeft === 1 ? 'y' : 'ies'} to reach Lv {lvl.level + 1}{result.banked > 0 ? ` · ${fmt(result.banked)} banked` : ''}
              </motion.span>
            )}
            {phase >= 4 && leveled && (
              <motion.div className="col" style={{ alignItems: 'center', gap: 6 }} initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16 }}>
                <span className="banner" style={{ fontSize: 18 }}>LEVEL UP</span>
                <span className="small" style={{ color: '#c3cadb' }}>{job.name} is now level {result.levelAfter}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {phase >= 5 && (
        <motion.div className="col" style={{ width: '100%', gap: 10, position: 'relative' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          {result.relics.map((r) => (
            <div key={r.id} className="panel gold row">
              <Icon name="star" color="#ffe27a" fill="rgba(255,226,122,.25)" size={30} />
              <div className="col" style={{ gap: 2 }}>
                <span className="small gold-text" style={{ letterSpacing: '.14em' }}>RELIC EARNED</span>
                <b className="serif">{r.name}</b>
              </div>
            </div>
          ))}
          {result.crates.map((c, i) => (
            <motion.div key={c.id} className="panel row" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.26, type: 'spring', stiffness: 300, damping: 15 }}
              style={{ borderColor: RARITY_COLORS[c.tier], boxShadow: `0 0 22px ${RARITY_COLORS[c.tier]}44` }}>
              <CrateIcon tier={c.tier} size={48} />
              <div className="grow col" style={{ gap: 2 }}>
                <span className="small" style={{ letterSpacing: '.14em', color: RARITY_COLORS[c.tier] }}>SPOILS · {c.source.toUpperCase()}</span>
                <b className="serif">{RARITY_NAMES[c.tier]} Crate</b>
              </div>
            </motion.div>
          ))}
          {result.side.length > 0 && (
            <div className="row wrap" style={{ gap: '4px 14px', justifyContent: 'center', fontSize: 12, color: '#b9cdf0' }}>
              {result.side.map((x, i) => <span key={i}>{x}</span>)}
            </div>
          )}
          <div className="row" style={{ marginTop: 6 }} onClick={(e) => e.stopPropagation()}>
            <GhostButton style={{ flex: 1 }} onClick={onClose}>{result.crates.length ? 'Later' : 'Continue'}</GhostButton>
            {result.crates.length > 0 && (
              <GoldButton style={{ flex: 2 }} onClick={() => nav.swapToCrate(result.crates[0].id)}>Open crate</GoldButton>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
