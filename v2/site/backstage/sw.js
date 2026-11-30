// Backstage's own service worker (scope /backstage/): the owner's notifications only - it never touches fetches.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.title || 'מאחורי הקלעים', {
    body: d.body || '', icon: d.icon || '/backstage/icon-192.png', badge: '/verse/badge-96.png', tag: d.tag, dir: 'rtl', lang: 'he', data: { go: d.go || 'overview' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || 'overview';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find((w) => new URL(w.url).pathname.startsWith('/backstage'));
    if (open) { await open.focus(); open.postMessage({ go }); return; }
    return self.clients.openWindow('/backstage/#' + go);
  })());
});
