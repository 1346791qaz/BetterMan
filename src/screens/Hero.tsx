import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, heroLevel, jobLevel } from '../game/core';
import { GROUPS, RELIC_MILESTONES } from '../game/data';
import { activeRelics, jobById, totalExp, wardCap } from '../game/engine';
import type { Group, Relic } from '../game/types';
import { RELIC_EFFECT_TEXT } from '../game/travellers';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Bar, GoldButton, GroupLabel, JobBadge, Screen, Sheet } from '../ui/kit';
import { CONSUMABLES } from '../game/data';
import { Tip } from '../ui/Tutorial';

export function relicText(r: Relic, jobName: string) {
  if (!r.jobId) return RELIC_EFFECT_TEXT[r.effect]?.(r.value) ?? '';
  return RELIC_MILESTONES.find((m) => m.level === r.milestone)?.text(jobName) ?? '';
}

export function Hero() {
  const s = useGame()!;
  const nav = useNav();
  const [slotPick, setSlotPick] = useState<number | null>(null);
  const hl = heroLevel(totalExp(s));
  const top = [...s.jobs].sort((a, b) => b.exp - a.exp)[0];
  const topLv = top ? jobLevel(top.exp) : null;
  const cap = wardCap(s);
  const relics = activeRelics(s);

  return (
    <Screen onBack={nav.back} title={s.hero.name} sub={s.hero.title}
      right={<>
        <button className="icon-btn" aria-label="Journal" onClick={() => nav.push({ name: 'journal' })}><Icon name="book" /></button>
        <button className="icon-btn" aria-label="Settings" onClick={() => nav.push({ name: 'settings' })}><Icon name="settings" /></button>
      </>}>
      <Tip id="hero" />
      <div className="row" style={{ gap: 14 }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, border: '1.5px solid rgba(220,235,255,.7)', background: 'radial-gradient(circle at 50% 30%,#7cc4ff,#1b4aa8 70%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <span className="serif" style={{ fontWeight: 700, fontSize: 24 }}>{hl.level}</span>
        </div>
        <div className="grow col" style={{ gap: 4 }}>
          <span className="small muted" style={{ letterSpacing: '.12em' }}>HERO LEVEL</span>
          <Bar value={hl.into} max={hl.need} />
          <span className="small muted">{fmt(s.hero.crowns)} Crowns · {s.hero.tokens.adv} Adventure · {s.hero.tokens.gather} Gathering tokens</span>
        </div>
      </div>

      {top && topLv && (
        <div className="row" style={{ gap: 12 }}>
          <JobBadge job={top} size={44} />
          <div className="grow col" style={{ gap: 4 }}>
            <div className="row" style={{ gap: 10, alignItems: 'baseline' }}>
              <span className="small" style={{ letterSpacing: '.08em' }}>LEVEL {topLv.level}</span>
              <span className="serif" style={{ fontWeight: 700, fontSize: 20, color: 'var(--gold)' }}>{top.name.toUpperCase()}</span>
            </div>
            <Bar value={topLv.into} max={topLv.need} height={6} />
          </div>
        </div>
      )}

      <div className="row" style={{ gap: 12, alignItems: 'stretch', height: 300 }}>
        <div className="col" style={{ justifyContent: 'space-between', gap: 0 }}>
          {s.relicSlots.map((rid, i) => {
            const r = s.relics.find((x) => x.id === rid);
            return (
              <button key={i} onClick={() => { fx.tap(); setSlotPick(i); }} aria-label={r ? `Relic: ${r.name}` : 'Empty relic slot'}
                style={{ width: 50, height: 50, borderRadius: 9, border: r ? '1.5px solid #f0a640' : '1.5px dashed rgba(170,210,255,.4)', background: r ? 'linear-gradient(180deg,rgba(120,80,20,.6),rgba(40,24,6,.9))' : 'rgba(10,24,60,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {r && <Icon name="star" color="#ffe27a" fill="rgba(255,226,122,.25)" />}
              </button>
            );
          })}
        </div>
        <div className="grow" style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(170,210,255,.45)',
          background: 'radial-gradient(60% 45% at 50% 40%,rgba(170,225,255,.55),transparent 70%),linear-gradient(180deg,#0d3a8c,#1b56b8 50%,#0b2d73)' }}>
          {s.hero.portrait ? (
            <img src={s.hero.portrait} alt="Your portrait" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <button onClick={() => nav.push({ name: 'settings' })} style={{ position: 'absolute', inset: 0, border: 0, background: 'transparent', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 10 }}>
              <svg style={{ position: 'absolute', left: '50%', bottom: 0, marginLeft: -60 }} width="120" height="220" viewBox="0 0 140 250" aria-hidden="true">
                <defs><linearGradient id="sil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8f6ff" stopOpacity=".85" /><stop offset="1" stopColor="#4f8fe0" stopOpacity=".3" /></linearGradient></defs>
                <circle cx="70" cy="52" r="26" fill="url(#sil)" /><path d="M70 84c-30 0-48 18-52 50l-8 116h120l-8-116c-4-32-22-50-52-50z" fill="url(#sil)" />
              </svg>
              <span style={{ position: 'relative', fontSize: 11, letterSpacing: '.1em', color: '#e6f2ff' }}>TAP TO SET PORTRAIT</span>
            </button>
          )}
        </div>
        <div className="col" style={{ justifyContent: 'space-between', gap: 0 }}>
          {Array.from({ length: cap }, (_, i) => (
            <span key={i} role="img" aria-label={i < s.hero.wards ? 'Ward ready' : `Ward recharging, ${s.hero.wardProgress} of 7 duties`}
              style={{ width: 50, height: 50, borderRadius: 9, border: i < s.hero.wards ? '1.5px solid #8fdcff' : '1.5px dashed rgba(143,220,255,.5)', background: i < s.hero.wards ? 'linear-gradient(180deg,rgba(80,120,200,.55),rgba(20,40,96,.85))' : 'rgba(10,24,60,.6)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
              <svg width={i < s.hero.wards ? 20 : 14} height={i < s.hero.wards ? 26 : 18} viewBox="0 0 14 18" aria-hidden="true"><path d="M7 0l6 6-6 12L1 6z" fill={i < s.hero.wards ? '#9fe0ff' : 'none'} stroke={i < s.hero.wards ? '#e8f8ff' : '#8fb4e6'} strokeWidth="1" /></svg>
              {i === s.hero.wards && <span style={{ fontSize: 9, color: '#cfe3ff' }}>{s.hero.wardProgress}/7</span>}
            </span>
          ))}
          {Array.from({ length: Math.max(0, 5 - cap) }, (_, i) => {
            const b = s.buffs[i];
            return (
              <span key={`b${i}`} role="img" aria-label={b ? `${CONSUMABLES[b.key]?.name}, ${b.remaining} left` : 'No active buff'}
                style={{ width: 50, height: 50, borderRadius: 9, border: b ? '1.5px solid #b28cff' : '1.5px dashed rgba(170,210,255,.25)', background: 'rgba(10,24,60,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                {b && <><Icon name="flask" color="#e2d6ff" size={20} /><span style={{ fontSize: 9, color: '#e2d6ff' }}>×{b.remaining}</span></>}
              </span>
            );
          })}
        </div>
      </div>
      <div className="spread small muted" style={{ marginTop: -6, letterSpacing: '.12em', fontSize: 10 }}><span>RELICS</span><span>WARDS · BUFFS</span></div>

      {(['hearth', 'upkeep', 'craft'] as Group[]).map((g) => {
        const jobs = s.jobs.filter((j) => j.group === g);
        return (
          <div key={g} className="col" style={{ gap: 8 }}>
            <span className="row" style={{ gap: 8 }}><GroupLabel group={g} /><span className="small muted">{GROUPS[g].role} · {s.hero.favors[g]} Favor{s.hero.favors[g] === 1 ? '' : 's'}</span></span>
            <div className="row wrap" style={{ gap: 14 }}>
              {jobs.map((j) => (
                <button key={j.id} onClick={() => nav.push({ name: 'job', id: j.id })} aria-label={`${j.name}, level ${jobLevel(j.exp).level}`}
                  style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 58 }}>
                  <JobBadge job={j} size={48} />
                  <b style={{ fontSize: 15 }}>{jobLevel(j.exp).level}</b>
                  <span style={{ fontSize: 10, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 58 }}>{j.name}</span>
                </button>
              ))}
              {g === 'craft' && (
                <button onClick={() => nav.push({ name: 'jobForm' })} aria-label="Add a job"
                  style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 58, color: 'var(--muted)' }}>
                  <span style={{ width: 48, height: 48, borderRadius: 8, border: '1.5px dashed rgba(170,210,255,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" color="#cfe3ff" /></span>
                  <b style={{ fontSize: 13 }}>New</b>
                </button>
              )}
            </div>
          </div>
        );
      })}

      <AnimatePresence>
        {slotPick !== null && (
          <Sheet title={`Relic slot ${slotPick + 1}`} onClose={() => setSlotPick(null)}>
            {s.relics.length === 0 && <div className="empty">Relics are earned when a job reaches level 10, 20, 30, 40 and 50.</div>}
            {s.relics.map((r) => {
              const job = jobById(s, r.jobId);
              const inSlot = s.relicSlots.indexOf(r.id);
              return (
                <button key={r.id} className={`panel row${inSlot === slotPick ? ' gold' : ''}`} style={{ textAlign: 'left' }}
                  onClick={() => {
                    fx.tap();
                    act((g) => {
                      g.relicSlots = g.relicSlots.map((x) => (x === r.id ? null : x));
                      g.relicSlots[slotPick] = r.id;
                    });
                    setSlotPick(null);
                  }}>
                  <Icon name="star" color="#ffe27a" fill="rgba(255,226,122,.25)" size={28} />
                  <span className="grow col" style={{ gap: 2 }}>
                    <b className="serif">{r.name}</b>
                    <span className="small" style={{ color: '#ffe27a' }}>{relicText(r, job?.name ?? 'Job')}</span>
                    <span className="small muted">{r.jobId ? `${job?.name} Lv ${r.milestone}` : 'Traveller gift'}{inSlot >= 0 ? ` · in slot ${inSlot + 1}` : ''}</span>
                  </span>
                </button>
              );
            })}
            {s.relicSlots[slotPick] && (
              <GoldButton onClick={() => { act((g) => { g.relicSlots[slotPick] = null; }); setSlotPick(null); }}>Empty this slot</GoldButton>
            )}
            <span className="small muted">Active relics: {relics.length} of 5.</span>
          </Sheet>
        )}
      </AnimatePresence>
    </Screen>
  );
}
