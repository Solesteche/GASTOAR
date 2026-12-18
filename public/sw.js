const CACHE_NAME = 'gastoar-v30';
const APP_SHELL = ['/', '/manifest.webmanifest', '/gastoar-icon-192.png', '/gastoar-icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
  )));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('/api/')) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (data.type === 'SHOW_NOTIFICATION' && self.registration && self.registration.showNotification) {
    const title = data.title || 'Recordatorio de GastoAR';
    const options = {
      body: data.body || 'Tenés alertas financieras próximas por revisar.',
      icon: '/gastoar-icon-192.png',
      badge: '/gastoar-icon-192.png',
      tag: data.tag || 'gastoar-due-alert',
      renotify: true,
      data: { url: data.url || '/vencimientos' },
    };
    event.waitUntil(self.registration.showNotification(title, options));
  }
});

// Background Web Push listener (works even when app is closed)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Alerta financiera • GastoAR',
    body: 'Tenés un aviso importante en tu flujo de caja o vencimientos.',
    tag: 'gastoar-proactive-push',
    url: '/flujo-caja',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      try {
        payload.body = event.data.text() || payload.body;
      } catch {}
    }
  }

  const options = {
    body: payload.body,
    icon: '/gastoar-icon-192.png',
    badge: '/gastoar-icon-192.png',
    tag: payload.tag || 'gastoar-proactive-push',
    renotify: true,
    vibrate: [180, 80, 180],
    data: { url: payload.url || '/flujo-caja' },
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification && event.notification.data && event.notification.data.url) || '/flujo-caja';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'NAVIGATE_TO', url: targetUrl });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
