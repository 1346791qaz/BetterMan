import { materialOf } from '../game/data';
import { ArtIcon, hasArt } from '../ui/ArtIcon';
import { GATHER, type Discipline } from './gather';

/**
 * A gathering node. Three looks per discipline, colored by what the world yields. The look says nothing about
 * what's inside. Painted art (node_<world>_<kind>_<look>.png) replaces these drawings when it exists.
 */
export function NodeArt({ world, kind, look, size = 96 }: { world: number; kind: Discipline; look: number; size?: number }) {
  const key = `${world + 1}_${kind}_${look + 1}`;
  if (hasArt('node', key)) return <ArtIcon kind="node" k={key} size={size} />;
  const t = GATHER[world][kind];
  const main = materialOf(t.common[0])?.color ?? '#aaa';
  const alt = materialOf(t.common[1])?.color ?? '#888';
  const acc = materialOf(t.uncommon)?.color ?? '#fff';
  const ink = '#0b1430';
  const common = { stroke: ink, strokeWidth: 1.4, strokeLinejoin: 'round' as const };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      <ellipse cx="24" cy="43" rx="17" ry="3.5" fill="rgba(0,0,0,.35)" />
      {kind === 'mine' ? (
        look === 0 ? ( // rock with veins
          <g>
            <path d="M6 42 L10 24 L19 15 L31 14 L40 24 L43 42 Z" fill="#6f7385" {...common} />
            <path d="M10 24 L19 15 L31 14 L26 22 L15 27 Z" fill="#8c90a3" />
            <path d="M13 36 L20 29 L26 31 L33 24" fill="none" stroke={main} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M18 40 L24 35 L31 37" fill="none" stroke={acc} strokeWidth="2" strokeLinecap="round" />
            <circle cx="33" cy="24" r="1.6" fill="#fff" />
          </g>
        ) : look === 1 ? ( // crystal cluster
          <g>
            <path d="M9 42 L13 34 L35 33 L40 42 Z" fill="#5d6072" {...common} />
            <path d="M15 36 L13 20 L18 12 L22 20 L21 36 Z" fill={acc} {...common} />
            <path d="M21 36 L22 14 L27 6 L31 14 L29 36 Z" fill={main} {...common} />
            <path d="M28 36 L31 22 L36 18 L37 26 L34 36 Z" fill={alt} {...common} />
            <path d="M24 12 L26 9 L27 22" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />
          </g>
        ) : ( // cracked boulder
          <g>
            <ellipse cx="24" cy="31" rx="17" ry="12" fill="#7a7068" {...common} />
            <ellipse cx="20" cy="27" rx="9" ry="5" fill="#968a80" />
            <path d="M24 20 L22 27 L27 31 L24 40" fill="none" stroke={ink} strokeWidth="1.4" />
            <path d="M22 27 L27 31" fill="none" stroke={main} strokeWidth="2" />
            <circle cx="32" cy="29" r="2.2" fill={acc} {...common} />
            <circle cx="15" cy="34" r="1.8" fill={alt} {...common} />
          </g>
        )
      ) : look === 0 ? ( // berry bush
        <g>
          <circle cx="16" cy="31" r="10" fill="#3f7a3a" {...common} />
          <circle cx="32" cy="31" r="10" fill="#3f7a3a" {...common} />
          <circle cx="24" cy="23" r="11" fill="#4e9446" {...common} />
          {[[18, 26], [27, 20], [31, 30], [20, 34], [12, 30], [26, 31]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" fill={i % 2 ? main : acc} stroke={ink} strokeWidth=".8" />)}
        </g>
      ) : look === 1 ? ( // herb patch
        <g>
          <path d="M8 42 Q24 34 40 42 Z" fill="#4a3a2a" {...common} />
          {[12, 18, 24, 30, 36].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 41 Q${x - 3 + i} ${28 - (i % 2) * 4} ${x + (i % 2 ? 2 : -2)} ${20 - (i % 3) * 3}`} fill="none" stroke="#5aa04e" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx={x + (i % 2 ? 2 : -2)} cy={19 - (i % 3) * 3} r="3" fill={i % 2 ? main : alt} stroke={ink} strokeWidth=".9" />
            </g>
          ))}
        </g>
      ) : ( // fallen log with growth
        <g>
          <rect x="6" y="28" width="34" height="12" rx="6" fill="#7a5638" {...common} />
          <ellipse cx="40" cy="34" rx="4" ry="6" fill="#a8825c" {...common} />
          <ellipse cx="40" cy="34" rx="1.8" ry="3" fill="none" stroke="#6a4a30" strokeWidth="1" />
          <path d="M10 32 H30 M12 36 H26" stroke="#5e4028" strokeWidth="1" />
          <path d="M14 28 Q14 20 18 20 Q22 20 22 28 Z" fill={main} {...common} />
          <path d="M24 28 Q24 23 27 23 Q30 23 30 28 Z" fill={acc} {...common} />
          <path d="M31 28 Q31 25 33 25 Q35 25 35 28 Z" fill={alt} {...common} />
        </g>
      )}
    </svg>
  );
}
