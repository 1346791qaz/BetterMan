import { App } from '@capacitor/app';
import { CapacitorHttp, WebView } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { useSyncExternalStore } from 'react';
import { APP_VERSION, isNative } from './native';

/**
 * Over-the-air updates for the Android app.
 * The web code is published to GitHub Pages with a bundle.json file list. When a newer version exists,
 * it is downloaded into the app's private storage and the WebView is pointed at it. The new version is
 * made permanent only after it boots successfully, so a broken update falls back on the next launch.
 */
const SITE = 'https://1346791qaz.github.io/BetterMan/';
const ROOT = 'bundles';
const CHECK_EVERY_MS = 3 * 3600_000;
const KEY_READY = 'bm-ota-ready'; // { version, path }
const KEY_PENDING = 'bm-ota-pending'; // version we switched to, not yet confirmed
const KEY_CHECKED = 'bm-ota-checked';
const KEY_FAILED = 'bm-ota-failed'; // a version that failed to boot; never retried

export type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'downloading'; version: string; done: number; total: number; reused?: number }
  | { kind: 'ready'; version: string }
  | { kind: 'native'; version: string } // needs a new APK
  | { kind: 'current'; seen: string; at: number }
  | { kind: 'publishing'; version: string; seen: string; at: number } // a release exists but its files aren't live yet
  | { kind: 'error'; message: string };

let st: UpdateState = { kind: 'idle' };
const subs = new Set<() => void>();
const setSt = (s: UpdateState) => {
  st = s;
  subs.forEach((f) => f());
};
export const useUpdate = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => st,
  );

const num = (v: string) => Number(v.replace(/^v/, '').split('.').pop()) || 0;
const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
};

