import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { fmt } from '../game/core';
import { GROUPS, materialOf } from '../game/data';
import { today, jobById } from '../game/engine';
import { canFulfil, daysLeft, fulfil, rewardLabel, travellerDef, type Visit } from '../game/travellers';
import type { Group, Item } from '../game/types';
import { useNav } from '../nav';
import { act, saveNow, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GoldButton, JobBadge, Sheet } from '../ui/kit';
import { ItemCard } from './JobDetail';
import art from '../art/v2.json';

const PORTRAITS = (art as { travellers?: Record<string, unknown> }).travellers ?? {};

export function TravellerPortrait({ k, size = 64 }: { k: string; size?: number }) {
  const d = travellerDef(k);
  return (
    <span style={{ width: size, height: size, flex: 'none', borderRadius: '50%', border: `2px solid ${d.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: `radial-gradient(circle at 50% 35%, ${d.color}55, #0d1a40 72%)`, overflow: 'hidden', boxShadow: `0 0 16px ${d.color}55` }}>
      {PORTRAITS[k] ? (
        <img src={`./art/v2/travellers/${k}.png`} alt="" draggable={false}
          style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%' }} />
      ) : <Icon name={d.icon} size={size * 0.48} color={d.color} />}
    </span>
  );
}

function Need({ label, have, need, color }: { label: string; have: number; need: number; color?: string }) {
  return (
    <div className="spread small">
      <span className="row" style={{ gap: 8 }}>{color && <span style={{ width: 11, height: 11, transform: 'rotate(45deg)', borderRadius: 2, background: color, display: 'inline-block' }} />}{label}</span>
      <b style={{ color: have >= need ? '#86d69c' : '#f2a36b' }}>{have} / {need}</b>
    </div>
  );
}

export function Visitors() {
  const s = useGame()!;
  const nav = useNav();
  const [pick, setPick] = useState<Visit | null>(null);
  const [result, setResult] = useState<{ text: string; item?: Item; k: string } | null>(null);
  const day = today(s);
  const present = s.travellers?.present.filter((v) => !v.done) ?? [];
  const next = s.travellers?.nextArrival;

  const hand = (v: Visit, jobId?: string) => {
    const res = act((g) => fulfil(g, v.id, jobId));
    if (typeof res === 'string') { fx.error(); return; }
    saveNow();
    fx.levelUp();
    setPick(null);
    setResult({ text: res.text, item: res.item, k: v.key });
  };

  return (
    <>
      <span className="small" style={{ color: '#cfe3ff' }}>Travellers stay a few days. Bring what they ask for and they reward you. If they leave first, nothing is lost.</span>
      {!present.length && <div className="empty">No one is visiting right now.{next ? ` Someone should arrive within ${Math.max(1, Math.round((new Date(`${next}T12:00:00`).getTime() - Date.now()) / 86400000) + 1)} days.` : ''}</div>}
      {present.map((v) => {
        const d = travellerDef(v.key);
        const ok = canFulfil(s, v);
        const left = daysLeft(v, day);
        return (
          <motion.div key={v.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="ffwin col" style={{ padding: 14, gap: 10 }}>
            <div className="row" style={{ gap: 12 }}>
              <TravellerPortrait k={v.key} />
              <div className="grow col" style={{ gap: 2 }}>
                <b className="serif" style={{ fontSize: 17 }}>{d.name}</b>
                <span className="small" style={{ color: '#cfe3ff' }}>{d.epithet}</span>
                <span className="small" style={{ color: left <= 1 ? '#ffb347' : '#9fb8e0' }}>{left <= 1 ? 'Leaving after today' : `In town ${left} more days`}</span>
              </div>
            </div>
            <span style={{ fontStyle: 'italic', fontSize: 14 }}>"{d.greeting}"</span>
            <div className="col" style={{ gap: 4 }}>
              <span className="label" style={{ color: '#cfe3ff' }}>Asks for</span>
              {Object.entries(v.favors).map(([g, n]) => <Need key={g} label={`${GROUPS[g as Group].name} Favors`} have={s.hero.favors[g as Group]} need={n ?? 0} />)}
              {Object.entries(v.materials).map(([k, n]) => <Need key={k} label={materialOf(k)?.name ?? k} have={s.materials[k] ?? 0} need={n} color={materialOf(k)?.color} />)}
            </div>
            <div className="col" style={{ gap: 2 }}>
              <span className="label" style={{ color: '#cfe3ff' }}>Offers</span>
              <span className="small" style={{ color: '#ffe27a' }}>{rewardLabel(v)}</span>
              <span className="small">+ {fmt(v.reward.crowns)} Crowns</span>
            </div>
            <GoldButton disabled={!ok} onClick={() => (v.reward.kind === 'gear' ? setPick(v) : hand(v))}>{ok ? 'Hand it over' : 'Not enough yet'}</GoldButton>
          </motion.div>
        );
      })}
      <span className="small muted">Favors come from duties: each completed duty gives 1 Favor of its job's group.</span>

      <AnimatePresence>
        {pick && (
          <Sheet title="Who should get the gear?" onClose={() => setPick(null)}>
            {s.jobs.map((j) => (
              <button key={j.id} className="panel row" style={{ textAlign: 'left', padding: 10 }} onClick={() => hand(pick, j.id)}>
                <JobBadge job={j} size={36} /><b className="grow">{j.name}</b><Icon name="check" color="#9fb8e0" />
              </button>
            ))}
          </Sheet>
        )}
        {result && (
          <Sheet title="Request fulfilled" onClose={() => setResult(null)}>
            <div className="row" style={{ gap: 12 }}>
              <TravellerPortrait k={result.k} size={56} />
              <span style={{ fontStyle: 'italic' }}>"{travellerDef(result.k).thanks}"</span>
            </div>
            <span className="small" style={{ color: '#ffe27a' }}>{result.text}.</span>
            {result.item && <ItemCard item={result.item} job={jobById(s, result.item.jobId)} />}
            <div className="row">
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setResult(null)}>Done</button>
              {result.item && <GoldButton style={{ flex: 1 }} onClick={() => { const id = result.item!.jobId; setResult(null); nav.push({ name: 'job', id }); }}>Equip it</GoldButton>}
              {!result.item && /crate/.test(result.text) && <GoldButton style={{ flex: 1 }} onClick={() => { setResult(null); nav.push({ name: 'crates' }); }}>Open crate</GoldButton>}
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}
