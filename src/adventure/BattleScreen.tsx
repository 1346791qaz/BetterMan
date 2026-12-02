import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { fmt } from '../game/core';
import { materialOf } from '../game/data';
import { autoChoice, enemyAct, heroAct, nextTurn, unit, usable, type BattleEvent, type Unit } from './battle';
import { CREATURES } from './data';
import { fightLoot, isBossFight, nextFight, zoneOf, type Loot, type Run } from './run';
import { saveRun } from '../store';
import { EffectSprite, fxFrames, HeroSprite, MonsterSprite, heroFrames, type HeroAnim } from './Sprites';

type Phase = 'intro' | 'busy' | 'input' | 'target' | 'won' | 'lost' | 'cleared';
interface Floater { id: number; uid: string; text: string; color: string; high?: boolean }
interface FxShow { id: number; uid: string; fx: string; frame: number }

// Positions in % of the battlefield (anchor: bottom center of the sprite)
const ENEMY_SPOTS = [[24, 62], [11, 84], [37, 88]];
const BOSS_SPOT = [26, 84];
const HERO_SPOTS = [[68, 58], [77, 75], [86, 92]];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sky with drifting clouds and layered hills that blend into the zone's ground art. */
function BattleSky({ zone }: { zone: ReturnType<typeof zoneOf> }) {
  return (
    <>
      <div style={{ position: 'absolute', left: '72%', top: '4%', width: 70, height: 70, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,250,220,.95), rgba(255,240,190,.35) 60%, rgba(255,240,190,0))' }} />
      {[[3, 160, 46, 0], [12, 120, 34, -22], [19, 200, 52, -41]].map(([top, w, h, delay], i) => (
        <div key={i} className="sky-cloud" style={{ top: `${top}%`, left: 0, width: w, height: h, animationDelay: `${delay}s`, animationDuration: `${70 + i * 25}s`, opacity: 0.85 - i * 0.15 }} />
      ))}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: '15%', width: '100%', height: '17%' }}>
        <path d="M0 60 L0 34 Q30 18 60 30 T130 22 T200 30 T270 16 T340 28 T400 20 L400 60 Z" fill={zone.hills[0]} opacity="0.75" />
        <path d="M0 60 L0 44 Q40 30 90 40 T180 36 T260 44 T330 32 T400 40 L400 60 Z" fill={zone.hills[1]} />
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: '28%', bottom: 0, backgroundImage: `url(./art/bg/${zone.bg}.png)`, backgroundSize: '100% 100%', imageRendering: 'pixelated' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '26%', height: '8%', background: `linear-gradient(180deg, ${zone.sky[1]}00, ${zone.sky[1]}55 45%, ${zone.sky[1]}00)` }} />
    </>
  );
}

