import { AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel, msUntilReset, newSeed, RARITY_COLORS, RARITY_NAMES } from '../game/core';
import {
  buyCatalogGear, buyConsumable, buyMaterial, buyStall, buyTitle, catalogGearPrice, CONSUMABLE_PRICES, ensureStall, materialBuyPrice,
  materialPrice, sellMaterial, SHOP_TITLES, unlockedBands,
} from '../game/bazaar';
import { CONSUMABLES, MATERIALS, materialOf, SLOTS, themeOf, tierForLevel } from '../game/data';
import { jobById, today, unlockedSlots } from '../game/engine';
import type { Item, Rarity, Slot, StallItem } from '../game/types';
import { useNav } from '../nav';
import { act, saveNow, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GoldButton, JobBadge, Screen, Sheet } from '../ui/kit';
import { ItemCard } from './JobDetail';
import { Visitors } from './Visitors';
import { Tip, useStepOnOpen } from '../ui/Tutorial';

type Tab = 'stall' | 'catalog' | 'sell' | 'visitors';

function Price({ n, ok }: { n: number; ok: boolean }) {
  return (
    <span className="row" style={{ gap: 4, color: ok ? '#1a1206' : '#5a2a10', fontWeight: 700, fontFamily: 'var(--sans)', letterSpacing: 0 }}>
      <Icon name="coin" size={16} color={ok ? '#1a1206' : '#5a2a10'} stroke={2} />{fmt(n)}
    </span>
  );
}

