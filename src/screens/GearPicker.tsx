import { ELEMENT_INFO } from '../adventure/elements';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { jobLevel, RARITY_COLORS } from '../game/core';
import { SLOTS, TIER_LEVELS } from '../game/data';
import { equip, itemScore, jobById, salvage, salvageValue } from '../game/engine';
import type { GameState, Item, Job, Slot } from '../game/types';
import { isBroken } from '../game/wear';
import { act, useGame } from '../store';
import { GearIcon } from '../ui/ArtIcon';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, Sheet } from '../ui/kit';
import { ItemCard } from './JobDetail';

export const slotMatches = (a: Slot, b: Slot) => a === b || (a.startsWith('ring') && b.startsWith('ring'));

/** What this item would replace if equipped (rings compare against the weaker ring). */
export function equippedFor(s: GameState, it: Item): Item | undefined {
  const eq = s.equipped[it.jobId] ?? {};
  const keys: Slot[] = it.slot.startsWith('ring') ? ['ring1', 'ring2'] : [it.slot];
  const worn = keys.map((k) => s.items.find((x) => x.id === eq[k])).filter((x): x is Item => !!x);
  return worn.sort((a, b) => itemScore(a) - itemScore(b))[0];
}

/** A compact square for one item: picture, rarity border, item level, upgrade or lock marker. */
export function ItemTile({ item, theme, onClick, better, locked, equipped }: { item: Item; theme?: string; onClick: () => void; better?: boolean; locked?: boolean; equipped?: boolean }) {
  const c = RARITY_COLORS[item.rarity];
  return (
    <button onClick={() => { fx.tap(); onClick(); }} aria-label={`${item.name}, item level ${item.ilvl}${better ? ', upgrade' : ''}${locked ? ', level too low' : ''}`}
      style={{ position: 'relative', aspectRatio: '1', borderRadius: 10, border: `${equipped ? 2.5 : 1.5}px solid ${equipped ? '#ffe27a' : c}`, padding: 0,
        background: `radial-gradient(circle at 50% 42%, ${c}40, #0c1b3c 72%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: item.rarity >= 3 ? `0 0 10px ${c}55` : undefined }}>
      <span style={{ opacity: locked || isBroken(item) ? 0.45 : 1, display: 'flex' }}><GearIcon item={item} theme={theme} size={44} /></span>
      <span style={{ position: 'absolute', bottom: 2, right: 4, fontSize: 10, fontWeight: 700, color: '#e6efff', textShadow: '0 1px 2px #000' }}>{item.ilvl}</span>
      {better && !locked && <span style={{ position: 'absolute', top: 2, right: 3, color: '#86d69c', fontSize: 13, fontWeight: 800, textShadow: '0 1px 2px #000' }}>▲</span>}
      {locked && <span style={{ position: 'absolute', top: 3, right: 3, display: 'flex' }}><Icon name="lock" size={13} color="#f2a36b" /></span>}
      {isBroken(item) && <span style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, fontWeight: 800, color: '#f26b6b', textShadow: '0 1px 2px #000' }}>BROKEN</span>}
      {equipped && <span style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, fontWeight: 800, color: '#ffe27a', textShadow: '0 1px 2px #000' }}>ON</span>}
      {item.el && <span title={ELEMENT_INFO[item.el].name} style={{ position: 'absolute', bottom: 4, left: 4, width: 9, height: 9, borderRadius: 5, background: ELEMENT_INFO[item.el].color, boxShadow: '0 0 4px #000' }} />}
    </button>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>{children}</div>;
}

/** One item up close: its card compared to what it would replace, with Equip and Cancel. */
export function ItemDetail({ item, onDone, onCancel }: { item: Item; onDone: () => void; onCancel: () => void }) {
  const s = useGame()!;
  const job = jobById(s, item.jobId);
  const current = equippedFor(s, item);
  const isOn = Object.values(s.equipped[item.jobId] ?? {}).includes(item.id);
  const lv = job ? jobLevel(job.exp).level : 0;
  const need = TIER_LEVELS[item.tier - 1];
  const slotNeed = item.slot.startsWith('ring') ? 18 : SLOTS.find((x) => x.slot === item.slot)!.unlock;
  const req = Math.max(need, slotNeed);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="col" style={{ gap: 10 }}>
      <ItemCard item={item} job={job} compare={isOn ? undefined : current} equipped={isOn} />
      {!isOn && (current
        ? <span className="small muted">Replaces <b style={{ color: RARITY_COLORS[current.rarity] }}>{current.name}</b> (iLv {current.ilvl}). ▲ ▼ show the change.</span>
        : <span className="small muted">Nothing is equipped in this slot yet.</span>)}
      {isOn ? (
        <GhostButton onClick={onCancel}>Back</GhostButton>
      ) : (
        <>
          <div className="row">
            <GhostButton style={{ flex: 1 }} onClick={onCancel}>Cancel</GhostButton>
            <GoldButton style={{ flex: 2 }} disabled={lv < req} onClick={() => { act((g) => equip(g, item.id)); fx.reveal(item.rarity); onDone(); }}>
              {lv < req ? `Requires Lv ${req}` : 'Equip'}
            </GoldButton>
          </div>
          {confirm ? (
            <div className="panel col" style={{ gap: 8, borderColor: '#f2a36b' }}>
              <span className="small">Salvage <b style={{ color: RARITY_COLORS[item.rarity] }}>{item.name}</b> for {salvageValue(item)} Crowns? It's gone for good.</span>
              <div className="row">
                <GhostButton style={{ flex: 1 }} onClick={() => setConfirm(false)}>Keep it</GhostButton>
                <button className="btn-ghost" style={{ flex: 1, color: '#f2a36b', borderColor: '#f2a36b' }} onClick={() => { act((g) => salvage(g, item.id)); fx.reveal(0); onCancel(); }}>Salvage</button>
              </div>
            </div>
          ) : (
            <button className="small" style={{ border: 0, background: 'transparent', color: '#9fb8e0', textDecoration: 'underline', padding: 4 }} onClick={() => { fx.tap(); setConfirm(true); }}>
              Salvage for {salvageValue(item)} Crowns
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** Tap a gear slot: see what's on, then every spare piece that fits as a tile. */
export function SlotSheet({ job, slot, onClose }: { job: Job; slot: Slot; onClose: () => void }) {
  const s = useGame()!;
  const [pick, setPick] = useState<string | null>(null);
  const lv = jobLevel(job.exp).level;
  const eqId = s.equipped[job.id]?.[slot];
  const current = s.items.find((x) => x.id === eqId);
  const others = s.items.filter((x) => x.jobId === job.id && slotMatches(x.slot, slot) && x.id !== eqId && !Object.values(s.equipped[job.id] ?? {}).includes(x.id))
    .sort((a, b) => itemScore(b) - itemScore(a));
  const label = SLOTS.find((x) => x.slot === slot)!.label;
  const picked = pick ? s.items.find((x) => x.id === pick) : undefined;

  return (
    <Sheet title={`${job.name} · ${label}`} onClose={onClose}>
      {picked ? (
        <ItemDetail item={picked} onDone={onClose} onCancel={() => setPick(null)} />
      ) : (
        <>
          <span className="label">Equipped</span>
          {current ? (
            <div className="panel row" style={{ gap: 12, borderColor: RARITY_COLORS[current.rarity] }}>
              <span style={{ width: 52, flex: 'none' }}><ItemTile item={current} theme={job.theme} onClick={() => setPick(current.id)} /></span>
              <span className="grow col" style={{ gap: 2 }}>
                <b className="serif" style={{ color: RARITY_COLORS[current.rarity] }}>{current.name}</b>
                <span className="small muted">Item level {current.ilvl} · tap for details</span>
              </span>
            </div>
          ) : <div className="empty" style={{ padding: 10 }}>Nothing equipped.</div>}
          <span className="label">In your bags ({others.length})</span>
          {others.length > 0 ? (
            <TileGrid>
              {others.map((it) => (
                <ItemTile key={it.id} item={it} theme={job.theme} onClick={() => setPick(it.id)}
                  better={!current || itemScore(it) > itemScore(current)} locked={TIER_LEVELS[it.tier - 1] > lv} />
              ))}
            </TileGrid>
          ) : <span className="small muted">More {label.toLowerCase()} gear drops from {job.name} crates.</span>}
          {others.length > 0 && <span className="small muted">Best first. ▲ marks an upgrade. Tap one to compare.</span>}
        </>
      )}
    </Sheet>
  );
}
