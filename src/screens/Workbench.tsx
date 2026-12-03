import { MatIcon } from '../ui/ArtIcon';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { fmt, jobLevel, newSeed, RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { ARMOR_SLOTS, ARMS_SLOTS, BREWS, canAfford, craftGear, gearCost, groupTopLevel, maxCraftTier, repairCost, repairItem, upgradeCost, upgradeItem, brew, imbueCost, imbueItem, type Cost, type RepairOutcome } from '../game/craft';
import { crackChance, CRACKS_TO_SHATTER, durOf, isBroken, needsRepair } from '../game/wear';
import { CONSUMABLES, GROUPS, materialOf, SLOTS, TIER_LEVELS, themeOf, traitDef } from '../game/data';
import { jobById } from '../game/engine';
import type { Group, Item, Rarity, Slot } from '../game/types';
import { useNav } from '../nav';
import { act, saveNow, useGame } from '../store';
import { Icon } from '../ui/Icon';
import { GoldButton, JobBadge, Screen, Sheet } from '../ui/kit';
import { ItemCard } from './JobDetail';
import { ELEMENT_INFO, ELEMENTS, PIECE_RESIST, type Element } from '../adventure/elements';
import { Tip, useStepOnOpen } from '../ui/Tutorial';

type Bench = 'armor' | 'arms' | 'brew' | 'upgrade' | 'imbue' | 'repair';
const BENCH: Record<Bench, { label: string; group: Group; blurb: string }> = {
  armor: { label: 'Armor', group: 'hearth', blurb: 'Hearth jobs forge head, body, hands, legs, feet and shields.' },
  arms: { label: 'Arms', group: 'craft', blurb: 'Craft jobs make weapons and jewelry.' },
  brew: { label: 'Brew', group: 'upkeep', blurb: 'Upkeep jobs brew consumables.' },
  upgrade: { label: 'Upgrade', group: 'craft', blurb: 'Craft jobs raise gear one rarity step. Pick one bonus to keep; the rest are rerolled.' },
  imbue: { label: 'Imbue', group: 'craft', blurb: 'Craft jobs bind an element into gear with elemental shards. A weapon then attacks with that element; armor and jewelry resist it.' },
  repair: { label: 'Repair', group: 'hearth', blurb: 'Gear wears with every duty and adventure. Any job can repair, but each repair risks a crack, and the third crack shatters the piece.' },
};

function CostList({ cost }: { cost: Cost }) {
  const s = useGame()!;
  return (
    <div className="col" style={{ gap: 4 }}>
      {Object.entries(cost.materials).map(([k, n]) => {
        const have = s.materials[k] ?? 0;
        return (
          <div key={k} className="spread small">
            <span className="row" style={{ gap: 8 }}><MatIcon k={k} size={22} />{materialOf(k)?.name}</span>
            <b style={{ color: have >= n ? '#86d69c' : '#f2a36b' }}>{have} / {n}</b>
          </div>
        );
      })}
      <div className="spread small"><span>Crowns</span><b style={{ color: s.hero.crowns >= cost.crowns ? '#86d69c' : '#f2a36b' }}>{fmt(s.hero.crowns)} / {fmt(cost.crowns)}</b></div>
    </div>
  );
}

export function Workbench() {
  const s = useGame()!;
  const nav = useNav();
  useStepOnOpen('workbench');
  const [bench, setBench] = useState<Bench>('armor');
  const [jobId, setJobId] = useState(s.jobs[0]?.id ?? '');
  const [slot, setSlot] = useState<Slot>('body');
  const [tier, setTier] = useState(1);
  const [made, setMade] = useState<Item | null>(null);
  const [msg, setMsg] = useState('');
  const [upItem, setUpItem] = useState<string | null>(null);
  const [keep, setKeep] = useState(0);
  const [fixItem, setFixItem] = useState<string | null>(null);
  const [fixed, setFixed] = useState<RepairOutcome | null>(null);
  const [craftEl, setCraftEl] = useState<Element | undefined>(undefined);
  const [imbItem, setImbItem] = useState<string | null>(null);
  const [imbEl, setImbEl] = useState<Element>('fire');

  const group = BENCH[bench].group;
  const top = groupTopLevel(s, group);
  const maxTier = maxCraftTier(s, group);
  const job = jobById(s, jobId);
  const slots = bench === 'armor' ? ARMOR_SLOTS : ARMS_SLOTS;
  const curSlot = slots.includes(slot) ? slot : slots[0];
  const curTier = Math.min(Math.max(1, tier), Math.max(1, maxTier));
  const cost = gearCost(curSlot, curTier, craftEl);

  const switchBench = (b: Bench) => { fx.tap(); setBench(b); setMsg(''); setUpItem(null); };
  const reveal = (it: Item) => { fx.reveal(it.rarity); setMade(it); saveNow(); };

  const doCraft = () => {
    const res = act((g) => craftGear(g, jobId, curSlot, curTier, newSeed(), craftEl));
    if (typeof res === 'string') { fx.error(); setMsg(res); return; }
    setMsg('');
    reveal(res);
  };

  const equippedIds = new Set(Object.values(s.equipped).flatMap((e) => Object.values(e)));
  const imbuable = s.items.filter((i) => i.tier <= maxCraftTier(s, 'craft')).sort((a, b) =>
    Number(equippedIds.has(b.id)) - Number(equippedIds.has(a.id)) || b.ilvl - a.ilvl);
  const imbSel = imbItem ? s.items.find((i) => i.id === imbItem) : undefined;
  const upgradable = s.items.filter((i) => i.rarity < 4 && i.tier <= maxCraftTier(s, 'craft')).sort((a, b) => b.ilvl - a.ilvl || b.rarity - a.rarity);
  const sel = upItem ? s.items.find((i) => i.id === upItem) : undefined;
  const repairable = s.items.filter(needsRepair).sort((a, b) =>
    Number(equippedIds.has(b.id)) - Number(equippedIds.has(a.id)) || durOf(a) / (a.maxDur ?? 150) - durOf(b) / (b.maxDur ?? 150));
  const fixSel = fixItem ? s.items.find((i) => i.id === fixItem) : undefined;
  const repairCount = s.items.filter((i) => equippedIds.has(i.id) && (isBroken(i) || durOf(i) <= (i.maxDur ?? 150) * 0.2)).length;

  return (
    <Screen title="Workbench" sub={`${fmt(s.hero.crowns)} Crowns`} onBack={nav.back}>
      <Tip id="workbench" />
      <div className="seg">
        {(Object.keys(BENCH) as Bench[]).map((b) => <button key={b} className={bench === b ? 'on' : ''} style={{ position: 'relative' }} onClick={() => switchBench(b)}>
            {BENCH[b].label}
            {b === 'repair' && repairCount > 0 && <span className="badge" aria-label={`${repairCount} need repair`} style={{ top: -6, right: -4, background: '#f26b6b' }}>{repairCount}</span>}
          </button>)}
      </div>
      <span className="small" style={{ color: '#cfe3ff' }}>
        {BENCH[bench].blurb} {top && bench !== 'repair' ? `Best ${GROUPS[group].name} job: Lv ${top}.` : ''}
      </span>

      {bench === 'repair' ? (
        <>
          {!repairable.length && <div className="empty">Everything is in perfect shape.</div>}
          {repairable.map((it) => (
            <button key={it.id} style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left' }} onClick={() => { fx.tap(); setFixItem(it.id); setMsg(''); }}>
              <ItemCard item={it} job={jobById(s, it.jobId)} equipped={equippedIds.has(it.id)} />
            </button>
          ))}
        </>
      ) : !top ? (
        <div className="empty">You need a {GROUPS[group].name} job to use this bench. Add one from the Hero screen.</div>
      ) : bench === 'armor' || bench === 'arms' ? (
        <>
          <div className="field">
            <span className="label">For</span>
            <div className="row wrap" style={{ gap: 8 }}>
              {s.jobs.map((j) => (
                <button key={j.id} className={`chip${jobId === j.id ? ' on' : ''}`} style={{ paddingLeft: 6 }} onClick={() => { fx.tap(); setJobId(j.id); }}>
                  <JobBadge job={j} size={26} />{j.name}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="label">Piece</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
              {slots.map((sl) => {
                const sd = SLOTS.find((x) => x.slot === sl)!;
                const noun = job ? themeOf(job.theme).nouns[sd.base] : sd.label;
                return (
                  <button key={sl} className={`chip${curSlot === sl ? ' on' : ''}`} style={{ flexDirection: 'column', gap: 0, padding: '8px 4px', justifyContent: 'center' }} onClick={() => { fx.tap(); setSlot(sl); }}>
                    <b style={{ fontSize: 13 }}>{sd.label}</b>
                    <span style={{ fontSize: 10, opacity: 0.8, textAlign: 'center' }}>{noun}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="field">
            <span className="label">Tier</span>
            <div className="row wrap" style={{ gap: 6 }}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((t) => (
                <button key={t} disabled={t > maxTier} className={`chip${curTier === t ? ' on' : ''}`} style={{ minWidth: 44, justifyContent: 'center', opacity: t > maxTier ? 0.35 : 1 }} onClick={() => { fx.tap(); setTier(t); }}>
                  {t > maxTier ? <Icon name="lock" size={14} /> : t}
                </button>
              ))}
            </div>
            {job && (
              <span className="small muted">
                {themeOf(job.theme).sets[curTier - 1]} set · equips at {job.name} Lv {TIER_LEVELS[curTier - 1]}
                {jobLevel(job.exp).level < TIER_LEVELS[curTier - 1] ? ' (not yet)' : ''} · next tier at {GROUPS[group].name} Lv {TIER_LEVELS[maxTier] ?? 'max'}
              </span>
            )}
          </div>
          <div className="field">
            <span className="label">Element (optional)</span>
            <ElementChips value={craftEl} onChange={setCraftEl} allowNone />
            <span className="small muted">{craftEl ? (curSlot === 'main' ? `Attacks deal ${ELEMENT_INFO[craftEl].name} damage.` : `Resists ${ELEMENT_INFO[craftEl].name} damage.`) : 'Spend shards to forge an element in.'}</span>
          </div>
          <div className="panel col" style={{ gap: 10 }}>
            <span className="label">Needs</span>
            <CostList cost={cost} />
            <span className="small muted">Always Uncommon or better. Fortune on your gear can raise it.</span>
            <GoldButton disabled={!canAfford(s, cost)} onClick={doCraft}>Craft</GoldButton>
          </div>
        </>
      ) : bench === 'imbue' ? (
        <>
          {!imbuable.length && <div className="empty">No gear within your Craft level's tier yet.</div>}
          {imbuable.map((it) => (
            <button key={it.id} style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left' }} onClick={() => { fx.tap(); setImbItem(it.id); setImbEl(it.el === 'fire' ? 'water' : 'fire'); setMsg(''); }}>
              <ItemCard item={it} job={jobById(s, it.jobId)} equipped={equippedIds.has(it.id)} />
            </button>
          ))}
        </>
      ) : bench === 'brew' ? (
        BREWS.map((b) => {
          const c = CONSUMABLES[b.key];
          const locked = top < b.level;
          return (
            <div key={b.key} className="panel col" style={{ gap: 8, opacity: locked ? 0.55 : 1, borderColor: RARITY_COLORS[c.rarity] }}>
              <div className="row">
                <Icon name={c.icon} color={RARITY_COLORS[c.rarity]} size={26} />
                <div className="grow col" style={{ gap: 2 }}>
                  <b className="serif">{c.name} <span className="muted small">· you have {s.consumables[b.key] ?? 0}</span></b>
                  <span className="small" style={{ color: '#c3cadb' }}>{c.text}</span>
                </div>
              </div>
              {locked ? <span className="small muted"><Icon name="lock" size={14} /> An Upkeep job must reach Lv {b.level}</span> : (
                <>
                  <CostList cost={b.cost} />
                  <GoldButton disabled={!canAfford(s, b.cost)} onClick={() => {
                    const r = act((g) => brew(g, b.key));
                    if (r === true) { fx.reveal(c.rarity as Rarity); saveNow(); setMsg(`Brewed ${c.name}.`); } else { fx.error(); setMsg(r); }
                  }}>Brew</GoldButton>
                </>
              )}
            </div>
          );
        })
      ) : (
        <>
          {!upgradable.length && <div className="empty">No gear to upgrade yet. Items must be below Legendary and within your Craft level's tier.</div>}
          {upgradable.map((it) => (
            <button key={it.id} style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left' }} onClick={() => { fx.tap(); setUpItem(it.id); setKeep(0); }}>
              <ItemCard item={it} job={jobById(s, it.jobId)} />
            </button>
          ))}
        </>
      )}

      {msg && <span className="small" style={{ color: 'var(--gold)' }}>{msg}</span>}

      <AnimatePresence>
        {sel && (
          <Sheet title={`Upgrade to ${RARITY_NAMES[Math.min(4, sel.rarity + 1)]}`} onClose={() => setUpItem(null)}>
            <ItemCard item={sel} job={jobById(s, sel.jobId)} />
            {sel.traits.length > 0 && (
              <div className="field">
                <span className="label">Keep this bonus</span>
                {sel.traits.map((t, i) => (
                  <button key={i} className={`chip${keep === i ? ' on' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => { fx.tap(); setKeep(i); }}>
                    {traitDef(t.key).text(t.value, jobById(s, sel.jobId)?.name ?? 'Job')}
                  </button>
                ))}
              </div>
            )}
            <CostList cost={upgradeCost(sel)} />
            <GoldButton disabled={!canAfford(s, upgradeCost(sel))} onClick={() => {
              const r = act((g) => upgradeItem(g, sel.id, keep, newSeed()));
              if (typeof r === 'string') { fx.error(); setMsg(r); return; }
              setUpItem(null);
              reveal(r);
            }}>Upgrade</GoldButton>
          </Sheet>
        )}
        {imbSel && (
          <Sheet title="Imbue" onClose={() => setImbItem(null)}>
            <ItemCard item={imbSel} job={jobById(s, imbSel.jobId)} />
            <ElementChips value={imbEl} onChange={(e) => e && setImbEl(e)} />
            <span className="small" style={{ color: '#c3cadb' }}>
              {imbSel.slot === 'main' ? `Plain attacks and physical skills will deal ${ELEMENT_INFO[imbEl].name} damage.` : `Resists ${ELEMENT_INFO[imbEl].name} damage by ${Math.round(PIECE_RESIST[imbSel.rarity] * 100)}% (stacks across pieces, up to 50%).`}
              {imbSel.el ? ` Replaces its ${ELEMENT_INFO[imbSel.el].name}.` : ''}
            </span>
            <CostList cost={imbueCost(imbSel, imbEl)} />
            <GoldButton disabled={imbSel.el === imbEl || !canAfford(s, imbueCost(imbSel, imbEl))} onClick={() => {
              const r = act((g) => imbueItem(g, imbSel.id, imbEl));
              if (typeof r === 'string') { fx.error(); setMsg(r); return; }
              setImbItem(null);
              reveal(r);
            }}>Imbue</GoldButton>
          </Sheet>
        )}
        {fixSel && (
          <Sheet title="Repair" onClose={() => setFixItem(null)}>
            <ItemCard item={fixSel} job={jobById(s, fixSel.jobId)} />
            <CostList cost={repairCost(fixSel)} />
            <div className="panel col" style={{ gap: 4, borderColor: 'rgba(242,163,107,.6)' }}>
              <span className="small" style={{ color: '#f2a36b' }}>{Math.round(crackChance(fixSel) * 100)}% chance to crack</span>
              <span className="small muted">
                {(fixSel.cracks ?? 0) + 1 >= CRACKS_TO_SHATTER
                  ? 'This piece has two cracks already. A crack now shatters it for good (you salvage a few materials).'
                  : `A crack still repairs it, but its max durability drops by a third (crack ${(fixSel.cracks ?? 0) + 1} of ${CRACKS_TO_SHATTER}). Odds worsen with every repair.`}
              </span>
            </div>
            <GoldButton disabled={!canAfford(s, repairCost(fixSel))} onClick={() => {
              const r = act((g) => repairItem(g, fixSel.id, newSeed()));
              if (typeof r === 'string') { fx.error(); setMsg(r); return; }
              saveNow();
              if (r.outcome === 'repaired') fx.reveal(1); else fx.error();
              setFixItem(null);
              setFixed(r);
            }}>Repair</GoldButton>
          </Sheet>
        )}
        {fixed && (
          <Sheet title={fixed.outcome === 'repaired' ? 'Good as new' : fixed.outcome === 'cracked' ? 'Cracked!' : 'Shattered!'} onClose={() => setFixed(null)}>
            <span>
              {fixed.outcome === 'repaired' ? `${fixed.name} is back to full durability.`
                : fixed.outcome === 'cracked' ? `${fixed.name} is repaired, but cracked. Its max durability is lower now.`
                : `${fixed.name} shattered. You salvaged ${Object.entries(fixed.salvage ?? {}).map(([k, n]) => `${n} ${materialOf(k)?.name}`).join(' and ')}.`}
            </span>
            <GoldButton onClick={() => setFixed(null)}>OK</GoldButton>
          </Sheet>
        )}
        {made && (
          <Sheet title="Crafted!" onClose={() => setMade(null)}>
            <span className="serif" style={{ color: RARITY_COLORS[made.rarity], fontSize: 15 }}>{RARITY_NAMES[made.rarity]}</span>
            <ItemCard item={made} job={jobById(s, made.jobId)} />
            <div className="row">
              <button className="btn-ghost" style={{ flex: 1 }} onClick={() => setMade(null)}>Keep crafting</button>
              <GoldButton style={{ flex: 1 }} onClick={() => { const id = made.jobId; setMade(null); nav.push({ name: 'job', id }); }}>Equip it</GoldButton>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </Screen>
  );
}

function ElementChips({ value, onChange, allowNone }: { value?: Element; onChange: (e?: Element) => void; allowNone?: boolean }) {
  return (
    <div className="row wrap" style={{ gap: 6 }}>
      {allowNone && <button className={`chip${!value ? ' on' : ''}`} onClick={() => { fx.tap(); onChange(undefined); }}>None</button>}
      {ELEMENTS.map((e) => (
        <button key={e} className={`chip${value === e ? ' on' : ''}`} style={{ color: value === e ? undefined : ELEMENT_INFO[e].color }} onClick={() => { fx.tap(); onChange(e); }}>
          {ELEMENT_INFO[e].name}
        </button>
      ))}
    </div>
  );
}
