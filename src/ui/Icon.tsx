import type { CSSProperties } from 'react';

// Original stroke icons on a 24x24 grid.
const P: Record<string, string> = {
  rings: 'M9 14m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M15 14m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M10.5 6L12 4l1.5 2L12 7.5z',
  shieldChild: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM12 10m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8.5 16c.8-1.8 2-2.6 3.5-2.6s2.7.8 3.5 2.6',
  broom: 'M15 3l-3.5 8M7 11h9l2 10H5zM9 15l-.5 6M12 15v6M15 15l.5 6',
  drop: 'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11zM9.5 14.5A2.5 2.5 0 0 0 12 17',
  hammer: 'M4 20l9-9M11 6l3-3 7 7-3 3-2-2-2 2-3-3 2-2z',
  sprout: 'M12 21v-9M12 12C12 7.5 8.5 5 4 5c0 4 3 7 8 7zM12 14c0-4 3-6.5 8-6.5 0 4-3 6.5-8 6.5z',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  shieldStar: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM12 8l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z',
  scroll: 'M7 4h11v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2h11M7 4a2 2 0 0 0-2 2v10M9 9h6M9 12h6',
  clipboard: 'M5 4h14v17H5zM9 4V2.5h6V4M8.5 11h7M8.5 15h4',
  chest: 'M3 10h18v10H3zM3 10a9 5 0 0 1 18 0M11 13h2v3h-2z',
  coin: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M14 9.5h-3a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3h-3M12 8v8',
  gem: 'M6 4h12l3 5-9 12L3 9zM3 9h18M9 4l3 17M15 4l-3 17',
  flask: 'M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 14h9',
  charm: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z',
  gift: 'M4 10h16v11H4zM3 7h18v3H3zM12 7v14M12 7c-2-4-6-4-6-1.5S10 7 12 7c2 0 6 1 6-1.5S14 3 12 7z',
  crystal: 'M12 2l6 7-6 13-6-13zM6 9h12M12 2v20',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 8h6',
  settings: 'M12 12m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  plus: 'M12 5v14M5 12h14',
  grip: 'M5 8h14M5 12h14M5 16h14',
  check: 'M5 12.5l4.5 4.5L19 7',
  back: 'M15 5l-7 7 7 7',
  chevronUp: 'M6 15l6-6 6 6',
  chevronDown: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  sword: 'M14.5 3H21v6.5L9 21l-6-6zM6 13l5 5M4 20l2-2',
  pick: 'M4 20l10-10M9 5c4-2 8-1 10 1 2 2 3 6 1 10M9 5l10 11',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  paw: 'M12 20c-3 0-5-1.5-5-3.5S9.5 12 12 12s5 2.5 5 4.5-2 3.5-5 3.5zM6 10m-1.6 0a1.6 2 0 1 0 3.2 0a1.6 2 0 1 0-3.2 0M9.5 6.5m-1.6 0a1.6 2 0 1 0 3.2 0a1.6 2 0 1 0-3.2 0M14.5 6.5m-1.6 0a1.6 2 0 1 0 3.2 0a1.6 2 0 1 0-3.2 0M18 10m-1.6 0a1.6 2 0 1 0 3.2 0a1.6 2 0 1 0-3.2 0',
  pan: 'M3 12h12a0 0 0 0 1 0 0 6 6 0 0 1-12 0zM15 12h6M7 8c0-1.5 1-2 1-3M11 8c0-1.5 1-2 1-3',
  wrench: 'M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2zM16 3l2 2',
  wave: 'M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
  music: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  boot: 'M7 3h5v9l7 3v5H5V12z M5 17h14',
  leaf: 'M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19l8-8',
  home: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  bell: 'M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0',
  chain: 'M9 7a3 3 0 1 1 0 6H8a3 3 0 1 1 0-6M15 11a3 3 0 1 1 0 6h-1a3 3 0 1 1 0-6M10 10h4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  moon: 'M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z',
  sun: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  cup: 'M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 4c0 1 1 1 1 2M12 4c0 1 1 1 1 2',
  car: 'M5 16V11l2-5h10l2 5v5zM3 16h18v3H3zM7 13h.01M17 13h.01',
  dumbbell: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  money: 'M3 7h18v10H3zM12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M6 10v4M18 10v4',
  brush: 'M14 4l6 6-8 8-6-6zM6 12l-3 7 7-3',
  pray: 'M12 3v4M8 21l2-10 2-3 2 3 2 10M6 13l4-2M18 13l-4-2',
  bed: 'M3 18V8M3 14h18v4M21 18v-4a3 3 0 0 0-3-3h-8v3M6 11m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
  tooth: 'M7 3c-2 0-3 2-3 4 0 3 1 5 2 8 .7 2.5 1 6 2.5 6S10 16 12 16s2 5 3.5 5S17 17.5 18 15c1-3 2-5 2-8 0-2-1-4-3-4-2 0-3 1-5 1S9 3 7 3z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 14.5c2.2.6 3.6 2.6 4 5.5',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  upload: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  flame: 'M12 21c-4 0-7-3-7-7 0-4 3-6 4-10 1.5 2 3 3 3 6 1-1 2-2 2-4 3 2 5 5 5 8 0 4-3 7-7 7z',
};

export const JOB_ICONS = [
  'rings', 'shieldChild', 'broom', 'drop', 'hammer', 'sprout', 'heart', 'users', 'paw', 'book', 'pan', 'wrench', 'car',
  'wave', 'music', 'brush', 'dumbbell', 'boot', 'money', 'pray', 'bed', 'tooth', 'leaf', 'cup', 'bag', 'home', 'star', 'moon', 'sun', 'flame',
];

export function Icon({ name, size = 22, color = 'currentColor', stroke = 1.7, fill = 'none', style }: {
  name: string; size?: number; color?: string; stroke?: number; fill?: string; style?: CSSProperties;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      <path d={P[name] ?? P.star} />
    </svg>
  );
}
