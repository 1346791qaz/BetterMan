import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel } from '../game/core';
import { GROUPS, materialOf } from '../game/data';
import { ADV_FREE } from '../game/engine';
import { setBackGuard, useNav } from '../nav';
import { act, loadRun, saveRun, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, Screen, Sheet } from '../ui/kit';
import { BattleScreen } from './BattleScreen';
import { ZONES, outfitFor } from './data';
import { defaultParty, finishRun, rebind, startRun, tokensLeft, type Run } from './run';
import { HeroSprite } from './Sprites';

export function AdventureScreen() {
  const s = useGame()!;
  const nav = useNav();
  const [party, setParty] = useState<string[]>(() => defaultParty(s));
  const [picking, setPicking] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [summary, setSummary] = useState<null | { outcome: string; crowns: number; materials: Record<string, number>; crate: boolean }>(null);
  const runRef = useRef<Run | null>(null);
  runRef.current = run;
  const [backSignal, setBackSignal] = useState(0);
  useEffect(() => {
    setBackGuard(run ? () => { setBackSignal((n) => n + 1); return true; } : null);
    return () => setBackGuard(null);
  }, [!!run]);
  const tokens = tokensLeft(s);
  const free = s.daily.freeAdv ?? ADV_FREE;

  // A run in progress (app closed, locked, or switched away) picks up where it left off.
  useEffect(() => {
    loadRun<Run>().then((saved) => { if (saved && !runRef.current) setRun(rebind(saved)); });
  }, []);

  const begin = (zoneKey: string) => {
    if (!party.length) return;
    const r = act((g) => startRun(g, zoneKey, party));
    if (!r) { fx.error(); return; }
    fx.milestone();
    saveRun(r);
    setRun(r);
  };

  const end = (outcome: 'win' | 'lose' | 'retreat') => {
    const r = runRef.current;
    if (!r) return;
    runRef.current = null;
    const res = act((g) => finishRun(g, r, outcome));
    saveRun(null);
    setRun(null);
    setSummary({ outcome, crowns: res.crowns, materials: res.materials, crate: !!res.crate });
    if (outcome === 'win') fx.levelUp();
  };

  if (run) return <BattleScreen run={run} onEnd={end} backSignal={backSignal} />;

  const jobs = party.map((id) => s.jobs.find((j) => j.id === id)).filter(Boolean) as typeof s.jobs;

  return (
    <Screen title="Adventure" sub={`${tokens} token${tokens === 1 ? '' : 's'} · ${free} free today`} onBack={nav.back}>
      <div className="ffwin col" style={{ padding: 12, gap: 10 }}>
        <div className="spread"><b className="serif">Your party</b><button className="chip" style={{ minHeight: 32 }} onClick={() => setPicking(true)}>Change</button></div>
        <div className="row" style={{ justifyContent: 'space-around', alignItems: 'flex-end', minHeight: 110 }}>
          {jobs.map((j) => (
            <div key={j.id} className="col" style={{ alignItems: 'center', gap: 4 }}>
              <HeroSprite outfit={outfitFor(j.theme, j.group)} anim="idle" frame={0} scale={1.4} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{j.name}</span>
              <span className="small" style={{ color: GROUPS[j.group].light }}>Lv {jobLevel(j.exp).level} · {GROUPS[j.group].role}</span>
            </div>
          ))}
        </div>
        <span className="small" style={{ color: '#cfe3ff' }}>Stronger jobs and better gear make a stronger party. Only real duties level your jobs.</span>
      </div>

      {ZONES.map((z) => {
        const cleared = s.adventure?.cleared.includes(z.key);
        return (
          <motion.div key={z.key} whileTap={z.open ? { scale: 0.98 } : undefined} className="panel col"
            style={{ gap: 8, padding: 0, overflow: 'hidden', opacity: z.open ? 1 : 0.55 }}>
            <div style={{ height: 70, backgroundImage: `linear-gradient(180deg, ${z.sky[0]}, ${z.sky[1]} 40%, transparent 40%), url(./art/bg/${z.bg}.png)`, backgroundSize: '100% 100%', imageRendering: 'pixelated', position: 'relative' }}>
              {cleared && <span className="rarity-tag" style={{ position: 'absolute', top: 8, right: 8, color: '#ffe27a', borderColor: '#ffe27a', background: 'rgba(0,0,0,.4)' }}>Cleared</span>}
            </div>
            <div className="col" style={{ padding: '0 14px 14px', gap: 6 }}>
              <div className="spread"><b className="serif" style={{ fontSize: 17 }}>{z.name}</b><span className="small muted">Lv {z.band[0]}-{z.band[1]}</span></div>
              <span className="small" style={{ color: '#c3cadb' }}>{z.blurb}</span>
              {z.open ? (
                <GoldButton disabled={!tokens || !party.length} onClick={() => begin(z.key)}>{tokens ? `Enter · 1 token` : 'No tokens left'}</GoldButton>
              ) : (
                <span className="small muted"><Icon name="lock" size={14} /> Coming in a later update</span>
              )}
            </div>
          </motion.div>
        );
      })}
      <span className="small muted" style={{ textAlign: 'center' }}>You get {ADV_FREE} free runs a day. Every 3 duties earns another token (up to 5 a day, 10 held).</span>

      <AnimatePresence>
        {picking && (
          <Sheet title="Choose up to 3 jobs" onClose={() => setPicking(false)}>
            {s.jobs.map((j) => {
              const on = party.includes(j.id);
              return (
                <button key={j.id} className={`panel row${on ? ' gold' : ''}`} style={{ textAlign: 'left', padding: 10 }}
                  onClick={() => { fx.tap(); setParty((p) => (on ? p.filter((x) => x !== j.id) : p.length < 3 ? [...p, j.id] : p)); }}>
                  <HeroSprite outfit={outfitFor(j.theme, j.group)} anim="idle" frame={0} scale={0.9} />
                  <span className="grow col" style={{ gap: 2 }}>
                    <b>{j.name}</b>
                    <span className="small" style={{ color: GROUPS[j.group].light }}>Lv {jobLevel(j.exp).level} · {GROUPS[j.group].role}</span>
                  </span>
                  <Icon name={on ? 'check' : 'plus'} color={on ? '#86d69c' : '#9fb8e0'} stroke={2.4} />
                </button>
              );
            })}
            <GoldButton onClick={() => setPicking(false)} disabled={!party.length}>Done</GoldButton>
          </Sheet>
        )}
        {summary && (
          <Sheet title={summary.outcome === 'win' ? 'Zone cleared!' : summary.outcome === 'lose' ? 'Defeated' : 'Retreated'} onClose={() => setSummary(null)}>
            <div className="col" style={{ gap: 6 }}>
              <span>+{fmt(summary.crowns)} Crowns</span>
              {Object.entries(summary.materials).map(([k, n]) => <span key={k}>+{n} {materialOf(k)?.name}</span>)}
              {summary.crate && <span style={{ color: '#ffe27a' }}>A crate waits for you on the Crates screen.</span>}
              {summary.outcome !== 'win' && <span className="small muted">You kept half of what you found.</span>}
            </div>
            <div className="row">
              {summary.crate && <GhostButton style={{ flex: 1 }} onClick={() => { setSummary(null); nav.push({ name: 'crates' }); }}>Open crate</GhostButton>}
              <GoldButton style={{ flex: 1 }} onClick={() => setSummary(null)}>Continue</GoldButton>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </Screen>
  );
}
