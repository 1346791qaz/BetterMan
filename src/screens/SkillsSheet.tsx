import { useState } from 'react';
import { fx } from '../fx/fx';
import { jobLevel } from '../game/core';
import { GROUPS, themeOf } from '../game/data';
import type { Job } from '../game/types';
import { act } from '../store';
import { Icon } from '../ui/Icon';
import { GoldButton, Sheet } from '../ui/kit';
import { ELEMENT_INFO, themeElement } from '../adventure/elements';
import { loadoutFor, MAX_LOADOUT, skillName, skillsOf, type Skill } from '../adventure/skills';

const costLine = (s: Skill) => [s.mp ? `${s.mp} MP` : '', s.cooldown ? `cooldown ${s.cooldown}` : ''].filter(Boolean).join(' · ');

/** Summary row for the job page. */
export function SkillsRow({ job, onOpen }: { job: Job; onOpen: () => void }) {
  const lv = jobLevel(job.exp).level;
  const all = skillsOf(job.group, job.theme).filter((s) => s.type === 'active' || s.type === 'passive');
  const have = all.filter((s) => s.unlock <= lv).length;
  const next = all.find((s) => s.unlock > lv);
  const load = loadoutFor(job.group, lv, job.skills, job.theme).map((id) => skillName(skillsOf(job.group, job.theme).find((s) => s.id === id)!, job.theme));
  return (
    <button className="panel col" style={{ gap: 4, textAlign: 'left' }} onClick={() => { fx.tap(); onOpen(); }}>
      <div className="spread"><b className="serif" style={{ fontSize: 15 }}>Skills</b><span className="small muted">{have} of {all.length} learned</span></div>
      <span className="small" style={{ color: '#cfe3ff' }}>Adventure loadout: {load.join(', ')}</span>
      {next && <span className="small muted">Next: {next.name} at Lv {next.unlock}</span>}
    </button>
  );
}

export function SkillsSheet({ job, onClose }: { job: Job; onClose: () => void }) {
  const lv = jobLevel(job.exp).level;
  const [pick, setPick] = useState<string[]>(() => loadoutFor(job.group, lv, job.skills, job.theme));
  const [msg, setMsg] = useState('');
  const skills = skillsOf(job.group, job.theme);
  const g = GROUPS[job.group];
  const toggle = (s: Skill) => {
    if (s.unlock > lv) return;
    fx.tap();
    setMsg('');
    if (pick.includes(s.id)) setPick(pick.filter((x) => x !== s.id));
    else if (pick.length >= MAX_LOADOUT) setMsg(`Your loadout holds ${MAX_LOADOUT}. Remove one first.`);
    else setPick([...pick, s.id]);
  };
  const save = () => { act((st) => { const j = st.jobs.find((x) => x.id === job.id); if (j) j.skills = pick; }); fx.reveal(1); onClose(); };
  const Row = ({ s }: { s: Skill }) => {
    const locked = s.unlock > lv;
    const on = pick.includes(s.id);
    const active = s.type === 'active';
    return (
      <button disabled={locked || !active} onClick={() => toggle(s)} aria-pressed={active ? on : undefined}
        className="panel row" style={{ gap: 10, textAlign: 'left', padding: 10, opacity: locked ? 0.5 : 1, borderColor: on ? '#ffe27a' : undefined, background: on ? 'rgba(70,54,20,.55)' : undefined }}>
        <span style={{ width: 28, flex: 'none', display: 'flex', justifyContent: 'center' }}>
          {locked ? <Icon name="lock" size={18} color="#9fb8e0" /> : active ? <Icon name={on ? 'check' : 'plus'} size={20} color={on ? '#ffe27a' : '#9fb8e0'} stroke={2.4} /> : <Icon name="star" size={18} color={g.light} />}
        </span>
        <span className="grow col" style={{ gap: 2 }}>
          <span className="spread"><b style={{ fontSize: 14 }}>{skillName(s, job.theme)}{s.el && <span style={{ color: ELEMENT_INFO[s.el].color, fontSize: 11, marginLeft: 6 }}>{ELEMENT_INFO[s.el].name}</span>}</b><span className="small muted">{locked ? `Lv ${s.unlock}` : costLine(s)}</span></span>
          <span className="small" style={{ color: '#c3cadb' }}>{s.text}</span>
        </span>
      </button>
    );
  };
  return (
    <Sheet title={`${job.name} skills`} onClose={onClose}>
      <span className="small" style={{ color: '#c3cadb' }}>Element: <b style={{ color: ELEMENT_INFO[themeElement(job.theme)].color }}>{ELEMENT_INFO[themeElement(job.theme)].name}</b> (from the {themeOf(job.theme).name} theme). Enemies weak to it take 75% more from your elemental skills; enemies that resist it take half.</span>
      <span className="small muted">Skills unlock as {job.name} levels up. Pick up to {MAX_LOADOUT} actives to bring on adventures; your basic attack and limit break always come along, and passives always apply.</span>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${MAX_LOADOUT}, minmax(0,1fr))`, gap: 6 }}>
        {Array.from({ length: MAX_LOADOUT }, (_, i) => {
          const s = skills.find((x) => x.id === pick[i]);
          return (
            <span key={i} className="panel" style={{ padding: '8px 4px', minHeight: 44, textAlign: 'center', fontSize: 12, fontWeight: 600, borderStyle: s ? 'solid' : 'dashed', borderColor: s ? '#ffe27a' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {s ? skillName(s, job.theme) : 'Empty'}
            </span>
          );
        })}
      </div>
      {msg && <span className="small" style={{ color: '#f2a36b' }}>{msg}</span>}
      <GoldButton onClick={save}>Save loadout</GoldButton>
      <span className="label">Actives</span>
      {skills.filter((s) => s.type === 'active').map((s) => <Row key={s.id} s={s} />)}
      <span className="label">Passives (always on)</span>
      {skills.filter((s) => s.type === 'passive').map((s) => <Row key={s.id} s={s} />)}
      <span className="label">Always in battle</span>
      {skills.filter((s) => s.type === 'basic' || s.type === 'limit').map((s) => <Row key={s.id} s={s} />)}
    </Sheet>
  );
}
