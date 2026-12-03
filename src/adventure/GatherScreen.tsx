import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { newSeed } from '../game/core';
import { materialOf } from '../game/data';
import { act, getGame, saveNow, useGame } from '../store';
import { ZONES } from './data';
import { charmMarks, dealNodes, endGather, judge, NODE_NAMES, pickNode, swing, SWINGS, type Quality } from './gather';
import { NodeArt } from './NodeArt';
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
  const world = Math.max(0, ZONES.findIndex((z) => z.key === g.zone));
  const kind = g.kind ?? 'harvest';
  const picking = !!g.nodes && g.picked === undefined && !result;
  const [lastNode, setLastNode] = useState<number | null>(null); // quality of the node just swung at
  const marks = charmMarks(g);

  const deal = () => { act((st) => dealNodes(st, newSeed())); saveNow(); };
  const choose = (i: number) => {
    if (!picking) return;
    fx.tap();
    act((st) => pickNode(st, i));
    saveNow();
    setTimeout(startRing, 450);
  };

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
    const before = getGame()!.gathering;
    setLastNode(before?.nodes && before.picked !== undefined ? before.nodes[before.picked] : null);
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
      if ((useGameSnapshot().gathering?.swings ?? 0) > 0) deal();
      else {
        const found = act((st) => endGather(st));
        saveNow();
        onDone(found);
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [result]);

  useEffect(() => {
    // Resume where the save left off: nodes dealt and picked -> swing; otherwise deal and let the player pick.
    const cur = getGame()!.gathering!;
    let t: ReturnType<typeof setTimeout> | undefined;
    if (cur.nodes && cur.picked !== undefined) t = setTimeout(startRing, 700);
    else if (!cur.nodes) deal();
    return () => { if (t) clearTimeout(t); anim.current?.cancel(); };
  }, []);

  const label = result?.q === 'perfect' ? 'PERFECT!' : result?.q === 'good' ? 'GOOD' : result?.q === 'miss' ? 'MISS' : '';
  const color = result?.q === 'perfect' ? '#ffe27a' : result?.q === 'good' ? '#9fe0ff' : '#ffb3a8';

  return (
    <div className="screen" style={{ zIndex: 40, background: '#050f2c' }} onPointerDown={() => { if (!picking) tap(); }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '66vh', backgroundImage: `url(${bgUrl(zone.bg)})`, backgroundSize: 'cover', backgroundPosition: 'center 60%', imageRendering: 'pixelated', filter: 'brightness(.8)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '54vh', height: '12vh', background: 'linear-gradient(180deg, rgba(5,15,44,0), #050f2c)' }} />
      <div className="row" style={{ position: 'relative', padding: 'calc(12px + var(--safe-top)) 14px 0', justifyContent: 'space-between' }}>
        <div className="ffwin" style={{ padding: '6px 12px', minWidth: 0, flex: 1, marginRight: 8 }}>
          <b className="serif" style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>{zone.name}</b>
        </div>
        <div className="ffwin" style={{ padding: '6px 12px', fontSize: 14, whiteSpace: 'nowrap' }}>{kind === 'mine' ? 'Mining' : 'Harvesting'} · {Math.min(swingIndex + 1, SWINGS)}/{SWINGS}</div>
      </div>

      {picking && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: '24vh', display: 'flex', justifyContent: 'space-around', padding: '0 8px' }}>
          {g.nodes!.map((_, i) => {
            const m = marks[i];
            return (
              <motion.button key={i} aria-label={`Node ${i + 1}${m === 'best' ? ', the best' : m === 'dull' ? ', the worst' : ''}`} onClick={() => choose(i)}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: m === 'dull' ? 0.45 : 1, y: [0, -4, 0] }} transition={{ delay: i * 0.12, y: { duration: 2 + i * 0.3, repeat: Infinity } }}
                whileTap={{ scale: 0.92 }}
                style={{ border: 0, background: 'transparent', padding: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  filter: m === 'best' ? 'drop-shadow(0 0 14px #ffe27a) drop-shadow(0 0 6px #ffe27a)' : m === 'dull' ? 'grayscale(.8)' : 'drop-shadow(0 4px 6px rgba(0,0,0,.5))' }}>
                <NodeArt world={world} kind={kind} look={g.looks?.[i] ?? i} size={96} />
                {m && <span className="small" style={{ fontWeight: 700, color: m === 'best' ? '#ffe27a' : '#9fb8e0', textShadow: '0 1px 3px #000' }}>{m === 'best' ? 'The best' : 'The worst'}</span>}
              </motion.button>
            );
          })}
        </div>
      )}

      <div style={{ position: 'absolute', left: '50%', top: '38vh', transform: 'translate(-50%, -50%)', width: 260, height: 260, pointerEvents: 'none', opacity: picking ? 0 : 1 }}>
        {/* target ring */}
        <div style={{ position: 'absolute', inset: 40, borderRadius: '50%', border: '6px solid rgba(255,226,122,.95)', boxShadow: '0 0 18px rgba(255,226,122,.7), inset 0 0 18px rgba(255,226,122,.5)' }} />
        {/* shrinking ring */}
        <div ref={ring} style={{ position: 'absolute', inset: 40, borderRadius: '50%', border: '4px solid #bfe8ff', boxShadow: '0 0 14px rgba(127,211,255,.9)', transform: `scale(${START})`, willChange: 'transform' }} />
        {/* the node */}
        <div ref={node} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -58%)', filter: 'drop-shadow(0 0 18px rgba(150,215,255,.9))' }}>
          {g.picked !== undefined && g.looks ? <NodeArt world={world} kind={kind} look={g.looks[g.picked]} size={84} /> : null}
        </div>
        <div style={{ position: 'absolute', left: '50%', top: '62%', width: 120, height: 34, marginLeft: -60, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(70,60,50,.95), rgba(40,30,25,.6) 70%, transparent)' }} />
      </div>

      <AnimatePresence>
        {result && (
          <motion.div key={result.id} initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'absolute', left: 0, right: 0, top: '62vh', textAlign: 'center', pointerEvents: 'none' }}>
            <div className="big-title" style={{ fontSize: 34, color }}>{label}</div>
            {lastNode !== null && <div className="small" style={{ color: ['#9fb8e0', '#cfe3ff', '#86d69c', '#ffe27a'][lastNode], fontWeight: 700, textShadow: '0 1px 4px #000' }}>{NODE_NAMES[lastNode]} node</div>}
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
        <b style={{ fontSize: 15 }}>{picking ? 'Pick a node' : ready ? 'Tap anywhere when the rings meet' : result ? ' ' : 'Get ready...'}</b>
        <div className="small" style={{ color: '#cfe3ff', marginTop: 4 }}>{picking
          ? (g.charm === 'divinerCharm' ? "Your Diviner's Charm shows the best node." : g.charm === 'prospectorCharm' ? "Your Prospector's Charm marks the worst node." : 'Nodes can be poor, fair, rich or bountiful. There is no telling which.')
          : 'Perfect: double yield and better finds. Fortune on your gear raises rare chances.'}</div>
      </div>
    </div>
  );
}

// Read the latest state outside React's render (for the timer above).
const useGameSnapshot = () => getGame()!;