export function Bazaar({ tab: initialTab }: { tab?: string } = {}) {
  const s = useGame()!;
  const nav = useNav();
  useStepOnOpen('bazaar');
  const [tab, setTab] = useState<Tab>((initialTab as Tab) ?? 'stall');
  const [msg, setMsg] = useState('');
  const [got, setGot] = useState<Item | null>(null);
  const [confirm, setConfirm] = useState<null | { label: string; price: number; go: () => void }>(null);
  const [jobId, setJobId] = useState(s.jobs[0]?.id ?? '');
  const [slot, setSlot] = useState<Slot>('body');
  const [rarity, setRarity] = useState<0 | 1>(1);

  // Restock when the game day has changed.
  const day = today(s);
  useEffect(() => { if (s.bazaar?.day !== day) act((g) => { ensureStall(g); }); }, [day]);
  const stall = s.bazaar?.day === day ? s.bazaar : null;
  const hrs = Math.ceil(msUntilReset(new Date(), s.settings.dayResetHour) / 3600_000);

  const done = (r: true | string, label: string) => {
    if (r === true) { fx.reveal(1); saveNow(); setMsg(label); } else { fx.error(); setMsg(r); }
  };
  const ask = (label: string, price: number, go: () => void) => {
    if (price >= 500) setConfirm({ label, price, go });
    else go();
  };

  const stallLabel = (x: StallItem) =>
    x.kind === 'gear' ? x.item!.name : x.kind === 'consumable' ? CONSUMABLES[x.key!].name : x.kind === 'material' ? `${x.qty} × ${materialOf(x.key!)?.name}` : `Title: ${x.title}`;

  const job = jobById(s, jobId);
  const jlv = job ? jobLevel(job.exp).level : 1;
  const tier = tierForLevel(jlv);
  const slots: Slot[] = unlockedSlots(jlv).map((x) => x.slot).filter((x) => x !== 'ring2');
  const curSlot = slots.includes(slot) ? slot : slots[0];
  const gearPrice = catalogGearPrice(rarity, tier);
  const bands = unlockedBands(s);
  const visitors = s.travellers?.present.filter((v) => !v.done).length ?? 0;

  return (
    <Screen title="Bazaar" sub={`${fmt(s.hero.crowns)} Crowns`} onBack={nav.back}>
      <Tip id="bazaar" />
      <div className="seg">
        <button className={tab === 'visitors' ? 'on' : ''} onClick={() => { fx.tap(); setTab('visitors'); setMsg(''); }}>Visitors{visitors ? ` · ${visitors}` : ''}</button>
        <button className={tab === 'stall' ? 'on' : ''} onClick={() => { fx.tap(); setTab('stall'); setMsg(''); }}>Stall</button>
        <button className={tab === 'catalog' ? 'on' : ''} onClick={() => { fx.tap(); setTab('catalog'); setMsg(''); }}>Catalog</button>
        <button className={tab === 'sell' ? 'on' : ''} onClick={() => { fx.tap(); setTab('sell'); setMsg(''); }}>Sell</button>
      </div>
      {msg && <span className="small" style={{ color: 'var(--gold)' }}>{msg}</span>}
      {tab === 'visitors' && <Visitors />}

      {tab === 'stall' && (
        <>
          <span className="small" style={{ color: '#cfe3ff' }}>Fresh stock every day. Each item sells once. Restocks in about {hrs} hour{hrs === 1 ? '' : 's'}.</span>
          {stall?.stall.map((x) => {
            const sold = stall.bought.includes(x.id);
            const r: Rarity = x.kind === 'gear' ? x.item!.rarity : x.kind === 'consumable' ? (CONSUMABLES[x.key!].rarity as Rarity) : x.kind === 'material' ? (materialOf(x.key!)!.rarity + 1) as Rarity : 2;
            const j = x.item ? jobById(s, x.item.jobId) : null;
            return (
              <div key={x.id} className="panel col" style={{ gap: 8, borderColor: RARITY_COLORS[r], opacity: sold ? 0.5 : 1 }}>
                {x.kind === 'gear' && x.item ? <ItemCard item={x.item} job={j ?? undefined} /> : (
                  <div className="row">
                    <Icon name={x.kind === 'title' ? 'scroll' : x.kind === 'material' ? 'gem' : CONSUMABLES[x.key!].icon} color={RARITY_COLORS[r]} size={28} />
                    <div className="grow col" style={{ gap: 2 }}>
                      <b className="serif">{stallLabel(x)}</b>
                      <span className="small" style={{ color: '#c3cadb' }}>
                        {x.kind === 'consumable' ? `${CONSUMABLES[x.key!].text} 25% off today.` : x.kind === 'material' ? 'A crafting material, 20% off today.' : 'Show it under your name. 20% off today.'}
                      </span>
                    </div>
                  </div>
                )}
                <div className="spread" style={{ alignItems: 'center' }}>
                  <span className="small" style={{ color: RARITY_COLORS[r] }}>{x.kind === 'gear' ? `${RARITY_NAMES[r]} · for ${j?.name ?? 'a job'}` : ''}</span>
                  {sold ? <b className="small muted">SOLD</b> : (
                    <button className="btn-gold" style={{ height: 42, padding: '0 14px' }} disabled={s.hero.crowns < x.price}
                      onClick={() => ask(stallLabel(x), x.price, () => {
                        const res = act((g) => buyStall(g, x.id));
                        done(res, `Bought ${stallLabel(x)}.`);
                        if (res === true && x.item) setGot(x.item);
                      })}>
                      <Price n={x.price} ok={s.hero.crowns >= x.price} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}

      {tab === 'catalog' && (
        <>
          <span className="label">Gear (your current tier)</span>
          <div className="row wrap" style={{ gap: 8 }}>
            {s.jobs.map((j) => (
              <button key={j.id} className={`chip${jobId === j.id ? ' on' : ''}`} style={{ paddingLeft: 6 }} onClick={() => { fx.tap(); setJobId(j.id); }}>
                <JobBadge job={j} size={26} />{j.name}
              </button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6 }}>
            {slots.map((sl) => (
              <button key={sl} className={`chip${curSlot === sl ? ' on' : ''}`} style={{ justifyContent: 'center', padding: '6px 2px', fontSize: 12 }} onClick={() => { fx.tap(); setSlot(sl); }}>
                {SLOTS.find((x) => x.slot === sl)!.label}
              </button>
            ))}
          </div>
          <div className="seg">
            <button className={rarity === 0 ? 'on' : ''} onClick={() => setRarity(0)}>Common</button>
            <button className={rarity === 1 ? 'on' : ''} onClick={() => setRarity(1)}>Uncommon</button>
          </div>
          {job && (
            <div className="panel spread" style={{ alignItems: 'center' }}>
              <span className="small">{themeOf(job.theme).sets[tier - 1]} {themeOf(job.theme).nouns[SLOTS.find((x) => x.slot === curSlot)!.base]} <span className="muted">· {RARITY_NAMES[rarity]}</span></span>
              <button className="btn-gold" style={{ height: 42, padding: '0 14px' }} disabled={s.hero.crowns < gearPrice}
                onClick={() => ask('this piece', gearPrice, () => {
                  const res = act((g) => buyCatalogGear(g, jobId, curSlot, rarity, newSeed()));
                  if (typeof res === 'string') { fx.error(); setMsg(res); } else { fx.reveal(res.rarity); saveNow(); setGot(res); }
                })}>
                <Price n={gearPrice} ok={s.hero.crowns >= gearPrice} />
              </button>
            </div>
          )}

          <span className="label">Consumables</span>
          {Object.entries(CONSUMABLE_PRICES).map(([k, p]) => (
            <div key={k} className="panel row" style={{ padding: 10 }}>
              <Icon name={CONSUMABLES[k].icon} color={RARITY_COLORS[CONSUMABLES[k].rarity]} size={24} />
              <span className="grow col" style={{ gap: 1 }}><b className="small">{CONSUMABLES[k].name}</b><span className="small muted">You have {s.consumables[k] ?? 0}</span></span>
              <button className="btn-gold" style={{ height: 40, padding: '0 12px' }} disabled={s.hero.crowns < p}
                onClick={() => ask(CONSUMABLES[k].name, p, () => done(act((g) => buyConsumable(g, k)), `Bought ${CONSUMABLES[k].name}.`))}>
                <Price n={p} ok={s.hero.crowns >= p} />
              </button>
            </div>
          ))}

          <span className="label">Common materials</span>
          {MATERIALS.filter((m) => m.rarity === 0 && bands.includes(m.band)).map((m) => {
            const p = materialBuyPrice(m.key) * 5;
            return (
              <div key={m.key} className="panel row" style={{ padding: 10 }}>
                <span style={{ width: 18, height: 18, transform: 'rotate(45deg)', borderRadius: 3, background: m.color, flex: 'none' }} />
                <span className="grow col" style={{ gap: 1, marginLeft: 4 }}><b className="small">5 × {m.name}</b><span className="small muted">You have {s.materials[m.key] ?? 0}</span></span>
                <button className="btn-gold" style={{ height: 40, padding: '0 12px' }} disabled={s.hero.crowns < p}
                  onClick={() => ask(`5 ${m.name}`, p, () => done(act((g) => buyMaterial(g, m.key, 5)), `Bought 5 ${m.name}.`))}>
                  <Price n={p} ok={s.hero.crowns >= p} />
                </button>
              </div>
            );
          })}

          <span className="label">Titles</span>
          {SHOP_TITLES.map((t) => {
            const owned = s.titles.includes(t.title);
            return (
              <div key={t.title} className="panel row" style={{ padding: 10, opacity: owned ? 0.5 : 1 }}>
                <Icon name="scroll" color="#cdb8ff" size={22} />
                <span className="grow small"><b>{t.title}</b></span>
                {owned ? <span className="small muted">Owned</span> : (
                  <button className="btn-gold" style={{ height: 40, padding: '0 12px' }} disabled={s.hero.crowns < t.price}
                    onClick={() => ask(`the title "${t.title}"`, t.price, () => done(act((g) => buyTitle(g, t.title)), `Title "${t.title}" is yours. Equip it in Settings.`))}>
                    <Price n={t.price} ok={s.hero.crowns >= t.price} />
                  </button>
                )}
              </div>
            );
          })}
        </>
      )}

      {tab === 'sell' && (
        <>
          <span className="small" style={{ color: '#cfe3ff' }}>Sell spare materials for Crowns at fixed prices. Keep what your Workbench recipes need. To sell gear, use Salvage on the item.</span>
          {Object.entries(s.materials).filter(([, n]) => n > 0).length === 0 && <div className="empty">No materials to sell yet.</div>}
          {Object.entries(s.materials).filter(([, n]) => n > 0).map(([k, n]) => {
            const m = materialOf(k);
            const p = materialPrice(k);
            return (
              <div key={k} className="panel row" style={{ padding: 10 }}>
                <span style={{ width: 18, height: 18, transform: 'rotate(45deg)', borderRadius: 3, background: m?.color, flex: 'none' }} />
                <span className="grow col" style={{ gap: 1, marginLeft: 4 }}><b className="small">{m?.name} <span className="muted">× {n}</span></b><span className="small muted">{p} Crowns each</span></span>
                <button className="btn-ghost" style={{ height: 40, padding: '0 10px' }} onClick={() => { const g = act((st) => sellMaterial(st, k, 1)); fx.tap(); saveNow(); setMsg(`+${g} Crowns`); }}>Sell 1</button>
                <button className="btn-ghost" style={{ height: 40, padding: '0 10px' }} onClick={() => ask(`all ${n} ${m?.name}`, 0, () => { const g = act((st) => sellMaterial(st, k, n)); fx.reveal(0); saveNow(); setMsg(`+${g} Crowns`); })}>All</button>
              </div>
            );
          })}
        </>
      )}

      <AnimatePresence>
        {confirm && (
          <Sheet title="Confirm purchase" onClose={() => setConfirm(null)}>
            <span>Buy {confirm.label} for {fmt(confirm.price)} Crowns?</span>
            <div className="row">
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setConfirm(null)}>Cancel</button>
              <GoldButton style={{ flex: 1 }} onClick={() => { const c = confirm; setConfirm(null); c.go(); }}>Buy</GoldButton>
            </div>
          </Sheet>
        )}
        {got && (
          <Sheet title="Purchased" onClose={() => setGot(null)}>
            <ItemCard item={got} job={jobById(s, got.jobId)} />
            <div className="row">
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setGot(null)}>Keep shopping</button>
              <GoldButton style={{ flex: 1 }} onClick={() => { const id = got.jobId; setGot(null); nav.push({ name: 'job', id }); }}>Equip it</GoldButton>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </Screen>
  );
}
