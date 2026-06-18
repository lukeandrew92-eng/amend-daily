const CACHE_VERSION = 'amend-daily-flat-shell-v1.0.1';
const APP_SHELL = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './reset.css',
  './variables.css',
  './components.css',
  './app.css',
  './app.js',
  './utils.js',
  './validation.js',
  './storage.js',
  './assessment-engine.js',
  './message-engine.js',
  './task-engine.js',
  './router.js',
  './install.js',
  './notifications.js',
  './charts.js',
  './app-config.js',
  './pattern-themes.js',
  './assessment-v1.js',
  './messages-v1.js',
  './tasks-v1.js',
  './support-content.js',
  './amend-wordmark-white.png',
  './amend-symbol-transparent.png',
  './icon-192.png',
  './icon-512.png',
  './maskable-512.png',
  './favicon.png',
  './apple-touch-icon.png',
  './share-image.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async cache => {
      for (const path of APP_SHELL) {
        try {
          const response = await fetch(path, { cache: 'reload' });
          if (response.ok) await cache.put(path, response);
        } catch (_) {
          // A failed optional asset must not prevent the whole worker installing.
        }
      }
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_VERSION && key.startsWith('amend-daily-')).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async response => {
          if (response.ok) {
            const cache = await caches.open(CACHE_VERSION);
            await cache.put('./index.html', response.clone());
          }
          return response;
        })
        .catch(async () => (await caches.match('./index.html')) || (await caches.match('./offline.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(async response => {
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_VERSION);
          await cache.put(request, response.clone());
        }
        return response;
      });
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification.data?.url || './#/today';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(target);
          return client.focus();
        }
      }
      return self.clients.openWindow ? self.clients.openWindow(target) : null;
    })
  );
});
