// @ts-nocheck -- dev-only harness
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { clearRate, PARTIES, simThemes } from './sim';

// ELEM=1 npx vitest run balance.elements: neutral party vs a party whose element each world is weak to
it.runIf(process.env.ELEM)('elements', () => {
  const weakTo = ['ember', 'bard', 'tidewarden', 'sage', 'guardian'];
  const resisted = ['woodwright', 'tidewarden', 'ember', 'scholar', 'purifier'];
  const lines = ['world  neutral  matched  resisted'];
  for (let zi = 0; zi < 5; zi++) {
    const avg = () => [0, 1, 2, 3, 4].reduce((a, si) => a + 0.4 * clearRate(PARTIES['T/H/D'], 0, 0.5, zi, si, 30) + 0.3 * clearRate(PARTIES['D/D/H'], 0, 0.5, zi, si, 30) + 0.3 * clearRate(PARTIES['T/D/D'], 0, 0.5, zi, si, 30), 0) / 5;
    const n = avg();
    const old = simThemes({ hearth: Array(3).fill(weakTo[zi]), upkeep: Array(3).fill(weakTo[zi]), craft: Array(3).fill(weakTo[zi]) });
    const m = avg();
    simThemes({ hearth: Array(3).fill(resisted[zi]), upkeep: Array(3).fill(resisted[zi]), craft: Array(3).fill(resisted[zi]) });
    const r = avg();
    simThemes(old);
    lines.push(`W${zi + 1}     ${Math.round(n * 100)}%      ${Math.round(m * 100)}%      ${Math.round(r * 100)}%`);
  }
  writeFileSync(process.env.ELEM_OUT ?? 'elem.txt', lines.join('\n'));
});
