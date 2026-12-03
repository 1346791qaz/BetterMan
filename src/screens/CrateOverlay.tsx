import { DropIcon } from '../ui/DropIcon';
import { ArtIcon, artUrl, CRATE_KEYS, hasArt } from '../ui/ArtIcon';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { openCrate } from '../game/engine';
import type { LootDrop, Rarity } from '../game/types';
import { useNav } from '../nav';
import { act, getGame } from '../store';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton } from '../ui/kit';

export function CrateOverlay({ crateId, onClose }: { crateId: string; onClose: () => void }) {
  const nav = useNav();
  const [crate] = useState(() => getGame()?.crates.find((c) => c.id === crateId));
  const [stage, setStage] = useState<'idle' | 'shaking' | 'open'>('idle');
  const [shake, setShake] = useState(0);
  const [drops, setDrops] = useState<LootDrop[]>([]);
  const [shown, setShown] = useState(0);
  const chestRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const tier = (crate?.tier ?? 0) as Rarity;
  const color = RARITY_COLORS[tier];

  // Mash to open: fill the bar with 3 taps per crate level (Common 3, Legendary 15). It drains when you pause.
  const need = 3 * (tier + 1);
  const [fill, setFill] = useState(0); // 0..1
  const lastTap = useRef(0);
  const opening = useRef(false);
  const open = () => {
    if (opening.current || !crate) return;
    opening.current = true;
    setStage('shaking');
    setTimeout(() => {
      const d = act((g) => openCrate(g, crate.id));
      fx.crateBurst(tier, chestRef.current);
      setDrops(d);
      setStage('open');
    }, 250);
  };
  const fillRef = useRef(0);
  const tap = () => {
    if (stage !== 'idle' || !crate || opening.current) return;
    lastTap.current = performance.now();
    const next = Math.min(1, fillRef.current + 1 / need);
    fillRef.current = next;
    setFill(next);
    setShake(Math.min(6, Math.ceil(next * 5)));
    fx.crateShake(tier, Math.min(4, Math.floor(next * 5)));
    if (Math.round(next * need) >= need) open();
  };
  // Drain: after a short pause the bar empties at about two taps' worth per second.
  useEffect(() => {
    if (stage !== 'idle') return;
    let raf = 0;
    let prev = performance.now();
    const loop = (t: number) => {
      const dt = (t - prev) / 1000;
      prev = t;
      if (t - lastTap.current > 280 && fillRef.current > 0 && !opening.current) {
        fillRef.current = Math.max(0, fillRef.current - dt * (2 / need));
        setFill(fillRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stage, need]);
  useEffect(() => { if (fill === 0) setShake(0); }, [fill]);

  // Reveal cards one at a time, best last for drama.
  useEffect(() => {
    if (stage !== 'open' || shown >= drops.length) return;
    const t = setTimeout(() => {
      const idx = shown;
      setShown(idx + 1);
      setTimeout(() => fx.reveal(ordered[idx].rarity, cardRefs.current[idx]), 260);
    }, shown === 0 ? 500 : 650);
    return () => clearTimeout(t);
  }, [stage, shown, drops.length]);

  const ordered = [...drops].sort((a, b) => a.rarity - b.rarity);
  const nextCrate = getGame()?.crates[0];
  const done = stage === 'open' && shown >= drops.length;

  if (!crate) {
    return (
      <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <p className="empty">That crate is already open.</p>
        <GhostButton onClick={onClose}>Close</GhostButton>
      </motion.div>
    );
  }

  return (
    <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onPointerDown={() => { if (stage === 'idle') tap(); }}
      onClick={() => { if (stage === 'open' && !done) setShown(drops.length); }}>
      <div className="rays" style={{ background: `repeating-conic-gradient(from 0deg, ${color}22 0deg 6deg, transparent 6deg 20deg)` }} />
      <motion.div ref={chestRef} style={{ position: 'relative', marginTop: 20 }}
        animate={stage === 'open' ? { scale: 0.7, y: -10 } : stage === 'shaking' || shake > 0 ? { rotate: [0, -3 - shake * 2, 3 + shake * 2, 0], scale: 1 + shake * 0.04 } : { y: [0, -6, 0] }}
        transition={stage === 'shaking' || shake > 0 ? { duration: 0.18 } : stage === 'idle' ? { duration: 2.4, repeat: Infinity } : { type: 'spring' }}
        key={stage === 'idle' ? `t${Math.round(fill * need)}` : stage}>
        <div style={{ filter: `drop-shadow(0 0 ${18 + shake * 8}px ${color})` }}>
          {hasArt('crate', `${CRATE_KEYS[tier]}_closed`) ? (
            <div style={{ position: 'relative', width: 150, height: 150 }}>
              {stage === 'open' && (
                <motion.img src={artUrl('crate', 'open_burst')} alt="" initial={{ scale: 0.3, opacity: 1, rotate: 0 }} animate={{ scale: 2.2, opacity: 0, rotate: 40 }} transition={{ duration: 0.9, ease: 'easeOut' }}
                  style={{ position: 'absolute', inset: 0, width: 150, height: 150, pointerEvents: 'none' }} />
              )}
              <ArtIcon kind="crate" k={`${CRATE_KEYS[tier]}_${stage === 'open' ? 'open' : 'closed'}`} size={150} style={{ position: 'relative' }} />
            </div>
          ) : (
          <svg width="130" height="130" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1" strokeLinejoin="round" aria-hidden="true">
            {stage === 'open' ? (
              <><path d="M3 12h18v8H3z" fill={`${color}33`} /><path d="M3 9.5L20 5l1 3L4 12.5z" fill={`${color}22`} /><path d="M11 14h2v3h-2z" /><path d="M12 2v2M7 3l1 1.5M17 3l-1 1.5" /></>
            ) : (
              <><path d="M3 10h18v10H3z" fill={`${color}22`} /><path d="M3 10a9 5 0 0 1 18 0" fill={`${color}33`} /><path d="M11 13h2v3h-2z" /></>
            )}
          </svg>
          )}
        </div>
      </motion.div>
      <div className="col" style={{ alignItems: 'center', gap: 4, position: 'relative' }}>
        <span className="big-title" style={{ fontSize: 24, color }}>{RARITY_NAMES[tier].toUpperCase()} CRATE</span>
        <span className="small muted">From: {crate.source}</span>
      </div>

      {stage === 'idle' && (
        <div className="col" style={{ alignItems: 'center', gap: 10, marginTop: 14, position: 'relative', width: '100%', maxWidth: 300 }}>
          <motion.span animate={fill > 0 ? { scale: [1, 1.08, 1] } : { opacity: [0.35, 1, 0.35] }} transition={{ duration: fill > 0 ? 0.2 : 1.8, repeat: fill > 0 ? 0 : Infinity }}
            className="serif" style={{ letterSpacing: '.2em', color: 'var(--gold)' }}>
            {fill > 0 ? 'KEEP TAPPING!' : `TAP ${need}× FAST TO OPEN`}
          </motion.span>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={need} aria-valuenow={Math.round(fill * need)} aria-label="Crate opening"
            style={{ width: '100%', height: 16, borderRadius: 9, border: `1.5px solid ${color}`, background: 'rgba(8,14,32,.8)', overflow: 'hidden' }}>
            <div style={{ width: `${fill * 100}%`, height: '100%', background: `linear-gradient(90deg, ${color}99, ${color})`, boxShadow: `0 0 12px ${color}`, transition: 'width 60ms linear' }} />
          </div>
          <span className="small muted">{Math.round(fill * need)} / {need}</span>
        </div>
      )}

      <div className="col" style={{ width: '100%', gap: 10, position: 'relative' }}>
        <AnimatePresence>
          {ordered.slice(0, shown).map((d, i) => (
            <motion.div key={i} ref={(el) => { cardRefs.current[i] = el; }} className="panel row"
              initial={{ rotateY: 90, opacity: 0, scale: 0.9 }} animate={{ rotateY: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }}
              style={{ gap: 14, borderColor: RARITY_COLORS[d.rarity], background: 'rgba(12,18,38,.94)', boxShadow: d.rarity >= 2 ? `0 0 ${10 + d.rarity * 7}px ${RARITY_COLORS[d.rarity]}66, inset 0 0 30px ${RARITY_COLORS[d.rarity]}14` : undefined }}>
              <span style={{ width: 50, height: 50, flex: 'none', transform: 'rotate(45deg)', border: `1.5px solid ${RARITY_COLORS[d.rarity]}`, background: `${RARITY_COLORS[d.rarity]}1f`, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ transform: 'rotate(-45deg)', display: 'flex' }}><DropIcon d={d} /></span>
              </span>
              <div className="grow col" style={{ gap: 3 }}>
                <span style={{ fontSize: 10, letterSpacing: '.16em', fontWeight: 600, color: RARITY_COLORS[d.rarity] }}>
                  {RARITY_NAMES[d.rarity].toUpperCase()}{d.kind === 'boon' ? ' · REAL-WORLD BOON' : ''}
                </span>
                <span className="serif" style={{ fontWeight: 600, fontSize: 16 }}>{d.name}</span>
                <span className="small" style={{ color: '#c3cadb' }}>{d.detail}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {done && (
        <motion.div className="row" style={{ width: '100%', position: 'relative' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
          <GhostButton style={{ flex: 1 }} onClick={onClose}>Done</GhostButton>
          {nextCrate ? (
            <GoldButton style={{ flex: 2 }} onClick={() => nav.swapToCrate(nextCrate.id)}>Next crate ({getGame()!.crates.length})</GoldButton>
          ) : null}
        </motion.div>
      )}
    </motion.div>
  );
}
