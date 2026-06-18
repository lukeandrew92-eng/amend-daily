export function notificationSupport() {
  return {
    supported: 'Notification' in window && 'serviceWorker' in navigator,
    permission: 'Notification' in window ? Notification.permission : 'unsupported'
  };
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.requestPermission();
}

export async function sendTestNotification() {
  const support = notificationSupport();
  if (!support.supported) return { ok: false, reason: 'unsupported' };
  let permission = Notification.permission;
  if (permission === 'default') permission = await requestNotificationPermission();
  if (permission !== 'granted') return { ok: false, reason: permission };
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification('Amend. Daily', {
    body: 'Your grounded practice is ready when you are.',
    icon: './icon-192.png',
    badge: './favicon.png',
    tag: 'amend-daily-test',
    data: { url: './#/today' }
  });
  return { ok: true };
}
