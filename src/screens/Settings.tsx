import { useRef, useState } from 'react';
import { fx } from '../fx/fx';
import { useNav } from '../nav';
import { act, exportSave, importSave, useGame, wipeGame } from '../store';
import { resizeImage } from '../ui/image';
import { Icon } from '../ui/Icon';
import { Divider, GhostButton, Screen, Toggle } from '../ui/kit';

export function Settings() {
  const s = useGame()!;
  const nav = useNav();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const set = (f: (g: typeof s) => void) => act(f);

  return (
    <Screen title="Settings" onBack={nav.back}>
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

      <Divider label="Backup" />
      <span className="small muted">Your save lives only on this phone. Export a backup now and then, especially before clearing browser data or switching phones.</span>
      <div className="row">
        <GhostButton style={{ flex: 1 }} onClick={() => { exportSave(); setMsg('Backup downloaded.'); }}><Icon name="download" size={16} /> Export</GhostButton>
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
          <span className="small" style={{ color: '#ffb3a8' }}>This erases your hero, jobs, duties and loot from this phone. Export a backup first if you might want it.</span>
          <div className="row">
            <GhostButton style={{ flex: 1 }} onClick={() => setConfirmWipe(false)}>Cancel</GhostButton>
            <GhostButton danger style={{ flex: 1 }} onClick={async () => { await wipeGame(); nav.reset({ name: 'home' }); }}>Erase everything</GhostButton>
          </div>
        </div>
      ) : (
        <GhostButton danger onClick={() => setConfirmWipe(true)}>Start over</GhostButton>
      )}
      <span className="small muted" style={{ textAlign: 'center', marginTop: 10 }}>BetterMan v0.1 · Phase 1</span>
    </Screen>
  );
}
