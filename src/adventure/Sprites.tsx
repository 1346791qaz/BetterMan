import type { CSSProperties } from 'react';
import meta from '../art/meta.json';

const C = meta.frame; // 192: hero cell (body is 64, centered)
const B = meta.body; // 64
const COLS = Math.max(...Object.values(meta.anims).map((a) => a.frames));
export type HeroAnim = keyof typeof meta.anims;

export const heroFrames = (anim: HeroAnim) => meta.anims[anim].frames;

/** A hero from a composited LPC sheet. The box is the body size; the oversize cell overflows it. */
export function HeroSprite({ outfit, anim, frame, scale = 1.4, style }: { outfit: string; anim: HeroAnim; frame: number; scale?: number; style?: CSSProperties }) {
  const row = meta.anims[anim].row;
  const f = Math.min(frame, meta.anims[anim].frames - 1);
  const cell = C * scale;
  return (
    <div style={{ width: B * scale, height: B * scale, position: 'relative', ...style }}>
      <div
        style={{
          position: 'absolute', left: -((C - B) / 2) * scale, top: -((C - B) / 2) * scale, width: cell, height: cell,
          backgroundImage: `url(./art/heroes/${outfit}.png)`, backgroundRepeat: 'no-repeat',
          backgroundSize: `${COLS * cell}px ${Object.keys(meta.anims).length * cell}px`,
          backgroundPosition: `${-f * cell}px ${-row * cell}px`, imageRendering: 'pixelated', pointerEvents: 'none',
        }}
      />
    </div>
  );
}

/** A monster from its cropped sheet (frame 0 = stand, 1 = attack when present). */
export function MonsterSprite({ id, frame = 0, scale = 1.5, style }: { id: string; frame?: number; scale?: number; style?: CSSProperties }) {
  const m = (meta.monsters as Record<string, { w: number; h: number; frames: number }>)[id];
  if (!m) return null;
  const f = Math.min(frame, m.frames - 1);
  return (
    <div
      style={{
        width: m.w * scale, height: m.h * scale, backgroundImage: `url(./art/monsters/${id}.png)`, backgroundRepeat: 'no-repeat',
        backgroundSize: `${m.w * m.frames * scale}px ${m.h * scale}px`, backgroundPosition: `${-f * m.w * scale}px 0`, imageRendering: 'pixelated', ...style,
      }}
    />
  );
}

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
export const monsterSize = (id: string) => (meta.monsters as Record<string, { w: number; h: number }>)[id];
