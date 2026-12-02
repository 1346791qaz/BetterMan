import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { dueSummary, reminders } from './game/engine';
import type { GameState } from './game/types';

export const isNative = Capacitor.isNativePlatform();
export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION ?? 'dev';
export const RELEASES_URL = 'https://github.com/1346791qaz/BetterMan/releases/latest';

const ID_BASE = 1000;
const ID_SLOT = 400; // ids per profile: 7 days x 50
const DAYS_AHEAD = 7;

/**
 * Re-plan every reminder for every hero on this phone for the next week. Each notification's text is
 * computed for its own moment, so it lists what will still be due then. Called after every change.
 */
export async function scheduleAllReminders(heroes: { slot: number; name: string; state: GameState }[]) {
  if (!isNative) return { scheduled: 0, exact: false };
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') return { scheduled: 0, exact: false, blocked: true };
  const pending = await LocalNotifications.getPending();
  const mine = pending.notifications.filter((n) => n.id >= ID_BASE && n.id < ID_BASE + ID_SLOT * 10);
  if (mine.length) await LocalNotifications.cancel({ notifications: mine.map((n) => ({ id: n.id })) });

  let exact = false;
  try {
    exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  } catch {
    exact = false;
  }

  const now = new Date();
  const many = heroes.length > 1;
  const out = [];
  for (const h of heroes) {
    const s = h.state;
    const list = reminders(s).filter((r) => r.on);
    for (let d = 0; d < DAYS_AHEAD; d++) {
      for (let i = 0; i < list.length && i < 50; i++) {
        const [hh, mm] = list[i].time.split(':').map(Number);
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hh, mm, 0, 0);
        if (at <= now) continue;
        const sum = dueSummary(s, at);
        if (s.settings.remindersQuiet && sum.count === 0) continue;
        const title = many ? sum.title.replace('BetterMan', h.name) : sum.title;
        out.push({
          id: ID_BASE + h.slot * ID_SLOT + d * 50 + i,
          title,
          body: sum.body,
          largeBody: sum.body.split(' · ').join('\n'),
          smallIcon: 'ic_stat_crystal',
          iconColor: '#8fdcff',
          schedule: { at, allowWhileIdle: true },
          isExactNotification: exact,
        });
      }
    }
  }
  if (out.length) await LocalNotifications.schedule({ notifications: out });
  return { scheduled: out.length, exact };
}

export async function ensureNotificationPermission() {
  if (!isNative) return 'unsupported' as const;
  let p = await LocalNotifications.checkPermissions();
  if (p.display === 'prompt' || p.display === 'prompt-with-rationale') p = await LocalNotifications.requestPermissions();
  return p.display === 'granted' ? ('granted' as const) : ('denied' as const);
}

export async function exactAlarmStatus() {
  if (!isNative) return 'granted';
  try {
    return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm;
  } catch {
    return 'granted';
  }
}

export async function openExactAlarmSettings() {
  try {
    await LocalNotifications.changeExactNotificationSetting();
  } catch {
    /* not available */
  }
}

export async function testNotification(title: string, body: string) {
  await LocalNotifications.schedule({
    notifications: [{ id: 999, title, body, largeBody: body.split(' · ').join('\n'), smallIcon: 'ic_stat_crystal', iconColor: '#8fdcff', schedule: { at: new Date(Date.now() + 1500), allowWhileIdle: true }, isExactNotification: false }],
  });
}

/** Save a backup through Android's share sheet (Drive, Files, email...). */
export async function shareBackup(json: string, name: string) {
  const res = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: 'BetterMan backup', files: [res.uri] });
}

/** Returns the newer release tag, if any. Checked at most once a day. */
export async function checkForUpdate(): Promise<string | null> {
  if (!isNative || APP_VERSION === 'dev') return null;
  try {
    const last = Number(localStorage.getItem('bm-update-check') ?? 0);
    const cached = localStorage.getItem('bm-update-tag');
    let tag = cached;
    if (Date.now() - last > 20 * 3600_000 || !cached) {
      const r = await fetch('https://api.github.com/repos/1346791qaz/BetterMan/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) return null;
      tag = ((await r.json()) as { tag_name?: string }).tag_name ?? null;
      localStorage.setItem('bm-update-check', String(Date.now()));
      if (tag) localStorage.setItem('bm-update-tag', tag);
    }
    const build = (t: string | null) => Number(t?.split('.').pop() ?? 0);
    return tag && build(tag) > build(APP_VERSION) ? tag : null;
  } catch {
    return null;
  }
}
