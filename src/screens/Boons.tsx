import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { clampRarity, RARITY_COLORS, RARITY_NAMES, uid } from '../game/core';
import { redeemBoon } from '../game/engine';
import type { Rarity } from '../game/types';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Divider, GhostButton, GoldButton, RarityTag, Screen, Sheet } from '../ui/kit';
import { Tip } from '../ui/Tutorial';

export function Boons() {
  const s = useGame()!;
  const nav = useNav();
  const [edit, setEdit] = useState<string | 'new' | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  return (
    <Screen title="Boons" sub="Real-world rewards you have earned" onBack={nav.back}>
      <Tip id="boons" />
      <Divider label={`Earned (${s.boons.length})`} />
      {s.boons.length === 0 && <div className="empty">No Boons waiting. Finish 70% of a week's duties on time to earn one; better weeks earn bigger treats. Skips count as misses.</div>}
      <AnimatePresence initial={false}>
        {s.boons.map((b) => (
          <motion.div key={b.id} layout exit={{ opacity: 0, scale: 0.9 }} className="panel row" style={{ borderColor: RARITY_COLORS[b.rarity], boxShadow: `0 0 14px ${RARITY_COLORS[b.rarity]}33` }}>
            <Icon name="gift" color={RARITY_COLORS[b.rarity]} size={28} />
            <div className="grow col" style={{ gap: 2 }}>
              <b className="serif">{b.name}</b>
              <RarityTag rarity={b.rarity} />
            </div>
            {confirm === b.id ? (
              <button className="btn-gold" style={{ height: 44, fontSize: 12 }} onClick={() => { act((g) => redeemBoon(g, b.id)); fx.reveal(b.rarity); setConfirm(null); }}>Enjoy it</button>
            ) : (
              <button className="btn-ghost" style={{ height: 44 }} onClick={() => { fx.tap(); setConfirm(b.id); }}>Redeem</button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      <Divider label="Your Boon list" />
      <span className="small muted">These are what a strong week can earn: 70% on time for Common, 80% Uncommon, 90% Rare, 95% Epic, a perfect week of 10+ for Legendary.</span>
      {[...s.boonDefs].sort((a, b) => a.rarity - b.rarity).map((d) => (
        <button key={d.id} className="panel row" style={{ textAlign: 'left', padding: 12 }} onClick={() => setEdit(d.id)}>
          <RarityTag rarity={d.rarity} />
          <span className="grow">{d.name}</span>
          <span className="small muted">{d.cooldownDays}d</span>
        </button>
      ))}
      <GhostButton onClick={() => setEdit('new')}><Icon name="plus" size={16} /> Add a Boon</GhostButton>

      <AnimatePresence>
        {edit && <BoonEditor id={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      </AnimatePresence>
    </Screen>
  );
}

function BoonEditor({ id, onClose }: { id?: string; onClose: () => void }) {
  const s = useGame()!;
  const d = id ? s.boonDefs.find((x) => x.id === id) : undefined;
  const [name, setName] = useState(d?.name ?? '');
  const [rarity, setRarity] = useState<Rarity>(d?.rarity ?? 1);
  const [cd, setCd] = useState(d?.cooldownDays ?? 3);
  const save = () => {
    if (!name.trim()) return;
    act((g) => {
      if (d) Object.assign(g.boonDefs.find((x) => x.id === d.id)!, { name: name.trim(), rarity, cooldownDays: cd });
      else g.boonDefs.push({ id: uid(), name: name.trim(), rarity, cooldownDays: cd });
    });
    onClose();
  };
  return (
    <Sheet title={d ? 'Edit Boon' : 'New Boon'} onClose={onClose}>
      <div className="field">
        <label htmlFor="boon-name">Reward</label>
        <input id="boon-name" className="input" value={name} maxLength={60} placeholder="e.g. Sleep in on Saturday" onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <span className="label">Rarity</span>
        <div className="row wrap" style={{ gap: 6 }}>
          {[0, 1, 2, 3, 4].map((r) => (
            <button key={r} className={`chip${rarity === r ? ' on' : ''}`} style={{ color: RARITY_COLORS[r] }} onClick={() => { fx.tap(); setRarity(clampRarity(r)); }}>{RARITY_NAMES[r]}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="boon-cd">Cooldown (days)</label>
        <input id="boon-cd" className="input" type="number" min={0} max={365} value={cd} onChange={(e) => setCd(Math.max(0, Math.min(365, Number(e.target.value) || 0)))} />
      </div>
      <GoldButton onClick={save} disabled={!name.trim()}>Save</GoldButton>
      {d && <GhostButton danger onClick={() => { act((g) => { g.boonDefs = g.boonDefs.filter((x) => x.id !== d.id); }); onClose(); }}>Remove from list</GhostButton>}
    </Sheet>
  );
}
