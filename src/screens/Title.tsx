import { motion } from 'motion/react';
import { fx, unlockAudio } from '../fx/fx';
import { useLoaded } from '../store';
import { Crystal } from '../ui/kit';

export function Title({ onStart }: { onStart: () => void }) {
  const ready = useLoaded();
  const start = () => {
    if (!ready) return;
    unlockAudio();
    fx.milestone();
    onStart();
  };
  return (
    <button onClick={start} aria-label="Tap to begin"
      style={{ position: 'absolute', inset: 0, border: 0, background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, padding: 24 }}>
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ filter: 'drop-shadow(0 0 30px rgba(150,215,255,.85)) drop-shadow(0 0 80px rgba(80,160,255,.5))' }}>
        <Crystal size={150} />
      </motion.div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <span className="big-title" style={{ fontSize: 40 }}>BETTERMAN</span>
        <span style={{ color: 'var(--ink-2)', letterSpacing: '.3em', fontSize: 12 }}>LEVEL UP YOUR REAL LIFE</span>
      </div>
      <motion.span animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 2.2, repeat: Infinity }}
        style={{ marginTop: 40, fontFamily: 'var(--serif)', letterSpacing: '.2em', color: 'var(--gold)' }}>
        {ready ? 'TAP TO BEGIN' : 'LOADING'}
      </motion.span>
    </button>
  );
}
