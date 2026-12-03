import { motion } from 'motion/react';
import { fx, unlockAudio } from '../fx/fx';
import { useLoaded } from '../store';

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
      style={{ position: 'absolute', inset: 0, border: 0, padding: 0, overflow: 'hidden', background: '#0a1240' }}>
      <motion.img src="./art/brand/title.png" alt="" draggable={false} initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 2.2, ease: 'easeOut' }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '28% 60%', imageRendering: 'pixelated' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(4,8,30,.55) 0%, rgba(4,8,30,0) 28%, rgba(4,8,30,0) 62%, rgba(4,8,30,.9) 100%)' }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: 'max(28px, env(safe-area-inset-top)) 20px max(36px, env(safe-area-inset-bottom))' }}>
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 0.8 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: '100%' }}>
          <img src="./art/brand/logo.png" alt="BetterMan" draggable={false} style={{ width: 'min(88%, 420px)', height: 'auto', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.6))' }} />
          <span style={{ color: '#e8eeff', letterSpacing: '.22em', fontSize: 11, fontWeight: 600, textShadow: '0 1px 4px #000' }}>THE HABIT RPG FOR DADS AND DUDES</span>
        </motion.div>
        <motion.span animate={{ opacity: [0.45, 1, 0.45] }} transition={{ duration: 2.2, repeat: Infinity }}
          style={{ fontFamily: 'var(--serif)', letterSpacing: '.2em', color: '#ffe27a', fontSize: 18, fontWeight: 700, textShadow: '0 2px 6px #000, 0 0 12px rgba(0,0,0,.8)' }}>
          {ready ? 'TAP TO BEGIN' : 'LOADING'}
        </motion.span>
      </div>
    </button>
  );
}