export function BattleScreen({ run, onEnd, backSignal }: { run: Run; onEnd: (outcome: 'win' | 'lose' | 'retreat') => void; backSignal: number }) {
  const [, setTick] = useState(0);
  const rerender = () => setTick((t) => t + 1);
  // Resuming a saved run: restore where it stood.
  const [phase, setPhase] = useState<Phase>(() =>
    run.battle.outcome === 'win' ? (isBossFight(run) ? 'cleared' : 'won') : run.battle.outcome === 'lose' ? 'lost' : run.pendingActor ? 'input' : 'intro');
  const [active, setActive] = useState<string | null>(run.pendingActor ?? null);
  const [pending, setPending] = useState<string | null>(null); // ability waiting for a target
  const [banner, setBanner] = useState<string>('');
  const [anim, setAnim] = useState<Record<string, { a: HeroAnim; f: number; dx: number; flash?: boolean; dim?: boolean }>>({});
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [shows, setShows] = useState<FxShow[]>([]);
  const [lastLoot, setLastLoot] = useState<Loot | null>(run.battle.outcome === 'win' ? run.lastLoot ?? null : null);
  const persist = () => saveRun(run);
  const [confirmRetreat, setConfirmRetreat] = useState(false);
  const speedRef = useRef(1);
  const [speed, setSpeedState] = useState(1);
  const autoRef = useRef(false);
  const [auto, setAutoState] = useState(false);
  const alive = useRef(true);
  const idRef = useRef(0);
  const zone = zoneOf(run.zone);
  const b = run.battle;

  useEffect(() => () => { alive.current = false; }, []);
  // Android Back during a run asks before leaving.
  useEffect(() => { if (backSignal) setConfirmRetreat(true); }, [backSignal]);
  const setSpeed = (n: number) => { speedRef.current = n; setSpeedState(n); fx.tap(); };
  const setAuto = (v: boolean) => { autoRef.current = v; setAutoState(v); fx.tap(); };
  const T = (ms: number) => wait(ms / speedRef.current);

  const setUnitAnim = (uid: string, v: { a: HeroAnim; f: number; dx: number; flash?: boolean; dim?: boolean } | null) =>
    setAnim((m) => {
      const n = { ...m };
      if (v) n[uid] = v;
      else delete n[uid];
      return n;
    });

  const float = (uid: string, text: string, color: string) => {
    const id = ++idRef.current;
    const high = !/^[+\d]/.test(text); // words (Poisoned, Taunt) float above numbers
    setFloaters((f) => [...f, { id, uid, text, color, high }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1100 / speedRef.current + 300);
  };

  const showFx = async (uids: string[], id: string) => {
    const frames = fxFrames(id);
    const sid = ++idRef.current;
    for (let f = 0; f < frames; f++) {
      setShows((s) => [...s.filter((x) => x.id !== sid), ...uids.map((uid) => ({ id: sid, uid, fx: id, frame: f }))]);
      await T(frames > 1 ? 70 : 220);
    }
    setShows((s) => s.filter((x) => x.id !== sid));
  };

  /** Animate one event: actor moves, effect plays, numbers pop, bars update. */
  const play = useCallback(async (ev: BattleEvent) => {
    const actor = unit(b, ev.actor);
    if (ev.kind === 'tick') {
      for (const r of ev.results) float(r.target, r.heal ? `+${r.amount}` : `${r.amount}`, r.heal ? '#86f0a0' : '#ffd0c8');
      if (ev.fx) await showFx(ev.results.map((r) => r.target), ev.fx);
      rerender();
      await T(350);
      return;
    }
    setBanner(ev.label);
    if (ev.kind === 'telegraph') {
      fx.telegraph();
      setUnitAnim(actor.uid, { a: 'idle', f: 0, dx: 0, flash: true });
      await T(900);
      setUnitAnim(actor.uid, null);
      setBanner('');
      return;
    }
    if (actor.side === 'party') {
      const a: HeroAnim = ev.anim === 'cast' ? 'cast' : ev.anim === 'thrust' ? 'thrust' : 'slash';
      const n = heroFrames(a);
      const step = ev.kind === 'attack' ? -38 : -14;
      for (let f = 0; f < n; f++) {
        setUnitAnim(actor.uid, { a, f, dx: step });
        await T(70);
      }
    } else {
      setUnitAnim(actor.uid, { a: 'idle', f: 1, dx: 34 });
      await T(160);
    }
    const targets = ev.results.map((r) => r.target);
    if (ev.fx) showFx(targets, ev.fx);
    for (const r of ev.results) {
      if (r.heal) {
        if (r.amount) { float(r.target, `+${r.amount}`, '#86f0a0'); fx.heal(); }
      } else if (r.note && !r.amount) float(r.target, r.note, '#cfe3ff');
      else {
        float(r.target, `${r.amount}${r.crit ? '!' : ''}`, r.crit ? '#ffe27a' : '#ffffff');
        fx.hit(!!r.crit);
        const t = unit(b, r.target);
        setUnitAnim(r.target, { a: t.side === 'party' ? 'hurt' : 'idle', f: 0, dx: t.side === 'party' ? 8 : -8, flash: true });
        if (r.note) setTimeout(() => float(r.target, r.note!, '#c9a0ff'), 250 / speedRef.current);
      }
    }
    rerender();
    await T(380);
    setUnitAnim(actor.uid, null);
    for (const r of ev.results) {
      const t = unit(b, r.target);
      if (r.ko) {
        if (t.side === 'enemy') fx.enemyDown();
        setUnitAnim(r.target, t.side === 'party' ? { a: 'hurt', f: 5, dx: 0, dim: true } : { a: 'idle', f: 0, dx: 0, dim: true });
      } else setUnitAnim(r.target, null);
    }
    rerender();
    await T(220);
    setBanner('');
  }, [b]);

  /** Main loop: advance turns until a hero needs input or the fight ends. */
  const loop = useCallback(async () => {
    setPhase('busy');
    for (let guard = 0; guard < 500 && alive.current; guard++) {
      const { uid, ticks } = nextTurn(b);
      for (const t of ticks) await play(t);
      if (!uid) break;
      const u = unit(b, uid);
      if (u.side === 'enemy') {
        setActive(null);
        await T(180);
        await play(enemyAct(b, uid));
        persist();
        continue;
      }
      setActive(uid);
      if (autoRef.current) {
        await T(150);
        const c = autoChoice(b, uid);
        await play(heroAct(b, uid, c.abilityId, c.target));
        persist();
        continue;
      }
      run.pendingActor = uid;
      persist();
      setPhase('input');
      return; // wait for the player
    }
    if (!alive.current) return;
    setActive(null);
    rerender();
    if (b.outcome === 'win') {
      const got = fightLoot(run);
      persist();
      setLastLoot(got);
      fx.victory();
      setPhase(isBossFight(run) ? 'cleared' : 'won');
      if (!isBossFight(run) && autoRef.current) {
        await T(1600);
        if (alive.current) proceed();
      }
    } else if (b.outcome === 'lose') {
      fx.defeat();
      setPhase('lost');
    }
  }, [b, play]);

  const proceed = () => {
    setLastLoot(null);
    setAnim({});
    if (nextFight(run)) {
      persist();
      setPhase('intro');
      rerender();
    } else onEnd('win');
  };

  // Each fight opens with a short intro, then the loop starts.
  useEffect(() => {
    if (phase !== 'intro') return;
    const fresh = b.round === 0;
    setBanner(!fresh ? 'Back in the fight!' : isBossFight(run) ? `${zone.name}: the boss appears!` : `Encounter ${run.index + 1} of ${zone.encounters.length}`);
    const t = setTimeout(() => { setBanner(''); loop(); }, 1100);
    return () => clearTimeout(t);
  }, [phase, run.index]);

  const choose = async (abilityId: string) => {
    if (!active || phase !== 'input') return;
    const u = unit(b, active);
    const a = u.abilities!.find((x) => x.id === abilityId)!;
    if (!usable(u, a)) { fx.error(); return; }
    fx.tap();
    if (a.target === 'enemy' && b.units.filter((x) => x.side === 'enemy' && !x.ko).length > 1) {
      setPending(abilityId);
      setPhase('target');
      return;
    }
    setPhase('busy');
    run.pendingActor = undefined;
    await play(heroAct(b, active, abilityId));
    persist();
    loop();
  };

  const pickTarget = async (uid: string) => {
    if (phase !== 'target' || !pending || !active) return;
    const id = pending;
    setPending(null);
    setPhase('busy');
    run.pendingActor = undefined;
    await play(heroAct(b, active, id, uid));
    persist();
    loop();
  };

  // Turning Auto on while waiting for input plays that turn too.
  useEffect(() => {
    if (auto && (phase === 'input' || phase === 'target') && active) {
      setPending(null);
      (async () => {
        setPhase('busy');
        run.pendingActor = undefined;
        const c = autoChoice(b, active);
        await play(heroAct(b, active, c.abilityId, c.target));
        persist();
        loop();
      })();
    }
  }, [auto]);

  const enemies = b.units.filter((u) => u.side === 'enemy');
  const heroes = b.units.filter((u) => u.side === 'party');
  const activeUnit = active ? unit(b, active) : null;
  const boss = isBossFight(run);

  const spotOf = (u: Unit) => {
    if (u.side === 'party') return HERO_SPOTS[heroes.indexOf(u)] ?? HERO_SPOTS[0];
    return boss && enemies.length === 1 ? BOSS_SPOT : ENEMY_SPOTS[enemies.indexOf(u)] ?? ENEMY_SPOTS[0];
  };

  return (
    <div className="screen" style={{ background: '#050f2c', zIndex: 40 }}>
      {/* Top bar */}
      <div className="row" style={{ padding: 'calc(8px + var(--safe-top)) 10px 6px', gap: 6 }}>
        <div className="grow col" style={{ gap: 0, minWidth: 0 }}>
          <span className="serif" style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{zone.name}</span>
          <span className="small muted">{boss ? 'Boss' : `Fight ${run.index + 1} of ${zone.encounters.length}`} · Lv {run.level}</span>
        </div>
        {[1, 2, 3].map((n) => (
          <button key={n} onClick={() => setSpeed(n)} aria-pressed={speed === n} className="chip" style={{ minHeight: 34, padding: '0 10px', ...(speed === n ? { borderColor: 'var(--gold)', color: 'var(--gold-hi)', background: 'rgba(70,54,20,.65)' } : {}) }}>×{n}</button>
        ))}
        <button onClick={() => { fx.tap(); setConfirmRetreat(true); }} aria-label="Retreat" className="chip" style={{ minHeight: 34, padding: '0 8px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
        </button>
        <button onClick={() => setAuto(!auto)} aria-pressed={auto} className="chip" style={{ minHeight: 34, padding: '0 10px', ...(auto ? { borderColor: 'var(--gold)', color: 'var(--gold-hi)', background: 'rgba(70,54,20,.65)' } : {}) }}>Auto</button>
      </div>

      {/* Battlefield */}
      <div style={{ position: 'relative', height: '52vh', minHeight: 300, overflow: 'hidden', borderTop: '2px solid #2a3c74', borderBottom: '2px solid #2a3c74',
        background: `linear-gradient(180deg, ${zone.sky[0]} 0%, ${zone.sky[1]} 30%)` }}>
        <BattleSky zone={zone} />
        {[...enemies, ...heroes].map((u) => {
          const [x, y] = spotOf(u);
          const st = anim[u.uid];
          const isTarget = phase === 'target' && u.side === 'enemy' && !u.ko;
          const isActive = active === u.uid;
          const c = u.creature ? CREATURES[u.creature] : null;
          return (
            <div key={u.uid} onClick={() => isTarget && pickTarget(u.uid)}
              style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -100%) translateX(${st?.dx ?? 0}px)`, transition: 'transform 120ms ease-out',
                zIndex: Math.round(y), cursor: isTarget ? 'pointer' : undefined, opacity: u.ko && u.side === 'enemy' ? 0 : 1 }}>
              <div style={{ position: 'relative', filter: st?.flash ? 'brightness(2.2)' : st?.dim || u.ko ? 'grayscale(1) brightness(.6)' : undefined, transition: 'opacity .5s' }}>
                {u.side === 'party' ? (
                  <HeroSprite outfit={u.sprite} anim={u.ko ? 'hurt' : st?.a ?? 'idle'} frame={u.ko ? 5 : st?.f ?? 0} scale={1.35} />
                ) : (
                  <MonsterSprite id={u.sprite} frame={st?.f ?? 0} scale={1.45 * (c?.scale ?? 1)} />
                )}
                {isActive && <motion.span animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8 }}
                  style={{ position: 'absolute', top: -14, left: '50%', marginLeft: -6, width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '9px solid #ffe27a' }} />}
                {isTarget && <motion.span animate={{ x: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 0.7 }}
                  style={{ position: 'absolute', top: '40%', right: -24, fontSize: 22, color: '#fff', textShadow: '0 0 6px #000' }}>◀</motion.span>}
                {u.side === 'enemy' && !u.ko && (
                  <div style={{ position: 'absolute', left: '15%', right: '15%', bottom: -8, height: 4, background: '#1a0e14', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${(u.hp / u.maxHp) * 100}%`, height: '100%', background: '#ff6a5a', transition: 'width .3s' }} />
                  </div>
                )}
                {u.telegraphed && !u.ko && <span style={{ position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)', fontSize: 18, color: '#ffb347', textShadow: '0 0 6px #000' }}>!</span>}
                {shows.filter((s) => s.uid === u.uid).map((s, i) => (
                  <div key={`${s.id}-${i}`} style={{ position: 'absolute', left: '50%', top: '45%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}>
                    <EffectSprite id={s.fx} frame={s.frame} scale={1.6} />
                  </div>
                ))}
                <AnimatePresence>
                  {floaters.filter((f) => f.uid === u.uid).map((f) => (
                    <motion.span key={f.id} initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -34, opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 / speed }}
                      style={{ position: 'absolute', left: '50%', top: f.high ? -22 : 0, marginLeft: -40, width: 80, textAlign: 'center', fontFamily: 'var(--cond)', fontWeight: 600, fontSize: f.high ? 16 : 22, color: f.color, textShadow: '0 2px 0 #000, 0 0 6px #000', pointerEvents: 'none' }}>
                      {f.text}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
        <AnimatePresence>
          {banner && (
            <motion.div key={banner} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="ffwin"
              style={{ position: 'absolute', top: 8, left: '8%', right: '8%', textAlign: 'center', padding: '6px 10px', fontSize: 14, zIndex: 200 }}>{banner}</motion.div>
          )}
        </AnimatePresence>
        {phase === 'target' && <div className="ffwin" style={{ position: 'absolute', bottom: 8, left: '20%', right: '20%', textAlign: 'center', padding: '4px 8px', fontSize: 13, zIndex: 200 }}>Tap an enemy</div>}
      </div>

      {/* Lower windows */}
      <div className="grow col" style={{ padding: '8px 8px calc(16px + var(--safe-bottom))', gap: 8, minHeight: 0 }}>
        <div className="ffwin col" style={{ gap: 4, padding: '8px 10px' }}>
          {heroes.map((h) => (
            <div key={h.uid} className="row" style={{ gap: 8, opacity: h.ko ? 0.5 : 1, background: active === h.uid ? 'rgba(255,226,122,.12)' : undefined, borderRadius: 4, padding: '2px 4px' }}>
              <span style={{ width: 82, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: active === h.uid ? '#ffe27a' : '#fff' }}>{h.name}</span>
              <div className="grow col" style={{ gap: 2 }}>
                <div className="spread" style={{ fontSize: 11 }}>
                  <span style={{ fontFamily: 'var(--cond)', fontSize: 15, color: h.hp / h.maxHp < 0.3 ? '#ffb347' : '#fff' }}>{h.hp}<span className="muted" style={{ fontSize: 11 }}>/{h.maxHp}</span></span>
                  <span style={{ color: '#9fd0ff' }}>MP {h.mp}</span>
                </div>
                <div style={{ height: 4, background: '#0a1430', borderRadius: 2, overflow: 'hidden' }}><div style={{ width: `${(h.hp / h.maxHp) * 100}%`, height: '100%', background: h.hp / h.maxHp < 0.3 ? '#ffb347' : '#5fd07a', transition: 'width .3s' }} /></div>
                <div style={{ height: 3, background: '#0a1430', borderRadius: 2, overflow: 'hidden' }}><div style={{ width: `${h.limit}%`, height: '100%', background: h.limit >= 100 ? '#ffe27a' : '#c99a40' }} /></div>
              </div>
            </div>
          ))}
        </div>

        {phase === 'input' || phase === 'target' ? (
          <div className="ffwin" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 6, padding: 8 }}>
            {activeUnit?.abilities?.map((a, i) => {
              const ok = usable(activeUnit, a);
              const name = a.text.split(':')[0];
              const sel = pending === a.id;
              return (
                <button key={a.id} onClick={() => (phase === 'target' ? (setPending(null), setPhase('input')) : choose(a.id))} disabled={!ok && phase === 'input'}
                  style={{ minHeight: 52, textAlign: 'left', padding: '6px 10px', borderRadius: 6, border: `1px solid ${a.slot === 'limit' && ok ? '#ffe27a' : sel ? '#ffe27a' : 'rgba(255,255,255,.25)'}`,
                    background: a.slot === 'limit' && ok ? 'linear-gradient(160deg,#6a4a10,#2a1a04)' : sel ? 'rgba(255,226,122,.15)' : 'rgba(255,255,255,.05)', color: ok ? '#fff' : '#7f8fb0', boxShadow: a.slot === 'limit' && ok ? '0 0 14px rgba(255,226,122,.5)' : undefined }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{name}</div>
                  <div style={{ fontSize: 11, color: '#9fb8e0' }}>
                    {a.slot === 'limit' ? (ok ? 'LIMIT READY' : `Limit ${Math.floor(activeUnit.limit)}%`) : a.mp ? `${a.mp} MP` : activeUnit.cooldowns[a.id] > 0 ? `Ready in ${activeUnit.cooldowns[a.id]}` : i === 0 ? 'Free' : `Cooldown ${a.cooldown}`}
                  </div>
                </button>
              );
            })}
          </div>
        ) : phase === 'won' || phase === 'cleared' ? (
          <div className="ffwin col" style={{ gap: 8, padding: 12, alignItems: 'center' }}>
            <span className="big-title" style={{ fontSize: 22 }}>{phase === 'cleared' ? 'ZONE CLEARED!' : 'VICTORY'}</span>
            {lastLoot && <span className="small" style={{ textAlign: 'center' }}>+{fmt(lastLoot.crowns)} Crowns{Object.entries(lastLoot.materials).map(([k, n]) => ` · ${n} ${materialOf(k)?.name}`).join('')}</span>}
            <button className="btn-gold" style={{ width: '100%' }} onClick={() => (phase === 'cleared' ? onEnd('win') : proceed())}>{phase === 'cleared' ? 'Claim rewards' : 'Next fight'}</button>
          </div>
        ) : phase === 'lost' ? (
          <div className="ffwin col" style={{ gap: 8, padding: 12, alignItems: 'center' }}>
            <span className="big-title" style={{ fontSize: 22, color: '#ffb3a8' }}>YOUR PARTY FELL</span>
            <span className="small" style={{ textAlign: 'center' }}>You keep half of what you found this run.</span>
            <button className="btn-ghost" style={{ width: '100%' }} onClick={() => onEnd('lose')}>Return to the map</button>
          </div>
        ) : (
          <div className="ffwin" style={{ padding: 12, textAlign: 'center', color: '#9fb8e0', fontSize: 13 }}>{auto ? 'Auto-battle' : '...'}</div>
        )}

        <AnimatePresence>
          {confirmRetreat && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ position: 'absolute', inset: 0, zIndex: 300, background: 'rgba(2,6,20,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
              <div className="ffwin col" style={{ padding: 16, gap: 12, width: '100%', maxWidth: 360 }}>
                <b className="serif" style={{ fontSize: 18 }}>Leave this adventure?</b>
                <span className="small" style={{ color: '#cfe3ff' }}>You'll keep half the Crowns and materials found so far. The token is already spent.</span>
                <button className="btn-gold" onClick={() => { fx.tap(); setConfirmRetreat(false); }}>Keep fighting</button>
                <button className="btn-ghost danger" onClick={() => onEnd('retreat')}>Leave (keep half)</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
