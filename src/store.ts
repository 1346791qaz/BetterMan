import { get, set, del } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { processDays } from './game/engine';
import type { GameState } from './game/types';
import { isNative, scheduleReminders, shareBackup } from './native';

const KEY = 'betterman-save-v1';
let state: GameState | null = null;
let loaded = false;
const subs = new Set<() => void>();
let saveTimer: number | undefined;

const emit = () => subs.forEach((f) => f());

function persist() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    if (state) set(KEY, state).catch((e) => console.error('Save failed', e));
  }, 150);
  window.clearTimeout(remindTimer);
  remindTimer = window.setTimeout(() => {
    if (state) scheduleReminders(state).catch((e) => console.warn('Reminder scheduling failed', e));
  }, 1500);
}
let remindTimer: number | undefined;

export async function loadGame() {
  try {
    state = ((await get(KEY)) as GameState | undefined) ?? null;
  } catch (e) {
    console.error('Load failed', e);
    state = null;
  }
  loaded = true;
  if (state) {
    processDays(state);
    persist();
  }
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
  emit();
}

export function useGame() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
}

export const isLoaded = () => loaded;
export function useLoaded() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => loaded,
  );
}
export const getGame = () => state;

/** Run a mutation on a copy of the state, commit it and save. */
export function act<T>(fn: (s: GameState) => T): T {
  if (!state) throw new Error('No game');
  const draft = structuredClone(state);
  const out = fn(draft);
  state = draft;
  persist();
  emit();
  return out;
}

export function startGame(s: GameState) {
  state = s;
  persist();
  emit();
}

export async function wipeGame() {
  state = null;
  await del(KEY);
  emit();
}

export async function exportSave() {
  if (!state) return;
  const d0 = new Date();
  const name0 = `betterman-backup-${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}.json`;
  if (isNative) {
    await shareBackup(JSON.stringify(state), name0);
    return;
  }
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  a.download = `betterman-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function importSave(file: File) {
  const text = await file.text();
  const data = JSON.parse(text) as GameState;
  if (data?.version !== 1 || !Array.isArray(data.jobs) || !data.hero) throw new Error('This file is not a BetterMan save.');
  state = data;
  processDays(state);
  persist();
  emit();
}

// Re-check the calendar when the app comes back to the foreground.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state) {
      act((s) => processDays(s));
    }
  });
}
