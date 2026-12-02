import { zzfx, ZZFX } from 'zzfx';
import type { Rarity } from '../game/types';
import { RARITY_COLORS } from '../game/core';

// ---------- Config ----------
const cfg = { sound: true, haptics: true, reducedMotion: false };
export function configureFx(c: Partial<typeof cfg>) {
  Object.assign(cfg, c);
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) cfg.reducedMotion = true;
}
export const motionReduced = () => cfg.reducedMotion;
/** Set by the particle layer when the device struggles; lowers effect intensity for the session. */
let fxQuality = 1;
export const setFxQuality = (q: number) => { fxQuality = q; };
export const fxLite = () => fxQuality < 0.75;

export function unlockAudio() {
  try {
    ZZFX.volume = 0.35;
    void ZZFX.audioContext.resume();
  } catch {
    /* ignore */
  }
}

// ---------- Low level ----------
type P = (number | undefined)[];
const play = (p: P) => {
  if (!cfg.sound) return;
  try {
    zzfx(...p);
  } catch {
    /* audio unavailable */
  }
};
const later = (ms: number, f: () => void) => window.setTimeout(f, ms);
const buzz = (pattern: number | number[]) => {
  if (!cfg.haptics) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
};

// zzfx(volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide,
//      pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo, filter)
const S = {
  tap: [0.25, 0, 1900, 0, 0.005, 0.05, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.4],
  nav: [0.25, 0.05, 400, 0.04, 0.05, 0.18, 4, 1, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0.3, 0.05, 0, 1800],
  chime: [0.45, 0, 1046, 0.005, 0.04, 0.45, 0, 1.5, 0, 0, 523, 0.07, 0, 0, 0, 0, 0.08, 0.6],
  bell: (f: number, v = 0.4): P => [v, 0, f, 0.005, 0.08, 0.9, 0, 1.2, 0, 0, 0, 0, 0, 0, 0, 0, 0.12, 0.5, 0.1],
  tick: (i: number): P => [0.12, 0, 1400 + i * 35, 0, 0, 0.03, 0, 1.5],
  link: (n: number): P => [0.3, 0, Math.min(500 + n * 45, 1600), 0, 0.02, 0.18, 1, 1.4, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, 0.5],
  thunk: [0.7, 0.05, 80, 0, 0.04, 0.3, 0, 1, -6, 0, 0, 0, 0, 0.6, 0, 0.1],
  rumble: (t: number): P => [0.25 + t * 0.05, 0.1, 55, 0.05, 0.35 + t * 0.1, 0.2, 4, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0.6, 0, 0.4, 300],
  glass: [0.4, 0.05, 2200, 0, 0.02, 0.6, 0, 1, 0, 0, 700, 0.04, 0.06, 0.3, 0, 0, 0.1],
  low: [0.3, 0, 140, 0.01, 0.1, 0.2, 2, 1, -2],
};
const NOTES = { C5: 523, E5: 659, G5: 784, C6: 1046, E6: 1319, G6: 1568, C7: 2093 };

// ---------- Visual bus ----------
export type VisualEvent =
  | { type: 'flash'; color: string; ms: number; strength: number }
  | { type: 'shake'; strength: number; ms: number }
  | { type: 'burst'; x: number; y: number; colors: string[]; count: number; speed?: number; gravity?: number }
  | { type: 'shards'; x: number; y: number; tx: number; ty: number; colors: string[]; count: number }
  | { type: 'rain'; colors: string[]; count: number };

const visualSubs = new Set<(e: VisualEvent) => void>();
export const onVisual = (f: (e: VisualEvent) => void) => {
  visualSubs.add(f);
  return () => visualSubs.delete(f);
};
const vis = (e: VisualEvent) => {
  if (cfg.reducedMotion && (e.type === 'shake' || e.type === 'rain')) return;
  if (cfg.reducedMotion && (e.type === 'burst' || e.type === 'shards')) return;
  visualSubs.forEach((f) => f(e));
};

