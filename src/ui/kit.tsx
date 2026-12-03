import { ArtIcon, hasArt } from './ArtIcon';
import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { fx } from '../fx/fx';
import { RARITY_COLORS } from '../game/core';
import { GROUPS } from '../game/data';
import type { Group, Job, Rarity } from '../game/types';
import { Icon } from './Icon';

export function Screen({ title, sub, onBack, right, children, className = '' }: {
  title?: ReactNode; sub?: ReactNode; onBack?: () => void; right?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <div className={`screen ${className}`}>
      {(title || onBack) && (
        <header className="screen-head">
          {onBack && (
            <button className="icon-btn" aria-label="Back" onClick={() => { fx.nav(); onBack(); }}>
              <Icon name="back" size={22} stroke={2.2} />
            </button>
          )}
          <div className="screen-title">
            {title && <h1>{title}</h1>}
            {sub && <span>{sub}</span>}
          </div>
          {right}
        </header>
      )}
      <div className="screen-body">{children}</div>
    </div>
  );
}

export function GoldButton({ children, onClick, disabled, style, type = 'button' }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; style?: CSSProperties; type?: 'button' | 'submit';
}) {
  return (
    <motion.button type={type} className="btn-gold" whileTap={{ scale: 0.96 }} disabled={disabled} style={style}
      onClick={() => { fx.tap(); onClick?.(); }}>
      {children}
    </motion.button>
  );
}

export function GhostButton({ children, onClick, style, danger }: { children: ReactNode; onClick?: () => void; style?: CSSProperties; danger?: boolean }) {
  return (
    <motion.button className={`btn-ghost${danger ? ' danger' : ''}`} whileTap={{ scale: 0.96 }} style={style}
      onClick={() => { fx.tap(); onClick?.(); }}>
      {children}
    </motion.button>
  );
}

export function JobBadge({ job, size = 46, selected }: { job: Pick<Job, 'group' | 'icon'> & { theme?: string }; size?: number; selected?: boolean }) {
  const g = GROUPS[job.group];
  if (job.theme && hasArt('emblem', job.theme)) {
    return (
      <span style={{ width: size, height: size, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
        filter: selected ? 'drop-shadow(0 0 6px #ffe27a)' : 'drop-shadow(0 2px 3px rgba(0,0,0,.45))' }}>
        <ArtIcon kind="emblem" k={job.theme} size={size} />
      </span>
    );
  }
  return (
    <span className="job-badge" style={{
      width: size, height: size,
      background: `linear-gradient(180deg, ${g.color}, ${g.dark})`,
      borderColor: selected ? '#ffe27a' : g.light,
      borderWidth: selected ? 2 : 1,
    }}>
      <Icon name={job.icon} size={size * 0.55} color="#fff" />
    </span>
  );
}

export function GroupLabel({ group }: { group: Group }) {
  return <span className="group-label" style={{ color: GROUPS[group].light }}>{GROUPS[group].name}</span>;
}

export function Bar({ value, max, height = 7, glow = true, color }: { value: number; max: number; height?: number; glow?: boolean; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 100;
  return (
    <div className="bar" style={{ height }}>
      <motion.div className={`bar-fill${glow ? ' glow' : ''}`} style={color ? { background: color } : undefined}
        initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
    </div>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="divider">
      <span>{label}</span>
      <i />
    </div>
  );
}

export function RarityTag({ rarity }: { rarity: Rarity }) {
  const names = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  return <span className="rarity-tag" style={{ color: RARITY_COLORS[rarity], borderColor: RARITY_COLORS[rarity] }}>{names[rarity]}</span>;
}

export function WardPips({ wards, cap }: { wards: number; cap: number }) {
  return (
    <span className="ward-pips" role="img" aria-label={`${wards} of ${cap} Wards`}>
      {Array.from({ length: cap }, (_, i) => (
        <svg key={i} width="13" height="17" viewBox="0 0 14 18" aria-hidden="true">
          <path d="M7 0l6 6-6 12L1 6z" fill={i < wards ? '#9fe0ff' : 'none'} stroke={i < wards ? '#e8f8ff' : '#6f8fc4'} strokeWidth="1" />
        </svg>
      ))}
    </span>
  );
}

export function Sheet({ children, onClose, title }: { children: ReactNode; onClose: () => void; title?: string }) {
  return (
    <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="sheet" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }} onClick={(e) => e.stopPropagation()}>
        {title && (
          <div className="sheet-head">
            <h2>{title}</h2>
            <button className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
          </div>
        )}
        {children}
      </motion.div>
    </motion.div>
  );
}

export function Crystal({ size = 180, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg className="crystal" width={size} height={size * 1.5} viewBox="0 0 180 270" aria-hidden="true" style={style}>
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4fbff" /><stop offset=".45" stopColor="#9fd8ff" /><stop offset="1" stopColor="#2d6fd8" /></linearGradient>
        <linearGradient id="cg2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9f2ff" /><stop offset="1" stopColor="#3f86e6" /></linearGradient>
      </defs>
      <path d="M90 6L146 92 126 228 90 266 54 228 34 92z" fill="url(#cg)" opacity=".92" />
      <path d="M90 6L146 92 90 120z" fill="#ffffff" opacity=".55" />
      <path d="M90 6L34 92 90 120z" fill="url(#cg2)" opacity=".7" />
      <path d="M34 92L90 120 54 228z" fill="#5aa6f0" opacity=".55" />
      <path d="M146 92L90 120 126 228z" fill="#7cc0ff" opacity=".45" />
      <path d="M90 120L54 228 90 266 126 228z" fill="#2a63c9" opacity=".55" />
      <path d="M90 6L146 92 126 228 90 266 54 228 34 92z M90 6V266 M34 92L146 92" fill="none" stroke="#eaf8ff" strokeWidth="1" opacity=".7" />
    </svg>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={on} className={`toggle${on ? ' on' : ''}`} onClick={() => { fx.tap(); onChange(!on); }}>
        <i />
      </button>
    </label>
  );
}
