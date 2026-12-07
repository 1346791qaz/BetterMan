import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel } from '../game/core';
import { GROUPS, materialOf } from '../game/data';
import { ADV_FREE, jobLook } from '../game/engine';
import { setBackGuard, useNav } from '../nav';
import { act, loadRun, saveNow, saveRun, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, Screen, Sheet } from '../ui/kit';
import { BattleScreen } from './BattleScreen';
import { GatherScreen } from './GatherScreen';
import { gatherTable, startGather, topLevel, zoneOpenForGathering, type Charm, type Discipline } from './gather';
import { CREATURES, ZONES, outfitFor } from './data';
import { CONSUMABLES } from '../game/data';
import { creatureElement, ELEMENT_INFO, type Element } from './elements';
import { defaultParty, finishRun, lootScale, PARTY_MAX, rebind, resolveRun, startRun, subCleared, subOpen, SYNC_OVER, tokensLeft, canJoin, minLevel, type Run } from './run';
import { bgUrl, heroSize, HeroSprite, MonsterSprite } from './Sprites';
import { Tip } from '../ui/Tutorial';

export function AdventureScreen() {
  const s = useGame()!;
  const nav = useNav();
  const [party, setParty] = useState<string[]>(() => defaultParty(s));
  const [picking, setPicking] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [summary, setSummary] = useState<null | { outcome: string; crowns: number; materials: Record<string, number>; crate: boolean; broke?: string[]; auto?: string }>(null);
  const [mode, setMode] = useState<'battle' | 'gather'>('battle');
  const [gCharm, setGCharm] = useState<Charm | undefined>(undefined);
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

  /** Auto-resolve a cleared area: same odds and rewards as fighting it on Auto, no battle to watch. */
  const quick = (zoneKey: string, sub: number) => {
    if (!party.length) return;
    const res = act((g) => {
      const r = startRun(g, zoneKey, party, sub);
      return r ? resolveRun(g, r) : null;
    });
    if (!res) { fx.error(); return; }
    setZonePick(null);
    saveNow();
    const where = ZONES.find((z) => z.key === zoneKey)!.subs[sub].name;
    setSummary({ outcome: res.outcome, crowns: res.crowns, materials: res.materials, crate: !!res.crate, broke: res.broke,
      auto: res.outcome === 'win' ? `Auto-resolved ${where}: all 6 fights won.` : `Auto-resolved ${where}: the party fell in fight ${res.fought} of 6.` });
    if (res.outcome === 'win') fx.levelUp(); else fx.error();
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
          <span className="small" style={{ color: '#cfe3ff' }}>Spend a Gathering Token to mine or harvest. Each of three rounds, pick one of three nodes (they all look different, but what's inside is luck), then time your swing. Duties earn Gathering Tokens.</span>
          {(s.consumables.prospectorCharm || s.consumables.divinerCharm) ? (
            <div className="field">
              <span className="label">Bring a charm</span>
              <div className="row wrap" style={{ gap: 6 }}>
                <button className={`chip${!gCharm ? ' on' : ''}`} onClick={() => { fx.tap(); setGCharm(undefined); }}>None</button>
                {(['prospectorCharm', 'divinerCharm'] as const).filter((k) => s.consumables[k]).map((k) => (
                  <button key={k} className={`chip${gCharm === k ? ' on' : ''}`} onClick={() => { fx.tap(); setGCharm(k); }}>{CONSUMABLES[k].name} ×{s.consumables[k]}</button>
                ))}
              </div>
              {gCharm && <span className="small muted">{CONSUMABLES[gCharm].text}</span>}
            </div>
          ) : null}
          {ZONES.map((z) => {
            const open = zoneOpenForGathering(s, z.key);
            const go = (kind: Discipline) => {
              const charm = gCharm && s.consumables[gCharm] ? gCharm : undefined;
              if (act((g) => startGather(g, z.key, kind, charm))) { saveNow(); fx.milestone(); setGCharm(undefined); } else fx.error();
            };
            const line = (kind: Discipline) => {
              const t = gatherTable(z.key, kind);
              return <>{[...t.common, t.uncommon].map((k) => materialOf(k)?.name).join(', ')} · rare: {materialOf(t.rare)?.name}</>;
            };
            return (
              <div key={z.key} className="panel col" style={{ gap: 8, padding: 0, overflow: 'hidden', opacity: open ? 1 : 0.55 }}>
                <div style={{ height: 80, backgroundImage: `url(${bgUrl(z.bg)})`, backgroundSize: 'cover', backgroundPosition: 'center 65%', imageRendering: 'pixelated' }} />
                <div className="col" style={{ padding: '0 14px 14px', gap: 6 }}>
                  <div className="spread"><b className="serif" style={{ fontSize: 17 }}>{z.name}</b><span className="small muted">Lv {z.band[0]}+</span></div>
                  <span className="small" style={{ color: '#c3cadb' }}><b>Mining:</b> {line('mine')}</span>
                  <span className="small" style={{ color: '#c3cadb' }}><b>Harvesting:</b> {line('harvest')}</span>
                  {open ? (
                    s.hero.tokens.gather < 1 ? <GoldButton disabled>No Gathering Tokens</GoldButton> : (
                      <div className="row" style={{ gap: 8 }}>
                        <GoldButton style={{ flex: 1 }} onClick={() => go('mine')}>Mine · 1 token</GoldButton>
                        <GoldButton style={{ flex: 1 }} onClick={() => go('harvest')}>Harvest · 1 token</GoldButton>
                      </div>
                    )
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
        <div className="spread"><b className="serif">Your party · {jobs.length}/{PARTY_MAX}</b><button className="chip" style={{ minHeight: 32 }} onClick={() => setPicking(true)}>Change</button></div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, jobs.length)}, minmax(0, 1fr))`, gap: 6, minHeight: 110 }}>
          {jobs.map((j, i) => {
            const hero = outfitFor(j.theme, j.group, jobLook(s, j.id));
            const sz = heroSize(hero);
            return (
              <div key={j.id} className="col" style={{ alignItems: 'center', gap: 4, minWidth: 0 }}>
                {/* equal columns, shared baseline; wide sprites (sword out) shrink to fit their column */}
                <div style={{ height: 132, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                  <HeroSprite hero={hero} pose="idle" breathe style={{ width: `min(${sz.w * 2}px, 100%)`, height: 'auto' }} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i === 0 ? '★ ' : ''}{j.name}</span>
                <span className="small" style={{ color: GROUPS[j.group].light, whiteSpace: 'nowrap' }}>Lv {jobLevel(j.exp).level} · {GROUPS[j.group].role}</span>
              </div>
            );
          })}
        </div>
        <span className="small" style={{ color: '#cfe3ff' }}>
          {jobs.length < PARTY_MAX ? `A party of ${jobs.length}: enemies are weaker to match, and loot is ${Math.round(lootScale(jobs.length) * 100)}% of a full party's ${Math.round(lootScale(PARTY_MAX) * 100)}%.` : 'A full party earns the most loot.'} The leader (first) takes home the area's crate.
        </span>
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
                    ) : null}
                    {!open ? <span className="small muted"><Icon name="lock" size={14} /> Clear {z.subs[sub.index - 1]?.name ?? 'the previous world'} first</span>
                      : done && tokens > 0 && !low.length ? <GhostButton onClick={() => quick(z.key, sub.index)}>Auto-resolve · 1 token</GhostButton> : null}
                  </div>
                );
              })}
            </Sheet>
          );
        })()}
        {picking && (
          <Sheet title={`Choose up to ${PARTY_MAX} jobs`} onClose={() => setPicking(false)}>
            {party.length > 0 && (
              <div className="col" style={{ gap: 6 }}>
                <span className="label">Party order · the leader (first) takes home the area's crate</span>
                {party.map((id, i) => {
                  const j = s.jobs.find((x) => x.id === id);
                  if (!j) return null;
                  const move = (d: number) => { fx.tap(); setParty((p) => { const q = [...p]; [q[i], q[i + d]] = [q[i + d], q[i]]; return q; }); };
                  return (
                    <div key={id} className="panel row" style={{ padding: '6px 8px', gap: 8 }}>
                      <b style={{ width: 22, textAlign: 'center', color: i === 0 ? '#ffe27a' : '#cfe3ff' }}>{i === 0 ? '★' : i + 1}</b>
                      <span className="grow col" style={{ gap: 0, minWidth: 0 }}>
                        <b style={{ fontSize: 14 }}>{j.name}</b>
                        <span className="small" style={{ color: GROUPS[j.group].light }}>Lv {jobLevel(j.exp).level} · {GROUPS[j.group].role}</span>
                      </span>
                      <button className="icon-btn" aria-label={`Move ${j.name} up`} disabled={i === 0} style={{ opacity: i === 0 ? 0.3 : 1 }} onClick={() => move(-1)}><Icon name="chevronUp" /></button>
                      <button className="icon-btn" aria-label={`Move ${j.name} down`} disabled={i === party.length - 1} style={{ opacity: i === party.length - 1 ? 0.3 : 1 }} onClick={() => move(1)}><Icon name="chevronDown" /></button>
                    </div>
                  );
                })}
              </div>
            )}
            <span className="label">Jobs</span>
            {s.jobs.map((j) => {
              const on = party.includes(j.id);
              const full = !on && party.length >= PARTY_MAX;
              return (
                <button key={j.id} className={`panel row${on ? ' gold' : ''}`} style={{ textAlign: 'left', padding: 10, opacity: full ? 0.5 : 1 }}
                  onClick={() => { fx.tap(); setParty((p) => (on ? p.filter((x) => x !== j.id) : p.length < PARTY_MAX ? [...p, j.id] : p)); }}>
                  <HeroSprite hero={outfitFor(j.theme, j.group, jobLook(s, j.id))} pose="idle" scale={1} />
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
              {summary.auto && <span className="small" style={{ color: '#cfe3ff' }}>{summary.auto}</span>}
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
