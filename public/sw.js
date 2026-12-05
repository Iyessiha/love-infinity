/* Service worker Love Infinity : reçoit les notifications push et ouvre la bonne page au clic. */
const HORS_LIGNE = 'li-hors-ligne-v1';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(HORS_LIGNE).then((c) => c.add('/offline.html')).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Pages : toujours depuis le réseau (données et sessions à jour) ; sans connexion, page d'attente.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match('/offline.html')) || Response.error()));
});

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { titre: 'Love Infinity', corps: event.data ? event.data.text() : '' }; }
  // Pastille sur l'icône de l'application installée : il y a du nouveau sur le compte.
  const pastille = self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge(1).catch(() => {}) : Promise.resolve();
  // Les pages ouvertes (app au premier plan) rafraîchissent leur cloche de notifications.
  const pages = self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => cs.forEach((c) => c.postMessage({ type: 'li-notif' }))).catch(() => {});
  event.waitUntil(Promise.all([pastille, pages, self.registration.showNotification(d.titre || 'Love Infinity', {
    body: d.corps || '',
    icon: d.icon || '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag || undefined,
    renotify: Boolean(d.tag),
    data: { url: d.url || '/decouvrir' },
  })]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (self.navigator && self.navigator.clearAppBadge) self.navigator.clearAppBadge().catch(() => {});
  const url = (event.notification.data && event.notification.data.url) || '/decouvrir';
  event.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of fenetres) {
      if ('focus' in c) { await c.focus(); if ('navigate' in c) { try { await c.navigate(url); } catch {} } return; }
    }
    await self.clients.openWindow(url);
  })());
});
