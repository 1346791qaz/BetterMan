import { RARITY_COLORS } from '../game/core';
import type { LootDrop } from '../game/types';
import { useGame } from '../store';
import { GearIcon, hasArt, MatIcon } from './ArtIcon';
import { Icon } from './Icon';

/** Icon for a crate drop: painted art for gear and materials, the line icon otherwise. */
export function DropIcon({ d, size = 24 }: { d: LootDrop; size?: number }) {
  const s = useGame();
  if (d.kind === 'material' && d.ref && hasArt('mat', d.ref)) return <MatIcon k={d.ref} size={size * 1.5} />;
  if (d.kind === 'gear' && d.ref) {
    const it = s?.items.find((x) => x.id === d.ref);
    if (it) return <GearIcon item={it} theme={s?.jobs.find((j) => j.id === it.jobId)?.theme} size={size * 1.5} />;
  }
  return <Icon name={d.icon} size={size} color={RARITY_COLORS[d.rarity]} />;
}
