import { useNav } from '../nav';
import { useGame } from '../store';
import { Icon } from '../ui/Icon';
import { Screen } from '../ui/kit';

const ICONS: Record<string, string> = {
  duty: 'check', level: 'star', hero: 'shieldStar', relic: 'star', crate: 'chest', chain: 'chain', ward: 'crystal', boon: 'gift',
  clear: 'sparkle', buff: 'flask', job: 'plus', start: 'book', undo: 'undo', skip: 'moon',
};

export function Journal() {
  const s = useGame()!;
  const nav = useNav();
  let lastDay = '';
  return (
    <Screen title="Journal" sub="Your story so far" onBack={nav.back}>
      {s.journal.map((e, i) => {
        const d = new Date(e.at);
        const dayLabel = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
        const head = dayLabel !== lastDay;
        lastDay = dayLabel;
        return (
          <div key={i} className="col" style={{ gap: 6 }}>
            {head && <span className="label" style={{ marginTop: i ? 8 : 0 }}>{dayLabel}</span>}
            <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
              <span style={{ marginTop: 2 }}><Icon name={ICONS[e.kind] ?? 'scroll'} size={18} color={e.kind === 'level' || e.kind === 'relic' ? '#ffe27a' : e.kind === 'chain' ? '#f2a36b' : '#9fb8e0'} /></span>
              <span className="grow" style={{ fontSize: 14, lineHeight: 1.4 }}>{e.text}</span>
              <span className="small muted">{d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
            </div>
          </div>
        );
      })}
    </Screen>
  );
}
