/** Show a notification now (used by the test button; scheduled delivery is wired separately). */
export async function showNow(title: string, body: string): Promise<'shown' | 'denied' | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  let perm = Notification.permission;
  if (perm === 'default') perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  const opts: NotificationOptions = { body, icon: './icon-192.png', badge: './icon-192.png', tag: 'betterman-due' };
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) await reg.showNotification(title, opts);
  else new Notification(title, opts);
  return 'shown';
}