const center = (el?: Element | null) => {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

const CRYSTAL = ['#ffffff', '#bfe8ff', '#7fd3ff', '#f0d48e'];

// ---------- Game events ----------
export const fx = {
  tap() {
    play(S.tap);
  },
  nav() {
    play(S.nav);
  },
  error() {
    play(S.low);
    buzz([30, 40, 30]);
  },
  complete(fromEl?: Element | null, toEl?: Element | null) {
    play(S.chime);
    buzz(25);
    const a = center(fromEl);
    vis({ type: 'burst', x: a.x, y: a.y, colors: CRYSTAL, count: 26, speed: 5 });
    if (toEl) {
      const b = center(toEl);
      vis({ type: 'shards', x: a.x, y: a.y, tx: b.x, ty: b.y, colors: CRYSTAL, count: 14 });
    }
  },
  expTick(i: number) {
    if (i % 2 === 0) play(S.tick(i));
    if (i % 4 === 0) buzz(4);
  },
  chain(n: number, el?: Element | null) {
    play(S.link(n));
    buzz(20);
    const a = center(el);
    vis({ type: 'burst', x: a.x, y: a.y, colors: ['#f0d48e', '#fff0c4'], count: 12, speed: 3 });
  },
  levelUp() {
    [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f, i) => later(i * 110, () => play(S.bell(f, 0.35))));
    later(480, () => play(S.bell(NOTES.E6, 0.45)));
    buzz([60, 40, 140]);
    vis({ type: 'flash', color: '#dff4ff', ms: 500, strength: 0.75 });
    vis({ type: 'burst', x: window.innerWidth / 2, y: window.innerHeight * 0.35, colors: CRYSTAL, count: 60, speed: 7 });
  },
  milestone() {
    [NOTES.G5, NOTES.C6, NOTES.E6, NOTES.G6].forEach((f, i) => later(i * 90, () => play(S.bell(f, 0.3))));
    buzz([40, 30, 40]);
    vis({ type: 'flash', color: '#fff0c4', ms: 350, strength: 0.4 });
  },
  crateDrop(tier: Rarity) {
    play(S.thunk);
    buzz(35);
    vis({ type: 'shake', strength: 3 + tier, ms: 200 });
  },
  crateShake(tier: Rarity, step: number) {
    play(S.rumble(tier));
    buzz(20 + step * 20 + tier * 10);
    vis({ type: 'shake', strength: 2 + step * 2 + tier, ms: 260 });
  },
  crateBurst(tier: Rarity, el?: Element | null) {
    const a = center(el);
    play(S.glass);
    play(S.bell(NOTES.C6, 0.4));
    buzz([50, 30, 80 + tier * 30]);
    vis({ type: 'flash', color: RARITY_COLORS[tier], ms: 420, strength: 0.55 });
    vis({ type: 'burst', x: a.x, y: a.y, colors: [RARITY_COLORS[tier], '#ffffff', '#f0d48e'], count: 50 + tier * 20, speed: 7 });
  },
  reveal(rarity: Rarity, el?: Element | null) {
    const base = [NOTES.C6, NOTES.E6, NOTES.G6, NOTES.C7, NOTES.C7][rarity];
    play(S.bell(base, 0.3 + rarity * 0.04));
    buzz(10 + rarity * 25);
    const a = center(el);
    vis({ type: 'burst', x: a.x, y: a.y, colors: [RARITY_COLORS[rarity], '#ffffff'], count: 8 + rarity * 10, speed: 3 + rarity });
    if (rarity === 4) {
      [NOTES.C6, NOTES.E6, NOTES.G6, NOTES.C7].forEach((f, i) => later(120 + i * 100, () => play(S.bell(f, 0.3))));
      buzz([80, 40, 80, 40, 160]);
      vis({ type: 'shake', strength: 8, ms: 500 });
      vis({ type: 'flash', color: '#ffd27a', ms: 600, strength: 0.6 });
      vis({ type: 'rain', colors: ['#f0a640', '#ffe27a', '#fff3cf'], count: 120 });
    } else if (rarity === 3) {
      vis({ type: 'flash', color: '#cdb8ff', ms: 350, strength: 0.35 });
    }
  },
  hit(crit: boolean) {
    play(crit ? [0.6, 0.05, 160, 0, 0.03, 0.22, 3, 1, -4, 0, 0, 0, 0, 0.8, 0, 0.2] : [0.45, 0.05, 220, 0, 0.02, 0.12, 3, 1, -3, 0, 0, 0, 0, 0.6]);
    if (crit) buzz(40);
  },
  heal() {
    play(S.bell(NOTES.E6, 0.25));
    later(90, () => play(S.bell(NOTES.G6, 0.22)));
  },
  telegraph() {
    play([0.35, 0, 90, 0.1, 0.25, 0.3, 2, 1, 2, 0, 0, 0, 0, 0.2]);
    buzz([20, 40, 20]);
  },
  enemyDown() {
    play([0.4, 0.1, 300, 0, 0.05, 0.4, 4, 1, -8, 0, 0, 0, 0, 1]);
  },
  victory() {
    [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6, NOTES.G5, NOTES.C6].forEach((f, i) => later(i * (i < 4 ? 120 : 200), () => play(S.bell(f, 0.32))));
    buzz([40, 30, 80]);
  },
  defeat() {
    [NOTES.E5, NOTES.C5, 392, 330].forEach((f, i) => later(i * 260, () => play(S.bell(f, 0.28))));
  },
  ward() {
    play(S.glass);
    buzz([30, 30, 30]);
    vis({ type: 'burst', x: window.innerWidth / 2, y: window.innerHeight * 0.4, colors: ['#9fe0ff', '#ffffff'], count: 30, speed: 5 });
  },
};