async function nativeBuild() {
  try {
    return Number((await App.getInfo()).build) || 0;
  } catch {
    return 0;
  }
}

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Fetch a file as base64; uses native HTTP if the browser fetch is refused. */
async function download(url: string): Promise<string> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return toBase64(await r.arrayBuffer());
  } catch {
    const r = await CapacitorHttp.get({ url, responseType: 'blob' });
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status} for ${url}`);
    return typeof r.data === 'string' ? r.data : toBase64(r.data as ArrayBuffer);
  }
}

async function getJson<T>(url: string): Promise<T> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } catch {
    const r = await CapacitorHttp.get({ url, responseType: 'json' });
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
    return (typeof r.data === 'string' ? JSON.parse(r.data) : r.data) as T;
  }
}

/** Newest version on GitHub Releases (published by the Android build), or null if unreachable. */
async function latestReleaseVersion(): Promise<string | null> {
  try {
    const r = await getJson<{ tag_name?: string }>('https://api.github.com/repos/1346791qaz/BetterMan/releases/latest');
    return r?.tag_name ? r.tag_name.replace(/^v/, '') : null;
  } catch {
    return null;
  }
}

interface Manifest { version: string; minNative: number; files: string[]; hashes?: Record<string, string> }

/** Run tasks a few at a time. */
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

/** The file list of the version running now (shipped in the APK, or saved beside a downloaded bundle). */
async function currentManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch('/bundle.json', { cache: 'no-store' });
    return r.ok ? ((await r.json()) as Manifest) : null;
  } catch {
    return null;
  }
}

/** Fingerprint the running app's own copies of the new version's files (used when no saved file list exists). */
async function hashLocal(m: Manifest): Promise<Record<string, string> | undefined> {
  if (!crypto?.subtle) return undefined;
  const out: Record<string, string> = {};
  try {
    await pool(m.files, 8, async (f) => {
      const r = await fetch(`/${f}`, { cache: 'no-store' });
      if (!r.ok) return;
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()));
      out[f] = Array.from(h.subarray(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
    });
    return out;
  } catch {
    return undefined;
  }
}

const exists = (path: string) => Filesystem.stat({ path, directory: Directory.Data }).then(() => true, () => false);

/**
 * Put version `m` in `dir`. Files whose fingerprint matches the running version are reused (copied on the phone);
 * only changed or new files are downloaded, several at a time. Without fingerprints, everything downloads.
 */
async function fetchBundle(m: Manifest, dir: string) {
  const mine = m.hashes ? (await currentManifest())?.hashes ?? (await hashLocal(m)) : undefined;
  const same = new Set(mine && m.hashes ? m.files.filter((f) => mine[f] && mine[f] === m.hashes![f]) : []);
  const get = m.files.filter((f) => !same.has(f));
  let reuse = [...same];
  if (await exists(dir)) await Filesystem.rmdir({ path: dir, directory: Directory.Data, recursive: true });
  // Running from a downloaded bundle: copy its whole folder in one go, then overwrite what changed.
  const curDir = `${ROOT}/${APP_VERSION}`;
  if (reuse.length && (await exists(curDir))) {
    try {
      await Filesystem.copy({ from: curDir, to: dir, directory: Directory.Data, toDirectory: Directory.Data });
      if (await exists(`${dir}/${reuse[reuse.length - 1]}`)) reuse = []; // the copy really landed
    } catch {
      /* fall back to file by file */
    }
  }
  let done = 0;
  const total = get.length + reuse.length;
  const tick = () => setSt({ kind: 'downloading', version: m.version, done: ++done, total, reused: same.size });
  setSt({ kind: 'downloading', version: m.version, done, total, reused: same.size });
  const write = (f: string, data: string) => Filesystem.writeFile({ path: `${dir}/${f}`, data, directory: Directory.Data, recursive: true });
  // Running from the APK: unchanged files come from the app itself, no network needed.
  await pool(reuse, 8, async (f) => {
    let data: string;
    try { data = await download(`/${f}`); } catch { data = await download(`${SITE}${f}?v=${m.version}`); }
    await write(f, data); tick();
  });
  await pool(get, 6, async (f) => { await write(f, await download(`${SITE}${f}?v=${m.version}`)); tick(); });
  await Filesystem.writeFile({ path: `${dir}/bundle.json`, data: JSON.stringify(m), directory: Directory.Data, encoding: Encoding.UTF8 });
}

/** Called once the app has rendered: confirms a just-applied update so it survives restarts. */
export async function confirmBoot() {
  if (!isNative) return;
  const pending = store.get(KEY_PENDING);
  if (pending && pending === APP_VERSION) {
    try {
      await WebView.persistServerBasePath();
    } catch {
      /* ignore */
    }
    store.set(KEY_PENDING, null);
    store.set(KEY_READY, null);
    cleanup().catch(() => undefined);
  }
}

/** Check for a newer version and download it in the background. */
export async function checkForUpdates(force = false) {
  if (!isNative) return;
  if (st.kind === 'checking' || st.kind === 'downloading') return;
  const ready = store.get(KEY_READY);
  if (ready) {
    const r = JSON.parse(ready) as { version: string; path: string };
    if (num(r.version) > num(APP_VERSION)) {
      setSt({ kind: 'ready', version: r.version });
      return;
    }
    store.set(KEY_READY, null);
  }
  const last = Number(store.get(KEY_CHECKED) ?? 0);
  if (!force && Date.now() - last < CHECK_EVERY_MS) return;
  setSt({ kind: 'checking' });
  try {
    const [m, release] = await Promise.all([
      getJson<Manifest>(`${SITE}bundle.json?t=${Date.now()}`),
      latestReleaseVersion(),
    ]);
    store.set(KEY_CHECKED, String(Date.now()));
    if (!m?.version || num(m.version) <= num(APP_VERSION) || m.version === store.get(KEY_FAILED)) {
      const seen = m?.version ?? '?';
      if (release && num(release) > num(APP_VERSION) && num(release) > num(seen) && release !== store.get(KEY_FAILED)) {
        setSt({ kind: 'publishing', version: release, seen, at: Date.now() });
        store.set(KEY_CHECKED, '0'); // look again soon
        return;
      }
      setSt({ kind: 'current', seen, at: Date.now() });
      return;
    }
    if (m.minNative > (await nativeBuild())) {
      setSt({ kind: 'native', version: m.version });
      return;
    }
    const dir = `${ROOT}/${m.version}`;
    await fetchBundle(m, dir);
    await Filesystem.stat({ path: `${dir}/index.html`, directory: Directory.Data });
    const uri = (await Filesystem.getUri({ path: dir, directory: Directory.Data })).uri;
    const path = decodeURIComponent(uri.replace(/^file:\/\//, ''));
    store.set(KEY_READY, JSON.stringify({ version: m.version, path }));
    setSt({ kind: 'ready', version: m.version });
  } catch (e) {
    setSt({ kind: 'error', message: (e as Error).message || 'Update check failed' });
  }
}

/** Switch to the downloaded version now. The page reloads into it. */
export async function applyUpdate() {
  const ready = store.get(KEY_READY);
  if (!ready) return;
  const r = JSON.parse(ready) as { version: string; path: string };
  store.set(KEY_PENDING, r.version);
  await WebView.setServerBasePath({ path: r.path });
}

/** Keep only the running bundle's folder. */
async function cleanup() {
  try {
    const list = await Filesystem.readdir({ path: ROOT, directory: Directory.Data });
    for (const f of list.files) {
      if (f.name !== APP_VERSION) await Filesystem.rmdir({ path: `${ROOT}/${f.name}`, directory: Directory.Data, recursive: true });
    }
  } catch {
    /* nothing to clean */
  }
}

/** On launch: if an update finished downloading last time, apply it before the player starts. */
export async function applyIfReadyOnLaunch() {
  if (!isNative) return false;
  const ready = store.get(KEY_READY);
  if (!ready) return false;
  const r = JSON.parse(ready) as { version: string };
  if (num(r.version) <= num(APP_VERSION)) return false;
  if (store.get(KEY_PENDING) === r.version) {
    // We already tried this version and it did not confirm: it failed to boot. Drop it.
    store.set(KEY_FAILED, r.version);
    store.set(KEY_READY, null);
    store.set(KEY_PENDING, null);
    return false;
  }
  await applyUpdate();
  return true;
}

/**
 * Startup gate: check for an update before anyone signs in, and install it if there is one.
 * Resolves 'go' when the player may continue; 'native' when a new APK is required (blocks);
 * never resolves for 'applying' because the page reloads into the new version.
 */
export async function requiredUpdateGate(): Promise<'go' | 'native' | 'offline'> {
  if (!isNative) return 'go';
  while (st.kind === 'checking' || st.kind === 'downloading') await new Promise((r) => setTimeout(r, 250));
  await checkForUpdates(true);
  const s = st as UpdateState;
  if (s.kind === 'ready') {
    await applyUpdate();
    return new Promise(() => undefined);
  }
  if (s.kind === 'native') return 'native';
  if (s.kind === 'error') return 'offline';
  return 'go';
}
