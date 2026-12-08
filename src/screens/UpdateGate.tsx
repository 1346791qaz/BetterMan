import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { RELEASES_URL } from '../native';
import { requiredUpdateGate, useUpdate } from '../updater';
import { Bar, Crystal } from '../ui/kit';

/** Shown after "Tap to begin" on Android: no one signs in until the app is up to date. */
export function UpdateGate({ onPass }: { onPass: (offline: boolean) => void }) {
  const upd = useUpdate();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let live = true;
    requiredUpdateGate().then((r) => {
      if (!live) return;
      if (r === 'native') setBlocked(true);
      else onPass(r === 'offline');
    });
    return () => { live = false; };
  }, []);

  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', padding: 28, gap: 22, textAlign: 'center' }}>
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity }} style={{ filter: 'drop-shadow(0 0 24px rgba(150,215,255,.85))' }}>
        <Crystal size={90} />
      </motion.div>
      {blocked && upd.kind === 'native' ? (
        <>
          <h1 style={{ fontSize: 22 }}>A new version of the app is required</h1>
          <p className="muted" style={{ margin: 0 }}>Version {upd.version} changes the app itself, so it has to be installed once. Your heroes and progress stay on this phone.</p>
          <a className="btn-gold" href={RELEASES_URL} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', width: '100%' }}>Download update</a>
          <span className="small muted">Open the downloaded file and tap Install. It installs over this app.</span>
        </>
      ) : upd.kind === 'downloading' ? (
        <>
          <h1 style={{ fontSize: 22 }}>Updating to v{upd.version}</h1>
          <div style={{ width: '100%' }}><Bar value={upd.done} max={upd.total} height={10} /></div>
          <span className="small muted">{upd.done} of {upd.total} files{upd.reused ? ` · ${upd.reused} unchanged, reused` : ''}</span>
        </>
      ) : upd.kind === 'ready' ? (
        <h1 style={{ fontSize: 22 }}>Restarting into v{upd.version}...</h1>
      ) : (
        <span className="serif" style={{ letterSpacing: '.2em', color: 'var(--gold)' }}>CHECKING FOR UPDATES</span>
      )}
    </div>
  );
}
