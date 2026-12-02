import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { newSeed } from '../game/core';
import { materialOf } from '../game/data';
import { act, getGame, saveNow, useGame } from '../store';
import { Crystal } from '../ui/kit';
import { ZONES } from './data';
import { endGather, judge, swing, SWINGS, type Quality } from './gather';
import { bgUrl } from './Sprites';

const START = 2.3;
const END = 0.35;
const DURATIONS = [1500, 1250, 1050]; // each swing is a little faster

/** The gathering minigame: three timed taps at a glowing node. */
export function GatherScreen({ onDone }: { onDone: (found: Record<string, number>) => void }) {
  const s = useGame()!;
  const g = s.gathering!;
  const zone = ZONES.find((z) => z.key === g.zone)!;
  const ring = useRef<HTMLDivElement>(null);
  const node = useRef<HTMLDivElement>(null);
  const anim = useRef<Animation | null>(null);
  const started = useRef(0);
  const [result, setResult] = useState<{ q: Quality; got: Record<string, number>; id: number } | null>(null);
  const [ready, setReady] = useState(false);
  const busy = useRef(false);
  const swingIndex = SWINGS - g.swings; // 0, 1, 2

  const startRing = () => {
    const el = ring.current;
    if (!el) return;
    busy.current = false;
    setReady(true);
    started.current = performance.now();
    const d = DURATIONS[Math.min(swingIndex, DURATIONS.length - 1)];
    anim.current?.cancel();
    anim.current = el.animate([{ transform: `scale(${START})`, opacity: 0.6 }, { transform: `scale(${END})`, opacity: 1 }], { duration: d, easing: 'linear', fill: 'forwards' });
    anim.current.onfinish = () => resolve(END);
  };

  const resolve = (scale: number) => {
    if (busy.current) return;
    busy.current = true;
    setReady(false);
    anim.current?.pause();
    const q = judge(scale);
    const got = act((st) => swing(st, q, newSeed()));
    saveNow();
    if (q === 'perfect') fx.reveal(2, node.current);
    else if (q === 'good') fx.complete(node.current, null);
    else fx.error();
    setResult({ q, got, id: Date.now() });
  };

  const tap = () => {
    if (!ready || busy.current) return;
    const d = DURATIONS[Math.min(swingIndex, DURATIONS.length - 1)];
    const t = Math.min(1, (performance.now() - started.current) / d);
    resolve(START - (START - END) * t);
  };

  // Next swing after showing the result, or wrap up.
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => {
      setResult(null);
      if ((useGameSnapshot().gathering?.swings ?? 0) > 0) setTimeout(startRing, 250);
      else {
        const found = act((st) => endGather(st));
        saveNow();
        onDone(found);
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [result]);

  useEffect(() => {
    const t = setTimeout(startRing, 700);
    return () => { clearTimeout(t); anim.current?.cancel(); };
  }, []);

  const label = result?.q === 'perfect' ? 'PERFECT!' : result?.q === 'good' ? 'GOOD' : result?.q === 'miss' ? 'MISS' : '';
  const color = result?.q === 'perfect' ? '#ffe27a' : result?.q === 'good' ? '#9fe0ff' : '#ffb3a8';

  return (
    <div className="screen" style={{ zIndex: 40, background: '#050f2c' }} onPointerDown={tap}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '66vh', backgroundImage: `url(${bgUrl(zone.bg)})`, backgroundSize: 'cover', backgroundPosition: 'center 60%', imageRendering: 'pixelated', filter: 'brightness(.8)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '54vh', height: '12vh', background: 'linear-gradient(180deg, rgba(5,15,44,0), #050f2c)' }} />
      <div className="row" style={{ position: 'relative', padding: 'calc(12px + var(--safe-top)) 14px 0', justifyContent: 'space-between' }}>
        <div className="ffwin" style={{ padding: '6px 12px', minWidth: 0, flex: 1, marginRight: 8 }}>
          <b className="serif" style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>{zone.name}</b>
        </div>
        <div className="ffwin" style={{ padding: '6px 12px', fontSize: 14, whiteSpace: 'nowrap' }}>Swing {Math.min(swingIndex + 1, SWINGS)}/{SWINGS}</div>
      </div>

      <div style={{ position: 'absolute', left: '50%', top: '38vh', transform: 'translate(-50%, -50%)', width: 260, height: 260, pointerEvents: 'none' }}>
        {/* target ring */}
        <div style={{ position: 'absolute', inset: 40, borderRadius: '50%', border: '6px solid rgba(255,226,122,.95)', boxShadow: '0 0 18px rgba(255,226,122,.7), inset 0 0 18px rgba(255,226,122,.5)' }} />
        {/* shrinking ring */}
        <div ref={ring} style={{ position: 'absolute', inset: 40, borderRadius: '50%', border: '4px solid #bfe8ff', boxShadow: '0 0 14px rgba(127,211,255,.9)', transform: `scale(${START})`, willChange: 'transform' }} />
        {/* the node */}
        <div ref={node} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -58%)', filter: 'drop-shadow(0 0 18px rgba(150,215,255,.9))' }}>
          <Crystal size={64} />
        </div>
        <div style={{ position: 'absolute', left: '50%', top: '62%', width: 120, height: 34, marginLeft: -60, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(70,60,50,.95), rgba(40,30,25,.6) 70%, transparent)' }} />
      </div>

      <AnimatePresence>
        {result && (
          <motion.div key={result.id} initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'absolute', left: 0, right: 0, top: '62vh', textAlign: 'center', pointerEvents: 'none' }}>
            <div className="big-title" style={{ fontSize: 34, color }}>{label}</div>
            <div className="col" style={{ alignItems: 'center', gap: 2, marginTop: 6 }}>
              {Object.entries(result.got).map(([k, n]) => (
                <span key={k} style={{ fontSize: 15, fontWeight: 600, textShadow: '0 1px 4px #000' }}>+{n} {materialOf(k)?.name}</span>
              ))}
              {!Object.keys(result.got).length && <span style={{ fontSize: 14, textShadow: '0 1px 4px #000' }}>Nothing this time</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="ffwin" style={{ position: 'absolute', left: 16, right: 16, bottom: 'calc(20px + var(--safe-bottom))', padding: 12, textAlign: 'center' }}>
        <b style={{ fontSize: 15 }}>{ready ? 'Tap anywhere when the rings meet' : result ? ' ' : 'Get ready...'}</b>
        <div className="small" style={{ color: '#cfe3ff', marginTop: 4 }}>Perfect: double yield and better finds. Fortune on your gear raises rare chances.</div>
      </div>
    </div>
  );
}

// Read the latest state outside React's render (for the timer above).
const useGameSnapshot = () => getGame()!;
