import { useState } from 'react';
import { fx } from '../fx/fx';
import { RARITY_COLORS } from '../game/core';
import { CONSUMABLES, materialOf } from '../game/data';
import { isEquipped, jobById, salvage, salvageValue, useConsumable } from '../game/engine';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GhostButton, GoldButton, Screen } from '../ui/kit';
import { ItemCard } from './JobDetail';
import type { Rarity } from '../game/types';
import { Tip } from '../ui/Tutorial';

export function Inventory({ tab: initial }: { tab?: string }) {
  const s = useGame()!;
  const nav = useNav();
  const [tab, setTab] = useState(initial ?? 'items');
  const [openItem, setOpenItem] = useState<string | null>(null);
  const bagGear = s.items.filter((i) => !isEquipped(s, i.id)).sort((a, b) => b.rarity - a.rarity || b.ilvl - a.ilvl);
  const mats = Object.entries(s.materials).filter(([, n]) => n > 0);

  return (
    <Screen title="Inventory" sub={`${s.hero.crowns.toLocaleString()} Crowns`} onBack={nav.back}>
      <Tip id="inventory" />
      <div className="seg">
        {[['items', 'Items'], ['gear', `Gear (${bagGear.length})`], ['materials', 'Materials']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { fx.tap(); setTab(k); }}>{l}</button>
        ))}
      </div>

      {tab === 'items' && (
        <>
          {Object.keys(s.consumables).length === 0 && <div className="empty">No consumables yet. Crates drop Elixirs, Charms and Draughts.</div>}
          {Object.entries(s.consumables).map(([k, n]) => {
            const c = CONSUMABLES[k];
            const active = s.buffs.find((b) => b.key === k);
            return (
              <div key={k} className="panel col" style={{ borderColor: RARITY_COLORS[c.rarity] }}>
                <div className="row">
                  <Icon name={c.icon} color={RARITY_COLORS[c.rarity]} size={28} />
                  <div className="grow col" style={{ gap: 2 }}>
                    <b className="serif">{c.name} <span className="muted">×{n}</span></b>
                    <span className="small" style={{ color: '#c3cadb' }}>{c.text}</span>
                    {active && <span className="small" style={{ color: '#cdb8ff' }}>Active: {active.remaining} left</span>}
                  </div>
                </div>
                <GoldButton onClick={() => { act((g) => useConsumable(g, k)); fx.reveal(c.rarity as Rarity); }}>Use</GoldButton>
              </div>
            );
          })}
          <div className="panel row">
            <Icon name="sword" color="#cfe3ff" />
            <span className="grow">Adventure Tokens <b>{s.hero.tokens.adv}</b> · Gathering Tokens <b>{s.hero.tokens.gather}</b></span>
          </div>
          <span className="small muted">Tokens and Favors power adventures, gathering and Travellers in later phases. They are saved up now.</span>
          <div className="panel row">
            <Icon name="heart" color="#cfe3ff" />
            <span className="grow">Favors · Hearth <b>{s.hero.favors.hearth}</b> · Upkeep <b>{s.hero.favors.upkeep}</b> · Craft <b>{s.hero.favors.craft}</b></span>
          </div>
        </>
      )}

      {tab === 'gear' && (
        <>
          {bagGear.length === 0 && <div className="empty">No spare gear. Equipped gear lives on each job's page.</div>}
          {bagGear.map((it) => {
            const job = jobById(s, it.jobId);
            return (
              <div key={it.id} className="col" style={{ gap: 8 }}>
                <button style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left' }} onClick={() => setOpenItem(openItem === it.id ? null : it.id)}>
                  <ItemCard item={it} job={job} />
                </button>
                {openItem === it.id && (
                  <div className="row">
                    <GhostButton style={{ flex: 1 }} onClick={() => { act((g) => salvage(g, it.id)); fx.reveal(0); }}>Salvage +{salvageValue(it)}</GhostButton>
                    {job && <GoldButton style={{ flex: 1 }} onClick={() => nav.push({ name: 'job', id: job.id })}>Open {job.name}</GoldButton>}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {tab === 'materials' && (
        <>
          {mats.length === 0 && <div className="empty">No materials yet. They drop from crates now and from adventures and gathering later.</div>}
          {mats.map(([k, n]) => {
            const m = materialOf(k);
            return (
              <div key={k} className="panel row">
                <span style={{ width: 28, height: 28, flex: 'none', transform: 'rotate(45deg)', borderRadius: 4, border: '1px solid rgba(255,255,255,.5)', background: m?.color }} />
                <span className="grow" style={{ marginLeft: 6 }}>{m?.name ?? k}</span>
                <b>×{n}</b>
              </div>
            );
          })}
        </>
      )}
    </Screen>
  );
}
