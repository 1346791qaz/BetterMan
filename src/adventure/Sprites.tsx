import type { CSSProperties } from 'react';
import meta from '../art/meta.json';
import art from '../art/v2.json';
import { CREATURES } from './data';

export type Pose = 'idle' | 'attack' | 'down' | 'victory';
type PoseMap = Partial<Record<Pose, { w: number; h: number }>>;
const HEROES = art.heroes as Record<string, PoseMap>;
/** The sprite set to use: the exact look if its art exists, else the hero's original look, else the Tank. */
const heroKey = (hero: string) => (hero in HEROES ? hero : hero.replace(/_t\d$/, '') in HEROES ? hero.replace(/_t\d$/, '') : 'hearth');
const SCALE = 2; // sprite sizes in the manifest are 1x; files are stored at higher resolution and drawn smoothly

/** A hero sprite (generated art set). Anchor: bottom center. */
export function HeroSprite({ hero, pose, scale = SCALE, style, breathe }: { hero: string; pose: Pose; scale?: number; style?: CSSProperties; breathe?: boolean }) {
  let key = heroKey(hero);
  // A look without its own knocked-out pose borrows the original's, rather than standing while down.
  if (pose === 'down' && !HEROES[key].down) key = heroKey(key.replace(/_t\d$/, ''));
  const poses = HEROES[key];
  const p = poses[pose] ?? poses.idle!;
  const file = poses[pose] ? pose : 'idle';
  return (
    <img src={`./art/v2/heroes/${key}_${file}.png`} alt="" draggable={false}
      className={breathe && pose === 'idle' ? 'breathe' : undefined}
      style={{ width: p.w * scale, height: p.h * scale, imageRendering: 'auto', display: 'block', transformOrigin: 'bottom center', ...style }} />
  );
}

export const heroSize = (hero: string, pose: Pose = 'idle') => {
  const poses = HEROES[heroKey(hero)];
  return poses[pose] ?? poses.idle!;
};

/** A monster sprite (generated art set). Anchor: bottom center. */
export function MonsterSprite({ id, scale = SCALE, style, breathe, glow }: { id: string; scale?: number; style?: CSSProperties; breathe?: boolean; glow?: boolean }) {
  // New creatures may borrow another sprite with a color tint until their own art exists.
  const c = CREATURES[id];
  const own = (art.monsters as Record<string, { w: number; h: number }>)[id];
  const file = own ? id : c?.art ?? id;
  const m = (art.monsters as Record<string, { w: number; h: number }>)[file];
  if (!m) return null;
  // A borrowed sprite is resized to suit the creature: bosses tower, swarms are small.
  const want = !own && c ? (c.rank === 'boss' ? 96 : c.rank === 'sub' ? 70 : c.role === 'swarm' ? 38 : c.role === 'brute' || c.role === 'tank' ? 54 : 0) : 0;
  const k = want ? Math.max(0.6, Math.min(2, want / m.h)) : 1;
  const filters = [!own && c?.tint, glow && 'drop-shadow(0 0 3px #ffd24a) drop-shadow(0 0 6px #ffb020)'].filter(Boolean).join(' ');
  const tint = filters ? { filter: filters } : undefined;
  return (
    <img src={`./art/v2/monsters/${file}.png`} alt="" draggable={false} className={breathe ? 'breathe' : undefined}
      style={{ width: Math.round(m.w * scale * k), height: Math.round(m.h * scale * k), imageRendering: 'auto', display: 'block', transformOrigin: 'bottom center', ...tint, ...style }} />
  );
}

export const bgUrl = (key: string) => `./art/v2/bg/${key}.png`;

/** One-shot effect sprite (animated strips step through frames). */
export function EffectSprite({ id, frame, scale = 1.5 }: { id: string; frame: number; scale?: number }) {
  const fx = (meta.fx as Record<string, { w: number; h: number; frames: number }>)[id];
  if (!fx) return null;
  const f = Math.min(frame, fx.frames - 1);
  return (
    <div
      style={{
        width: fx.w * scale, height: fx.h * scale, backgroundImage: `url(./art/fx/${id}.png)`, backgroundRepeat: 'no-repeat',
        backgroundSize: `${fx.w * fx.frames * scale}px ${fx.h * scale}px`, backgroundPosition: `${-f * fx.w * scale}px 0`, imageRendering: 'pixelated',
      }}
    />
  );
}

export const fxFrames = (id: string) => (meta.fx as Record<string, { frames: number }>)[id]?.frames ?? 1;
