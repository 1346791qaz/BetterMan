import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel } from '../game/core';
import { GROUPS, materialOf } from '../game/data';
import { ADV_FREE } from '../game/engine';
import { setBackGuard, useNav } from '../nav';
import { act, loadRun, saveNow, saveRun, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, Screen, Sheet } from '../ui/kit';
import { BattleScreen } from './BattleScreen';
import { GatherScreen } from './GatherScreen';
import { gatherTable, startGather, topLevel, zoneOpenForGathering } from './gather';
import { CREATURES, ZONES, outfitFor } from './data';
import { creatureElement, ELEMENT_INFO, type Element } from './elements';
import { defaultParty, finishRun, rebind, startRun, subCleared, subOpen, SYNC_OVER, tokensLeft, canJoin, minLevel, type Run } from './run';
import { bgUrl, heroSize, HeroSprite, MonsterSprite } from './Sprites';
import { Tip } from '../ui/Tutorial';

export function AdventureScreen() {
  const s = useGame()!;
  const nav = useNav();
  const [party, setParty] = useState<string[]>(() => defaultParty(s));
  const [picking, setPicking] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [summary, setSummary] = useState<null | { outcome: string; crowns: number; materials: Record<string, number>; crate: boolean; broke?: string[] }>(null);
  const [mode, setMode] = useState<'battle' | 'gather'>('battle');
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
    loadRun<Run>().then((saved) => {
      if (saved && !saved.fights) { saveRun(null); return; } // a run from before sub-areas: drop it
      if (saved && !runRef.current) setRun(rebind(saved));
    });
  }, []);

  const [zonePick, setZonePick] = useState<string | null>(null);
  const begin = (zoneKey: string, sub = 0) => {
    if (!party.length) return;
    setZonePick(null);
    const r = act((g) => startRun(g, zoneKey, party, sub));
    if (!r) { fx.error(); return; }
    fx.milestone();
    saveNow();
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
    setSummary({ outcome, crowns: res.crowns, materials: res.materials, crate: !!res.crate, broke: res.broke });
    if (outcome === 'win') fx.levelUp();
  };

  if (run) return <BattleScreen run={run} onEnd={end} backSignal={backSignal} />;
  if (s.gathering) return <GatherScreen onDone={(found) => { setMode('gather'); setSummary({ outcome: 'gather', crowns: 0, materials: found, crate: false }); }} />;

  const jobs = party.map((id) => s.jobs.find((j) => j.id === id)).filter(Boolean) as typeof s.jobs;

  return (
    <Screen title="Adventure" sub={`${tokens} token${tokens === 1 ? '' : 's'} · ${free} free today`} onBack={nav.back}>
      <Tip id={mode === 'gather' ? 'gather' : 'adventure'} />
      <div className="seg">
        <button className={mode === 'battle' ? 'on' : ''} onClick={() => { fx.tap(); setMode('battle'); }}>Battle · {tokens}</button>
        <button className={mode === 'gather' ? 'on' : ''} onClick={() => { fx.tap(); setMode('gather'); }}>Gather · {s.hero.tokens.gather}</button>
      </div>
      {mode === 'gather' && (
        <>
          <span className="small" style={{ color: '#cfe3ff' }}>Spend a Gathering Token for three timed swings at a resource node. Duties earn Gathering Tokens. Higher zones open as your best job levels up.</span>
          {ZONES.map((z) => {
            const open = zoneOpenForGathering(s, z.key);
            const t = gatherTable(z.key);
            return (
              <div key={z.key} className="panel col" style={{ gap: 8, padding: 0, overflow: 'hidden', opacity: open ? 1 : 0.55 }}>
                <div style={{ height: 80, backgroundImage: `url(${bgUrl(z.bg)})`, backgroundSize: 'cover', backgroundPosition: 'center 65%', imageRendering: 'pixelated' }} />
                <div className="col" style={{ padding: '0 14px 14px', gap: 6 }}>
                  <div className="spread"><b className="serif" style={{ fontSize: 17 }}>{z.name}</b><span className="small muted">Lv {z.band[0]}+</span></div>
                  <span className="small" style={{ color: '#c3cadb' }}>
                    {[...t.common, t.uncommon].map((k) => materialOf(k)?.name).join(', ')} · rare: {materialOf(t.rare)?.name}
                  </span>
                  {open ? (
                    <GoldButton disabled={s.hero.tokens.gather < 1} onClick={() => { if (act((g) => startGather(g, z.key))) { saveNow(); fx.milestone(); } else fx.error(); }}>
                      {s.hero.tokens.gather < 1 ? 'No Gathering Tokens' : 'Gather · 1 token'}
                    </GoldButton>
                  ) : (
                    <span className="small muted"><Icon name="lock" size={14} /> Opens when a job reaches Lv {z.band[0]} (best now: {topLevel(s)})</span>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
      {mode === 'battle' && <>
      <div className="ffwin col" style={{ padding: 12, gap: 10 }}>
        <div className="spread"><b className="serif">Your party</b><button className="chip" style={{ minHeight: 32 }} onClick={() => setPicking(true)}>Change</button></div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, jobs.length)}, minmax(0, 1fr))`, gap: 6, minHeight: 110 }}>
          {jobs.map((j) => {
            const hero = outfitFor(j.theme, j.group);
            const sz = heroSize(hero);
            return (
              <div key={j.id} className="col" style={{ alignItems: 'center', gap: 4, minWidth: 0 }}>
                {/* equal columns, shared baseline; wide sprites (sword out) shrink to fit their column */}
                <div style={{ height: 132, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                  <HeroSprite hero={hero} pose="idle" breathe style={{ width: `min(${sz.w * 2}px, 100%)`, height: 'auto' }} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.name}</span>
                <span className="small" style={{ color: GROUPS[j.group].light, whiteSpace: 'nowrap' }}>Lv {jobLevel(j.exp).level} · {GROUPS[j.group].role}</span>
              </div>
            );
          })}
        </div>
        <span className="small" style={{ color: '#cfe3ff' }}>Stronger jobs and better gear make a stronger party. Only real duties level your jobs.</span>
      </div>

      {ZONES.map((z) => {
        const cleared = s.adventure?.cleared.includes(z.key) || subCleared(s, z.subs[4].key);
        const zi = ZONES.indexOf(z);
        const zOpen = subOpen(s, z.key, 0, topLevel(s));
        return (
          <motion.div key={z.key} whileTap={zOpen ? { scale: 0.98 } : undefined} className="panel col"
            style={{ gap: 8, padding: 0, overflow: 'hidden', opacity: zOpen ? 1 : 0.55 }}>
            <div style={{ height: 110, backgroundImage: `url(${bgUrl(z.bg)})`, backgroundSize: 'cover', backgroundPosition: 'center 65%', imageRendering: 'pixelated', position: 'relative' }}>
              {cleared && <span className="rarity-tag" style={{ position: 'absolute', top: 8, right: 8, color: '#ffe27a', borderColor: '#ffe27a', background: 'rgba(0,0,0,.4)' }}>Cleared</span>}
            </div>
            <div className="col" style={{ padding: '0 14px 14px', gap: 6 }}>
              <div className="spread"><b className="serif" style={{ fontSize: 17 }}>{z.name}</b><span className="small muted">Lv {z.band[0]}-{z.band[1]}</span></div>
              <span className="small" style={{ color: '#c3cadb' }}>{z.blurb}</span>
              {zOpen ? (
                <GoldButton disabled={!party.length} onClick={() => { fx.tap(); setZonePick(z.key); }}>Explore · {z.subs.filter((x) => subCleared(s, x.key)).length}/5 cleared</GoldButton>
              ) : (
                <span className="small muted"><Icon name="lock" size={14} /> Clear {ZONES[zi - 1]?.subs[4].name} to open, or reach Lv {z.subs[0].hi + 1}</span>
              )}
            </div>
          </motion.div>
        );
      })}
      <span className="small muted" style={{ textAlign: 'center' }}>You get {ADV_FREE} free runs a day. Every 3 duties earns another token (up to 5 a day, 10 held).</span>
      </>}

      <AnimatePresence>
        {zonePick && (() => {
          const z = ZONES.find((x) => x.key === zonePick)!;
          const best = topLevel(s);
          const pl = party.map((id) => s.jobs.find((j) => j.id === id)).filter(Boolean).map((j) => jobLevel(j!.exp).level);
          const avg = pl.length ? Math.round(pl.reduce((a, b) => a + b, 0) / pl.length) : 1;
          return (
            <Sheet title={z.name} onClose={() => setZonePick(null)}>
              <span className="small muted">Your party averages Lv {avg}. Jobs must be within 2 levels of an area's top level to enter; stronger jobs are synced down. Each area is 5 random fights and a boss. Clear an area to open the next.</span>
              {z.subs.map((sub) => {
                const open = subOpen(s, z.key, sub.index, best);
                const done = subCleared(s, sub.key);
                const cap = sub.hi + SYNC_OVER;
                const low = party.map((id) => s.jobs.find((j) => j.id === id)).filter((j) => j && !canJoin(j, z.key, sub.index)).map((j) => j!.name);
                const synced = pl.some((l) => l > cap);
                const savg = pl.length ? Math.round(pl.reduce((a, b) => a + Math.min(b, cap), 0) / pl.length) : 1;
                const gap = savg - sub.hi;
                const hint = gap <= -3 ? ['Deadly', '#f26b6b'] : gap <= -1 ? ['Tough', '#f2a36b'] : gap >= 3 ? ['Easy', '#86d69c'] : ['Fair fight', '#cfe3ff'];
                return (
                  <div key={sub.key} className="panel col" style={{ gap: 8, opacity: open ? 1 : 0.55, borderColor: done ? '#ffe27a' : undefined }}>
                    <div className="spread">
                      <b className="serif" style={{ fontSize: 16 }}>{sub.name}</b>
                      <span className="small" style={{ color: '#cfe3ff' }}>Lv {sub.lo}-{sub.hi}</span>
                    </div>
                    {open && low.length > 0 && <span className="small" style={{ color: '#f2a36b' }}>Too low for this area: {low.join(', ')}. Every job must be Lv {minLevel(z.key, sub.index)} or higher. Swap them out on the party list.</span>}
                    {synced && open && <span className="small" style={{ color: '#9fd0ff' }}>Level sync: jobs above Lv {cap} fight at Lv {cap}, with gear and skills to match.</span>}
                    <div className="row" style={{ gap: 4, alignItems: 'flex-end', minHeight: 44, overflow: 'hidden' }}>
                      {sub.pool.map((k) => <MonsterSprite key={k} id={k} scale={0.75} style={{ maxHeight: 44, width: 'auto' }} />)}
                      <span className="grow" />
                      <span className="col" style={{ alignItems: 'center', gap: 2 }}>
                        <MonsterSprite id={sub.boss} scale={0.75} style={{ maxHeight: 52, width: 'auto' }} />
                      </span>
                    </div>
                    <span className="small muted">Boss: {CREATURES[sub.boss].name}{done ? ' · Cleared' : ''}</span>
                    <ElementLine keys={[...sub.pool, sub.boss]} />
                    {open ? (
                      <div className="row" style={{ gap: 10 }}>
                        <span className="small" style={{ color: hint[1], flex: 'none' }}>{hint[0]}</span>
                        <GoldButton style={{ flex: 1 }} disabled={!tokens || !party.length || low.length > 0} onClick={() => begin(z.key, sub.index)}>{low.length ? `Needs Lv ${minLevel(z.key, sub.index)}+` : tokens ? 'Enter · 1 token' : 'No tokens left'}</GoldButton>
                      </div>
                    ) : <span className="small muted"><Icon name="lock" size={14} /> Clear {z.subs[sub.index - 1]?.name ?? 'the previous world'} first</span>}
                  </div>
                );
              })}
            </Sheet>
          );
        })()}
        {picking && (
          <Sheet title="Choose up to 3 jobs" onClose={() => setPicking(false)}>
            {s.jobs.map((j) => {
              const on = party.includes(j.id);
              return (
                <button key={j.id} className={`panel row${on ? ' gold' : ''}`} style={{ textAlign: 'left', padding: 10 }}
                  onClick={() => { fx.tap(); setParty((p) => (on ? p.filter((x) => x !== j.id) : p.length < 3 ? [...p, j.id] : p)); }}>
                  <HeroSprite hero={outfitFor(j.theme, j.group)} pose="idle" scale={1} />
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
          <Sheet title={summary.outcome === 'gather' ? 'Gathering done' : summary.outcome === 'win' ? 'Area cleared!' : summary.outcome === 'lose' ? 'Defeated' : 'Retreated'} onClose={() => setSummary(null)}>
            <div className="col" style={{ gap: 6 }}>
              {summary.outcome !== 'gather' && <span>+{fmt(summary.crowns)} Crowns</span>}
              {summary.outcome === 'gather' && !Object.keys(summary.materials).length && <span>Nothing this time. Aim for the gold ring.</span>}
              {Object.entries(summary.materials).map(([k, n]) => <span key={k}>+{n} {materialOf(k)?.name}</span>)}
              {summary.crate && <span style={{ color: '#ffe27a' }}>A crate waits for you on the Crates screen.</span>}
              {summary.broke?.map((n) => <span key={n} style={{ color: '#f26b6b' }}>{n} broke. Repair it at the Workbench.</span>)}
              {(summary.outcome === 'lose' || summary.outcome === 'retreat') && <span className="small muted">You kept half of what you found.</span>}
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

/** "Weak to Fire, Light · Resists Water" for a set of creatures, most common first. */
function ElementLine({ keys }: { keys: string[] }) {
  const count = (pick: (k: string) => Element | undefined) => {
    const n: Partial<Record<Element, number>> = {};
    for (const k of keys) { const e = pick(k); if (e) n[e] = (n[e] ?? 0) + 1; }
    return (Object.entries(n) as [Element, number][]).sort((a, b) => b[1] - a[1]).map(([e]) => e);
  };
  const weak = count((k) => creatureElement(k).weak).slice(0, 2);
  const res = count((k) => creatureElement(k).resist).slice(0, 2);
  const tag = (e: Element) => <b key={e} style={{ color: ELEMENT_INFO[e].color }}>{ELEMENT_INFO[e].name}</b>;
  return (
    <span className="small" style={{ color: '#c3cadb' }}>
      Weak to {weak.map((e, i) => [i ? ', ' : '', tag(e)])}{res.length ? <> · Resists {res.map((e, i) => [i ? ', ' : '', tag(e)])}</> : null}
    </span>
  );
}
