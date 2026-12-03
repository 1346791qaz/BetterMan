import type { CSSProperties } from 'react';
import art from '../art/v2.json';
import { materialOf, SLOTS, themeOf } from '../game/data';
import type { Item, Slot } from '../game/types';

export type ArtKind = 'crate' | 'emblem' | 'gear' | 'weapon' | 'mat' | 'node';
const ICONS = (art as { icons?: Record<string, string[]> }).icons ?? {};

export const CRATE_KEYS = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;

export const hasArt = (kind: ArtKind, key: string) => !!ICONS[kind]?.includes(key);
export const artUrl = (kind: ArtKind, key: string) => `./art/v2/icons/${kind}/${key}.png`;

/** A painted icon from the polish pack. Renders nothing if the file doesn't exist. */
export function ArtIcon({ kind, k, size = 24, style, dim }: { kind: ArtKind; k: string; size?: number; style?: CSSProperties; dim?: boolean }) {
  if (!hasArt(kind, k)) return null;
  return (
    <img src={artUrl(kind, k)} alt="" draggable={false} width={size} height={size}
      style={{ width: size, height: size, flex: 'none', display: 'block', objectFit: 'contain', imageRendering: size >= 64 ? 'pixelated' : 'auto', filter: dim ? 'grayscale(1) brightness(.6)' : undefined, ...style }} />
  );
}

/** Which painted icon shows a piece of gear: the theme's weapon for the main hand, the slot's picture otherwise. */
export function gearArt(slot: Slot, theme?: string): [ArtKind, string] {
  if (slot === 'main') return ['weapon', hasArt('weapon', theme ?? '') ? theme! : themeOf(theme ?? '').key];
  return ['gear', SLOTS.find((x) => x.slot === slot)?.base ?? slot];
}

export function GearIcon({ item, slot, theme, size = 32, dim }: { item?: Item; slot?: Slot; theme?: string; size?: number; dim?: boolean }) {
  // Each catalog type gets its own painted icon when the art exists; otherwise the slot's (or theme weapon's) picture.
  const [kind, k] = item?.kind && hasArt('gear', item.kind) ? ['gear' as ArtKind, item.kind] : gearArt(item?.slot ?? slot!, theme);
  return <ArtIcon kind={kind} k={k} size={size} dim={dim} />;
}

/** A material's icon, falling back to a colored diamond. */
export function MatIcon({ k, size = 18 }: { k: string; size?: number }) {
  if (hasArt('mat', k)) return <ArtIcon kind="mat" k={k} size={size} />;
  const s = size * 0.66;
  return <span style={{ width: s, height: s, margin: (size - s) / 2, transform: 'rotate(45deg)', borderRadius: 2, background: materialOf(k)?.color, display: 'inline-block', flex: 'none' }} />;
}

export function CrateIcon({ tier, size = 40, open }: { tier: number; size?: number; open?: boolean }) {
  return <ArtIcon kind="crate" k={`${CRATE_KEYS[tier] ?? 'common'}_${open ? 'open' : 'closed'}`} size={size} />;
}
