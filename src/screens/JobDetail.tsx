import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel, RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { GROUPS, SLOTS, TIER_LEVELS, themeOf, tierForLevel, traitDef } from '../game/data';
import { equip, equippedItems, isEquipped, itemScore, salvage, salvageValue, setCounts } from '../game/engine';
import type { Item, Job, Slot } from '../game/types';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Bar, GhostButton, GoldButton, JobBadge, Screen, Sheet } from '../ui/kit';
import { DUR_MAX, durOf, isBroken, isWorn, maxDur } from '../game/wear';
import { Tip, useStepOnOpen } from '../ui/Tutorial';
import { GearIcon } from '../ui/ArtIcon';

export function JobDetail({ id }: { id: string }) {
  const s = useGame()!;
  const nav = useNav();
  useStepOnOpen('gear');
  const [slot, setSlot] = useState<Slot | null>(null);
  const job = s.jobs.find((j) => j.id === id);
  if (!job) return <Screen title="Job" onBack={nav.back}><div className="empty">This job no longer exists.</div></Screen>;
  const lv = jobLevel(job.exp);
  const eq = s.equipped[job.id] ?? {};
  const items = equippedItems(s, job.id);
  const avgIlvl = items.length ? Math.round(items.reduce((a, i) => a + i.ilvl, 0) / items.length) : 0;
  const sets = setCounts(items);
  const bestSet = Object.entries(sets).sort((a, b) => b[1] - a[1])[0];
  const theme = themeOf(job.theme);
  const duties = s.duties.filter((d) => d.jobId === job.id && !d.archived);
  const g = GROUPS[job.group];
  const totals: Record<string, number> = {};
  for (const it of items) if (!isBroken(it)) for (const [k, v] of Object.entries(it.stats)) totals[k] = (totals[k] ?? 0) + v;
  const needFix = items.filter((it) => isBroken(it) || isWorn(it));
  const nextTier = TIER_LEVELS.find((l) => l > lv.level);

  return (
    <Screen onBack={nav.back} title={job.name} sub={`${g.name} · ${g.role} · ${theme.name} gear`}
      right={<button className="icon-btn" aria-label="Edit job" onClick={() => nav.push({ name: 'jobForm', id: job.id })}><Icon name="edit" /></button>}>
      <Tip id="job" />
      <div className="row" style={{ gap: 14 }}>
        <JobBadge job={job} size={56} />
        <div className="grow col" style={{ gap: 5 }}>
          <div className="spread"><span className="serif gold-text" style={{ fontSize: 20, fontWeight: 700 }}>Level {lv.level}</span><span className="small muted">{lv.need ? `${fmt(lv.into)} / ${fmt(lv.need)}` : 'MAX'}</span></div>
          <Bar value={lv.into} max={lv.need || 1} height={8} />
          <span className="small muted">Item level {avgIlvl}{bestSet && bestSet[1] >= 2 ? ` · ${theme.sets[Number(bestSet[0]) - 1]} set ${bestSet[1]}/12` : ''}</span>
        </div>
      </div>

      <div className="row wrap small" style={{ gap: '4px 14px', color: 'var(--ink-2)' }}>
        {[g.primaryA, g.primaryB, 'Haste', 'Fortune'].map((k) => <span key={k}>{k} <b>{totals[k] ?? 0}</b></span>)}
      </div>

      {needFix.length > 0 && (
        <button className="panel row" onClick={() => nav.push({ name: 'workbench' })} style={{ textAlign: 'left', borderColor: 'rgba(242,107,107,.7)', padding: 12 }}>
          <Icon name="hammer" color="#f2a36b" />
          <span className="grow small">{needFix.filter(isBroken).length ? `${needFix.filter(isBroken).length} broken piece${needFix.filter(isBroken).length > 1 ? 's give' : ' gives'} nothing until repaired.` : `${needFix.length} piece${needFix.length > 1 ? 's are' : ' is'} badly worn.`} Repair at the Workbench.</span>
        </button>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>
        {SLOTS.map((sd) => {
          const it = s.items.find((x) => x.id === eq[sd.slot]);
          const locked = lv.level < sd.unlock;
          const hasUpgrade = !locked && s.items.some((x) => x.jobId === job.id && slotMatches(x.slot, sd.slot) && !isEquipped(s, x.id) && TIER_LEVELS[x.tier - 1] <= lv.level && (!it || itemScore(x) > itemScore(it)));
          return (
            <button key={sd.slot} disabled={locked} onClick={() => { fx.tap(); setSlot(sd.slot); }} aria-label={`${sd.label}${it ? `: ${it.name}` : locked ? `, unlocks at level ${sd.unlock}` : ', empty'}`}
              style={{ position: 'relative', height: 82, borderRadius: 9, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, fontSize: 11, fontWeight: 600,
                border: locked ? '1.5px dashed rgba(170,210,255,.3)' : `1.5px solid ${it ? RARITY_COLORS[it.rarity] : 'rgba(170,210,255,.45)'}`,
                background: locked ? 'rgba(10,24,60,.5)' : 'linear-gradient(180deg,rgba(80,120,200,.5),rgba(20,40,96,.85))', color: locked ? '#9fb8e0' : '#e6efff' }}>
              {locked ? <Icon name="lock" size={16} /> : <GearIcon slot={sd.slot} theme={job.theme} size={34} dim={!it} />}
              {sd.label}
              <span style={{ fontSize: 9, fontWeight: 500, color: it && isBroken(it) ? '#f26b6b' : it && isWorn(it) ? '#f2a36b' : '#b9cdf0' }}>{locked ? `Lv ${sd.unlock}` : it ? (isBroken(it) ? 'BROKEN' : isWorn(it) ? 'worn' : `iLv ${it.ilvl}`) : 'empty'}</span>
              {hasUpgrade && <span className="badge" style={{ minWidth: 14, height: 14, padding: 0, top: -4, right: -4, background: '#ffe27a', borderColor: '#fff' }} />}
            </button>
          );
        })}
      </div>

      <div className="panel row" style={{ borderStyle: 'dashed', background: 'var(--panel-2)' }}>
        <Icon name={nextTier ? 'lock' : 'star'} color="#9fb8e0" />
        <div className="col" style={{ gap: 2 }}>
          {nextTier ? (
            <>
              <b style={{ fontSize: 14 }}>Next tier at Lv {nextTier}: {theme.sets[tierForLevel(nextTier) - 1]} set</b>
              <span className="small muted">Current tier: {theme.sets[tierForLevel(lv.level) - 1]} · Drops from {job.name} crates</span>
            </>
          ) : <b style={{ fontSize: 14 }}>Final tier reached: {theme.sets[9]}</b>}
        </div>
      </div>

      <div className="spread" style={{ alignItems: 'center' }}>
        <span className="label">Duties ({duties.length})</span>
        <button className="chip" onClick={() => nav.push({ name: 'dutyForm', jobId: job.id })}><Icon name="plus" size={16} />Add</button>
      </div>
      {duties.map((d) => (
        <button key={d.id} className="panel spread" style={{ padding: 12, textAlign: 'left' }} onClick={() => nav.push({ name: 'dutyForm', id: d.id })}>
          <span>{d.name}</span>
          <span className="small muted">{d.cadence.type === 'honeydo' ? (d.done ? 'Done' : 'Honey-Do') : `Chain ×${d.chain} · best ${d.bestChain}`}</span>
        </button>
      ))}

      <AnimatePresence>
        {slot && <SlotSheet job={job} slot={slot} onClose={() => setSlot(null)} />}
      </AnimatePresence>
    </Screen>
  );
}

const slotMatches = (a: Slot, b: Slot) => a === b || (a.startsWith('ring') && b.startsWith('ring'));

function SlotSheet({ job, slot, onClose }: { job: Job; slot: Slot; onClose: () => void }) {
  const s = useGame()!;
  const lv = jobLevel(job.exp).level;
  const eqId = s.equipped[job.id]?.[slot];
  const current = s.items.find((x) => x.id === eqId);
  const others = s.items.filter((x) => x.jobId === job.id && slotMatches(x.slot, slot) && x.id !== eqId).sort((a, b) => itemScore(b) - itemScore(a));
  const label = SLOTS.find((x) => x.slot === slot)!.label;

  return (
    <Sheet title={`${job.name} · ${label}`} onClose={onClose}>
      {current ? <ItemCard item={current} job={job} equipped /> : <div className="empty" style={{ padding: 10 }}>Nothing equipped.</div>}
      {others.length > 0 && <span className="label">In your bags</span>}
      {others.map((it) => {
        const tooHigh = TIER_LEVELS[it.tier - 1] > lv;
        return (
          <div key={it.id} className="col" style={{ gap: 8 }}>
            <ItemCard item={it} job={job} compare={current} />
            <div className="row">
              <GhostButton style={{ flex: 1 }} onClick={() => { act((g) => salvage(g, it.id)); fx.reveal(0); }}>Salvage +{salvageValue(it)}</GhostButton>
              <GoldButton style={{ flex: 2 }} disabled={tooHigh} onClick={() => { act((g) => { equip(g, it.id); if (slot.startsWith('ring') && g.equipped[job.id]) { /* ring placement handled in equip */ } }); fx.reveal(it.rarity); onClose(); }}>
                {tooHigh ? `Requires Lv ${TIER_LEVELS[it.tier - 1]}` : 'Equip'}
              </GoldButton>
            </div>
          </div>
        );
      })}
      {others.length === 0 && <span className="small muted">More {label.toLowerCase()} gear drops from {job.name} crates.</span>}
    </Sheet>
  );
}

/** Durability bar with cracks; broken gear is called out because it gives nothing. */
export function Durability({ item }: { item: Item }) {
  const d = durOf(item);
  const max = maxDur(item);
  const broken = isBroken(item);
  const worn = isWorn(item);
  const color = broken ? '#f26b6b' : worn ? '#f2a36b' : '#86d69c';
  return (
    <div className="col" style={{ gap: 3 }}>
      <div className="spread small">
        <span style={{ color: broken ? color : '#cfe3ff' }}>{broken ? 'Broken: no stats or bonuses until repaired' : worn ? 'Worn: repair soon' : 'Durability'}</span>
        <span style={{ color }}>{d} / {max}{item.cracks ? ` · ${item.cracks} crack${item.cracks > 1 ? 's' : ''}` : ''}</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,.1)', overflow: 'hidden', width: `${(max / DUR_MAX) * 100}%` }}>
        <div style={{ width: `${(d / max) * 100}%`, height: '100%', background: color }} />
      </div>
    </div>
  );
}

export function ItemCard({ item, job, compare, equipped }: { item: Item; job?: Job; compare?: Item; equipped?: boolean }) {
  const s = useGame();
  const themeKey = (job ?? s?.jobs.find((j) => j.id === item.jobId))?.theme;
  const c = RARITY_COLORS[item.rarity];
  const label = SLOTS.find((x) => x.slot === item.slot)!.label;
  return (
    <div className="panel col" style={{ gap: 8, borderColor: c, borderWidth: 1.5, background: 'linear-gradient(170deg, rgba(28,62,130,.9), rgba(6,16,46,.95))', boxShadow: item.rarity >= 2 ? `0 0 18px ${c}33` : undefined }}>
      <div className="row" style={{ gap: 12 }}>
        <span style={{ width: 52, height: 52, flex: 'none', borderRadius: 8, border: `1.5px solid ${c}`, background: `radial-gradient(circle, ${c}33, #0f2140 70%)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <GearIcon item={item} theme={themeKey} size={42} />
        </span>
        <div className="grow col" style={{ gap: 2 }}>
          <span className="serif" style={{ fontWeight: 600, fontSize: 16, color: c }}>{item.name}</span>
          <span className="small muted">{label} · {RARITY_NAMES[item.rarity]} · Item level {item.ilvl}{equipped ? ' · Equipped' : ''}</span>
        </div>
      </div>
      <span className="small" style={{ color: '#9be3a8' }}>{job?.name ?? ''} Lv {TIER_LEVELS[item.tier - 1]}+</span>
      <Durability item={item} />
      {Object.entries(item.stats).map(([k, v]) => {
        const d = compare ? v - (compare.stats[k] ?? 0) : 0;
        return (
          <div key={k} className="spread" style={{ fontSize: 13 }}>
            <span style={{ color: '#cfe3ff' }}>{k}</span>
            <span>+{v}{compare && d !== 0 && <span style={{ color: d > 0 ? '#86d69c' : '#f2a36b' }}> {d > 0 ? '▲' : '▼'} {Math.abs(d)}</span>}</span>
          </div>
        );
      })}
      {item.traits.length > 0 && (
        <div className="col" style={{ gap: 4, borderTop: '1px solid rgba(170,210,255,.25)', paddingTop: 8 }}>
          {item.traits.map((t, i) => {
            const td = traitDef(t.key);
            return (
              <span key={i} style={{ fontSize: 13, color: td.legendary ? '#f0a640' : '#ffe27a', opacity: td.phase2 ? 0.6 : 1 }}>
                {td.text(t.value, job?.name ?? 'Job')}{td.phase2 ? ' (adventures)' : ''}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
