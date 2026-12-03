import { CrateIcon } from '../ui/ArtIcon';
import { motion } from 'motion/react';
import { RARITY_COLORS, RARITY_NAMES } from '../game/core';
import { useNav } from '../nav';
import { useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Screen } from '../ui/kit';
import { Tip } from '../ui/Tutorial';

export function Crates() {
  const s = useGame()!;
  const nav = useNav();
  const crates = [...s.crates].sort((a, b) => b.tier - a.tier || a.at - b.at);
  return (
    <Screen title="Crates" sub={`${crates.length} waiting`} onBack={nav.back}>
      <Tip id="crates" />
      {crates.length === 0 && <div className="empty">No crates waiting. Complete duties for a chance at one. Honey-Do quests always drop one.</div>}
      {crates.map((c, i) => (
        <motion.button key={c.id} className="panel row" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
          whileTap={{ scale: 0.97 }} onClick={() => nav.openCrate(c.id)}
          style={{ textAlign: 'left', borderColor: RARITY_COLORS[c.tier], boxShadow: c.tier >= 2 ? `0 0 18px ${RARITY_COLORS[c.tier]}33` : undefined }}>
          <CrateIcon tier={c.tier} size={52} />
          <span className="grow col" style={{ gap: 2 }}>
            <b className="serif" style={{ fontSize: 16 }}>{RARITY_NAMES[c.tier]} Crate</b>
            <span className="small muted">{c.source}</span>
          </span>
          <span className="serif gold-text" style={{ fontSize: 13, letterSpacing: '.1em' }}>OPEN</span>
        </motion.button>
      ))}
    </Screen>
  );
}
