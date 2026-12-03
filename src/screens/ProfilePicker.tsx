import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { applyUpdate, useUpdate } from '../updater';
import { fx } from '../fx/fx';
import { MAX_PROFILES, signIn, useProfiles, type Profile } from '../store';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/kit';
import { PinPad } from '../ui/PinPad';

export function ProfilePicker({ onNew }: { onNew: () => void }) {
  const { profiles } = useProfiles();
  const [pinFor, setPinFor] = useState<Profile | null>(null);
  const sorted = [...profiles].sort((a, b) => b.lastUsed - a.lastUsed);
  const upd = useUpdate();
  // An update that finished downloading during play is installed before the next sign-in.
  useEffect(() => { if (upd.kind === 'ready') applyUpdate(); }, [upd.kind]);

  const choose = async (p: Profile) => {
    fx.tap();
    if (p.pinHash) {
      setPinFor(p);
      return;
    }
    await signIn(p.id);
    fx.milestone();
  };

  return (
    <div className="screen">
      <div className="screen-body" style={{ paddingTop: 40, alignItems: 'center', gap: 22 }}>
        <img src="./art/brand/logo.png" alt="BetterMan" style={{ width: 'min(80%, 300px)', height: 'auto' }} />
        <h1 style={{ fontSize: 26, textAlign: 'center' }}>Who's playing?</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, width: '100%' }}>
          {sorted.map((p, i) => (
            <motion.button key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileTap={{ scale: 0.95 }}
              className="glass" onClick={() => choose(p)} aria-label={`${p.name}, hero level ${p.level}${p.pinHash ? ', PIN protected' : ''}`}
              style={{ padding: '18px 10px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative' }}>
              <span style={{ width: 84, height: 84, borderRadius: 42, overflow: 'hidden', position: 'relative', border: '2px solid rgba(220,235,255,.7)', background: 'radial-gradient(circle at 50% 30%,#7cc4ff,#1b4aa8 70%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {p.portrait && <img src={p.portrait} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
                {!p.portrait && <span className="serif" style={{ fontWeight: 700, fontSize: 30 }}>{p.level}</span>}
              </span>
              <span className="serif" style={{ fontWeight: 600, fontSize: 16, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              <span className="small muted">Hero level {p.level}</span>
              {p.pinHash && <span style={{ position: 'absolute', top: 10, right: 10 }}><Icon name="lock" size={16} color="#f0d48e" /></span>}
            </motion.button>
          ))}
          {profiles.length < MAX_PROFILES && (
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => { fx.nav(); onNew(); }} aria-label="Create a new hero"
              style={{ borderRadius: 16, border: '1.5px dashed rgba(170,210,255,.5)', background: 'rgba(6,18,50,.5)', padding: '18px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 170, color: 'var(--ink-2)' }}>
              <Icon name="plus" size={34} color="#f0d48e" />
              <span className="serif" style={{ fontWeight: 600 }}>New hero</span>
            </motion.button>
          )}
        </div>
      </div>
      <AnimatePresence>
        {pinFor && (
          <Sheet onClose={() => setPinFor(null)}>
            <div style={{ paddingTop: 18 }}>
              <PinPad title={pinFor.name} subtitle="Enter your PIN" onCancel={() => setPinFor(null)}
                onSubmit={async (pin) => {
                  const ok = await signIn(pinFor.id, pin);
                  if (ok) fx.milestone();
                  return ok;
                }} />
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}
