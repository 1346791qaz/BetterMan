import { onLeave, takeLeave } from '../game/leave';
import { AnimatePresence, motion } from 'motion/react';
import { fx } from '../fx/fx';
import { CONSUMABLES } from '../game/data';
import { heroLevel } from '../game/core';
import { autoWardPick, canComplete, chainPct, completeDuty, dutyStatus, finalizeReview, jobById, reviewDuties, today, todayProgress, totalExp, wardCap } from '../game/engine';
import type { GameState } from '../game/types';
import { useNav } from '../nav';
import { act, loadRun, signOut, useGame, useProfiles } from '../store';
import { useEffect, useState } from 'react';
import { RELEASES_URL } from '../native';
import { tokensLeft } from '../adventure/run';
import { travellerDef } from '../game/travellers';
import { applyUpdate, useUpdate } from '../updater';
import { Icon } from '../ui/Icon';
import { Crystal, GhostButton, GoldButton, JobBadge, Sheet, WardPips } from '../ui/kit';
import { FirstStepsCard } from '../ui/Tutorial';
import { currentStep } from '../game/tutorial';
import { slippingDuty } from '../game/habits';
import { NudgeCard, OrdersSheet, OrdersStrip, WeekCard, WeekSheet } from '../ui/Habits';

export function Home() {
  const s = useGame()!;
  const nav = useNav();
  const { profiles } = useProfiles();
  const day = today(s);
  const prog = todayProgress(s, day);
  const hero = heroLevel(totalExp(s));
  const open = s.duties.filter((d) => !d.archived && canComplete(d, day));
  const dueFirst = open.filter((d) => dutyStatus(d, day) === 'overdue' || dutyStatus(d, day) === 'due');
  const next = dueFirst[0] ?? open[0];
  const nextJob = next && jobById(s, next.jobId);
  const honeyOpen = s.duties.filter((d) => d.cadence.type === 'honeydo' && !d.done && !d.archived).length;
  const lastLine = s.journal[0];
  const report = s.awayReport;
  const update = useUpdate();
  const visitors = s.travellers?.present.filter((v) => !v.done) ?? [];
  const newcomer = visitors.find((v) => v.arrived === today(s));
  const [runWaiting, setRunWaiting] = useState(false);
  const showSteps = !!currentStep(s) || (!!s.tutorial?.finished && !s.tutorial.finishSeen);
  useEffect(() => { loadRun().then((r) => setRunWaiting(!!r)); }, []);
  const review = reviewDuties(s);
  const [reviewHidden, setReviewHidden] = useState(false);
  const [sheet, setSheet] = useState<'orders' | 'week' | null>(null);
  const slipping = !!slippingDuty(s, day);

  const tiles = [
    { label: 'Duties', icon: 'scroll', badge: open.filter((d) => d.cadence.type !== 'honeydo').length, go: () => nav.push({ name: 'duties' }) },
    { label: 'Honey-Do', icon: 'clipboard', badge: honeyOpen, go: () => nav.push({ name: 'duties', honey: true }) },
    { label: 'Hero', icon: 'shieldStar', badge: 0, go: () => nav.push({ name: 'hero' }) },
    { label: 'Crates', icon: 'chest', badge: s.crates.length, go: () => nav.push({ name: 'crates' }) },
    { label: 'Inventory', icon: 'gem', badge: 0, go: () => nav.push({ name: 'inventory' }) },
    { label: 'Boons', icon: 'gift', badge: s.boons.length, go: () => nav.push({ name: 'boons' }) },
    { label: 'Adventure', icon: 'sword', badge: tokensLeft(s), go: () => nav.push({ name: 'adventure' }) },
    { label: 'Workbench', icon: 'hammer', badge: 0, go: () => nav.push({ name: 'workbench' }) },
    { label: 'Bazaar', icon: 'bag', badge: visitors.length, go: () => nav.push({ name: 'bazaar', tab: visitors.length ? 'visitors' : undefined }) },
    { label: 'Settings', icon: 'settings', badge: 0, go: () => nav.push({ name: 'settings' }) },
  ];

  return (
    <div className="screen" style={{ overflow: 'hidden' }}>
      <div className="screen-body" style={{ padding: '0 18px calc(18px + var(--safe-bottom))', gap: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', height: 60 }}>
          {profiles.length > 1 ? (
            <button className="row" onClick={() => { fx.nav(); signOut(); }} aria-label="Switch hero"
              style={{ gap: 8, padding: '6px 12px 6px 8px', borderRadius: 16, background: 'rgba(6,20,60,.55)', border: '1px solid rgba(170,210,255,.35)', color: 'var(--ink-2)' }}>
              <Icon name="users" size={18} />
              <span style={{ fontSize: 11, letterSpacing: '.12em' }}>SWITCH</span>
            </button>
          ) : (
            <span style={{ fontFamily: 'var(--serif)', letterSpacing: '.18em', fontSize: 13, color: 'var(--ink-2)' }}>BETTERMAN</span>
          )}
          <button className="row" onClick={() => nav.push({ name: 'hero' })}
            style={{ gap: 8, padding: '6px 12px', borderRadius: 16, background: 'rgba(6,20,60,.55)', border: '1px solid rgba(170,210,255,.35)' }}>
            <span style={{ fontSize: 11, letterSpacing: '.12em', color: '#cfe3ff' }}>WARDS</span>
            <WardPips wards={s.hero.wards} cap={wardCap(s)} />
          </button>
        </div>

        <div style={{ position: 'relative', height: 'clamp(180px, calc(100dvh - var(--safe-top) - var(--safe-bottom) - 560px), 300px)', flex: 'none', display: 'flex', justifyContent: 'center' }}>
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ position: 'absolute', top: 0, willChange: 'transform', filter: 'drop-shadow(0 0 30px rgba(150,215,255,.85)) drop-shadow(0 0 70px rgba(80,160,255,.5))' }}>
            <Crystal size={Math.round(Math.max(90, Math.min(160, (window.innerHeight - 560) * 0.55)))} />
          </motion.div>
          <div style={{ position: 'absolute', bottom: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: 'var(--cond)', fontWeight: 600, fontSize: 'clamp(80px, 13vh, 110px)', lineHeight: 1, textShadow: '0 4px 18px rgba(0,30,90,.7)' }}>
              {prog.done}<span style={{ color: 'rgba(255,255,255,.55)' }}>/</span>{prog.total}
            </span>
            <span style={{ padding: '4px 12px', borderRadius: 6, background: 'rgba(6,20,60,.7)', border: '1px solid rgba(170,210,255,.35)', fontSize: 11, fontWeight: 600, letterSpacing: '.16em', color: '#dbeaff' }}>
              {onLeave(s, day) ? 'ON LEAVE TODAY' : prog.total === 0 ? 'NO DUTIES DUE TODAY' : prog.done === prog.total ? 'ALL DUTIES CLEARED' : 'DUTIES TODAY'}
            </span>
          </div>
        </div>

        {newcomer && !runWaiting && (
          <button className="glass row" onClick={() => nav.push({ name: 'bazaar', tab: 'visitors' })} style={{ padding: '10px 14px', borderRadius: 14, marginBottom: 10, textAlign: 'left', borderColor: travellerDef(newcomer.key).color }}>
            <Icon name={travellerDef(newcomer.key).icon} color={travellerDef(newcomer.key).color} />
            <span className="grow" style={{ fontSize: 14 }}>{travellerDef(newcomer.key).name} has arrived in town.</span>
          </button>
        )}
        {runWaiting && (
          <button className="glass row" onClick={() => nav.push({ name: 'adventure' })} style={{ padding: '10px 14px', borderRadius: 14, marginBottom: 10, textAlign: 'left', borderColor: 'var(--gold)' }}>
            <Icon name="sword" color="#f0d48e" />
            <span className="grow" style={{ fontSize: 14 }}>Adventure in progress. Tap to jump back in.</span>
          </button>
        )}
        {update.kind === 'ready' && (
          <button className="glass row" onClick={() => { fx.milestone(); applyUpdate(); }} style={{ padding: '10px 14px', borderRadius: 14, marginBottom: 10, textAlign: 'left', borderColor: 'var(--gold)' }}>
            <Icon name="sparkle" color="#f0d48e" />
            <span className="grow" style={{ fontSize: 14 }}>Update ready (v{update.version}). Tap to restart into it.</span>
          </button>
        )}
        {update.kind === 'native' && (
          <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="glass row" style={{ padding: '10px 14px', borderRadius: 14, marginBottom: 10, color: 'var(--ink)', textDecoration: 'none', borderColor: 'var(--gold)' }}>
            <Icon name="download" color="#f0d48e" />
            <span className="grow" style={{ fontSize: 14 }}>v{update.version} needs a new app install. Tap to download.</span>
          </a>
        )}
        {!showSteps && <OrdersStrip s={s} onOpen={() => setSheet('orders')} />}
        {review.length > 0 && reviewHidden && (
          <button className="glass row" onClick={() => { fx.tap(); setReviewHidden(false); }} style={{ padding: '10px 14px', borderRadius: 14, marginBottom: 10, textAlign: 'left', borderColor: 'var(--gold)' }}>
            <Icon name="scroll" color="#f0d48e" />
            <span className="grow" style={{ fontSize: 14 }}>Yesterday's review: {review.length} unchecked. Tap to finish it.</span>
          </button>
        )}
        {report ? (
          <div className="glass row" style={{ padding: '12px 14px', borderRadius: 16, marginBottom: 14 }}>
            <Icon name="crystal" color="#9fe0ff" />
            <div className="grow col" style={{ gap: 2 }}>
              {report.saved.length > 0 && <span style={{ fontSize: 14 }}>A Ward saved: {report.saved.join(', ')}</span>}
              {report.broken.length > 0 && <span style={{ fontSize: 14, color: '#ffd2c8' }}>Chains broken: {report.broken.join(', ')}</span>}
              <span className="small muted">While you were away</span>
            </div>
            <button className="icon-btn" aria-label="Dismiss" onClick={() => { fx.tap(); act((g) => { g.awayReport = undefined; }); }}><Icon name="close" /></button>
          </div>
        ) : s.partnerResult ? (
          <div className="glass row" style={{ padding: '12px 14px', borderRadius: 16, marginBottom: 14, borderColor: 'var(--gold)' }}>
            <Icon name="gift" color="#f0d48e" />
            <div className="grow col" style={{ gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 500 }}>{s.partner?.name ?? 'Your partner'} approved {s.partnerResult.items.length} Honey-Do{s.partnerResult.items.length === 1 ? '' : 's'}</span>
              <span className="small" style={{ color: '#cfe3ff' }}>{s.partnerResult.items.map((x) => `${x.name} +${x.exp} EXP${x.boon ? `, ${x.boon}` : ''}`).join(' · ')}. Crates are waiting.</span>
            </div>
            <button className="icon-btn" aria-label="Dismiss" onClick={() => { fx.tap(); act((g) => { g.partnerResult = undefined; }); }}><Icon name="close" /></button>
          </div>
        ) : s.weekResult ? (
          <WeekCard s={s} onOpen={() => setSheet('week')} />
        ) : slipping ? (
          <NudgeCard s={s} />
        ) : showSteps ? (
          <FirstStepsCard />
        ) : (
          <button className="glass row" style={{ padding: '12px 16px', borderRadius: 16, marginBottom: 14, textAlign: 'left', minHeight: 68 }}
            onClick={() => (next ? nav.push({ name: 'duties', honey: next.cadence.type === 'honeydo' }) : nav.push({ name: 'dutyForm' }))}>
            <Icon name="bell" fill="#f0b64a" color="#f0b64a" />
            <div className="grow col" style={{ gap: 2 }}>
              {next ? (
                <>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>{next.name} is next</span>
                  <span className="small" style={{ color: '#cfe3ff' }}>{nextJob?.name}{next.chain > 0 ? ` · Chain ×${next.chain} · +${chainPct(s, next)}% EXP` : ''}</span>
                </>
              ) : s.duties.length === 0 ? (
                <>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>Create your first duty</span>
                  <span className="small" style={{ color: '#cfe3ff' }}>Tap here to begin your first quest</span>
                </>
              ) : (
                <>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>Nothing left today</span>
                  <span className="small" style={{ color: '#cfe3ff' }}>Rest, hero. Or add a Honey-Do.</span>
                </>
              )}
            </div>
            {s.buffs.length > 0 && (
              <span className="small" style={{ color: '#cdb8ff', textAlign: 'right' }}>
                {s.buffs.map((b) => `${CONSUMABLES[b.key]?.name.split(' ').pop()} ×${b.remaining}`).join(' · ')}
              </span>
            )}
          </button>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', rowGap: 12, justifyItems: 'center' }}>
          {tiles.map((t) => (
            <motion.button key={t.label} aria-label={t.badge ? `${t.label}, ${t.badge} waiting` : t.label} whileTap={{ scale: 0.92 }} onClick={() => t.go()}
              style={{ border: 0, background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 500, textShadow: '0 1px 3px rgba(0,0,0,.6)', padding: 0 }}>
              <span className="glass" style={{ width: 60, height: 60, borderRadius: 14, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={t.icon} size={30} color="#f0d48e" fill="rgba(240,212,142,.2)" stroke={1.6} />
                {t.badge > 0 && <span className="badge">{t.badge}</span>}
              </span>
              {t.label}
            </motion.button>
          ))}
        </div>

        <div className="row" style={{ marginTop: 'auto', paddingTop: 18, gap: 14 }}>
          <button onClick={() => nav.push({ name: 'hero' })} aria-label="Open hero sheet"
            style={{ width: 64, height: 64, flex: 'none', borderRadius: 16, border: '1.5px solid rgba(220,235,255,.7)', padding: 0, overflow: 'hidden', position: 'relative',
              background: 'radial-gradient(circle at 50% 30%, #7cc4ff, #1b4aa8 70%)', boxShadow: '0 4px 12px rgba(0,0,0,.4)' }}>
            {s.hero.portrait && <img src={s.hero.portrait} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }} />}
            <span style={{ position: 'relative', fontFamily: 'var(--serif)', fontWeight: 700, fontSize: 22, textShadow: '0 1px 4px #000' }}>{hero.level}</span>
          </button>
          <div className="grow col" style={{ gap: 3 }}>
            <span className="serif" style={{ fontWeight: 600, fontSize: 16 }}>{s.hero.name}</span>
            <span className="small" style={{ color: '#b9cdf0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{lastLine?.text}</span>
          </div>
          <motion.button whileTap={{ scale: 0.9 }} aria-label="Go to duties" onClick={() => nav.push({ name: 'duties' })}
            style={{ width: 62, height: 62, flex: 'none', borderRadius: 18, border: '1.5px solid #ffe6a8', background: 'linear-gradient(160deg,#3a2a10,#140c04)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 18px rgba(240,190,90,.45)' }}>
            <Icon name="check" size={32} color="#ffcf6a" stroke={2.6} />
          </motion.button>
        </div>
      </div>
      <AnimatePresence>
        {review.length > 0 && !reviewHidden && <ReviewSheet s={s} onLater={() => setReviewHidden(true)} />}
        {sheet === 'orders' && <OrdersSheet s={s} onClose={() => setSheet(null)} />}
        {sheet === 'week' && s.weekResult && <WeekSheet s={s} onClose={() => setSheet(null)} />}
      </AnimatePresence>
    </div>
  );
}

/** A Ward slot: hollow outline when empty, filled crystal when a Ward is placed. */
function WardSlot({ on, disabled, onClick, label }: { on: boolean; disabled: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label}
      style={{ width: 44, height: 44, flex: 'none', display: 'grid', placeItems: 'center', borderRadius: 12, border: 0,
        background: on ? 'rgba(120,200,255,.18)' : 'transparent', opacity: disabled ? 0.35 : 1 }}>
      <svg width="22" height="28" viewBox="0 0 14 18" aria-hidden="true" style={{ filter: on ? 'drop-shadow(0 0 6px rgba(150,220,255,.9))' : undefined }}>
        <path d="M7 0.8l5.4 5.4L7 17 1.6 6.2z" fill={on ? '#9fe0ff' : 'none'} stroke={on ? '#e8f8ff' : '#8fb0e0'} strokeWidth="1.1" strokeDasharray={on ? undefined : '2 1.4'} />
      </svg>
    </button>
  );
}

/**
 * Yesterday's review: check off anything you did, place Wards on Chains you want to keep, then Finish.
 * The longest Chains start with Wards on them (Auto-Ward); tap a slot to move them.
 */
function ReviewSheet({ s, onLater }: { s: GameState; onLater: () => void }) {
  const nav = useNav();
  const list = reviewDuties(s);
  const [warded, setWarded] = useState<string[]>(() => autoWardPick(s, list));
  const [asking, setAsking] = useState<string | null>(null); // the duty whose 'I did it' awaits Yes/No
  const ward = warded.filter((id) => list.some((d) => d.id === id && d.chain > 0));
  const left = s.hero.wards - ward.length;
  const breaking = list.filter((d) => d.chain > 0 && !ward.includes(d.id));
  const toggle = (id: string) => {
    fx.tap();
    setWarded((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
  };
  const did = (id: string) => {
    fx.tap();
    setWarded((w) => w.filter((x) => x !== id));
    const res = act((g) => completeDuty(g, id, new Date(), true));
    if (res) setTimeout(() => nav.showReward(res), 300);
  };
  const finish = () => {
    fx.ward();
    act((g) => { finalizeReview(g, new Date(), ward); });
  };
  return (
    <Sheet title="Yesterday's review" onClose={onLater}>
      <p className="small muted" style={{ margin: '0 0 10px' }}>
        Missed yesterday. Tap I did it for anything you actually did. Tap a Ward slot to protect a Chain. Anything left breaks when you finish.
      </p>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <span className="small" style={{ letterSpacing: '.12em', color: '#cfe3ff' }}>WARDS LEFT</span>
        <WardPips wards={Math.max(0, left)} cap={wardCap(s)} />
      </div>
      <div className="col" style={{ gap: 8, marginBottom: 14 }}>
        {list.map((d) => {
          const job = jobById(s, d.jobId);
          const on = ward.includes(d.id);
          const status = d.chain === 0 ? 'No Chain yet' : on ? `Chain ×${d.chain} protected` : `Chain ×${d.chain} breaks`;
          return (
            <div key={d.id} className="panel row" style={{ padding: '8px 10px', gap: 8, borderColor: on ? 'rgba(150,220,255,.6)' : undefined }}>
              {d.chain > 0
                ? <WardSlot on={on} disabled={!on && left <= 0} onClick={() => toggle(d.id)} label={on ? `Remove Ward from ${d.name}` : `Use a Ward on ${d.name}`} />
                : <span style={{ width: 44, flex: 'none' }} />}
              <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>{d.name}</span>
                <span className="small" style={{ color: asking === d.id ? '#f0d48e' : d.chain === 0 ? '#cfe3ff' : on ? '#9fe0ff' : '#ffd2c8' }}>{asking === d.id ? "Really done yesterday? This can't be undone." : `${job?.name} · ${status}`}</span>
              </div>
              {asking === d.id ? (
                <span className="row" style={{ gap: 6 }}>
                  <GhostButton onClick={() => { fx.tap(); setAsking(null); }} style={{ padding: '8px 10px', fontSize: 13 }}>No</GhostButton>
                  <GoldButton onClick={() => { setAsking(null); did(d.id); }} style={{ padding: '8px 12px', fontSize: 13 }}>Yes</GoldButton>
                </span>
              ) : (
                <GoldButton onClick={() => { fx.tap(); setAsking(d.id); }} style={{ padding: '8px 12px', fontSize: 13 }}>I did it</GoldButton>
              )}
            </div>
          );
        })}
      </div>
      <div className="col" style={{ gap: 8 }}>
        <GhostButton onClick={finish} danger={breaking.length > 0}>
          {ward.length ? `Use ${ward.length} Ward${ward.length > 1 ? 's' : ''} and finish` : 'Finish review'}
          {breaking.length ? ` (${breaking.length} Chain${breaking.length > 1 ? 's' : ''} break${breaking.length > 1 ? '' : 's'})` : ''}
        </GhostButton>
        <GhostButton onClick={onLater}>Decide later</GhostButton>
      </div>
      <p className="small muted" style={{ margin: '10px 0 0' }}>Checking off a duty for today also closes this review, using Auto-Ward.</p>
      {(s.leave?.bank ?? 0) > 0 && (
        <GhostButton style={{ marginTop: 10 }} onClick={() => { fx.ward(); act((g) => takeLeave(g, [g.pendingReview!.day])); }}>
          I was out: take yesterday as leave ({s.leave!.bank} left)
        </GhostButton>
      )}
    </Sheet>
  );
}
