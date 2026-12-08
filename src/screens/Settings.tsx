import { useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { uid } from '../game/core';
import { dueSummary, reminders } from '../game/engine';
import { showNow } from '../notify';
import { APP_VERSION, ensureNotificationPermission, exactAlarmStatus, isNative, openExactAlarmSettings, RELEASES_URL, testNotification } from '../native';
import { useEffect } from 'react';
import { useNav } from '../nav';
import { act, checkPin, deleteProfile, exportSave, getCurrentId, hasPin, importSave, replanReminders, setPin, signOut, useGame, useProfiles } from '../store';
import { AnimatePresence } from 'motion/react';
import { Sheet } from '../ui/kit';
import { PinPad } from '../ui/PinPad';
import { applyUpdate, checkForUpdates, useUpdate } from '../updater';
import { resizeImage } from '../ui/image';
import { Icon } from '../ui/Icon';
import { Divider, GhostButton, GoldButton, Screen, Toggle } from '../ui/kit';
import { GLOSSARY, resetTips } from '../game/tutorial';

export function Settings() {
  const s = useGame()!;
  const nav = useNav();
  const [glossary, setGlossary] = useState(false);
  const [tipsReset, setTipsReset] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const set = (f: (g: typeof s) => void) => act(f);
  const [note, setNote] = useState('');
  const { profiles } = useProfiles();
  const upd = useUpdate();
  const pinOn = hasPin(getCurrentId());
  const [pinFlow, setPinFlow] = useState<null | 'set' | 'change' | 'change2' | 'remove' | 'delete'>(null);
  const removeHero = async () => {
    const id = getCurrentId();
    if (id) await deleteProfile(id);
  };
  const [notifStatus, setNotifStatus] = useState<{ perm: string; exact: string } | null>(null);
  const refreshStatus = async () => {
    if (!isNative) return;
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const p = await LocalNotifications.checkPermissions();
    setNotifStatus({ perm: p.display, exact: await exactAlarmStatus() });
  };
  useEffect(() => { refreshStatus(); }, []);
  const setRem = (f: (list: ReturnType<typeof reminders>) => ReturnType<typeof reminders>) =>
    act((g) => { g.settings.reminders = f(reminders(g)); });

  return (
    <Screen title="Settings" onBack={nav.back}>
      <Divider label="Partner" />
      <button className="panel row" style={{ gap: 10, textAlign: 'left' }} onClick={() => { fx.tap(); nav.push({ name: 'partner' }); }}>
        <Icon name="heart" color="#f0a0b8" />
        <span className="grow">{s.partner ? `${s.partner.name}'s view` : 'Add your partner'}<br />
          <span className="small muted">{s.partner ? 'PIN-locked. Set Honey-Dos, choose rewards, approve what is done.' : 'They set Honey-Dos for you and approve them with their own PIN.'}</span></span>
      </button>
      <Divider label="Hero" />
      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" className="input" value={s.hero.name} maxLength={28} onChange={(e) => set((g) => { g.hero.name = e.target.value; })} />
      </div>
      <div className="field">
        <label htmlFor="title">Title</label>
        <select id="title" className="input" value={s.hero.title} onChange={(e) => set((g) => { g.hero.title = e.target.value; })}>
          {s.titles.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <label className="panel row" style={{ cursor: 'pointer' }}>
        {s.hero.portrait ? <img src={s.hero.portrait} alt="Your portrait" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 10 }} /> : <Icon name="image" size={28} color="#f0d48e" />}
        <span className="grow">{s.hero.portrait ? 'Change portrait' : 'Set a portrait'}</span>
        <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const p = await resizeImage(f, 480); set((g) => { g.hero.portrait = p; }); } }} />
      </label>
      {s.hero.portrait && <GhostButton onClick={() => set((g) => { g.hero.portrait = undefined; })}>Remove portrait</GhostButton>}

      <div className="panel col" style={{ gap: 8 }}>
        <div className="row">
          <Icon name="lock" size={20} color={pinOn ? '#f0d48e' : '#9fb8e0'} />
          <span className="grow">{pinOn ? 'PIN is on' : 'No PIN'}<br /><span className="small muted">{pinOn ? 'Asked when you pick this hero, and after 5 minutes away.' : 'Anyone using this phone can open this hero.'}</span></span>
        </div>
        <div className="row">
          {pinOn ? (
            <>
              <GhostButton style={{ flex: 1 }} onClick={() => setPinFlow('change')}>Change PIN</GhostButton>
              <GhostButton style={{ flex: 1 }} onClick={() => setPinFlow('remove')}>Remove PIN</GhostButton>
            </>
          ) : (
            <GhostButton style={{ flex: 1 }} onClick={() => setPinFlow('set')}>Set a PIN</GhostButton>
          )}
        </div>
      </div>
      <GhostButton onClick={() => { signOut(); }}><Icon name="users" size={16} /> Switch hero{profiles.length > 1 ? ` (${profiles.length} on this phone)` : ''}</GhostButton>

      <Divider label="Feel" />
      <div className="panel col" style={{ gap: 0, padding: '4px 14px' }}>
        <Toggle label="Sound" on={s.settings.sound} onChange={(v) => set((g) => { g.settings.sound = v; })} />
        <Toggle label="Vibration" on={s.settings.haptics} onChange={(v) => { set((g) => { g.settings.haptics = v; }); if (v) navigator.vibrate?.(40); }} />
        <Toggle label="Reduced motion" on={s.settings.reducedMotion} onChange={(v) => set((g) => { g.settings.reducedMotion = v; })} />
        <Toggle label="Use Wards automatically" on={s.settings.autoWard} onChange={(v) => set((g) => { g.settings.autoWard = v; })} />
      </div>
      <div className="field">
        <label htmlFor="reset">New day starts at</label>
        <select id="reset" className="input" value={s.settings.dayResetHour} onChange={(e) => set((g) => { g.settings.dayResetHour = Number(e.target.value); })}>
          {[0, 1, 2, 3, 4, 5, 6].map((h) => <option key={h} value={h}>{h === 0 ? 'Midnight' : `${h}:00 AM`}</option>)}
        </select>
        <span className="small muted">Anything you log before this hour counts for the previous day.</span>
      </div>

      <Divider label="Reminders" />
      <span className="small muted">A short list of what is due, at the times you choose.</span>
      <div className="col">
        {[...reminders(s)].sort((a, b) => a.time.localeCompare(b.time)).map((r) => (
          <div key={r.id} className="panel row" style={{ padding: '8px 8px 8px 14px', opacity: r.on ? 1 : 0.55 }}>
            <input type="time" className="input" aria-label="Reminder time" value={r.time} style={{ width: 168, height: 44, fontSize: 16, padding: '0 10px', colorScheme: 'dark' }}
              onChange={(e) => e.target.value && setRem((list) => list.map((x) => (x.id === r.id ? { ...x, time: e.target.value } : x)))} />
            <span className="grow" />
            <button type="button" role="switch" aria-checked={r.on} aria-label={`Reminder at ${r.time}`} className={`toggle${r.on ? ' on' : ''}`}
              onClick={() => { fx.tap(); setRem((list) => list.map((x) => (x.id === r.id ? { ...x, on: !x.on } : x))); }}><i /></button>
            <button className="icon-btn" aria-label={`Delete reminder at ${r.time}`} onClick={() => { fx.tap(); setRem((list) => list.filter((x) => x.id !== r.id)); }}>
              <Icon name="trash" size={18} color="#ffb3a8" />
            </button>
          </div>
        ))}
        {reminders(s).length === 0 && <span className="small muted">No reminders set.</span>}
      </div>
      <div className="row">
        <GhostButton style={{ flex: 1 }} onClick={() => setRem((list) => [...list, { id: uid(), time: nextFreeTime(list.map((x) => x.time)), on: true }])}><Icon name="plus" size={16} /> Add reminder</GhostButton>
        <GhostButton style={{ flex: 1 }} onClick={async () => {
          const sum = dueSummary(s);
          if (isNative) {
            const p = await ensureNotificationPermission();
            if (p !== 'granted') { setNote('Notifications are blocked. Allow them for BetterMan in Android settings.'); return; }
            await testNotification(sum.title, sum.body);
            replanReminders();
            setNote('Test sent. Your reminders are scheduled.');
            refreshStatus();
            return;
          }
          const res = await showNow(sum.title, sum.body);
          setNote(res === 'shown' ? 'Test sent. Check your notification shade.' : res === 'denied' ? 'Notifications are blocked. Allow them for this app in Android settings.' : 'This browser cannot show notifications.');
        }}><Icon name="bell" size={16} /> Send test</GhostButton>
      </div>
      <div className="panel col" style={{ gap: 6, background: 'var(--panel-2)' }}>
        <span className="label">Preview</span>
        <b style={{ fontSize: 14 }}>{dueSummary(s).title}</b>
        <span className="small" style={{ color: '#cfe3ff' }}>{dueSummary(s).body}</span>
      </div>
      <div className="panel col" style={{ gap: 0, padding: '4px 14px' }}>
        <Toggle label="Stay quiet when nothing is due" on={!!s.settings.remindersQuiet} onChange={(v) => set((g) => { g.settings.remindersQuiet = v; })} />
      </div>
      {isNative && notifStatus && (
        <div className="panel col" style={{ gap: 8 }}>
          <span className="small">Notifications: <b style={{ color: notifStatus.perm === 'granted' ? '#86d69c' : '#f2a36b' }}>{notifStatus.perm === 'granted' ? 'allowed' : 'not allowed yet'}</b>
            {' · '}Exact timing: <b style={{ color: notifStatus.exact === 'granted' ? '#86d69c' : '#f2a36b' }}>{notifStatus.exact === 'granted' ? 'on' : 'off'}</b></span>
          {notifStatus.perm !== 'granted' && <GhostButton onClick={async () => { await ensureNotificationPermission(); replanReminders(); refreshStatus(); }}>Allow notifications</GhostButton>}
          {notifStatus.exact !== 'granted' && <GhostButton onClick={async () => { await openExactAlarmSettings(); refreshStatus(); }}>Allow exact timing</GhostButton>}
        </div>
      )}
      {!isNative && (
        <span className="small muted">Reminders at set times need the Android app. <a href={RELEASES_URL} target="_blank" rel="noreferrer">Get it here</a>, then move your save with Export and Import below.</span>
      )}
      {note && <span className="small" style={{ color: 'var(--gold)' }}>{note}</span>}

      {isNative && (
        <>
          <Divider label="Updates" />
          <div className="panel col" style={{ gap: 8 }}>
            <span className="small">Running <b>{APP_VERSION}</b>. Updates download in the background and apply when you restart or next open the app.</span>
            <span className="small" style={{ color: 'var(--gold)' }}>
              {upd.kind === 'checking' ? 'Checking for updates...'
                : upd.kind === 'downloading' ? `Downloading v${upd.version}: ${upd.done} of ${upd.total} files`
                : upd.kind === 'ready' ? `v${upd.version} is ready.`
                : upd.kind === 'native' ? `v${upd.version} needs a new app install.`
                : upd.kind === 'current' ? `You have the latest version. Latest published: v${upd.seen} · checked ${new Date(upd.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
                : upd.kind === 'publishing' ? `v${upd.version} is still being published (update files show v${upd.seen}). Check again in a few minutes.`
                : upd.kind === 'error' ? `Couldn't check: ${upd.message}` : ''}
            </span>
            {upd.kind === 'ready' ? (
              <GoldButton onClick={() => applyUpdate()}>Restart into v{upd.version}</GoldButton>
            ) : upd.kind === 'native' ? (
              <a className="btn-ghost" href={RELEASES_URL} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Download the new app</a>
            ) : (
              <GhostButton onClick={() => checkForUpdates(true)}>Check now</GhostButton>
            )}
          </div>
        </>
      )}

      <Divider label="How it works" />
      <button className="panel spread" style={{ textAlign: 'left' }} onClick={() => { fx.tap(); setGlossary((g) => !g); }} aria-expanded={glossary}>
        <span className="row" style={{ gap: 10 }}><Icon name="book" color="#f0d48e" /><b>Glossary</b></span>
        <Icon name={glossary ? 'close' : 'plus'} size={18} color="#9fb8e0" />
      </button>
      {glossary && (
        <div className="panel col" style={{ gap: 10 }}>
          {GLOSSARY.map((g) => (
            <div key={g.term} className="col" style={{ gap: 2 }}>
              <b style={{ fontSize: 14, color: 'var(--gold)' }}>{g.term}</b>
              <span className="small" style={{ color: '#dbeaff', lineHeight: 1.4 }}>{g.text}</span>
            </div>
          ))}
        </div>
      )}
      <GhostButton onClick={() => { fx.tap(); act((g) => resetTips(g)); setTipsReset(true); }}>{tipsReset ? 'Tips will show again' : 'Show screen tips again'}</GhostButton>

      <Divider label="Backup" />
      <span className="small muted">Your save lives only on this phone. Export a backup now and then, especially before clearing browser data or switching phones.</span>
      <div className="row">
        <GhostButton style={{ flex: 1 }} onClick={() => { exportSave().then(() => setMsg(isNative ? 'Choose where to save your backup.' : 'Backup downloaded.')).catch(() => setMsg('Export was cancelled.')); }}><Icon name="download" size={16} /> Export</GhostButton>
        <GhostButton style={{ flex: 1 }} onClick={() => file.current?.click()}><Icon name="upload" size={16} /> Import</GhostButton>
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          await importSave(f);
          fx.levelUp();
          setMsg('Backup restored.');
        } catch (err) {
          fx.error();
          setMsg((err as Error).message || 'Could not read that file.');
        }
      }} />
      {msg && <span className="small" style={{ color: 'var(--gold)' }}>{msg}</span>}

      <Divider label="Danger" />
      {confirmWipe ? (
        <div className="col">
          <span className="small" style={{ color: '#ffb3a8' }}>This erases {s.hero.name}, with all jobs, duties and loot, from this phone. Other heroes are not affected. Export a backup first if you might want it.</span>
          <div className="row">
            <GhostButton style={{ flex: 1 }} onClick={() => setConfirmWipe(false)}>Cancel</GhostButton>
            <GhostButton danger style={{ flex: 1 }} onClick={() => (hasPin(getCurrentId()) ? setPinFlow('delete') : removeHero())}>Delete hero</GhostButton>
          </div>
        </div>
      ) : (
        <GhostButton danger onClick={() => setConfirmWipe(true)}>Delete this hero</GhostButton>
      )}
      <a className="small" style={{ textAlign: 'center', marginTop: 10 }} href="https://github.com/1346791qaz/BetterMan/blob/main/public/art/CREDITS.md" target="_blank" rel="noreferrer">
        Art credits: original BetterMan art, plus effects from Nooskewl's Monster RPG 2 (CC0)
      </a>
      <span className="small muted" style={{ textAlign: 'center', marginTop: 10 }}>BetterMan {APP_VERSION} · Phase 1</span>
      <AnimatePresence>
        {pinFlow && (
          <Sheet onClose={() => setPinFlow(null)}>
            <div style={{ paddingTop: 18 }}>
              {pinFlow === 'set' || pinFlow === 'change2' ? (
                <PinPad mode="create" title={pinFlow === 'set' ? 'Choose a PIN' : 'Choose a new PIN'} onCancel={() => setPinFlow(null)}
                  onSubmit={async (p) => { await setPin(getCurrentId()!, p); fx.ward(); setPinFlow(null); setMsg('PIN saved.'); return true; }} />
              ) : (
                <PinPad title="Enter your current PIN" subtitle={pinFlow === 'delete' ? `Confirm deleting ${s.hero.name}` : undefined} onCancel={() => setPinFlow(null)}
                  onSubmit={async (p) => {
                    if (!(await checkPin(getCurrentId()!, p))) return false;
                    if (pinFlow === 'change') setPinFlow('change2');
                    else if (pinFlow === 'remove') { await setPin(getCurrentId()!, null); setPinFlow(null); setMsg('PIN removed.'); }
                    else if (pinFlow === 'delete') { setPinFlow(null); await removeHero(); }
                    return true;
                  }} />
              )}
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </Screen>
  );
}

function nextFreeTime(taken: string[]) {
  for (let h = 8; h < 24; h++) {
    const t = `${String(h).padStart(2, '0')}:00`;
    if (!taken.includes(t)) return t;
  }
  return '09:30';
}
