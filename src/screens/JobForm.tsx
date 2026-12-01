import { useState } from 'react';
import { fx } from '../fx/fx';
import { GROUPS, THEMES } from '../game/data';
import { addJob, deleteJob } from '../game/engine';
import type { Group } from '../game/types';
import { useNav } from '../nav';
import { act, useGame } from '../store';
import { Icon, JOB_ICONS } from '../ui/Icon';
import { GhostButton, GoldButton, JobBadge, Screen } from '../ui/kit';

export function JobForm({ id }: { id?: string }) {
  const s = useGame()!;
  const nav = useNav();
  const existing = id ? s.jobs.find((j) => j.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [group, setGroup] = useState<Group>(existing?.group ?? 'hearth');
  const [icon, setIcon] = useState(existing?.icon ?? 'star');
  const [theme, setTheme] = useState(existing?.theme ?? 'guardian');
  const [confirm, setConfirm] = useState(false);
  const valid = name.trim().length > 0;

  const save = () => {
    if (!valid) return;
    act((g) => {
      if (existing) {
        Object.assign(g.jobs.find((j) => j.id === existing.id)!, { name: name.trim(), group, icon, theme });
      } else addJob(g, { name: name.trim(), group, icon, theme });
    });
    fx.levelUp();
    nav.back();
  };

  return (
    <Screen title={existing ? 'Edit Job' : 'New Job'} onBack={nav.back}>
      <div className="row" style={{ justifyContent: 'center', padding: 6 }}>
        <JobBadge job={{ group, icon }} size={72} />
      </div>
      <div className="field">
        <label htmlFor="job-name">Job name</label>
        <input id="job-name" className="input" value={name} maxLength={20} placeholder="e.g. Chef, Athlete, Scholar" onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <span className="label">Group (combat role)</span>
        <div className="row" style={{ gap: 8 }}>
          {(Object.keys(GROUPS) as Group[]).map((k) => (
            <button key={k} className={`chip${group === k ? ' on' : ''}`} style={{ flex: 1, flexDirection: 'column', gap: 2, padding: '10px 4px' }} onClick={() => { fx.tap(); setGroup(k); }}>
              <b style={{ color: GROUPS[k].light }}>{GROUPS[k].name}</b>
              <span style={{ fontSize: 11, opacity: 0.8 }}>{GROUPS[k].role}</span>
            </button>
          ))}
        </div>
        <span className="small muted">Hearth jobs protect, Upkeep jobs heal, Craft jobs strike. This sets gear stats and adventure abilities.</span>
      </div>
      <div className="field">
        <span className="label">Icon</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 8 }}>
          {JOB_ICONS.map((ic) => (
            <button key={ic} aria-label={ic} aria-pressed={icon === ic} onClick={() => { fx.tap(); setIcon(ic); }}
              style={{ height: 48, borderRadius: 10, border: `${icon === ic ? 2 : 1}px solid ${icon === ic ? 'var(--gold)' : 'var(--line)'}`, background: icon === ic ? 'rgba(70,54,20,.6)' : 'var(--panel-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={ic} size={24} color="#e6efff" />
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Gear theme</span>
        <div className="col" style={{ gap: 6 }}>
          {THEMES.map((t) => (
            <button key={t.key} className={`chip${theme === t.key ? ' on' : ''}`} style={{ justifyContent: 'space-between', padding: '8px 12px', textAlign: 'left' }} onClick={() => { fx.tap(); setTheme(t.key); }}>
              <span className="col" style={{ gap: 1 }}>
                <b>{t.name}</b>
                <span style={{ fontSize: 11, opacity: 0.8 }}>{t.blurb}</span>
              </span>
              <span style={{ fontSize: 11, opacity: 0.75, textAlign: 'right' }}>{t.sets[0]} {t.nouns.main}</span>
            </button>
          ))}
        </div>
      </div>
      <GoldButton onClick={save} disabled={!valid}>{existing ? 'Save changes' : 'Create job'}</GoldButton>
      {existing && (confirm ? (
        <div className="col">
          <span className="small" style={{ color: '#ffb3a8' }}>This removes {existing.name}, its duties, gear and relics. It cannot be undone.</span>
          <div className="row">
            <GhostButton style={{ flex: 1 }} onClick={() => setConfirm(false)}>Keep</GhostButton>
            <GhostButton danger style={{ flex: 1 }} onClick={() => { act((g) => deleteJob(g, existing.id)); nav.reset({ name: 'hero' }); }}>Retire job</GhostButton>
          </div>
        </div>
      ) : (
        <GhostButton danger onClick={() => setConfirm(true)}><Icon name="trash" size={16} /> Retire job</GhostButton>
      ))}
    </Screen>
  );
}
