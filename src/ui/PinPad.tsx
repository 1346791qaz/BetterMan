import { motion, useAnimationControls } from 'motion/react';
import { useState } from 'react';
import { fx } from '../fx/fx';
import { Icon } from './Icon';

/**
 * Numeric PIN entry. `onSubmit` returns true to accept; false shakes and clears.
 * In "create" mode the PIN is entered twice and must match.
 */
export function PinPad({ title, subtitle, mode = 'enter', onSubmit, onCancel }: {
  title: string;
  subtitle?: string;
  mode?: 'enter' | 'create';
  onSubmit: (pin: string) => Promise<boolean> | boolean;
  onCancel?: () => void;
}) {
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const shake = useAnimationControls();
  const min = 4;
  const max = 6;

  const fail = (m: string) => {
    fx.error();
    setMsg(m);
    setPin('');
    shake.start({ x: [0, -12, 12, -8, 8, 0], transition: { duration: 0.35 } });
  };

  const submit = async (p: string) => {
    if (p.length < min || busy) return;
    if (mode === 'create' && first === null) {
      setFirst(p);
      setPin('');
      setMsg('');
      fx.tap();
      return;
    }
    if (mode === 'create' && first !== p) {
      setFirst(null);
      fail("Those didn't match. Start again.");
      return;
    }
    setBusy(true);
    const ok = await onSubmit(p);
    setBusy(false);
    if (!ok) fail('Wrong PIN');
  };

  const press = (d: string) => {
    if (busy) return;
    fx.tap();
    setMsg('');
    const next = (pin + d).slice(0, max);
    setPin(next);
    if (next.length === max) submit(next);
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'];
  const heading = mode === 'create' && first !== null ? 'Enter it again' : title;

  return (
    <div className="col" style={{ alignItems: 'center', gap: 18, width: '100%' }}>
      <div className="col" style={{ alignItems: 'center', gap: 4 }}>
        <h2 style={{ fontSize: 20, textAlign: 'center' }}>{heading}</h2>
        {subtitle && <span className="small muted" style={{ textAlign: 'center' }}>{subtitle}</span>}
      </div>
      <motion.div animate={shake} className="row" style={{ gap: 14, height: 22 }} aria-live="polite" aria-label={`${pin.length} digits entered`}>
        {Array.from({ length: Math.max(min, pin.length) }, (_, i) => (
          <svg key={i} width="16" height="20" viewBox="0 0 14 18" aria-hidden="true">
            <path d="M7 0l6 6-6 12L1 6z" fill={i < pin.length ? '#9fe0ff' : 'none'} stroke={i < pin.length ? '#e8f8ff' : '#6f8fc4'} strokeWidth="1" />
          </svg>
        ))}
      </motion.div>
      <span className="small" style={{ color: '#ffb3a8', minHeight: 16 }}>{msg}</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 72px)', gap: 12 }}>
        {keys.map((k) =>
          k === 'back' ? (
            <button key={k} className="icon-btn" style={{ width: 72, height: 64 }} aria-label="Delete digit" onClick={() => { fx.tap(); setPin((p) => p.slice(0, -1)); }}>
              <Icon name="back" size={24} />
            </button>
          ) : k === 'ok' ? (
            <button key={k} className="icon-btn" style={{ width: 72, height: 64, color: pin.length >= min ? '#f0d48e' : '#5f7bab' }} aria-label="Confirm PIN" disabled={pin.length < min} onClick={() => submit(pin)}>
              <Icon name="check" size={28} stroke={2.4} />
            </button>
          ) : (
            <motion.button key={k} whileTap={{ scale: 0.9 }} className="glass" onClick={() => press(k)}
              style={{ width: 72, height: 64, fontFamily: 'var(--cond)', fontSize: 28, fontWeight: 600, color: '#fff' }}>
              {k}
            </motion.button>
          ),
        )}
      </div>
      {onCancel && <button className="btn-ghost" style={{ minWidth: 160 }} onClick={() => { fx.tap(); onCancel(); }}>Cancel</button>}
      <span className="small muted">{mode === 'create' ? `${min} to ${max} digits` : ''}</span>
    </div>
  );
}
