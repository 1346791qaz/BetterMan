import { del, get, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { dayKey, heroLevel } from './game/core';
import { processDays, totalExp } from './game/engine';
import { updateTravellers } from './game/travellers';
import type { GameState } from './game/types';
import { isNative, scheduleAllReminders, shareBackup } from './native';

// ---------- Storage layout ----------
// betterman-profiles-v1 : ProfileIndex (names, portraits, PIN hashes)
// betterman-save-<id>   : one GameState per profile
// betterman-save-v1     : legacy single save, migrated into the first profile
const INDEX_KEY = 'betterman-profiles-v1';
const LEGACY_KEY = 'betterman-save-v1';
const saveKey = (id: string) => `betterman-save-${id}`;
export const MAX_PROFILES = 8;

export interface Profile {
  id: string;
  name: string;
  portrait?: string;
  level: number;
  pinHash?: string;
  pinSalt?: string;
  createdAt: number;
  lastUsed: number;
}
interface ProfileIndex { profiles: Profile[] }

let index: ProfileIndex = { profiles: [] };
let currentId: string | null = null;
let state: GameState | null = null;
let loaded = false;
const subs = new Set<() => void>();
let saveTimer: number | undefined;
let remindTimer: number | undefined;
let version = 0;

const emit = () => {
  version++;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

const newId = () => Math.random().toString(36).slice(2, 10);

function saveIndex() {
  return set(INDEX_KEY, index).catch((e) => console.error('Profile index save failed', e));
}

function syncProfileMeta() {
  if (!state || !currentId) return;
  const p = index.profiles.find((x) => x.id === currentId);
  if (!p) return;
  p.name = state.hero.name;
  p.portrait = state.hero.portrait;
  p.level = heroLevel(totalExp(state)).level;
  p.lastUsed = Date.now();
}

/** Save right away (token spends, banked rewards) instead of waiting for animations to settle. */
export const saveNow = () => flushSave();

function flushSave() {
  window.clearTimeout(saveTimer);
  if (state && currentId) {
    set(saveKey(currentId), state).catch((e) => console.error('Save failed', e));
    syncProfileMeta();
    saveIndex();
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
}

function persist() {
  window.clearTimeout(saveTimer);
  // Save after reward animations settle; an unload flushes immediately (below).
  saveTimer = window.setTimeout(flushSave, 1200);
  planReminders();
}

/** Reminders for every profile on this phone, re-planned after any change. */
export const replanReminders = () => planReminders();
function planReminders() {
  window.clearTimeout(remindTimer);
  remindTimer = window.setTimeout(async () => {
    try {
      const all = await Promise.all(
        index.profiles.map(async (p, slot) => ({
          slot,
          name: p.name,
          state: p.id === currentId && state ? state : ((await get(saveKey(p.id))) as GameState | undefined) ?? null,
        })),
      );
      await scheduleAllReminders(all.filter((x) => x.state) as { slot: number; name: string; state: GameState }[]);
    } catch (e) {
      console.warn('Reminder scheduling failed', e);
    }
  }, 1500);
}

// ---------- Loading ----------
export async function loadGame() {
  try {
    index = ((await get(INDEX_KEY)) as ProfileIndex | undefined) ?? { profiles: [] };
    const legacy = (await get(LEGACY_KEY)) as GameState | undefined;
    if (legacy && index.profiles.length === 0) {
      const id = newId();
      await set(saveKey(id), legacy);
      index.profiles.push({ id, name: legacy.hero.name, portrait: legacy.hero.portrait, level: heroLevel(totalExp(legacy)).level, createdAt: legacy.createdAt, lastUsed: Date.now() });
      await saveIndex();
      await del(LEGACY_KEY);
    }
  } catch (e) {
    console.error('Load failed', e);
  }
  // Always start at the hero picker (no automatic sign-in).
  loaded = true;
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
  emit();
}

async function openProfile(id: string) {
  const s = (await get(saveKey(id))) as GameState | undefined;
  if (!s) return false;
  currentId = id;
  state = s;
  processDays(state);
  if (!state.travellers) updateTravellers(state, dayKey(new Date(), state.settings.dayResetHour));
  persist();
  emit();
  return true;
}

// ---------- PIN ----------
async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120_000, hash: 'SHA-256' }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

/** A salted PIN hash for the partner profile (same scheme as profile PINs). */
export async function hashSecret(pin: string, salt = newId() + newId()) {
  return { salt, hash: await hashPin(pin, salt) };
}

export async function checkPin(id: string, pin: string) {
  const p = index.profiles.find((x) => x.id === id);
  if (!p) return false;
  if (!p.pinHash || !p.pinSalt) return true;
  return (await hashPin(pin, p.pinSalt)) === p.pinHash;
}

/** Open a profile, checking its PIN if it has one. */
export async function signIn(id: string, pin = '') {
  if (!(await checkPin(id, pin))) return false;
  return openProfile(id);
}

export async function setPin(id: string, pin: string | null) {
  const p = index.profiles.find((x) => x.id === id);
  if (!p) return;
  if (pin) {
    p.pinSalt = newId() + newId();
    p.pinHash = await hashPin(pin, p.pinSalt);
  } else {
    delete p.pinHash;
    delete p.pinSalt;
  }
  await saveIndex();
  emit();
}

export const hasPin = (id: string | null) => !!index.profiles.find((x) => x.id === id)?.pinHash;

// ---------- Profiles ----------
export function signOut() {
  window.clearTimeout(saveTimer);
  if (state && currentId) {
    set(saveKey(currentId), state);
    syncProfileMeta();
    saveIndex();
  }
  state = null;
  currentId = null;
  emit();
}

export async function createProfile(s: GameState, pin?: string) {
  const id = newId();
  index.profiles.push({ id, name: s.hero.name, portrait: s.hero.portrait, level: 1, createdAt: Date.now(), lastUsed: Date.now() });
  await set(saveKey(id), s);
  await saveIndex();
  if (pin) await setPin(id, pin);
  currentId = id;
  state = s;
  persist();
  emit();
}

export async function deleteProfile(id: string) {
  index.profiles = index.profiles.filter((p) => p.id !== id);
  await del(saveKey(id));
  await del(`betterman-run-${id}`);
  await saveIndex();
  if (currentId === id) {
    state = null;
    currentId = null;
  }
  planReminders();
  emit();
}

// ---------- Hooks ----------
export function useGame() {
  return useSyncExternalStore(subscribe, () => state);
}
export function useLoaded() {
  return useSyncExternalStore(subscribe, () => loaded);
}
export function useProfiles() {
  useSyncExternalStore(subscribe, () => version);
  return { profiles: index.profiles, currentId };
}
export const getGame = () => state;
export const getCurrentId = () => currentId;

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

// ---------- Adventure in progress ----------
// Saved after every turn so a run survives the app being closed or locked.
const runKey = () => (currentId ? `betterman-run-${currentId}` : null);
export async function saveRun(run: unknown | null) {
  const k = runKey();
  if (!k) return;
  try {
    if (run) await set(k, JSON.parse(JSON.stringify(run)));
    else await del(k);
  } catch (e) {
    console.warn('Run save failed', e);
  }
}
export async function loadRun<T>(): Promise<T | null> {
  const k = runKey();
  if (!k) return null;
  try {
    return ((await get(k)) as T | undefined) ?? null;
  } catch {
    return null;
  }
}

// ---------- Backup ----------
export async function exportSave() {
  if (!state) return;
  const d = new Date();
  const slug = state.hero.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, '') || 'hero';
  const name = `betterman-${slug}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const json = JSON.stringify(state);
  if (isNative) {
    await shareBackup(json, name);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function readBackup(file: File) {
  const data = JSON.parse(await file.text()) as GameState;
  if (data?.version !== 1 || !Array.isArray(data.jobs) || !data.hero) throw new Error('This file is not a BetterMan save.');
  processDays(data);
  return data;
}

/** Replace the signed-in hero with a backup. */
export async function importSave(file: File) {
  const data = await readBackup(file);
  if (!currentId) {
    await createProfile(data);
    return;
  }
  state = data;
  persist();
  emit();
}

/** Restore a backup as a brand-new hero (used on the setup screen). */
export async function importAsNewProfile(file: File) {
  await createProfile(await readBackup(file));
}

// ---------- Lifecycle ----------
// Re-check the calendar on return; lock PIN-protected heroes after 5 minutes away.
let hiddenAt = 0;
const LOCK_AFTER_MS = 5 * 60_000;
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
      return;
    }
    if (!state) return;
    if (hasPin(currentId) && hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) {
      signOut();
      return;
    }
    act((s) => processDays(s));
  });
}
